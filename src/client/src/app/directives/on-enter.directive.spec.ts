import { Component, provideZonelessChangeDetection, ChangeDetectionStrategy } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { OnEnterDirective } from './on-enter.directive';

@Component({
  imports: [OnEnterDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: '<input (enterPressed)="count = count + 1" />',
})
class HostComponent {
  public count = 0;
}

describe('OnEnterDirective', () => {
  it.each(['Enter', 'NumpadEnter'])('emits when %s is pressed', async key => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.autoDetectChanges();
    await fixture.whenStable();

    fixture.nativeElement
      .querySelector('input')
      .dispatchEvent(new KeyboardEvent('keydown', { key }));

    expect(fixture.componentInstance.count).toBe(1);
  });
});
