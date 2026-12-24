import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <h1>Acceso denegado</h1>
    <p>Tu cuenta no tiene permiso para ver esta sección.</p>
    <p><a routerLink="/admin">Volver al panel</a></p>
  `,
})
export class Forbidden {}
