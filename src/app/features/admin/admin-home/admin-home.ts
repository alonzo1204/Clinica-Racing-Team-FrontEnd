import { Component, inject } from '@angular/core';
import { AdminSession } from '@core/auth/admin-session';

@Component({
  selector: 'app-admin-home',
  template: `
    <h1>Administración</h1>
    @if (session.profile(); as profile) {
      <p>Sesión iniciada. Los módulos del panel aún no están disponibles.</p>
      <dl>
        <dt>Correo verificado</dt>
        <dd>{{ profile.emailVerified ? 'Sí' : 'No' }}</dd>
        <dt>Teléfono verificado</dt>
        <dd>{{ profile.phoneVerified ? 'Sí' : 'No' }}</dd>
      </dl>
      <h2>Permisos efectivos</h2>
      <ul>
        @for (permission of profile.permissions; track permission) {
          <li>{{ permission }}</li>
        } @empty {
          <li>Sin permisos asignados.</li>
        }
      </ul>
    }
  `,
})
export class AdminHome {
  protected readonly session = inject(AdminSession);
}
