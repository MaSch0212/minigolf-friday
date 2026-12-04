import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { JigButton } from '@awdlab/jig/button';
import { JigInput } from '@awdlab/jig/input';
import { JigInputField } from '@awdlab/jig/input-field';
import { JigSpinner } from '@awdlab/jig/spinner';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { distinctUntilChanged, map, startWith } from 'rxjs';

import { ErrorTextDirective } from '../../directives/error-text.directive';
import { OnEnterDirective } from '../../directives/on-enter.directive';
import { AuthService, SignInResult } from '../../services/auth.service';
import { Logger } from '../../services/logger.service';
import { TranslateService } from '../../services/translate.service';

@Component({
  selector: 'app-login',
  imports: [
    ErrorTextDirective,
    OnEnterDirective,
    ReactiveFormsModule,
    JigButton,
    JigInput,
    JigInputField,
    JigSpinner,
  ],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoginComponent {
  private readonly _authService = inject(AuthService);
  private readonly _router = inject(Router);
  private readonly _activatedRoute = inject(ActivatedRoute);
  private readonly _formBuilder = inject(FormBuilder);

  private readonly _returnUrl = toSignal(
    this._activatedRoute.queryParams.pipe(
      map(params => params['returnUrl'] ?? '/'),
      startWith('/')
    )
  );

  protected readonly translations = inject(TranslateService).translations;
  protected readonly isAuthInitialized = computed(() => this._authService.token() !== undefined);
  protected readonly isLoggingIn = signal(false);
  protected readonly loginResult = signal<SignInResult | null>(null);

  protected readonly loginForm = this._formBuilder.group({
    loginToken: this._formBuilder.control<string>('', {
      nonNullable: true,
      updateOn: 'change',
      validators: [Validators.required],
    }),
  });

  constructor() {
    this.loginForm.valueChanges
      .pipe(
        takeUntilDestroyed(),
        distinctUntilChanged((a, b) => a.loginToken === b.loginToken)
      )
      .subscribe(() => this.loginResult.set(null));

    effect(
      () => {
        if (this.isLoggingIn()) {
          this.loginForm.disable();
        } else {
          this.loginForm.enable();
        }
      },
      { allowSignalWrites: true }
    );

    effect(
      () => {
        if (this._authService.isAuthorized()) {
          this._router.navigate([this._returnUrl()]);
        }
      },
      { allowSignalWrites: true }
    );
  }

  protected async login(): Promise<void> {
    this.loginForm.updateValueAndValidity();
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoggingIn.set(true);
    this.loginResult.set(null);
    try {
      const loginToken = this.loginForm.value.loginToken ?? '';
      const result = await this._authService.signIn(loginToken);
      this.loginResult.set(result);
    } catch (error) {
      Logger.logError('LoginComponent', 'Failed to sign in', error);
      this.loginResult.set('error');
    } finally {
      this.isLoggingIn.set(false);
    }
  }
}
