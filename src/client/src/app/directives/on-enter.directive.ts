import { Directive, EventEmitter, HostListener, Output } from '@angular/core';

@Directive({
  selector: '[enterPressed]',
  standalone: true,
})
export class OnEnterDirective {
  @Output()
  public enterPressed = new EventEmitter<void>();

  @HostListener('keydown', ['$event'])
  public onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === 'NumpadEnter') {
      this.enterPressed.emit();
    }
  }
}
