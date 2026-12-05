import { Injectable } from '@angular/core';
import { injectToastCreator } from '@awdlab/jig/toast';

export type ToastOptions = {
  severity: 'success' | 'info' | 'warn' | 'error';
  summary: string;
  detail?: string;
  /** Milliseconds until the toast hides itself. */
  life?: number;
  /** Keeps the toast until the user closes it. */
  sticky?: boolean;
};

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toasts = injectToastCreator();

  public show({ severity, summary, detail, life = 3000, sticky }: ToastOptions) {
    this._toasts.show({
      header: summary,
      content: detail,
      color: severity === 'warn' ? 'warning' : severity,
      autoHide: sticky ? false : life,
      closable: true,
    });
  }
}
