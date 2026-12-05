import { Directive, effect, inject, input, OnDestroy } from '@angular/core';
import { NgControl } from '@angular/forms';
import { Observable, Subscription } from 'rxjs';

@Directive({
  selector: '[resetNgModel]',
  standalone: true,
})
export class ResetNgModelDirective implements OnDestroy {
  private readonly _ngControl = inject(NgControl, { self: true });
  private _subscription?: Subscription;

  public readonly resetNgModel = input.required<Observable<unknown>>();
  public readonly ngModel = input<unknown>();

  constructor() {
    effect(() => {
      this._subscription = this.resetNgModel().subscribe(() => {
        // jig controls have no value accessor; writing through the form control reaches both.
        this._ngControl.control?.setValue(this.ngModel(), { emitViewToModelChange: false });
      });
    });
  }

  public ngOnDestroy(): void {
    this._subscription?.unsubscribe();
  }
}
