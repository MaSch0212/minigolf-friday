import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { TranslateService } from '../../../services/translate.service';

@Component({
  selector: 'app-footer',
  imports: [],
  templateUrl: './footer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FooterComponent {
  protected translations = inject(TranslateService).translations;
}
