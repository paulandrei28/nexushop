import { Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  template: `
    <div class="login-container">
      <div class="card login-card">
        <div class="login-header">
          <div class="login-icon">N</div>
          <h1>Welcome Back</h1>
          <p>Sign in to your account</p>
        </div>

        <form (ngSubmit)="login()">
          <div class="form-group">
            <label for="email">Email Address</label>
            <input
              id="email"
              type="email"
              class="form-control"
              [(ngModel)]="email"
              name="email"
              autocomplete="email"
              placeholder="you&#64;example.com"
              required
            />
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              type="password"
              class="form-control"
              [(ngModel)]="password"
              name="password"
              autocomplete="current-password"
              placeholder="Min. 8 characters"
              required
            />
          </div>

          <button
            type="submit"
            class="btn btn-primary btn-lg"
            style="width: 100%;"
            [disabled]="submitting()"
          >
            @if (submitting()) {
              Signing in...
            } @else {
              Sign In
            }
          </button>
        </form>

        <p class="login-hint">
          Don't have an account?
          <a routerLink="/register" class="auth-link">Create one</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .login-container {
      display: flex;
      justify-content: center;
      padding-top: 3rem;
    }

    .login-card {
      width: 100%;
      max-width: 400px;
      padding: 2rem;
    }

    .login-header {
      text-align: center;
      margin-bottom: 2rem;
    }

    .login-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 3rem;
      height: 3rem;
      background: var(--color-primary);
      color: #fff;
      border-radius: 10px;
      font-size: 1.25rem;
      font-weight: 700;
      margin-bottom: 1rem;
    }

    .login-header h1 {
      font-size: 1.375rem;
      font-weight: 700;
      margin-bottom: 0.25rem;
    }

    .login-header p {
      color: var(--color-gray-500);
      font-size: 0.9375rem;
    }

    .login-hint {
      text-align: center;
      font-size: 0.875rem;
      color: var(--color-gray-500);
      margin-top: 1.5rem;
    }

    .auth-link {
      color: var(--color-primary);
      text-decoration: none;
      font-weight: 600;
    }

    .auth-link:hover {
      text-decoration: underline;
    }
  `],
})
export class LoginComponent {
  email = '';
  password = '';
  submitting = signal(false);

  constructor(
    private api: ApiService,
    private auth: AuthService,
    private notify: NotificationService,
    private router: Router
  ) {}

  login(): void {
    if (!this.email.trim()) {
      this.notify.error('Please enter an email address');
      return;
    }
    if (!this.password) {
      this.notify.error('Please enter your password');
      return;
    }

    this.submitting.set(true);
    this.api.login(this.email.trim(), this.password).subscribe({
      next: (res) => {
        this.auth.setAuth(res.access_token, res.user.email, res.user.name);
        this.submitting.set(false);
        this.notify.success('Signed in successfully');
        this.router.navigate(['/products']);
      },
      error: (err) => {
        this.submitting.set(false);
        const msg =
          err?.error?.error || 'Invalid email or password';
        this.notify.error(msg);
      },
    });
  }
}
