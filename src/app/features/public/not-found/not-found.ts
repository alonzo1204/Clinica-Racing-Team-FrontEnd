import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CrtErrorState } from '@shared/ui/error-state';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, CrtErrorState],
  template: `
    <app-crt-error-state [level]="1" heading="Página no encontrada">
      <p><a routerLink="/">Volver al inicio</a></p>
    </app-crt-error-state>
  `,
})
export class NotFound {}
