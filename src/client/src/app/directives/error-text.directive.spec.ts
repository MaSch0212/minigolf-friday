import {
  Component,
  provideExperimentalZonelessChangeDetection,
  signal,
  ChangeDetectionStrategy,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";

import { ErrorTextDirective } from "./error-text.directive";
import { TranslateService } from "../services/translate.service";

@Component({
  imports: [ErrorTextDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<small [formControlErrors]="errors()"></small>',
})
class HostComponent {
  public readonly errors = signal<Record<string, unknown> | null>(null);
}

describe("ErrorTextDirective", () => {
  it("shows the translation of the first error", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideExperimentalZonelessChangeDetection(),
        { provide: TranslateService, useValue: { translate: (key: string) => `t:${key}` } },
      ],
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();

    fixture.componentInstance.errors.set({ required: true });
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toBe("t:validation_required");
  });
});
