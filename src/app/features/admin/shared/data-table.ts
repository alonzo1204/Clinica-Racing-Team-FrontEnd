import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AdminRecord } from '@api/admin/admin.models';
import { Column } from './resource';
import { AdminStatusBadge } from './status-badge';

/** The first column links to the record. Scrolls sideways on narrow screens. */
@Component({
  selector: 'app-admin-data-table',
  imports: [RouterLink, AdminStatusBadge],
  template: `
    <div class="scroll" role="region" tabindex="0" [attr.aria-label]="caption()">
      <table>
        <caption class="crt-sr-only">
          {{
            caption()
          }}
        </caption>
        <thead>
          <tr>
            @for (column of columns(); track column.label) {
              <th scope="col">{{ column.label }}</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track row.id) {
            <tr>
              @for (column of columns(); track column.label; let first = $first) {
                <td>
                  @if (first) {
                    <a [routerLink]="[base(), row.id]">{{ column.value(row) || '(sin nombre)' }}</a>
                  } @else if (column.status) {
                    <app-admin-status [status]="column.value(row)" />
                  } @else {
                    {{ column.value(row) }}
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .scroll {
      overflow-x: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--crt-surface-raised);
    }
    th,
    td {
      padding: var(--crt-space-2) var(--crt-space-3);
      border-bottom: var(--crt-border-width) solid var(--crt-border);
      text-align: left;
    }
    a {
      display: inline-block;
      min-height: var(--crt-target-size);
      font-weight: 600;
      line-height: var(--crt-target-size);
    }
  `,
})
export class AdminDataTable {
  readonly columns = input.required<readonly Column[]>();
  readonly rows = input.required<readonly AdminRecord[]>();
  readonly base = input.required<string>();
  readonly caption = input.required<string>();
}
