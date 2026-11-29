import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';
import { NavbarComponent } from './shared/components/navbar/navbar.component';
import { ToastComponent } from './shared/components/toast/toast.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterLink, RouterOutlet, NavbarComponent, ToastComponent],
  template: `
    <app-navbar />
    <main class="container app-main">
      <router-outlet />
    </main>
    <footer class="site-footer">
      <div class="container footer-inner">
        <div>
          <a class="footer-brand" routerLink="/">NexuShop</a>
          <p class="footer-note">A simpler way to find what you need.</p>
        </div>
        <nav class="footer-links" aria-label="Footer navigation">
          <a routerLink="/products">Shop</a>
          <a routerLink="/cart">Your cart</a>
          <a routerLink="/orders">Orders</a>
        </nav>
      </div>
    </footer>
    <app-toast />
  `,
})
export class AppComponent {}
