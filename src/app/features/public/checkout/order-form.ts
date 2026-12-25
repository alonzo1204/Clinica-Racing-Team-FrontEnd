import { Component, computed, inject, input, OnInit, output, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { map, startWith } from 'rxjs';
import { GuestProfile } from '@api/checkout.api';
import { PurchasePolicy } from '@api/checkout.models';
import { CustomerProfile } from '@api/customer-auth.api';
import { Raffle, RaffleTerms } from '@api/raffle.models';
import { CrtButton } from '@shared/ui/button';
import { estimate } from './estimate';

export interface OrderDraft {
  units: number;
  guest?: GuestProfile;
}

const DOCUMENTS = { DNI: /^\d{8}$/, CE: /^[A-Z0-9]{9,12}$/, PASSPORT: /^[A-Z0-9]{6,20}$/ };
const NAME = /^[\p{L}\p{M} .'-]+$/u;

/** Quantity, participant (guests only) and acceptance of the published terms. */
@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, RouterLink, CrtButton],
  templateUrl: './order-form.html',
  styleUrl: './checkout.scss',
})
export class OrderForm implements OnInit {
  readonly raffle = input.required<Raffle>();
  readonly policy = input.required<PurchasePolicy>();
  readonly terms = input.required<RaffleTerms>();
  /** `null` for guests. */
  readonly member = input<CustomerProfile | null>(null);
  readonly unitPrice = input.required<string>();
  readonly currency = input.required<string>();
  readonly busy = input(false);
  readonly submitted = output<OrderDraft>();

  private readonly fb = inject(FormBuilder).nonNullable;
  protected readonly problem = signal('');

  protected readonly form = this.fb.group({
    units: [1, Validators.required],
    accepted: [false, Validators.requiredTrue],
  });
  protected readonly guest = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(90), Validators.pattern(NAME)]],
    lastName: ['', [Validators.required, Validators.maxLength(90), Validators.pattern(NAME)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    country: ['PE', [Validators.required, Validators.pattern(/^[A-Za-z]{2}$/)]],
    phone: ['', Validators.pattern(/^\+[1-9]\d{6,14}$/)],
    documentType: this.fb.control<'' | keyof typeof DOCUMENTS>(''),
    documentNumber: [''],
  });

  protected readonly returnUrl = computed(() => `/sorteos/${this.raffle().slug}/comprar`);

  private readonly units = toSignal(
    this.form.controls.units.valueChanges.pipe(
      startWith(null),
      map(() => Number(this.form.controls.units.value)),
    ),
    { initialValue: 1 },
  );
  protected readonly total = computed(() =>
    estimate(this.unitPrice(), this.units(), this.currency()),
  );
  /** What the raffle requires and the account lacks. */
  protected readonly missing = computed(() => {
    const member = this.member();
    if (!member) return null;
    if (this.policy().requirePhone && !member.phone) return 'phone';
    return this.policy().requireDocument && !member.documentNumber ? 'document' : null;
  });

  ngOnInit(): void {
    const { minUnits, maxUnits } = this.policy();
    this.form.controls.units.addValidators([Validators.min(minUnits), Validators.max(maxUnits)]);
    this.form.controls.units.setValue(minUnits);
  }

  protected submit(): void {
    this.problem.set('');
    const guest = this.member() ? undefined : this.profile();
    const units = Number(this.form.controls.units.value);
    if (this.form.invalid || !Number.isInteger(units) || guest === null) {
      this.form.markAllAsTouched();
      this.guest.markAllAsTouched();
      this.problem.update((message) => message || 'Revisa los campos marcados.');
      return;
    }
    this.submitted.emit({ units, ...(guest && { guest }) });
  }

  private profile(): GuestProfile | null {
    if (this.guest.invalid) return null;
    const v = this.guest.getRawValue();
    const country = v.country.toUpperCase();
    const number = v.documentNumber.trim().toUpperCase();
    const type = v.documentType;
    const badDocument = type
      ? !DOCUMENTS[type].test(number) || (type !== 'PASSPORT' && country !== 'PE')
      : !!number;
    if (badDocument) return this.reject('Revisa el tipo y número de documento.');
    if (this.policy().requireDocument && !type) {
      return this.reject('Este sorteo requiere tu documento.');
    }
    if (this.policy().requirePhone && !v.phone) {
      return this.reject('Este sorteo requiere tu teléfono.');
    }
    return {
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      email: v.email.trim(),
      country,
      ...(v.phone && { phone: v.phone }),
      ...(type && { documentType: type, documentNumber: number }),
    };
  }

  private reject(message: string): null {
    this.problem.set(message);
    return null;
  }
}
