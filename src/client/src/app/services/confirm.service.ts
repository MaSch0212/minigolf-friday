import { Injectable, signal } from '@angular/core';

export type ConfirmOptions = {
  header?: string;
  message: string;
  acceptLabel: string;
  /** Without it the dialog only offers to accept. */
  rejectLabel?: string;
  /** CSS classes of an icon shown next to the message. */
  icon?: string;
  /** CSS classes of an icon shown on the accept button. */
  acceptIcon?: string;
  danger?: boolean;
  success?: boolean;
};

/** Asks a yes/no question in the dialog rendered by `app-confirm-dialog`. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly _options = signal<ConfirmOptions | null>(null);
  private readonly _isOpen = signal(false);
  private _resolve: ((accepted: boolean) => void) | null = null;

  public readonly options = this._options.asReadonly();
  public readonly isOpen = this._isOpen.asReadonly();

  public confirm(options: ConfirmOptions): Promise<boolean> {
    this.respond(false);
    this._options.set(options);
    this._isOpen.set(true);
    return new Promise(resolve => (this._resolve = resolve));
  }

  public respond(accepted: boolean) {
    const resolve = this._resolve;
    this._resolve = null;
    this._isOpen.set(false);
    resolve?.(accepted);
  }
}
