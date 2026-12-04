import {
  Component,
  Directive,
  provideExperimentalZonelessChangeDetection,
  ChangeDetectionStrategy,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { ControlValueAccessor, FormsModule, NG_VALUE_ACCESSOR } from "@angular/forms";
import { Subject } from "rxjs";

import { ResetNgModelDirective } from "./reset-ng-model.directive";

const written: unknown[] = [];

@Directive({
  selector: "[appFakeControl]",
  standalone: true,
  providers: [{ provide: NG_VALUE_ACCESSOR, multi: true, useExisting: FakeControlDirective }],
})
class FakeControlDirective implements ControlValueAccessor {
  public writeValue(value: unknown) {
    written.push(value);
  }
  public registerOnChange() {}
  public registerOnTouched() {}
}

@Component({
  imports: [FakeControlDirective, FormsModule, ResetNgModelDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<div appFakeControl [ngModel]="value" [resetNgModel]="reset"></div>',
})
class HostComponent {
  public value = "saved";
  public readonly reset = new Subject<void>();
}

describe("ResetNgModelDirective", () => {
  it("writes the model value again when the observable emits", async () => {
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    TestBed.flushEffects();
    written.length = 0;

    fixture.componentInstance.reset.next();

    expect(written).toEqual(["saved"]);
  });
});
