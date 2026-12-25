import { Component } from '@angular/core';
import credits from '../../../../public/assets/photos/credits.json';
import { usePageSeo } from './page';

/** Attribution required by the licences of the editorial photographs. */
@Component({
  selector: 'app-credits',
  template: `
    <h1>Créditos de fotografías</h1>
    <p class="prose">
      Las fotografías decorativas del sitio son de sus autores y se usan bajo las licencias
      indicadas; fueron redimensionadas y recortadas. Las versiones modificadas de fotografías CC
      BY-SA se comparten bajo la misma licencia. No representan productos en venta.
    </p>
    <ul>
      @for (item of credits; track item.file) {
        <li>
          <a [href]="item.source" target="_blank" rel="noopener noreferrer">{{ item.title }}</a>
          · {{ item.author }} · {{ item.license }}
        </li>
      }
    </ul>
  `,
  styles: `
    li {
      margin-bottom: var(--crt-space-2);
      overflow-wrap: anywhere;
    }
  `,
})
export class Credits {
  protected readonly credits = credits;

  constructor() {
    usePageSeo(() => ({
      path: '/creditos',
      title: 'Créditos de fotografías',
      description: 'Autores y licencias de las fotografías del sitio.',
    }));
  }
}
