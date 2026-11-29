import { Component } from '@angular/core';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="toast-container" aria-live="polite" aria-relevant="additions">
      @for (toast of notification.toasts(); track toast.id) {
        <div class="toast toast-{{ toast.type }}" role="status">
          {{ toast.message }}
        </div>
      }
    </div>
  `,
})
export class ToastComponent {
  constructor(public notification: NotificationService) {}
}
