import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <div class="card order-loading">
        <div class="skeleton skeleton-line short"></div>
        <div class="skeleton skeleton-line"></div>
        <div class="skeleton skeleton-line medium"></div>
      </div>
    } @else if (loadError()) {
      <div class="error-panel order-message">
        <h2>We couldn’t load this order.</h2>
        <p>Check your connection and try again.</p>
        <div class="error-actions">
          <button class="btn btn-primary" type="button" (click)="refresh()">Try again</button>
          <a routerLink="/orders" class="btn btn-secondary">All orders</a>
        </div>
      </div>
    } @else if (order()) {
      <div class="breadcrumb"><a routerLink="/orders">Orders</a><span class="sep">/</span><span>Order #{{ order()!.id.slice(0, 8) }}</span></div>

      <section class="order-detail card">
        <div class="order-header">
          <div>
            <span class="eyebrow">Order details</span>
            <h1>Order #{{ order()!.id.slice(0, 8) }}</h1>
            <p class="order-date">Placed {{ formatDate(order()!.created_at) }}</p>
          </div>
          <span class="badge badge-lg"
            [class.badge-warning]="order()!.status === 'pending'"
            [class.badge-success]="order()!.status === 'confirmed'"
            [class.badge-danger]="order()!.status === 'failed' || order()!.status === 'cancelled'"
            [class.badge-info]="order()!.status !== 'pending' && order()!.status !== 'confirmed' && order()!.status !== 'failed' && order()!.status !== 'cancelled'"
          >{{ order()!.status }}</span>
        </div>

        <div class="order-info">
          <div class="info-item">
            <span class="info-label">Contact email</span>
            <span class="info-value">{{ order()!.customer_email }}</span>
          </div>
          <div class="info-item">
            <span class="info-label">Order reference</span>
            <span class="info-value order-reference">{{ order()!.id }}</span>
          </div>
        </div>

        <h2 class="section-title">Items in this order</h2>
        <div class="order-items">
          @for (item of order()!.items; track item.id) {
            <div class="order-item">
              <div class="order-item-copy">
                <span class="order-item-name">{{ item.product_name }}</span>
                <span class="order-item-detail">Qty {{ item.quantity }} · \${{ item.unit_price.toFixed(2) }} each</span>
              </div>
              <span class="order-item-subtotal">\${{ (item.unit_price * item.quantity).toFixed(2) }}</span>
            </div>
          }
        </div>

        <div class="order-total-row"><span>Order total</span><strong>\${{ order()!.total_amount.toFixed(2) }}</strong></div>

        @if (order()!.status === 'pending') {
          <div class="status-note status-pending"><span class="status-mark" aria-hidden="true">◷</span><p>Your order is being processed. Refresh this page to check for status updates.</p></div>
        } @else if (order()!.status === 'confirmed') {
          <div class="status-note status-success"><span class="status-mark" aria-hidden="true">✓</span><p>Your order has been confirmed.</p></div>
        } @else if (order()!.status === 'failed') {
          <div class="status-note status-error"><span class="status-mark" aria-hidden="true">!</span><p>This order could not be fulfilled. Inventory may have been unavailable.</p></div>
        }

        <div class="order-actions">
          <button class="btn btn-secondary" type="button" (click)="refresh()" [disabled]="loading()">Refresh status</button>
          <a routerLink="/orders" class="back-orders">All orders <span aria-hidden="true">→</span></a>
        </div>
      </section>
    } @else {
      <div class="empty-state order-not-found">
        <h3>Order not found</h3>
        <p>This order may not be available in your account.</p>
        <a routerLink="/orders" class="btn btn-primary">View all orders</a>
      </div>
    }
  `,
  styles: [`
    .order-detail { max-width: 850px; padding: clamp(1.1rem, 4vw, 2.2rem); }
    .order-header { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; padding-bottom: 1.4rem; border-bottom: 1px solid var(--color-gray-200); }
    .eyebrow { display: block; margin-bottom: 0.3rem; color: var(--color-primary); font-size: 0.7rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; }
    .order-header h1 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(1.55rem, 4vw, 2.1rem); font-weight: 800; letter-spacing: -0.06em; }
    .order-date { margin-top: 0.25rem; color: var(--color-gray-500); font-size: 0.83rem; }
    .badge-lg { min-height: 30px; padding: 0.4rem 0.9rem; font-size: 0.82rem; }
    .order-info { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-block: 1.35rem 1.7rem; padding: 1rem; border-radius: var(--radius); background: var(--color-gray-50); }
    .info-label { display: block; margin-bottom: 0.25rem; color: var(--color-gray-500); font-size: 0.69rem; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
    .info-value { color: var(--color-gray-800); font-size: 0.88rem; }
    .order-reference { overflow-wrap: anywhere; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.76rem; }
    .section-title { margin-bottom: 0.7rem; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.05rem; font-weight: 800; }
    .order-items { border-top: 1px solid var(--color-gray-200); }
    .order-item { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.9rem 0; border-bottom: 1px solid var(--color-gray-100); }
    .order-item-copy { display: flex; min-width: 0; flex-direction: column; gap: 0.2rem; }
    .order-item-name { overflow-wrap: anywhere; color: var(--color-gray-800); font-size: 0.89rem; font-weight: 700; }
    .order-item-detail { color: var(--color-gray-500); font-size: 0.78rem; }
    .order-item-subtotal { color: var(--color-gray-900); font-size: 0.9rem; font-weight: 800; white-space: nowrap; }
    .order-total-row { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; padding-top: 1rem; color: var(--color-gray-700); font-size: 0.94rem; font-weight: 700; }
    .order-total-row strong { color: var(--color-gray-900); font-size: 1.25rem; font-weight: 800; }
    .status-note { display: flex; align-items: flex-start; gap: 0.65rem; margin-top: 1.4rem; padding: 0.9rem 1rem; border-radius: var(--radius); font-size: 0.85rem; }
    .status-mark { flex: 0 0 auto; font-weight: 900; }
    .status-pending { background: var(--color-warning-light); color: var(--color-warning); }
    .status-success { background: var(--color-success-light); color: var(--color-success); }
    .status-error { background: var(--color-danger-light); color: var(--color-danger); }
    .order-actions { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1.4rem; }
    .back-orders { display: inline-flex; min-height: 44px; align-items: center; gap: 0.3rem; font-size: 0.85rem; font-weight: 800; }
    .order-loading, .order-message { max-width: 850px; padding: 1.5rem; }
    .order-loading { display: grid; gap: 1rem; }
    .skeleton-line { height: 1rem; }
    .skeleton-line.short { width: 38%; }
    .skeleton-line.medium { width: 64%; }
    .error-actions { display: flex; justify-content: center; gap: 0.6rem; }
    .order-not-found { max-width: 850px; border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    @media (max-width: 600px) {
      .order-info { grid-template-columns: 1fr; gap: 0.75rem; }
      .order-header { align-items: flex-start; }
      .order-item { gap: 0.5rem; }
      .order-actions { align-items: flex-start; flex-direction: column; }
    }
  `],
})
export class OrderDetailComponent implements OnInit {
  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  private orderId = '';
  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly api: ApiService,
    private readonly auth: AuthService
  ) {}

  ngOnInit(): void {
    if (!this.auth.isLoggedIn()) {
      void this.router.navigate(['/login']);
      return;
    }
    this.orderId = this.route.snapshot.paramMap.get('id')!;
    this.loadOrder();
  }

  private loadOrder(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api
      .getOrder(this.orderId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (order) => {
          this.order.set(order.customer_email === this.auth.email() ? order : null);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set(true);
        },
      });
  }

  refresh(): void {
    this.loadOrder();
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
