import { Component } from '@angular/core';
import { CrtSectionHeading } from '@shared/ui/section-heading';

@Component({
  selector: 'app-home',
  imports: [CrtSectionHeading],
  template: `
    <app-crt-section-heading [level]="1" heading="Clínica Racing Team">
      <p>Sitio en construcción.</p>
    </app-crt-section-heading>
  `,
})
export class Home {}
