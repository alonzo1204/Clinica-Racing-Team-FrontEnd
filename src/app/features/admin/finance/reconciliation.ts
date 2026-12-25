import { Component, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { AdminFinanceApi } from '@api/admin/admin-finance.api';
import { AdminSession } from '@core/auth/admin-session';
import { CrtLoadState } from '@shared/ui/load-state';
import { CrtPagination } from '@shared/ui/pagination';
import { money } from '@shared/util/format';
import { shortDate } from '../shared/common-fields';
import { AdminPageHeader } from '../shared/page-header';
import { EXTRACTION, OUTCOMES } from './labels';

/** Read only: the server reconciles. OCR text is a candidate, never proof of payment. */
@Component({
  selector: 'app-finance-reconciliation',
  imports: [RouterLink, CrtLoadState, CrtPagination, AdminPageHeader],
  templateUrl: './reconciliation.html',
  styleUrl: '../shared/panel.scss',
})
export class FinanceReconciliation {
  private readonly api = inject(AdminFinanceApi);
  protected readonly session = inject(AdminSession);
  protected readonly outcomes = Object.entries(OUTCOMES);
  protected readonly labels = OUTCOMES;
  protected readonly extraction = EXTRACTION;
  protected readonly money = money;
  protected readonly date = shortDate;

  protected readonly page = signal(1);
  protected readonly status = signal('');
  protected readonly results = rxResource({
    params: () =>
      this.session.has('finance.read') ? { page: this.page(), status: this.status() } : undefined,
    stream: ({ params }) => this.api.reconciliations(params.page, params.status),
  });
  protected readonly readingPage = signal(1);
  protected readonly readings = rxResource({
    params: () => (this.session.has('payment.evidence.read') ? this.readingPage() : undefined),
    stream: ({ params }) => this.api.extractions(params, ''),
  });

  protected choose(status: string): void {
    this.status.set(status);
    this.page.set(1);
  }
}
