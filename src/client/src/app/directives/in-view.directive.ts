import { Directive, ElementRef, OnDestroy, OnInit, inject, output } from '@angular/core';

/** Emits whenever the element comes into view, also when it is visible from the start. */
@Directive({
  selector: '[appInView]',
})
export class InViewDirective implements OnInit, OnDestroy {
  public readonly appInView = output<void>();

  private readonly _element = inject<ElementRef<Element>>(ElementRef).nativeElement;
  private _observer?: IntersectionObserver;

  public ngOnInit(): void {
    this._observer = new IntersectionObserver(entries => {
      if (entries.some(x => x.isIntersecting)) this.appInView.emit();
    });
    this._observer.observe(this._element);
  }

  public ngOnDestroy(): void {
    this._observer?.disconnect();
  }
}
