import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'info';

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly visible = signal(false);
  readonly title = signal('');
  readonly message = signal('');
  readonly type = signal<ToastType>('success');

  private timeoutId: any;

  show(title: string, message: string, type: ToastType = 'success') {
    this.title.set(title);
    this.message.set(message);
    this.type.set(type);
    this.visible.set(true);

    if (this.timeoutId) clearTimeout(this.timeoutId);

    this.timeoutId = setTimeout(() => {
      this.visible.set(false);
    }, 4000);
  }
}