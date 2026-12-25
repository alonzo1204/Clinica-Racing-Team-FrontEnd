import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CustomerSession } from '@core/auth/customer-session';
import { CrtBadge } from '@shared/ui/badge';

/** The contract lets the customer read the profile, not edit names or documents. */
@Component({
  selector: 'app-account-home',
  imports: [RouterLink, CrtBadge],
  template: `
    <h1>Mi cuenta</h1>
    @if (session.profile(); as profile) {
      <p>Hola, {{ profile.firstName }} {{ profile.lastName }}.</p>
      <dl>
        <dt>Correo</dt>
        <dd>
          {{ profile.email }}
          <app-crt-badge [tone]="profile.emailVerifiedAt ? 'success' : 'neutral'">
            {{ profile.emailVerifiedAt ? 'Verificado' : 'Pendiente de verificar' }}
          </app-crt-badge>
        </dd>
        <dt>Teléfono</dt>
        <dd>
          {{ profile.phone || 'Sin registrar' }}
          @if (profile.phone) {
            <app-crt-badge [tone]="profile.phoneVerifiedAt ? 'success' : 'neutral'">
              {{ profile.phoneVerifiedAt ? 'Verificado' : 'Pendiente de verificar' }}
            </app-crt-badge>
          }
        </dd>
        <dt>País</dt>
        <dd>{{ profile.country }}</dd>
        @if (profile.documentType) {
          <dt>Documento</dt>
          <dd>{{ profile.documentType }} {{ profile.documentNumber }}</dd>
        }
      </dl>
      <nav aria-label="Accesos">
        <ul>
          <li><a routerLink="/account/compras">Mis compras</a></li>
          <li><a routerLink="/account/tickets">Mis boletos</a></li>
          <li><a routerLink="/account/reclamar">Agregar una compra hecha sin cuenta</a></li>
          <li><a routerLink="/sorteos">Sorteos</a></li>
          <li><a routerLink="/contacto">Soporte</a></li>
        </ul>
      </nav>
      <p><a routerLink="/account/verificacion">Verificar o cambiar correo y teléfono</a></p>
      <p><a routerLink="/account/seguridad">Contraseña y sesiones</a></p>
      <p>Para corregir tu nombre o documento, comunícate con el taller.</p>
    }
  `,
  styles: `
    dt {
      font-weight: 600;
    }
    dd {
      margin: 0 0 var(--crt-space-3);
      overflow-wrap: anywhere;
    }
  `,
})
export class AccountHome {
  protected readonly session = inject(CustomerSession);
}
