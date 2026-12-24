import { Component, inject, input, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { PublicApi } from '@api/public.api';
import { Area, safeReturnUrl } from '@core/auth/return-url';
import { userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtErrorState } from '@shared/ui/error-state';

@Component({
  selector: 'app-service-unavailable',
  imports: [CrtButton, CrtErrorState],
  template: `
    <app-crt-error-state [level]="1" heading="Servicio temporalmente no disponible">
      <p>No pudimos comprobar tu sesión. Tus datos no se han perdido.</p>
      <p role="alert">{{ error() }}</p>
      <button appCrtButton type="button" [loading]="loading()" (click)="retry()">
        {{ loading() ? 'Comprobando…' : 'Reintentar' }}
      </button>
    </app-crt-error-state>
  `,
})
export class ServiceUnavailable {
  readonly area = input.required<Area>();
  readonly session = input.required<{ restore(): Promise<void> }>();

  private readonly api = inject(PublicApi);
  private readonly router = inject(Router);
  private readonly returnUrl = inject(ActivatedRoute).snapshot.queryParamMap.get('returnUrl');

  protected readonly loading = signal(false);
  protected readonly error = signal('');

  protected async retry(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      // Probe first: refresh attempts are rate limited by the backend.
      await firstValueFrom(this.api.ready());
      await this.session().restore();
      // The guard decides: target page, login, or back here.
      await this.router.navigateByUrl(safeReturnUrl(this.returnUrl, this.area()));
    } catch (error) {
      this.error.set(userMessage(error));
    } finally {
      this.loading.set(false);
    }
  }
}
