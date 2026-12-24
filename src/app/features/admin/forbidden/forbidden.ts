import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CrtErrorState } from '@shared/ui/error-state';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink, CrtErrorState],
  template: `
    <app-crt-error-state [level]="1" heading="Acceso denegado">
      <p>Tu cuenta no tiene permiso para ver esta sección.</p>
      <p><a routerLink="/admin">Volver al panel</a></p>
    </app-crt-error-state>
  `,
})
export class Forbidden {}
