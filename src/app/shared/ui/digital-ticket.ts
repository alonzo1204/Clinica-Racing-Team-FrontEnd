import { Component, input } from '@angular/core';

/** A visual copy of a ticket the server issued. It is not an official or fiscal document. */
@Component({
  selector: 'app-crt-ticket',
  template: `
    <p class="brand">Clínica Racing Team</p>
    <p class="number"><span class="crt-sr-only">Boleto </span>{{ code() }}</p>
    <p class="raffle">{{ raffle() }}</p>
    @if (confirmedOn()) {
      <p class="detail">Confirmado el {{ confirmedOn() }}</p>
    }
    <p class="detail">Compra {{ reference() }}</p>
    <p class="detail">Copia visual. Vale lo que registra el sistema.</p>
  `,
  styles: `
    :host {
      display: block;
      padding: var(--crt-space-4);
      border: var(--crt-border-width) solid var(--crt-border-strong);
      border-inline-start: var(--crt-space-2) solid var(--crt-accent, var(--crt-border-strong));
      border-radius: var(--crt-radius-md);
      background: var(--crt-surface-raised);
      color: var(--crt-text);
      break-inside: avoid;
    }
    p {
      margin: 0;
      overflow-wrap: anywhere;
    }
    .brand {
      font-size: var(--crt-text-sm);
      font-weight: 700;
      text-transform: uppercase;
    }
    .number {
      font-size: var(--crt-text-xl, 2rem);
      font-weight: 800;
      font-variant-numeric: tabular-nums;
    }
    .detail {
      color: var(--crt-text-muted);
      font-size: var(--crt-text-sm);
    }
    @media (prefers-reduced-motion: no-preference) {
      :host-context(:root:not([data-motion='none'], [data-motion='light'])) {
        animation: ticket-in 360ms ease-out backwards;
      }
    }
    @keyframes ticket-in {
      from {
        opacity: 0;
        transform: translateY(12px);
      }
    }
  `,
})
export class CrtTicket {
  readonly code = input.required<string>();
  readonly raffle = input.required<string>();
  readonly confirmedOn = input<string | null>(null);
  readonly reference = input.required<string>();
}
