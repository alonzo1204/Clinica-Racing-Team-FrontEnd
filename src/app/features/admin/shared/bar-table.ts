import { Component, computed, input } from '@angular/core';

export interface BarRow {
  label: string;
  value: number;
  /** Only when the server reports the previous period. */
  previous?: number;
}

/** A table first: the bar only repeats the number next to it. */
@Component({
  selector: 'app-bar-table',
  template: `
    <div class="scroll" role="region" tabindex="0" [attr.aria-label]="caption()">
      <table>
        <caption>
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            <th scope="col">{{ heading() }}</th>
            <th scope="col">Cantidad</th>
            @if (compares()) {
              <th scope="col">Periodo anterior</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.label) {
            <tr>
              <th scope="row">{{ row.label }}</th>
              <td>
                {{ row.value }}
                <span class="bar" aria-hidden="true" [style.width.%]="width(row.value)"></span>
              </td>
              @if (compares()) {
                <td>{{ row.previous }}</td>
              }
            </tr>
          } @empty {
            <tr>
              <td colspan="3">Sin datos en este periodo.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .scroll {
      overflow-x: auto;
      margin-bottom: var(--crt-space-4);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--crt-surface-raised);
    }
    caption {
      padding-block: var(--crt-space-2);
      text-align: left;
      font-weight: 600;
    }
    th,
    td {
      padding: var(--crt-space-2);
      border-bottom: var(--crt-border-width) solid var(--crt-border);
      text-align: left;
      overflow-wrap: anywhere;
    }
    /* Column headings break between words, never inside one. */
    thead th {
      overflow-wrap: normal;
    }
    .bar {
      display: block;
      height: var(--crt-space-2);
      background: var(--crt-accent);
    }
  `,
})
export class BarTable {
  readonly caption = input.required<string>();
  readonly heading = input('Concepto');
  readonly rows = input.required<readonly BarRow[]>();
  protected readonly compares = computed(() =>
    this.rows().some((row) => row.previous !== undefined),
  );
  private readonly max = computed(() => Math.max(1, ...this.rows().map((row) => row.value)));

  protected width(value: number): number {
    return Math.round((100 * value) / this.max());
  }
}
