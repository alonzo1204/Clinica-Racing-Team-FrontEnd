import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { CheckoutApi } from '@api/checkout.api';
import { CustomerPurchasesApi } from '@api/customer-purchases.api';
import { CrtButton } from '@shared/ui/button';
import { accountMessage, cleanProof, proofValidator } from '../shared/account-forms';

const UUID = /^\s*[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*$/i;

/**
 * Adds a guest purchase to the account. Two proofs, both decided by the backend: the first shows
 * control of the purchase contact and reveals its id, the second that the account owns it.
 */
@Component({
  selector: 'app-claim-purchase',
  imports: [ReactiveFormsModule, RouterLink, CrtButton],
  template: `
    <h1>Agregar una compra sin cuenta</h1>
    <p class="hint">
      Solo funciona si la compra se hizo con el mismo correo de tu cuenta. Te pediremos dos códigos.
    </p>
    <p class="error" role="alert">{{ error() }}</p>

    @switch (step()) {
      @case ('code') {
        <form [formGroup]="start" (ngSubmit)="request()" novalidate>
          <div class="field">
            <label for="code">Código de compra</label>
            <input id="code" type="text" formControlName="code" autocomplete="off" />
          </div>
          <button appCrtButton type="submit" [loading]="busy()">Enviar primer código</button>
        </form>
      }
      @case ('access') {
        <p role="status">Si la compra existe, enviamos un código al correo que se registró.</p>
        <form [formGroup]="second" (ngSubmit)="access()" novalidate>
          <div class="field">
            <label for="first">Primer código</label>
            <input id="first" type="text" formControlName="proof" />
          </div>
          <button appCrtButton type="submit" [loading]="busy()">Continuar</button>
        </form>
      }
      @case ('claim') {
        <p role="status">
          Si el correo de la compra es el de tu cuenta, te enviamos un segundo código.
        </p>
        <form [formGroup]="second" (ngSubmit)="confirm()" novalidate>
          <div class="field">
            <label for="second">Segundo código</label>
            <input id="second" type="text" formControlName="proof" />
          </div>
          <button appCrtButton type="submit" [loading]="busy()">Agregar a mi cuenta</button>
        </form>
      }
      @default {
        <p role="status">La compra quedó en tu cuenta.</p>
        <p><a [routerLink]="['/account/compras', purchaseId()]">Ver la compra</a></p>
      }
    }
    @if (step() === 'access' || step() === 'claim') {
      <button appCrtButton variant="ghost" type="button" (click)="restart()">
        Empezar de nuevo
      </button>
    }
  `,
  styleUrl: '../shared/account-forms.scss',
})
export class ClaimPurchase {
  private readonly checkout = inject(CheckoutApi);
  private readonly purchases = inject(CustomerPurchasesApi);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly step = signal<'code' | 'access' | 'claim' | 'done'>('code');
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  /** In memory only: the access grant itself is not kept at all. */
  protected readonly purchaseId = signal('');
  protected readonly start = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(UUID)]],
  });
  protected readonly second = this.fb.group({ proof: ['', proofValidator] });
  private readonly proof = this.second.controls.proof;

  private code(): string {
    return this.start.getRawValue().code.trim().toLowerCase();
  }

  protected async request(): Promise<void> {
    if (this.start.invalid) {
      this.error.set('Escribe el código de compra completo.');
      return;
    }
    await this.run(async () => {
      await firstValueFrom(this.checkout.requestAccess(this.code(), 'EMAIL_OTP'));
      this.step.set('access');
    });
  }

  protected async access(): Promise<void> {
    if (this.proof.invalid) return this.badProof();
    await this.run(async () => {
      const grant = await firstValueFrom(
        this.checkout.exchange(this.code(), 'EMAIL_OTP', cleanProof(this.proof.value)),
      );
      await firstValueFrom(this.purchases.requestClaim(grant.purchaseId));
      this.purchaseId.set(grant.purchaseId);
      this.proof.reset('');
      this.step.set('claim');
    });
  }

  protected async confirm(): Promise<void> {
    if (this.proof.invalid) return this.badProof();
    await this.run(async () => {
      await firstValueFrom(
        this.purchases.confirmClaim(this.purchaseId(), cleanProof(this.proof.value)),
      );
      this.proof.reset('');
      this.step.set('done');
    });
  }

  protected restart(): void {
    this.step.set('code');
    this.proof.reset('');
    this.error.set('');
  }

  private badProof(): void {
    this.error.set('Escribe el código completo tal como llegó.');
  }

  private async run(task: () => Promise<void>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set('');
    try {
      await task();
    } catch (error) {
      this.error.set(accountMessage(error, 'El código no es válido o ya venció.'));
    } finally {
      this.busy.set(false);
    }
  }
}
