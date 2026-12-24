import { Component, inject, input, OnInit, signal, DestroyRef } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { Router } from '@angular/router';
import { Observable } from 'rxjs';
import { SessionEnd } from '@core/auth/auth-session';
import { Area, loginUrlTree } from '@core/auth/return-url';
import { userMessage } from '@core/http/api-error';

export interface ShellSession {
  isAuthenticated(): boolean;
  logout(): Promise<void>;
  ended$: Observable<SessionEnd>;
}

/** Logout control plus the redirect to login when the session ends for any reason. */
@Component({
  selector: 'app-session-bar',
  imports: [MatButtonModule],
  host: { class: 'layout__session' },
  template: `
    @if (session().isAuthenticated()) {
      <span role="alert">{{ error() }}</span>
      <button matButton="outlined" type="button" [disabled]="loading()" (click)="logout()">
        Cerrar sesión
      </button>
    }
  `,
})
export class SessionBar implements OnInit {
  readonly session = input.required<ShellSession>();
  readonly area = input.required<Area>();

  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly loading = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.session()
      .ended$.pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((end) => this.leave(end));
  }

  protected async logout(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      await this.session().logout();
    } catch (error) {
      this.error.set(userMessage(error));
    } finally {
      this.loading.set(false);
    }
  }

  private leave(end: SessionEnd): void {
    const url = this.router.url;
    // Login and status pages are public; guards handle navigations still in progress.
    if (new RegExp(`^${this.area()}/(login|unavailable)`).test(url)) return;
    if (this.router.currentNavigation()) return;

    const login = loginUrlTree(this.area(), url, end === 'expired');
    const queryParams = end === 'expired' ? login.queryParams : {};
    void this.router.navigate(login.commands, { queryParams, replaceUrl: true });
  }
}
