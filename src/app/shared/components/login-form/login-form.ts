import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, FormGroupDirective, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { ActivatedRoute, Router } from '@angular/router';
import { Credentials } from '@core/auth/auth-api';
import { Area, safeReturnUrl } from '@core/auth/return-url';
import { toApiError, userMessage } from '@core/http/api-error';
import { CrtAlert } from '@shared/ui/alert';
import { RacingProgress } from '@shared/ui/racing-progress';
import { CrtSectionHeading } from '@shared/ui/section-heading';

@Component({
  selector: 'app-login-form',
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    CrtAlert,
    CrtSectionHeading,
    RacingProgress,
  ],
  templateUrl: './login-form.html',
  styleUrl: './login-form.scss',
})
export class LoginForm {
  readonly heading = input.required<string>();
  readonly area = input.required<Area>();
  readonly session = input.required<{ login(credentials: Credentials): Promise<void> }>();

  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** Followed live: the reason can change while this page is already open. */
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });
  private readonly emailInput = viewChild.required<ElementRef<HTMLInputElement>>('email');
  private readonly passwordInput = viewChild.required<ElementRef<HTMLInputElement>>('password');
  private readonly formView = viewChild.required(FormGroupDirective);
  private readonly alert = viewChild.required<ElementRef<HTMLElement>>('alert');

  protected readonly expired = computed(() => this.query().get('reason') === 'expired');
  protected readonly updated = computed(() => this.query().get('reason') === 'updated');
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly showPassword = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', [Validators.required, Validators.maxLength(128)]],
  });

  constructor() {
    afterNextRender(() => this.emailInput().nativeElement.focus());
  }

  protected async submit(): Promise<void> {
    if (this.loading()) return;
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const target = this.form.controls.email.invalid ? this.emailInput() : this.passwordInput();
      target.nativeElement.focus();
      return;
    }

    this.loading.set(true);
    this.error.set('');
    try {
      await this.session().login(this.form.getRawValue());
      const target = safeReturnUrl(this.query().get('returnUrl'), this.area());
      await this.router.navigateByUrl(target, { replaceUrl: true });
    } catch (error) {
      this.error.set(
        toApiError(error).kind === 'authentication'
          ? 'Correo o contraseña incorrectos.'
          : userMessage(error),
      );
      // resetForm also clears the submitted flag, so the emptied field shows no extra error.
      this.formView().resetForm({ email: this.form.controls.email.value, password: '' });
      this.alert().nativeElement.focus();
    } finally {
      this.loading.set(false);
    }
  }
}
