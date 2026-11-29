import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { Product } from '../../core/models/product.model';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero-section">
      <div class="hero-copy">
        <span class="eyebrow"><span class="eyebrow-dot"></span> Welcome to NexuShop</span>
        <h1>A little easier to find your next favorite.</h1>
        <p>Explore the catalog, browse by category, and keep every order close at hand.</p>
        <div class="hero-actions">
          <a routerLink="/products" class="btn btn-primary btn-lg">Explore the shop <span aria-hidden="true">→</span></a>
          <a class="text-link" href="#shop-by-category">Browse categories <span aria-hidden="true">↓</span></a>
        </div>
        <div class="hero-promises" aria-label="NexuShop features">
          <span><span aria-hidden="true">✓</span> A growing catalog</span>
          <span><span aria-hidden="true">✓</span> Stock updates</span>
          <span><span aria-hidden="true">✓</span> Order tracking</span>
        </div>
      </div>

      <div class="hero-visual" aria-label="A featured product from the catalog">
        <div class="hero-orbit orbit-one"></div>
        <div class="hero-orbit orbit-two"></div>
        <div class="hero-card">
          @if (featuredProducts().length > 0) {
            @let product = featuredProducts()[0];
            <a class="hero-product-image" [routerLink]="['/products', product.id]" [attr.aria-label]="'View ' + product.name">
              @if (product.image_url && !imageFailed()[product.id]) {
                <img [src]="product.image_url" [alt]="product.name" (error)="markImageFailed(product.id)" />
              } @else {
                <span class="hero-image-fallback">{{ product.category.charAt(0).toUpperCase() }}</span>
              }
            </a>
            <div class="hero-product-copy">
              <span class="product-category">{{ product.category }}</span>
              <h2>{{ product.name }}</h2>
              <div class="hero-product-foot">
                <span class="product-price">\${{ product.price.toFixed(2) }}</span>
                <a [routerLink]="['/products', product.id]" class="round-arrow" [attr.aria-label]="'View ' + product.name">↗</a>
              </div>
            </div>
          } @else if (loading()) {
            <div class="hero-skeleton skeleton"></div>
            <div class="hero-product-copy">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line medium"></div>
            </div>
          } @else {
            <div class="hero-empty-art" aria-hidden="true"><span>N</span></div>
            <div class="hero-product-copy">
              <span class="product-category">Made for exploring</span>
              <h2>Discover the catalog</h2>
              <div class="hero-product-foot">
                <span class="hero-empty-note">Your next find is waiting.</span>
                <a routerLink="/products" class="round-arrow" aria-label="Explore products">↗</a>
              </div>
            </div>
          }
          <span class="card-caption">A good place to start</span>
        </div>
        <span class="visual-stamp" aria-hidden="true">N<span>•</span>S</span>
      </div>
    </section>

    <section class="browse-section" id="shop-by-category">
      <div class="section-heading">
        <div>
          <span class="eyebrow">Find your way</span>
          <h2>Browse by category</h2>
        </div>
        <a routerLink="/products" class="text-link">View all products <span aria-hidden="true">→</span></a>
      </div>

      @if (categories().length > 0) {
        <div class="category-grid">
          @for (category of categories(); track category; let index = $index) {
            <a class="category-card" [class]="'category-card tone-' + (index % 4)" routerLink="/products" [queryParams]="{ category: category }">
              <span class="category-mark" aria-hidden="true">{{ category.charAt(0).toUpperCase() }}</span>
              <span class="category-name">{{ category }}</span>
              <span class="category-arrow" aria-hidden="true">↗</span>
            </a>
          }
        </div>
      } @else if (categoryError()) {
        <div class="category-error">
          <p>Categories are unavailable right now.</p>
          <button class="btn btn-secondary btn-sm" type="button" (click)="loadCategories()">Try again</button>
        </div>
      } @else {
        <div class="category-skeletons" aria-label="Loading categories">
          @for (item of [1, 2, 3, 4]; track item) { <div class="skeleton"></div> }
        </div>
      }
    </section>

    <section class="featured-section">
      <div class="section-heading">
        <div>
          <span class="eyebrow">Straight from the catalog</span>
          <h2>Take a closer look</h2>
        </div>
        <a routerLink="/products" class="text-link">Shop everything <span aria-hidden="true">→</span></a>
      </div>

      @if (loading()) {
        <div class="featured-grid">
          @for (item of [1, 2, 3, 4]; track item) {
            <div class="featured-skeleton card">
              <div class="skeleton featured-skeleton-image"></div>
              <div class="featured-skeleton-copy"><div class="skeleton skeleton-line short"></div><div class="skeleton skeleton-line"></div></div>
            </div>
          }
        </div>
      } @else if (loadError()) {
        <div class="error-panel">
          <h3>We couldn't load the catalog.</h3>
          <p>Try again in a moment, or browse the shop directly.</p>
          <button class="btn btn-secondary" type="button" (click)="loadFeatured()">Try again</button>
        </div>
      } @else if (featuredProducts().length > 0) {
        <div class="featured-grid">
          @for (product of featuredProducts(); track product.id) {
            <article class="featured-card card">
              <a class="featured-image" [routerLink]="['/products', product.id]" [attr.aria-label]="'View ' + product.name">
                @if (product.image_url && !imageFailed()[product.id]) {
                  <img [src]="product.image_url" [alt]="product.name" loading="lazy" (error)="markImageFailed(product.id)" />
                } @else {
                  <span class="featured-image-fallback">{{ product.category.charAt(0).toUpperCase() }}</span>
                }
              </a>
              <div class="featured-card-copy">
                <span class="product-category">{{ product.category }}</span>
                <a [routerLink]="['/products', product.id]" class="featured-name">{{ product.name }}</a>
                <span class="product-price">\${{ product.price.toFixed(2) }}</span>
              </div>
            </article>
          }
        </div>
      } @else {
        <div class="empty-state catalog-empty">
          <h3>The catalog is ready for its first product.</h3>
          <p>Check back soon to see what’s new.</p>
        </div>
      }
    </section>
  `,
  styles: [`
    .hero-section {
      position: relative;
      display: grid;
      min-height: 430px;
      grid-template-columns: minmax(0, 1.04fr) minmax(320px, 0.96fr);
      align-items: center;
      gap: clamp(2rem, 6vw, 5rem);
      overflow: hidden;
      padding: clamp(2rem, 6vw, 4.75rem) clamp(1.25rem, 5.5vw, 4.5rem);
      border: 1px solid #e5e2da;
      border-radius: var(--radius-xl);
      background: #f2f1eb;
    }
    .hero-copy { position: relative; z-index: 1; max-width: 610px; }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--color-primary);
      font-size: 0.75rem;
      font-weight: 800;
      letter-spacing: 0.11em;
      text-transform: uppercase;
    }
    .eyebrow-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--color-accent); }
    .hero-copy h1 {
      max-width: 590px;
      margin: 1rem 0 1.15rem;
      color: var(--color-gray-900);
      font-family: var(--font-display);
      font-size: clamp(2.45rem, 5vw, 4.35rem);
      font-weight: 800;
      letter-spacing: -0.075em;
      line-height: 1.04;
    }
    .hero-copy > p { max-width: 465px; color: var(--color-gray-600); font-size: 1.06rem; line-height: 1.65; }
    .hero-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 1.3rem; margin-top: 1.65rem; }
    .text-link { display: inline-flex; min-height: 44px; align-items: center; gap: 0.45rem; color: var(--color-primary); font-size: 0.9rem; font-weight: 800; }
    .text-link:hover { gap: 0.65rem; }
    .hero-promises { display: flex; flex-wrap: wrap; gap: 0.7rem 1.25rem; margin-top: 2rem; color: var(--color-gray-600); font-size: 0.8rem; font-weight: 600; }
    .hero-promises span span { margin-right: 0.3rem; color: var(--color-primary); font-weight: 800; }
    .hero-visual { position: relative; display: grid; min-height: 330px; place-items: center; }
    .hero-orbit { position: absolute; border: 1px solid rgba(23, 72, 63, 0.12); border-radius: 50%; }
    .orbit-one { width: min(32vw, 350px); aspect-ratio: 1; }
    .orbit-two { width: min(25vw, 270px); aspect-ratio: 1; }
    .hero-card { position: relative; z-index: 1; width: min(100%, 310px); overflow: hidden; border: 1px solid rgba(255, 255, 255, 0.9); border-radius: 19px; background: #fff; box-shadow: 0 24px 60px rgba(31, 44, 37, 0.15); transform: rotate(2deg); }
    .hero-product-image,
    .hero-empty-art { display: grid; height: 230px; place-items: center; overflow: hidden; background: #e8eee9; }
    .hero-product-image img { width: 100%; height: 100%; object-fit: cover; }
    .hero-image-fallback { color: rgba(23, 72, 63, 0.72); font-family: var(--font-display); font-size: 6rem; font-weight: 800; }
    .hero-empty-art { background: #e8eee9; }
    .hero-empty-art span { display: grid; width: 116px; height: 116px; place-items: center; border: 1px solid rgba(23, 72, 63, 0.25); border-radius: 50%; color: var(--color-primary); font-family: var(--font-display); font-size: 4rem; font-weight: 800; }
    .hero-product-copy { padding: 1.2rem 1.35rem 1.1rem; }
    .product-category { display: block; margin-bottom: 0.3rem; color: var(--color-gray-500); font-size: 0.69rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
    .hero-product-copy h2 { overflow: hidden; margin: 0; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1.25rem; font-weight: 800; letter-spacing: -0.04em; text-overflow: ellipsis; white-space: nowrap; }
    .hero-product-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 0.85rem; }
    .product-price { color: var(--color-gray-900); font-size: 1.02rem; font-weight: 800; }
    .hero-empty-note { color: var(--color-gray-500); font-size: 0.85rem; }
    .round-arrow { display: grid; width: 38px; height: 38px; place-items: center; border-radius: 50%; background: var(--color-primary); color: white; font-size: 1.15rem; }
    .round-arrow:hover { background: var(--color-primary-dark); color: white; }
    .card-caption { position: absolute; top: 0.7rem; right: 0.7rem; z-index: 2; padding: 0.4rem 0.6rem; border-radius: 999px; background: rgba(255,255,255,0.92); color: var(--color-gray-700); font-size: 0.65rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
    .visual-stamp { position: absolute; right: 1%; bottom: 4%; display: grid; width: 54px; height: 54px; place-items: center; border: 1px solid rgba(23, 72, 63, 0.25); border-radius: 50%; color: var(--color-primary); font-family: var(--font-display); font-size: 0.72rem; font-weight: 800; transform: rotate(-12deg); }
    .visual-stamp span { margin-inline: 0.15rem; color: var(--color-accent); }
    .browse-section,
    .featured-section { margin-top: clamp(3.25rem, 7vw, 5.5rem); }
    .section-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.35rem; }
    .section-heading .eyebrow { margin-bottom: 0.3rem; }
    .section-heading h2 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(1.45rem, 2.4vw, 1.9rem); font-weight: 800; letter-spacing: -0.055em; line-height: 1.2; }
    .category-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.85rem; }
    .category-card { position: relative; display: flex; min-height: 134px; align-items: end; overflow: hidden; padding: 1.1rem; border: 1px solid transparent; border-radius: var(--radius-lg); color: var(--color-gray-900); transition: transform var(--transition), box-shadow var(--transition); }
    .category-card:hover { color: var(--color-gray-900); box-shadow: var(--shadow); transform: translateY(-3px); }
    .tone-0 { background: #e6eee8; }
    .tone-1 { background: #f2e7dc; }
    .tone-2 { background: #e9e8f0; }
    .tone-3 { background: #eeeadb; }
    .category-mark { position: absolute; top: 0.45rem; right: 0.75rem; color: rgba(23, 72, 63, 0.14); font-family: var(--font-display); font-size: 5.3rem; font-weight: 800; letter-spacing: -0.1em; line-height: 1; }
    .category-name { position: relative; z-index: 1; max-width: calc(100% - 32px); overflow-wrap: anywhere; font-family: var(--font-display); font-size: 1rem; font-weight: 800; }
    .category-arrow { position: absolute; right: 1rem; bottom: 1.05rem; display: grid; width: 30px; height: 30px; place-items: center; border: 1px solid rgba(23, 72, 63, 0.18); border-radius: 50%; color: var(--color-primary); }
    .category-skeletons { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.85rem; }
    .category-skeletons .skeleton { min-height: 134px; }
    .category-error { display: flex; align-items: center; flex-wrap: wrap; gap: 1rem; color: var(--color-gray-500); }
    .category-error p { margin: 0; }
    .featured-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .featured-card { overflow: hidden; transition: transform var(--transition), box-shadow var(--transition); }
    .featured-card:hover { box-shadow: var(--shadow); transform: translateY(-3px); }
    .featured-image { display: grid; aspect-ratio: 1.08 / 0.84; place-items: center; overflow: hidden; background: #f0f0eb; }
    .featured-image img { width: 100%; height: 100%; object-fit: cover; transition: transform 300ms ease; }
    .featured-card:hover .featured-image img { transform: scale(1.04); }
    .featured-image-fallback { color: rgba(23, 72, 63, 0.55); font-family: var(--font-display); font-size: 4rem; font-weight: 800; }
    .featured-card-copy { display: flex; flex-direction: column; align-items: flex-start; padding: 0.95rem 1rem 1rem; }
    .featured-name { max-width: 100%; min-height: 2.7em; overflow: hidden; margin-bottom: 0.45rem; color: var(--color-gray-900); font-family: var(--font-display); font-size: 0.98rem; font-weight: 800; letter-spacing: -0.025em; text-overflow: ellipsis; }
    .featured-name:hover { color: var(--color-primary); }
    .featured-skeleton { overflow: hidden; }
    .featured-skeleton-image { aspect-ratio: 1.08 / 0.84; border-radius: 0; }
    .featured-skeleton-copy { display: grid; gap: 0.75rem; padding: 1rem; }
    .skeleton-line { height: 0.85rem; }
    .skeleton-line.short { width: 42%; }
    .skeleton-line.medium { width: 68%; }
    .hero-skeleton { height: 230px; border-radius: 0; }
    .catalog-empty { border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    @media (max-width: 900px) {
      .hero-section { min-height: 390px; grid-template-columns: minmax(0, 1fr) minmax(250px, 0.85fr); gap: 1.5rem; padding-inline: clamp(1.5rem, 5vw, 3rem); }
      .hero-visual { min-height: 290px; }
      .hero-product-image, .hero-empty-art, .hero-skeleton { height: 195px; }
      .category-grid, .category-skeletons, .featured-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 620px) {
      .hero-section { min-height: 0; grid-template-columns: 1fr; gap: 0.75rem; padding: 1.7rem 1.2rem 1.2rem; border-radius: 18px; }
      .hero-copy h1 { max-width: 480px; font-size: clamp(2.45rem, 11vw, 3.5rem); }
      .hero-copy > p { font-size: 0.98rem; }
      .hero-actions { align-items: flex-start; flex-direction: column; gap: 0.65rem; }
      .hero-promises { gap: 0.45rem 0.9rem; margin-top: 1.1rem; font-size: 0.75rem; }
      .hero-visual { min-height: 275px; margin-top: 0.25rem; }
      .hero-card { width: min(84%, 300px); }
      .hero-product-image, .hero-empty-art, .hero-skeleton { height: 180px; }
      .orbit-one { width: min(78vw, 300px); }
      .orbit-two { width: min(62vw, 235px); }
      .visual-stamp { right: 2%; bottom: 3%; }
      .section-heading { align-items: flex-start; }
      .section-heading > a { align-self: end; gap: 0.2rem; font-size: 0.8rem; white-space: nowrap; }
      .category-grid, .category-skeletons { gap: 0.65rem; }
      .category-card, .category-skeletons .skeleton { min-height: 112px; }
      .category-card { padding: 0.8rem; }
      .category-mark { top: 0.3rem; right: 0.5rem; font-size: 4.3rem; }
      .category-name { font-size: 0.88rem; }
      .category-arrow { right: 0.7rem; bottom: 0.7rem; width: 26px; height: 26px; }
      .featured-grid { gap: 0.65rem; }
      .featured-card-copy { padding: 0.75rem; }
      .featured-name { font-size: 0.89rem; }
      .product-price { font-size: 0.95rem; }
    }
    @media (max-width: 370px) {
      .hero-promises { display: grid; }
      .section-heading > a { font-size: 0.73rem; }
      .category-card, .category-skeletons .skeleton { min-height: 100px; }
    }
  `],
})
export class HomeComponent implements OnInit {
  readonly featuredProducts = signal<Product[]>([]);
  readonly categories = signal<string[]>([]);
  readonly imageFailed = signal<Record<string, boolean>>({});
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly categoryError = signal(false);

  private readonly destroyRef = inject(DestroyRef);

  constructor(private readonly api: ApiService) {}

  ngOnInit(): void {
    this.loadFeatured();
    this.loadCategories();
  }

  loadFeatured(): void {
    this.loading.set(true);
    this.loadError.set(false);
    this.api
      .getProducts({ per_page: 4 })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => {
          this.featuredProducts.set(result.items);
          this.loading.set(false);
        },
        error: () => {
          this.loading.set(false);
          this.loadError.set(true);
        },
      });
  }

  loadCategories(): void {
    this.categoryError.set(false);
    this.api
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (result) => this.categories.set(result.categories),
        error: () => this.categoryError.set(true),
      });
  }

  markImageFailed(productId: string): void {
    this.imageFailed.update((images) => ({ ...images, [productId]: true }));
  }
}
