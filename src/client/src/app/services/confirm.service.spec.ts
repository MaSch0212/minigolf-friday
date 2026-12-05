import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideJigControls } from '@awdlab/jig/api/ng';

import { ConfirmService } from './confirm.service';
import { ConfirmDialogComponent } from '../components/app/confirm-dialog/confirm-dialog.component';
import { appTheme } from '../theme';

describe('ConfirmService', () => {
  let fixture: ComponentFixture<ConfirmDialogComponent>;
  let service: ConfirmService;

  const options = { header: 'Delete', message: 'Sure?', acceptLabel: 'Yes', rejectLabel: 'No' };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        provideJigControls({ theme: { preset: appTheme }, disableAnimations: true }),
      ],
    });
    fixture = TestBed.createComponent(ConfirmDialogComponent);
    service = TestBed.inject(ConfirmService);
  });

  async function ask() {
    const result = service.confirm(options);
    fixture.detectChanges();
    await fixture.whenStable();
    return { result };
  }

  function click(testId: string) {
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>(`[data-testid="${testId}"]`)!
      .click();
  }

  it('resolves true on accept and false on cancel or close', async () => {
    const accepted = await ask();
    click('confirm-accept');
    await expect(accepted.result).resolves.toBe(true);

    const cancelled = await ask();
    click('confirm-reject');
    await expect(cancelled.result).resolves.toBe(false);

    const closed = await ask();
    fixture.componentInstance.onOpenChange(false);
    await expect(closed.result).resolves.toBe(false);
  });
});
