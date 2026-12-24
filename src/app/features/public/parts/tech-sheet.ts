import { Component, input } from '@angular/core';
import { SpecGroup } from '@api/motorcycle.models';
import { Reveal } from '@shared/ui/reveal';

/** Published specifications grouped by system. Empty groups never reach it. */
@Component({
  selector: 'app-tech-sheet',
  imports: [Reveal],
  template: `
    @for (group of groups(); track group.name) {
      <section appReveal>
        <h3>{{ group.name }}</h3>
        <dl>
          @for (item of group.items; track $index) {
            <div>
              <dt>{{ item.name }}</dt>
              <dd>{{ item.value }}</dd>
            </div>
          }
        </dl>
      </section>
    }
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 18rem), 1fr));
      gap: var(--crt-space-4);
    }
    section {
      padding: var(--crt-space-4);
      border-top: var(--crt-accent-width) solid var(--crt-accent);
      background: var(--crt-surface-raised);
    }
    h3 {
      margin: 0 0 var(--crt-space-3);
      font-size: var(--crt-text-lg);
    }
    dl {
      margin: 0;
    }
    dl > div {
      display: flex;
      justify-content: space-between;
      gap: var(--crt-space-3);
      padding-block: var(--crt-space-2);
      border-bottom: var(--crt-border-width) solid var(--crt-border);
    }
    dt {
      color: var(--crt-text-muted);
    }
    dd {
      margin: 0;
      text-align: right;
      font-weight: 600;
      overflow-wrap: anywhere;
    }
  `,
})
export class TechSheet {
  readonly groups = input.required<readonly SpecGroup[]>();
}
