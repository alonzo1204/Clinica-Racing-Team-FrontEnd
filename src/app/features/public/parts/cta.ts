import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Link } from '@api/content.models';

@Component({
  selector: 'app-cta',
  imports: [RouterLink],
  template: `
    @let target = link();
    @if (target.internal) {
      <a [class]="classes()" [routerLink]="path()" [fragment]="fragment()">{{ target.label }}</a>
    } @else {
      <a [class]="classes()" [href]="target.url" target="_blank" rel="noopener noreferrer"
        >{{ target.label }}<span class="crt-sr-only"> (se abre en otra pestaña)</span></a
      >
    }
  `,
})
export class Cta {
  readonly link = input.required<Link>();
  readonly secondary = input(false);
  protected readonly classes = computed(() => `cta${this.secondary() ? ' cta--secondary' : ''}`);
  protected readonly path = computed(() => this.link().url.split('#')[0] || '/');
  protected readonly fragment = computed(() => this.link().url.split('#')[1]);
}
