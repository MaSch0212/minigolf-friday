import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { JigButton } from '@awdlab/jig/button';
import { JigDialog } from '@awdlab/jig/dialog';

import { ConfirmService } from '../../../services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  imports: [JigButton, JigDialog],
  templateUrl: './confirm-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  protected readonly confirmService = inject(ConfirmService);

  public onOpenChange(isOpen: boolean) {
    if (!isOpen) {
      this.confirmService.respond(false);
    }
  }
}
