import { isPlatformBrowser } from '@angular/common';
import { computed, DestroyRef, inject, PLATFORM_ID, signal } from '@angular/core';
import { firstValueFrom, Subject } from 'rxjs';
import { ApiError, isAuthenticationError } from '@core/http/api-error';
import { AuthApi, Credentials, TokenGrant } from './auth-api';
import { withTabLock } from './tab-lock';

export type SessionStatus =
  'initializing' | 'anonymous' | 'authenticated' | 'refreshing' | 'expired' | 'unavailable';

export type SessionEnd = 'anonymous' | 'expired';

interface State<Profile> {
  status: SessionStatus;
  profile: Profile | null;
}

/** Tokens are renewed slightly early so mutations are not sent with a dying one. */
const EXPIRY_MARGIN_MS = 20_000;

/**
 * One independent session (admin or customer). The access token lives only in this object;
 * the refresh token is an HttpOnly cookie that JavaScript never sees.
 */
export abstract class AuthSession<Profile> {
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly state = signal<State<Profile>>({ status: 'initializing', profile: null });
  private readonly ended = new Subject<SessionEnd>();
  private readonly lockName: string;
  private readonly channel?: BroadcastChannel;

  private token: { value: string; expiresAt: number } | null = null;
  /** Bumped on login and on session end so late responses cannot revive a closed session. */
  private epoch = 0;
  private refreshInFlight: Promise<string> | null = null;
  private restoreInFlight: Promise<void> | null = null;

  readonly status = computed(() => this.state().status);
  readonly profile = computed(() => this.state().profile);
  readonly isAuthenticated = computed(
    () => this.status() === 'authenticated' || this.status() === 'refreshing',
  );
  readonly ended$ = this.ended.asObservable();

  protected constructor(
    realm: 'admin' | 'customer',
    private readonly api: AuthApi<Profile>,
  ) {
    this.lockName = `crt-auth-${realm}`;
    if (this.browser && typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(this.lockName);
      this.channel.onmessage = (event) => this.onOtherTab(event.data);
      inject(DestroyRef).onDestroy(() => this.channel?.close());
    }
  }

  accessToken(): string | null {
    return this.token?.value ?? null;
  }

  /** Token for an outgoing request, renewed first when it is about to expire. */
  async ensureFresh(): Promise<string | null> {
    if (!this.token && !this.isAuthenticated()) return null;
    return this.needsRefresh() ? this.refresh() : this.accessToken();
  }

  /** Single flight: concurrent callers share one refresh request. */
  refresh(): Promise<string> {
    if (!this.refreshInFlight) {
      const flight = withTabLock(this.lockName, () => this.rotate()).finally(() => {
        if (this.refreshInFlight === flight) this.refreshInFlight = null;
      });
      this.refreshInFlight = flight;
    }
    return this.refreshInFlight;
  }

  /** Recovers the session from the refresh cookie. Never runs on the server. */
  restore(): Promise<void> {
    const status = this.status();
    if (!this.browser || (status !== 'initializing' && status !== 'unavailable')) {
      return Promise.resolve();
    }
    this.restoreInFlight ??= this.doRestore().finally(() => (this.restoreInFlight = null));
    return this.restoreInFlight;
  }

  async login(credentials: Credentials): Promise<void> {
    await withTabLock(this.lockName, async () => {
      const grant = await firstValueFrom(this.api.login(credentials));
      this.epoch++;
      this.refreshInFlight = null;
      this.setToken(grant);
    });
    await this.loadProfile();
    this.channel?.postMessage('login');
  }

  /**
   * Revokes the server session. If the server cannot be reached the error propagates and the
   * session stays, because the cookie would silently restore it on the next visit.
   */
  async logout(): Promise<void> {
    await withTabLock(this.lockName, async () => {
      try {
        if (this.needsRefresh()) await this.rotate();
        try {
          await firstValueFrom(this.api.logout());
        } catch (error) {
          if (!isAuthenticationError(error)) throw error;
          // Stale token (rotated elsewhere): the call was rejected, so repeating it is safe.
          await this.rotate();
          await firstValueFrom(this.api.logout());
        }
      } catch (error) {
        if (!isAuthenticationError(error)) throw error;
      }
      this.end('anonymous');
    });
    this.channel?.postMessage('logout');
  }

  /**
   * Drops a session the server has already revoked (password or contact change, revoke all),
   * in this tab and in the others.
   */
  discard(): void {
    this.end('anonymous');
    this.channel?.postMessage('logout');
  }

  /** Reads the profile again after it changed on the server. */
  async reloadProfile(): Promise<void> {
    await this.loadProfile().catch(() => undefined);
  }

  private needsRefresh(): boolean {
    return !this.token || Date.now() >= this.token.expiresAt - EXPIRY_MARGIN_MS;
  }

  private setToken(grant: TokenGrant): void {
    this.token = { value: grant.accessToken, expiresAt: Date.now() + grant.expiresIn * 1000 };
  }

  private setStatus(status: SessionStatus): void {
    this.state.update((state) => ({ ...state, status }));
  }

  /** Callers must hold the tab lock. */
  private async rotate(): Promise<string> {
    const epoch = this.epoch;
    const wasAuthenticated = this.isAuthenticated();
    if (wasAuthenticated) this.setStatus('refreshing');
    try {
      const grant = await firstValueFrom(this.api.refresh());
      if (epoch !== this.epoch) throw new ApiError('authentication', 401);
      this.setToken(grant);
      if (wasAuthenticated) this.setStatus('authenticated');
      return grant.accessToken;
    } catch (error) {
      if (epoch === this.epoch) {
        // Only a 401 means revoked or expired; outages and 429 keep the session.
        if (isAuthenticationError(error)) this.end(wasAuthenticated ? 'expired' : 'anonymous');
        else if (wasAuthenticated) this.setStatus('authenticated');
      }
      throw error;
    }
  }

  private async doRestore(): Promise<void> {
    this.setStatus('initializing');
    const epoch = this.epoch;
    try {
      if (this.needsRefresh()) await this.refresh();
      await this.loadProfile();
    } catch {
      // A rejected cookie already ended the session (and moved the epoch).
      if (epoch === this.epoch) this.setStatus('unavailable');
    }
  }

  private async loadProfile(): Promise<void> {
    const epoch = this.epoch;
    const profile = await firstValueFrom(this.api.profile());
    if (epoch === this.epoch) this.state.set({ status: 'authenticated', profile });
  }

  private end(status: SessionEnd): void {
    this.epoch++;
    this.token = null;
    this.refreshInFlight = null;
    this.state.set({ status, profile: null });
    this.ended.next(status);
  }

  private onOtherTab(message: unknown): void {
    if (!this.isAuthenticated()) return;
    if (message === 'logout') this.end('anonymous');
    if (message === 'login') {
      // The shared cookie now belongs to a new login: drop the token and reload the identity.
      this.token = null;
      this.loadProfile().catch(() => undefined);
    }
  }
}
