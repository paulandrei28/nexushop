import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-cart',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="page-header cart-page-header">
      <div>
        <span class="eyebrow">Almost yours</span>
        <h1>Your cart</h1>
      </div>
      @if (cart.itemCount() > 0) {
        <span class="item-count">{{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item' : 'items' }}</span>
      }
    </div>

    @if (cart.cartItems().length === 0) {
      <div class="empty-state cart-empty">
        <span class="empty-cart-mark" aria-hidden="true">↗</span>
        <h3>Your cart is waiting for a good find.</h3>
        <p>Explore the catalog and add something you love.</p>
        <a routerLink="/products" class="btn btn-primary">Browse products</a>
      </div>
    } @else {
      <div class="cart-layout">
        <section class="cart-items" aria-label="Items in your cart">
          @for (item of cart.cartItems(); track item.productId) {
            <article class="card cart-item">
              <a class="cart-item-image" [routerLink]="['/products', item.productId]" [attr.aria-label]="'View ' + item.productName">
                @if (item.imageUrl && !imageFailed()[item.productId]) {
                  <img [src]="item.imageUrl" [alt]="item.productName" (error)="markImageFailed(item.productId)" />
                } @else {
                  <span aria-hidden="true">{{ item.productName.charAt(0).toUpperCase() }}</span>
                }
              </a>
              <div class="cart-item-info">
                <a [routerLink]="['/products', item.productId]" class="cart-item-name">{{ item.productName }}</a>
                <span class="cart-item-price">\${{ item.unitPrice.toFixed(2) }} each</span>
                <button class="remove-link" type="button" (click)="removeItem(item.productId, item.productName)">Remove</button>
              </div>
              <div class="cart-item-quantity" role="group" [attr.aria-label]="'Quantity for ' + item.productName">
                <button class="qty-btn" type="button" [attr.aria-label]="'Decrease quantity of ' + item.productName" (click)="updateQty(item.productId, item.quantity - 1)">−</button>
                <span class="qty-value" aria-live="polite">{{ item.quantity }}</span>
                <button class="qty-btn" type="button" [attr.aria-label]="'Increase quantity of ' + item.productName" (click)="updateQty(item.productId, item.quantity + 1)">+</button>
              </div>
              <span class="cart-item-total">\${{ (item.unitPrice * item.quantity).toFixed(2) }}</span>
            </article>
          }
          <a routerLink="/products" class="continue-link"><span aria-hidden="true">←</span> Continue shopping</a>
        </section>

        <aside class="cart-summary card" aria-label="Order summary">
          <span class="summary-eyebrow">Your order</span>
          <h2>Order summary</h2>
          <div class="summary-row">
            <span>Subtotal · {{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item' : 'items' }}</span>
            <span>\${{ cart.total().toFixed(2) }}</span>
          </div>
          <p class="summary-note">Final order details are confirmed at checkout.</p>
          <div class="summary-total">
            <span>Order total</span>
            <strong>\${{ cart.total().toFixed(2) }}</strong>
          </div>
          <a routerLink="/checkout" class="btn btn-primary btn-lg checkout-link">Continue to checkout <span aria-hidden="true">→</span></a>
          <div class="checkout-note"><span aria-hidden="true">✓</span> Your cart is saved on this device</div>
        </aside>
      </div>
    }
  `,
  styles: [`
    .cart-page-header { display: flex; align-items: end; justify-content: space-between; }
    .cart-page-header .eyebrow { display: block; margin-bottom: 0.35rem; color: var(--color-primary); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
    .cart-page-header h1 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(1.9rem, 4vw, 2.5rem); font-weight: 800; letter-spacing: -0.06em; line-height: 1.1; }
    .item-count { padding-bottom: 0.3rem; color: var(--color-gray-500); font-size: 0.88rem; font-weight: 700; }
    .cart-layout { display: grid; grid-template-columns: minmax(0, 1fr) 345px; align-items: start; gap: 1.4rem; }
    .cart-items { display: flex; min-width: 0; flex-direction: column; gap: 0.8rem; }
    .cart-item { display: grid; min-width: 0; grid-template-columns: 94px minmax(0, 1fr) auto auto; align-items: center; gap: 1rem; padding: 1rem; }
    .cart-item-image { display: grid; width: 94px; aspect-ratio: 1; place-items: center; overflow: hidden; border-radius: 10px; background: #f0f0eb; color: rgba(23, 72, 63, 0.6); font-family: var(--font-display); font-size: 2.6rem; font-weight: 800; }
    .cart-item-image img { width: 100%; height: 100%; object-fit: cover; }
    .cart-item-info { display: flex; min-width: 0; flex-direction: column; align-items: flex-start; }
    .cart-item-name { display: -webkit-box; max-width: 100%; overflow: hidden; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1rem; font-weight: 800; letter-spacing: -0.03em; line-height: 1.35; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .cart-item-name:hover { color: var(--color-primary); }
    .cart-item-price { margin-top: 0.3rem; color: var(--color-gray-500); font-size: 0.82rem; }
    .remove-link { min-height: 36px; margin-top: 0.45rem; padding: 0; border: 0; background: none; color: var(--color-danger); cursor: pointer; font-size: 0.8rem; font-weight: 700; }
    .remove-link:hover { text-decoration: underline; }
    .cart-item-quantity { display: flex; align-items: center; gap: 0.35rem; padding: 0.25rem; border: 1px solid var(--color-gray-200); border-radius: 10px; }
    .qty-btn { display: grid; width: 38px; height: 38px; place-items: center; border: 0; border-radius: 7px; background: #fff; color: var(--color-gray-700); cursor: pointer; font-size: 1.1rem; font-weight: 700; }
    .qty-btn:hover { background: var(--color-gray-100); color: var(--color-primary); }
    .qty-value { min-width: 1.5rem; color: var(--color-gray-800); font-size: 0.9rem; font-weight: 800; text-align: center; }
    .cart-item-total { min-width: 90px; color: var(--color-gray-900); font-size: 1rem; font-weight: 800; text-align: right; }
    .continue-link { display: inline-flex; min-height: 44px; align-items: center; gap: 0.45rem; align-self: flex-start; margin-top: 0.2rem; color: var(--color-primary); font-size: 0.88rem; font-weight: 800; }
    .cart-summary { position: sticky; top: 6.5rem; padding: 1.4rem; }
    .summary-eyebrow { color: var(--color-gray-500); font-size: 0.69rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; }
    .cart-summary h2 { margin: 0.2rem 0 1.3rem; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; letter-spacing: -0.04em; }
    .summary-row { display: flex; justify-content: space-between; gap: 0.6rem; color: var(--color-gray-600); font-size: 0.86rem; }
    .summary-row span:last-child { color: var(--color-gray-800); font-weight: 700; white-space: nowrap; }
    .summary-note { margin-top: 0.65rem; color: var(--color-gray-500); font-size: 0.76rem; line-height: 1.45; }
    .summary-total { display: flex; justify-content: space-between; align-items: center; gap: 0.6rem; margin-top: 1.15rem; padding-top: 1rem; border-top: 1px solid var(--color-gray-200); color: var(--color-gray-800); font-size: 0.93rem; font-weight: 700; }
    .summary-total strong { color: var(--color-gray-900); font-size: 1.25rem; font-weight: 800; }
    .checkout-link { width: 100%; margin-top: 1.1rem; }
    .checkout-note { display: flex; justify-content: center; gap: 0.35rem; margin-top: 0.85rem; color: var(--color-gray-500); font-size: 0.75rem; }
    .checkout-note span { color: var(--color-success); font-weight: 800; }
    .cart-empty { margin-top: 1rem; border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    .empty-cart-mark { display: grid; width: 60px; height: 60px; place-items: center; margin: 0 auto 1rem; border-radius: 50%; background: var(--color-primary-light); color: var(--color-primary); font-size: 1.8rem; }
    @media (max-width: 950px) { .cart-layout { grid-template-columns: minmax(0, 1fr) 300px; gap: 0.9rem; } .cart-item { grid-template-columns: 78px minmax(0, 1fr) auto auto; gap: 0.7rem; padding: 0.8rem; } .cart-item-image { width: 78px; } .cart-item-total { min-width: 70px; } }
    @media (max-width: 760px) { .cart-layout { grid-template-columns: 1fr; } .cart-summary { position: static; } }
    @media (max-width: 500px) {
      .cart-item { grid-template-columns: 68px minmax(0, 1fr) auto; gap: 0.65rem; }
      .cart-item-image { width: 68px; }
      .cart-item-info { grid-column: 2; grid-row: 1; }
      .cart-item-quantity { grid-column: 1 / 3; grid-row: 2; justify-self: start; }
      .cart-item-total { grid-column: 3; grid-row: 2; min-width: 0; align-self: center; }
      .qty-btn { width: 40px; height: 40px; }
      .cart-item-name { font-size: 0.93rem; }
    }
  `],
})
export class CartComponent {
  readonly imageFailed = signal<Record<string, boolean>>({});

  constructor(
    public readonly cart: CartService,
    private readonly notify: NotificationService
  ) {}

  updateQty(productId: string, quantity: number): void {
    this.cart.updateQuantity(productId, quantity);
  }

  removeItem(productId: string, name: string): void {
    this.cart.removeItem(productId);
    this.notify.show(`${name} removed from cart`, 'info');
  }

  markImageFailed(productId: string): void {
    this.imageFailed.update((images) => ({ ...images, [productId]: true }));
  }
}
