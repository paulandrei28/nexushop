import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { Order } from '../../../core/models/order.model';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-header orders-heading">
      <div>
        <span class="eyebrow">Your purchases</span>
        <h1>Order history</h1>
      </div>
    </div>

    @if (!auth.isLoggedIn()) {
      <div class="empty-state orders-empty">
        <h3>Sign in to view your orders</h3>
        <p>Your order history is connected to your account.</p>
        <a routerLink="/login" class="btn btn-primary">Sign in</a>
      </div>
    } @else if (loading()) {
      <div class="order-list" aria-label="Loading orders">
        @for (item of [1, 2, 3]; track item) {
          <div class="card order-skeleton"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line"></div></div>
        }
      </div>
    } @else if (loadError()) {
      <div class="error-panel order-message">
        <h2>We couldn’t load your orders.</h2>
        <p>Please try again in a moment.</p>
        <button class="btn btn-primary" type="button" (click)="loadOrders()">Try again</button>
      </div>
    } @else if (orders().length === 0) {
      <div class="empty-state orders-empty">
        <span class="empty-order-mark" aria-hidden="true">↗</span>
        <h3>No orders yet</h3>
        <p>Your next order will show up here.</p>
        <a routerLink="/products" class="btn btn-primary">Browse products</a>
      </div>
    } @else {
      <div class="order-list">
        @for (order of orders(); track order.id) {
          <a [routerLink]="['/orders', order.id]" class="card order-card">
            <div class="order-card-top">
              <span class="order-id">Order <span>#{{ order.id.slice(0, 8) }}</span></span>
              <span class="badge"
                [class.badge-warning]="order.status === 'pending'"
                [class.badge-success]="order.status === 'confirmed'"
                [class.badge-danger]="order.status === 'failed' || order.status === 'cancelled'"
                [class.badge-info]="order.status !== 'pending' && order.status !== 'confirmed' && order.status !== 'failed' && order.status !== 'cancelled'"
              >{{ order.status }}</span>
            </div>
            <div class="order-card-bottom">
              <div>
                <span class="order-total">\${{ order.total_amount.toFixed(2) }}</span>
                <span class="order-items-count">{{ order.items.length }} {{ order.items.length === 1 ? 'item' : 'items' }}</span>
              </div>
              <span class="order-date">{{ formatDate(order.created_at) }} <span aria-hidden="true">→</span></span>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .orders-heading .eyebrow { display: block; margin-bottom: 0.4rem; color: var(--color-primary); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
    .orders-heading h1 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(1.9rem, 4vw, 2.5rem); font-weight: 800; letter-spacing: -0.06em; }
    .order-list { display: grid; max-width: 800px; gap: 0.75rem; }
    .order-card { display: block; padding: 1.2rem 1.3rem; color: inherit; transition: box-shadow var(--transition), transform var(--transition); }
    .order-card:hover { color: inherit; box-shadow: var(--shadow); transform: translateY(-2px); }
    .order-card-top, .order-card-bottom, .order-card-bottom > div { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .order-card-top { margin-bottom: 0.9rem; }
    .order-id { color: var(--color-gray-500); font-size: 0.83rem; font-weight: 600; }
    .order-id span { color: var(--color-gray-900); font-family: var(--font-display); font-weight: 800; }
    .order-card-bottom > div { justify-content: flex-start; gap: 0.65rem; }
    .order-total { color: var(--color-gray-900); font-size: 1.15rem; font-weight: 800; }
    .order-items-count { color: var(--color-gray-500); font-size: 0.82rem; }
    .order-date { color: var(--color-gray-500); font-size: 0.8rem; }
    .order-date span { margin-left: 0.25rem; color: var(--color-primary); font-size: 1rem; }
    .orders-empty { max-width: 800px; border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    .empty-order-mark { display: grid; width: 54px; height: 54px; place-items: center; margin: 0 auto 1rem; border-radius: 50%; background: var(--color-primary-light); color: var(--color-primary); font-size: 1.6rem; }
    .order-message { max-width: 800px; }
    .order-skeleton { display: grid; gap: 0.75rem; padding: 1.3rem; }
    .skeleton-line { height: 0.9rem; }
    .skeleton-line.short { width: 36%; }
    @media (max-width: 500px) {
      .order-card { padding: 1rem; }
      .order-card-bottom { align-items: flex-start; flex-direction: column; gap: 0.45rem; }
      .order-date { font-size: 0.77rem; }
    }
  `],
})
export class OrderListComponent implements OnInit {
  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly api: ApiService,
    public readonly auth: AuthService
  ) {}

  ngOnInit(): void {
    if (!this.auth.isLoggedIn()) {
      this.loading.set(false);
      return;
    }
    this.loadOrders();
  }

  loadOrders(): void {
    const email = this.auth.email();
    if (!email) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.loadError.set(false);
    this.api
      .getOrders({ customer_email: email })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.orders.set(result.items);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set(true);
        },
      });
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
