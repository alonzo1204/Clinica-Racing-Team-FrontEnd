import { Component, inject, input, OnInit, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { CustomerPurchasesApi, TicketSheet } from '@api/customer-purchases.api';
import { SoundService } from '@core/experience/sound';
import { userMessage } from '@core/http/api-error';
import { CrtButton } from '@shared/ui/button';
import { CrtTicket } from '@shared/ui/digital-ticket';

/** Tickets of one confirmed purchase, loaded page by page and only when asked for. */
@Component({
  selector: 'app-ticket-list',
  imports: [CrtButton, CrtTicket],
  template: `
    @if (sheet(); as data) {
      @if (data.tickets.length) {
        <ul class="ticket-grid">
          @for (ticket of data.tickets; track ticket.id) {
            <li>
              <app-crt-ticket
                [code]="ticket.code"
                [raffle]="data.raffle"
                [confirmedOn]="data.confirmedOn"
                [reference]="reference()"
              />
            </li>
          }
        </ul>
      } @else {
        <p role="status">El sistema todavía no emitió boletos para esta compra.</p>
      }
      @if (data.legacyPending) {
        <p>Quedan {{ data.legacyPending }} boletos por asignar.</p>
      }
    }
    <p class="error" role="alert">{{ error() }}</p>
    @if (!sheet() || sheet()!.hasNext) {
      <button
        appCrtButton
        variant="secondary"
        type="button"
        [loading]="busy()"
        (click)="load(true)"
      >
        {{ sheet() ? 'Cargar más boletos' : 'Ver boletos' }}
      </button>
    }
  `,
  styleUrl: './garage.scss',
})
export class TicketList implements OnInit {
  readonly purchaseId = input.required<string>();
  readonly reference = input.required<string>();
  /** Loads by itself, without sound: sound follows only an explicit press. */
  readonly eager = input(false);

  private readonly api = inject(CustomerPurchasesApi);
  private readonly sound = inject(SoundService);
  private page = 0;

  protected readonly sheet = signal<TicketSheet | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  ngOnInit(): void {
    if (this.eager()) void this.load(false);
  }

  protected async load(pressed: boolean): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      const next = await firstValueFrom(this.api.tickets(this.purchaseId(), this.page + 1));
      this.page++;
      const earlier = this.sheet()?.tickets ?? [];
      this.sheet.set({ ...next, tickets: [...earlier, ...next.tickets] });
      if (pressed && this.page === 1 && next.tickets.length) {
        void this.sound.play('TICKET_REVEAL');
      }
    } catch (error) {
      this.error.set(userMessage(error));
    } finally {
      this.busy.set(false);
    }
  }
}
