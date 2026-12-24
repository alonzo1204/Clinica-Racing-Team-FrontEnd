import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <h1>Página no encontrada</h1>
    <p><a routerLink="/">Volver al inicio</a></p>
  `,
})
export class NotFound {}
