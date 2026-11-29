import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="site-header">
      <div class="container header-inner">
        <a class="navbar-brand" routerLink="/" aria-label="NexuShop home" (click)="closeMenu()">
          <span class="brand-icon" aria-hidden="true">N</span>
          <span class="brand-text">Nexu<span>Shop</span></span>
        </a>

        <button
          class="nav-toggle"
          type="button"
          (click)="menuOpen.set(!menuOpen())"
          [attr.aria-expanded]="menuOpen()"
          aria-controls="main-navigation"
          [attr.aria-label]="menuOpen() ? 'Close navigation menu' : 'Open navigation menu'"
        >
          <span></span><span></span><span></span>
        </button>

        <div id="main-navigation" class="navigation" [class.open]="menuOpen()">
          <nav class="navbar-links" aria-label="Main navigation">
            <a routerLink="/products" routerLinkActive="active" (click)="closeMenu()">Shop</a>
            @if (auth.isLoggedIn()) {
              <a routerLink="/orders" routerLinkActive="active" (click)="closeMenu()">Orders</a>
            }
            <a routerLink="/cart" routerLinkActive="active" class="cart-link" (click)="closeMenu()">
              <span>Cart</span>
              @if (cart.itemCount() > 0) {
                <span class="cart-badge" aria-label="items in cart">{{ cart.itemCount() }}</span>
              }
            </a>
          </nav>

          <div class="navbar-actions">
            @if (auth.isLoggedIn()) {
              <span class="user-name">{{ auth.name() || auth.email() }}</span>
              <button class="btn btn-secondary btn-sm" type="button" (click)="auth.logout(); closeMenu()">
                Sign out
              </button>
            } @else {
              <a routerLink="/login" class="sign-in-link" (click)="closeMenu()">Sign in</a>
              <a routerLink="/register" class="btn btn-primary btn-sm" (click)="closeMenu()">Create account</a>
            }
          </div>
        </div>
      </div>
    </header>
  `,
  styles: [`
    :host { display: block; position: sticky; top: 0; z-index: 100; }
    .site-header {
      border-bottom: 1px solid rgba(231, 227, 220, 0.9);
      background: rgba(250, 249, 246, 0.96);
      backdrop-filter: blur(14px);
    }
    .header-inner {
      display: flex;
      min-height: 76px;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
    }
    .navbar-brand {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      gap: 0.65rem;
      color: var(--color-gray-900);
      text-decoration: none;
    }
    .brand-icon {
      display: grid;
      width: 2.45rem;
      height: 2.45rem;
      place-items: center;
      border-radius: 9px;
      background: var(--color-primary);
      color: white;
      font-family: var(--font-display);
      font-size: 1.05rem;
      font-weight: 800;
    }
    .brand-text {
      font-family: var(--font-display);
      font-size: 1.25rem;
      font-weight: 800;
      letter-spacing: -0.065em;
    }
    .brand-text span { color: var(--color-primary); }
    .navigation {
      display: flex;
      flex: 1;
      align-items: center;
      justify-content: space-between;
      gap: 2rem;
    }
    .navbar-links,
    .navbar-actions {
      display: flex;
      align-items: center;
      gap: 1.7rem;
    }
    .navbar-links a,
    .sign-in-link {
      position: relative;
      display: inline-flex;
      min-height: 44px;
      align-items: center;
      color: var(--color-gray-600);
      font-size: 0.9rem;
      font-weight: 700;
      text-decoration: none;
      transition: color var(--transition);
    }
    .navbar-links a:hover,
    .navbar-links a.active,
    .sign-in-link:hover { color: var(--color-primary); }
    .navbar-links a.active::after {
      position: absolute;
      right: 0;
      bottom: -1px;
      left: 0;
      height: 2px;
      background: var(--color-primary);
      content: '';
    }
    .cart-link { gap: 0.55rem; }
    .cart-badge {
      display: inline-grid;
      min-width: 21px;
      height: 21px;
      place-items: center;
      padding-inline: 0.3rem;
      border-radius: 999px;
      background: var(--color-primary);
      color: white;
      font-size: 0.7rem;
      font-weight: 800;
    }
    .navbar-actions { gap: 1.1rem; }
    .user-name {
      max-width: 180px;
      overflow: hidden;
      color: var(--color-gray-500);
      font-size: 0.83rem;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .nav-toggle {
      display: none;
      width: 44px;
      height: 44px;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 5px;
      border: 1px solid var(--color-gray-200);
      border-radius: 10px;
      background: #fff;
      cursor: pointer;
    }
    .nav-toggle span {
      width: 18px;
      height: 2px;
      border-radius: 2px;
      background: var(--color-gray-800);
    }
    @media (max-width: 760px) {
      .header-inner { min-height: 66px; gap: 1rem; }
      .nav-toggle { display: flex; }
      .navigation {
        position: absolute;
        top: calc(100% + 1px);
        right: 0;
        left: 0;
        display: none;
        align-items: stretch;
        flex-direction: column;
        gap: 0.75rem;
        padding: 1rem max(0.75rem, calc((100vw - var(--container-width)) / 2));
        border-bottom: 1px solid var(--color-gray-200);
        background: var(--color-gray-50);
        box-shadow: var(--shadow);
      }
      .navigation.open { display: flex; }
      .navbar-links { align-items: stretch; flex-direction: column; gap: 0.1rem; }
      .navbar-links a { min-height: 46px; border-bottom: 1px solid var(--color-gray-100); }
      .navbar-links a.active::after { display: none; }
      .navbar-actions { align-items: stretch; flex-direction: column; gap: 0.25rem; }
      .navbar-actions .btn { width: 100%; }
      .sign-in-link { min-height: 44px; }
      .user-name { max-width: none; padding-block: 0.5rem; }
    }
  `],
})
export class NavbarComponent {
  readonly menuOpen = signal(false);

  constructor(
    public auth: AuthService,
    public cart: CartService
  ) {}

  closeMenu(): void {
    this.menuOpen.set(false);
  }
}
