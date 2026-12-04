import {
  Component,
  provideExperimentalZonelessChangeDetection,
  ChangeDetectionStrategy,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { OnEnterDirective } from "./on-enter.directive";

@Component({
  imports: [OnEnterDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<input (enterPressed)="count = count + 1" />',
})
class HostComponent {
  public count = 0;
}

describe("OnEnterDirective", () => {
  // Known bug, not fixed here, with two causes: the selector '(enterPressed)' is read as an
  // element name, so the directive never attaches to the input, and it would use
  // @HostBinding('keydown') where @HostListener is needed. No template relies on it today.
  it("does nothing on Enter today", async () => {
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    fixture.nativeElement
      .querySelector("input")
      .dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));

    expect(fixture.componentInstance.count).toBe(0);
    expect(fixture.debugElement.children[0].injector.get(OnEnterDirective, null)).toBeNull();
  });

  it.failing.each(["Enter", "NumpadEnter"])("[known bug] emits when %s is pressed", async (key) => {
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    fixture.nativeElement
      .querySelector("input")
      .dispatchEvent(new KeyboardEvent("keydown", { key }));

    expect(fixture.componentInstance.count).toBe(1);
  });
});
