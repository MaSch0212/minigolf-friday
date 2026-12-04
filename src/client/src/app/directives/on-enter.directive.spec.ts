import { Component, provideExperimentalZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { OnEnterDirective } from './on-enter.directive';

@Component({
  standalone: true,
  imports: [OnEnterDirective],
  template: '<input (enterPressed)="count = count + 1" />',
})
class HostComponent {
  public count = 0;
}

describe('OnEnterDirective', () => {
  // Known bug, not fixed here: the directive uses @HostBinding('keydown') instead of
  // @HostListener, so it never emits. No template listens to (enterPressed) today.
  it.failing.each(['Enter', 'NumpadEnter'])('emits when %s is pressed', async key => {
    TestBed.configureTestingModule({ providers: [provideExperimentalZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    fixture.nativeElement
      .querySelector('input')
      .dispatchEvent(new KeyboardEvent('keydown', { key }));

    expect(fixture.componentInstance.count).toBe(1);
  });
});
