import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Product } from '../../../core/models/product.model';

@Component({
  selector: 'app-product-detail',
  standalone: true,
  imports: [RouterLink],
  template: `
    @if (loading()) {
      <div class="detail-skeleton">
        <div class="skeleton detail-skeleton-image"></div>
        <div class="detail-skeleton-copy">
          <div class="skeleton skeleton-line short"></div>
          <div class="skeleton skeleton-line title-line"></div>
          <div class="skeleton skeleton-line"></div>
          <div class="skeleton skeleton-line medium"></div>
          <div class="skeleton skeleton-line price-line"></div>
        </div>
      </div>
    } @else if (product()) {
      <div class="breadcrumb">
        <a routerLink="/products">Shop</a><span class="sep">/</span>
        <a routerLink="/products" [queryParams]="{ category: product()!.category }">{{ product()!.category }}</a><span class="sep">/</span>
        <span>{{ product()!.name }}</span>
      </div>

      <section class="product-detail">
        <div class="detail-gallery">
          <div class="detail-image">
            @if (product()!.image_url && !imageFailed()) {
              <img [src]="product()!.image_url" [alt]="product()!.name" (error)="imageFailed.set(true)" />
            } @else {
              <span class="detail-icon" aria-hidden="true">{{ product()!.category.charAt(0).toUpperCase() }}</span>
            }
          </div>
          <span class="gallery-caption">{{ product()!.category }}</span>
        </div>

        <div class="detail-info">
          <span class="detail-category">{{ product()!.category }}</span>
          <h1>{{ product()!.name }}</h1>
          <p class="detail-description">{{ product()!.description || 'Explore the details of this product.' }}</p>
          <div class="detail-price">\${{ product()!.price.toFixed(2) }}</div>

          <div class="availability-row">
            @if (stock() !== null && stock()! > 0) {
              <span class="availability-dot"></span>
              <span>{{ stock() }} available</span>
            } @else if (stock() === 0) {
              <span class="availability-dot unavailable"></span>
              <span>Currently out of stock</span>
            } @else {
              <span class="availability-dot muted"></span>
              <span>Availability information unavailable</span>
            }
          </div>

          @if (stock() !== 0) {
            <div class="quantity-row">
              <span class="quantity-label">Quantity</span>
              <div class="quantity-control" role="group" aria-label="Select quantity">
                <button type="button" class="quantity-btn" aria-label="Decrease quantity" [disabled]="quantity() <= 1" (click)="changeQuantity(quantity() - 1)">−</button>
                <span class="quantity-value" aria-live="polite">{{ quantity() }}</span>
                <button type="button" class="quantity-btn" aria-label="Increase quantity" [disabled]="stock() !== null && quantity() >= stock()!" (click)="changeQuantity(quantity() + 1)">+</button>
              </div>
            </div>
            <button class="btn btn-primary btn-lg add-to-cart" type="button" (click)="addToCart()">
              Add {{ quantity() }} to cart <span aria-hidden="true">→</span>
            </button>
          } @else if (watching()) {
            <button class="btn btn-notify-active btn-lg add-to-cart" type="button" (click)="unwatchProduct()">Watching · remove alert</button>
          } @else {
            <button class="btn btn-notify btn-lg add-to-cart" type="button" (click)="watchProduct()">Notify me when available</button>
          }

          <div class="purchase-notes">
            <div><span aria-hidden="true">✓</span><p>Stock levels are checked against the live inventory.</p></div>
            <div><span aria-hidden="true">✓</span><p>Your orders stay available in your account.</p></div>
          </div>
          <p class="added-date">Added {{ formatDate(product()!.created_at) }}</p>
        </div>
      </section>
    } @else if (loadError()) {
      <div class="error-panel detail-error">
        <h2>We couldn’t load this product.</h2>
        <p>It may have been removed, or the catalog may be temporarily unavailable.</p>
        <a routerLink="/products" class="btn btn-primary">Back to the catalog</a>
      </div>
    }
  `,
  styles: [`
    .detail-skeleton { display: grid; min-height: 480px; grid-template-columns: minmax(0, 1.05fr) minmax(300px, 0.95fr); gap: clamp(2rem, 6vw, 5rem); }
    .detail-skeleton-image { min-height: 440px; }
    .detail-skeleton-copy { display: flex; flex-direction: column; justify-content: center; gap: 1.3rem; }
    .skeleton-line { height: 1rem; }
    .skeleton-line.short { width: 30%; }
    .skeleton-line.medium { width: 72%; }
    .skeleton-line.title-line { height: 2.8rem; width: 82%; }
    .skeleton-line.price-line { height: 2rem; width: 35%; margin-top: 1rem; }
    .product-detail { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(320px, 0.92fr); align-items: start; gap: clamp(2rem, 6vw, 5rem); }
    .detail-gallery { min-width: 0; }
    .detail-image { display: grid; min-height: 500px; max-height: 620px; aspect-ratio: 1 / 1.05; place-items: center; overflow: hidden; border-radius: var(--radius-xl); background: #f0f0eb; }
    .detail-image img { width: 100%; height: 100%; object-fit: cover; }
    .detail-icon { color: rgba(23, 72, 63, 0.45); font-family: var(--font-display); font-size: clamp(9rem, 20vw, 16rem); font-weight: 800; letter-spacing: -0.1em; }
    .gallery-caption { display: block; margin-top: 0.75rem; color: var(--color-gray-500); font-size: 0.8rem; font-weight: 600; text-align: center; }
    .detail-info { padding-top: clamp(0.5rem, 3vw, 2rem); }
    .detail-category { color: var(--color-primary); font-size: 0.75rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; }
    .detail-info h1 { margin: 0.55rem 0 1rem; color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(2.1rem, 4vw, 3.25rem); font-weight: 800; letter-spacing: -0.07em; line-height: 1.06; }
    .detail-description { max-width: 550px; color: var(--color-gray-600); font-size: 1rem; line-height: 1.75; white-space: pre-line; }
    .detail-price { margin-top: 1.5rem; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.8rem; font-weight: 800; letter-spacing: -0.05em; }
    .availability-row { display: flex; align-items: center; gap: 0.5rem; margin-top: 0.75rem; color: var(--color-gray-600); font-size: 0.85rem; font-weight: 600; }
    .availability-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--color-success); box-shadow: 0 0 0 3px var(--color-success-light); }
    .availability-dot.unavailable { background: var(--color-danger); box-shadow: 0 0 0 3px var(--color-danger-light); }
    .availability-dot.muted { background: var(--color-gray-400); box-shadow: 0 0 0 3px var(--color-gray-100); }
    .quantity-row { display: flex; align-items: center; justify-content: space-between; margin-top: 1.55rem; padding-block: 1rem; border-top: 1px solid var(--color-gray-200); }
    .quantity-label { color: var(--color-gray-700); font-size: 0.9rem; font-weight: 700; }
    .quantity-control { display: flex; align-items: center; gap: 0.5rem; padding: 0.25rem; border: 1px solid var(--color-gray-200); border-radius: 10px; background: #fff; }
    .quantity-btn { display: grid; width: 40px; height: 40px; place-items: center; border: 0; border-radius: 7px; background: #fff; color: var(--color-gray-700); cursor: pointer; font-size: 1.15rem; font-weight: 700; }
    .quantity-btn:hover:not(:disabled) { background: var(--color-gray-100); color: var(--color-primary); }
    .quantity-btn:disabled { color: var(--color-gray-300); cursor: not-allowed; }
    .quantity-value { min-width: 2rem; color: var(--color-gray-900); font-weight: 800; text-align: center; }
    .add-to-cart { width: 100%; justify-content: space-between; padding-inline: 1.2rem; }
    .btn-notify { border-color: var(--color-primary); background: #fff; color: var(--color-primary); }
    .btn-notify-active { border-color: var(--color-success); background: var(--color-success); color: #fff; }
    .purchase-notes { display: grid; gap: 0.7rem; margin-top: 1.4rem; padding: 1rem; border-radius: var(--radius); background: #f3f4ef; }
    .purchase-notes div { display: flex; align-items: flex-start; gap: 0.55rem; color: var(--color-gray-600); font-size: 0.81rem; }
    .purchase-notes span { color: var(--color-success); font-weight: 800; }
    .added-date { margin-top: 1rem; color: var(--color-gray-400); font-size: 0.77rem; }
    .detail-error { margin-top: 1rem; }
    @media (max-width: 800px) {
      .product-detail { grid-template-columns: minmax(0, 1fr) minmax(0, 0.95fr); gap: 1.5rem; }
      .detail-image { min-height: 360px; }
      .detail-skeleton { grid-template-columns: 1fr 1fr; gap: 1.5rem; }
      .detail-skeleton-image { min-height: 360px; }
    }
    @media (max-width: 620px) {
      .product-detail, .detail-skeleton { grid-template-columns: 1fr; gap: 1.25rem; }
      .detail-image { min-height: 0; max-height: none; aspect-ratio: 1 / 0.92; border-radius: 18px; }
      .detail-skeleton-image { min-height: 0; aspect-ratio: 1 / 0.92; }
      .detail-info { padding-top: 0.4rem; }
      .detail-info h1 { font-size: clamp(2rem, 9vw, 2.7rem); }
      .detail-description { font-size: 0.95rem; }
      .breadcrumb { overflow-wrap: anywhere; font-size: 0.8rem; }
    }
  `],
})
export class ProductDetailComponent implements OnInit {
  readonly product = signal<Product | null>(null);
  readonly stock = signal<number | null>(null);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly watching = signal(false);
  readonly imageFailed = signal(false);
  readonly quantity = signal(1);

  private readonly destroyRef = inject(DestroyRef);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly api: ApiService,
    private readonly auth: AuthService,
    private readonly cart: CartService,
    private readonly notify: NotificationService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api
      .getProduct(id)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (product) => {
          this.product.set(product);
          this.loading.set(false);
          this.loadStock(product.id);
          this.checkWatchStatus(product.id);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set(true);
        },
      });
  }

  private loadStock(productId: string): void {
    this.api
      .getInventory(productId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (inventory) => {
          this.stock.set(inventory.available);
          if (inventory.available > 0 && this.quantity() > inventory.available) {
            this.quantity.set(inventory.available);
          }
        },
        error: () => this.stock.set(null),
      });
  }

  private checkWatchStatus(productId: string): void {
    const email = this.auth.email();
    if (!email) return;
    this.api
      .isWatchingStock(productId, email)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (result) => this.watching.set(result.watching) });
  }

  changeQuantity(value: number): void {
    const max = this.stock();
    this.quantity.set(Math.max(1, max === null ? value : Math.min(value, max)));
  }

  watchProduct(): void {
    const product = this.product();
    const email = this.auth.email();
    if (!product || !email) {
      this.notify.error('Please sign in to get stock notifications');
      return;
    }
    this.api.watchStock(product.id, email).subscribe({
      next: () => {
        this.watching.set(true);
        this.notify.success('We’ll let you know when this item is back in stock');
      },
      error: () => this.notify.error('Failed to subscribe to notifications'),
    });
  }

  unwatchProduct(): void {
    const product = this.product();
    const email = this.auth.email();
    if (!product || !email) return;
    this.api.unwatchStock(product.id, email).subscribe({
      next: () => {
        this.watching.set(false);
        this.notify.success('Stock notification removed');
      },
      error: () => this.notify.error('Failed to unsubscribe'),
    });
  }

  addToCart(): void {
    const product = this.product();
    if (product) {
      this.cart.addItem(product.id, product.name, product.price, product.image_url, this.quantity());
      this.notify.success(`${product.name} added to cart`);
    }
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  }
}
