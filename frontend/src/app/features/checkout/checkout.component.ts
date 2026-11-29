import { Component, computed, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    @if (cart.cartItems().length === 0) {
      <div class="empty-state checkout-empty">
        <span class="empty-mark" aria-hidden="true">✓</span>
        <h3>Your cart is empty</h3>
        <p>Add a product before starting checkout.</p>
        <a routerLink="/products" class="btn btn-primary">Browse products</a>
      </div>
    } @else {
      <div class="checkout-heading">
        <div>
          <span class="eyebrow">Review and place your order</span>
          <h1>Checkout</h1>
          <p>Confirm the email address for this order.</p>
        </div>
        <a routerLink="/cart" class="back-to-cart">← Back to cart</a>
      </div>

      @if (!auth.isLoggedIn()) {
        <div class="login-required card">
          <div class="login-required-mark" aria-hidden="true">N</div>
          <div>
            <h2>Sign in to continue</h2>
            <p>Orders are linked to your account so you can check their status later.</p>
            <a routerLink="/login" class="btn btn-primary">Sign in</a>
          </div>
        </div>
      } @else {
        <form class="checkout-layout" (ngSubmit)="placeOrder()">
          <div class="checkout-main">
            <section class="checkout-section card">
              <div class="section-heading">
                <span class="step-number">1</span>
                <div>
                  <h2>Contact details</h2>
                  <p>We’ll use this email for your order record.</p>
                </div>
              </div>
              <div class="form-group">
                <label for="checkout-email">Email address</label>
                <input
                  id="checkout-email"
                  type="email"
                  class="form-control"
                  [class.error]="email().length > 0 && !emailValid()"
                  [ngModel]="email()"
                  (ngModelChange)="email.set($event)"
                  name="email"
                  autocomplete="email"
                  placeholder="you@example.com"
                  required
                  email
                />
                @if (email().length > 0 && !emailValid()) {
                  <p class="form-error">Enter a valid email address.</p>
                }
              </div>
            </section>

            <section class="checkout-section card">
              <div class="section-heading">
                <span class="step-number">2</span>
                <div>
                  <h2>Review your items</h2>
                  <p>{{ cart.itemCount() }} {{ cart.itemCount() === 1 ? 'item' : 'items' }} in this order</p>
                </div>
              </div>
              <div class="checkout-items">
                @for (item of cart.cartItems(); track item.productId) {
                  <div class="checkout-item">
                    <div class="checkout-item-copy">
                      <span class="item-name">{{ item.productName }}</span>
                      <span class="item-qty">Qty {{ item.quantity }} · \${{ item.unitPrice.toFixed(2) }} each</span>
                    </div>
                    <span class="item-price">\${{ (item.unitPrice * item.quantity).toFixed(2) }}</span>
                  </div>
                }
              </div>
            </section>
          </div>

          <aside class="order-summary card">
            <span class="summary-eyebrow">Ready when you are</span>
            <h2>Order summary</h2>
            <div class="summary-row"><span>Items</span><span>{{ cart.itemCount() }}</span></div>
            <div class="summary-row"><span>Subtotal</span><span>\${{ cart.total().toFixed(2) }}</span></div>
            <div class="summary-total"><span>Total</span><strong>\${{ cart.total().toFixed(2) }}</strong></div>
            <p class="summary-note">Your order total reflects the prices shown above.</p>
            <button type="submit" class="btn btn-primary btn-lg place-order" [disabled]="submitting() || !emailValid()">
              @if (submitting()) {
                <span class="submit-spinner" aria-hidden="true"></span> Placing order…
              } @else {
                Place order <span aria-hidden="true">→</span>
              }
            </button>
            <p class="order-note"><span aria-hidden="true">✓</span> You can review the status in your orders.</p>
          </aside>
        </form>
      }
    }
  `,
  styles: [`
    .checkout-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.6rem; }
    .eyebrow { display: block; margin-bottom: 0.4rem; color: var(--color-primary); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
    .checkout-heading h1 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(2rem, 4vw, 2.65rem); font-weight: 800; letter-spacing: -0.065em; line-height: 1.1; }
    .checkout-heading p { margin-top: 0.45rem; color: var(--color-gray-500); }
    .back-to-cart { display: inline-flex; min-height: 44px; align-items: center; color: var(--color-primary); font-size: 0.85rem; font-weight: 800; }
    .checkout-layout { display: grid; grid-template-columns: minmax(0, 1fr) 360px; align-items: start; gap: 1rem; }
    .checkout-main { display: grid; gap: 1rem; }
    .checkout-section, .order-summary { padding: clamp(1rem, 3vw, 1.5rem); }
    .section-heading { display: flex; align-items: flex-start; gap: 0.8rem; margin-bottom: 1.3rem; }
    .step-number { display: grid; width: 30px; height: 30px; flex: 0 0 auto; place-items: center; border-radius: 50%; background: var(--color-primary-light); color: var(--color-primary); font-size: 0.82rem; font-weight: 800; }
    .section-heading h2, .order-summary h2 { color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.15rem; font-weight: 800; letter-spacing: -0.035em; }
    .section-heading p { margin-top: 0.2rem; color: var(--color-gray-500); font-size: 0.82rem; }
    .form-group { max-width: 540px; margin-bottom: 0; }
    .checkout-items { display: grid; }
    .checkout-item { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding-block: 0.9rem; border-top: 1px solid var(--color-gray-100); }
    .checkout-item:first-child { padding-top: 0; border-top: 0; }
    .checkout-item:last-child { padding-bottom: 0; }
    .checkout-item-copy { display: flex; min-width: 0; flex-direction: column; gap: 0.22rem; }
    .item-name { overflow-wrap: anywhere; color: var(--color-gray-800); font-size: 0.9rem; font-weight: 700; }
    .item-qty { color: var(--color-gray-500); font-size: 0.79rem; }
    .item-price { color: var(--color-gray-900); font-size: 0.9rem; font-weight: 800; white-space: nowrap; }
    .order-summary { position: sticky; top: 6.5rem; }
    .summary-eyebrow { color: var(--color-gray-500); font-size: 0.68rem; font-weight: 800; letter-spacing: 0.11em; text-transform: uppercase; }
    .order-summary h2 { margin: 0.2rem 0 1.3rem; font-size: 1.3rem; }
    .summary-row { display: flex; justify-content: space-between; gap: 0.8rem; margin-bottom: 0.7rem; color: var(--color-gray-600); font-size: 0.87rem; }
    .summary-row span:last-child { color: var(--color-gray-800); font-weight: 700; }
    .summary-total { display: flex; align-items: center; justify-content: space-between; gap: 0.8rem; margin-top: 1.1rem; padding-top: 1rem; border-top: 1px solid var(--color-gray-200); color: var(--color-gray-800); font-size: 0.94rem; font-weight: 700; }
    .summary-total strong { color: var(--color-gray-900); font-size: 1.28rem; font-weight: 800; }
    .summary-note { margin-top: 0.5rem; color: var(--color-gray-500); font-size: 0.76rem; line-height: 1.5; }
    .place-order { width: 100%; justify-content: space-between; margin-top: 1.15rem; }
    .place-order:disabled { transform: none; }
    .order-note { margin-top: 0.8rem; color: var(--color-gray-500); font-size: 0.74rem; text-align: center; }
    .order-note span { margin-right: 0.25rem; color: var(--color-success); font-weight: 800; }
    .submit-spinner { width: 16px; height: 16px; border: 2px solid rgba(255,255,255,0.45); border-top-color: #fff; border-radius: 50%; animation: spin 650ms linear infinite; }
    @keyframes spin { to { transform: rotate(360deg); } }
    .login-required { display: flex; max-width: 650px; align-items: flex-start; gap: 1rem; padding: 1.5rem; }
    .login-required-mark { display: grid; width: 42px; height: 42px; flex: 0 0 auto; place-items: center; border-radius: 10px; background: var(--color-primary); color: #fff; font-family: var(--font-display); font-size: 1.1rem; font-weight: 800; }
    .login-required h2 { color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.2rem; font-weight: 800; }
    .login-required p { margin: 0.35rem 0 1rem; color: var(--color-gray-500); font-size: 0.9rem; }
    .checkout-empty { border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    .empty-mark { display: grid; width: 54px; height: 54px; place-items: center; margin: 0 auto 1rem; border-radius: 50%; background: var(--color-primary-light); color: var(--color-primary); font-weight: 800; }
    @media (max-width: 850px) { .checkout-layout { grid-template-columns: minmax(0, 1fr) 310px; gap: 0.75rem; } }
    @media (max-width: 720px) { .checkout-layout { grid-template-columns: 1fr; } .order-summary { position: static; } }
    @media (max-width: 460px) { .checkout-heading { align-items: flex-start; flex-direction: column; gap: 0.4rem; } .checkout-section, .order-summary { padding: 1rem; } }
  `],
})
export class CheckoutComponent {
  readonly email = signal('');
  readonly emailValid = computed(() => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.email().trim()));
  readonly submitting = signal(false);

  constructor(
    public readonly auth: AuthService,
    public readonly cart: CartService,
    private readonly api: ApiService,
    private readonly notify: NotificationService,
    private readonly router: Router
  ) {
    const userEmail = this.auth.email();
    if (userEmail) this.email.set(userEmail);
  }

  placeOrder(): void {
    const email = this.email().trim();
    if (!this.emailValid()) {
      this.notify.error('Please enter a valid email address');
      return;
    }

    this.submitting.set(true);
    const items = this.cart.cartItems().map((item) => ({
      product_id: item.productId,
      product_name: item.productName,
      quantity: item.quantity,
      unit_price: item.unitPrice,
    }));

    this.api.createOrder({ customer_email: email, items }).subscribe({
      next: (order) => {
        this.submitting.set(false);
        this.cart.clear();
        this.notify.success('Order placed successfully');
        void this.router.navigate(['/orders', order.id]);
      },
      error: (error) => {
        this.submitting.set(false);
        const message = error?.error?.detail || error?.error?.error || 'Failed to place order';
        this.notify.error(message);
      },
    });
  }
}
