import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subject, of } from 'rxjs';
import { catchError, debounceTime, distinctUntilChanged, switchMap } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { NotificationService } from '../../../core/services/notification.service';
import { Product } from '../../../core/models/product.model';

interface CatalogFilters {
  query: string;
  category: string;
}

@Component({
  selector: 'app-product-list',
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <div class="catalog-heading">
      <div>
        <span class="eyebrow">Find something you’ll love</span>
        <h1>Shop the catalog</h1>
        <p>Thoughtful finds, with the details you need to choose well.</p>
      </div>
      @if (!loading() && !loadError()) {
        <span class="result-count">{{ products().length }} {{ products().length === 1 ? 'product' : 'products' }}</span>
      }
    </div>

    <div class="catalog-toolbar">
      <label class="search-box">
        <span class="search-icon" aria-hidden="true">⌕</span>
        <input
          type="search"
          class="form-control"
          placeholder="Search products"
          aria-label="Search products"
          [ngModel]="searchQuery()"
          (ngModelChange)="onSearch($event)"
        />
        @if (searchQuery()) {
          <button class="clear-search" type="button" aria-label="Clear search" (click)="onSearch('')">×</button>
        }
      </label>

      <button
        class="filter-toggle"
        type="button"
        (click)="toggleFilters()"
        [attr.aria-expanded]="filterPanelOpen()"
        aria-controls="catalog-filters"
      >
        <span aria-hidden="true">☷</span> Filters
        @if (selectedCategory()) { <span class="filter-count">1</span> }
      </button>

      <div id="catalog-filters" class="filter-panel" [class.open]="filterPanelOpen()">
        <div class="category-chips" aria-label="Filter by category">
          <button type="button" class="chip" [class.active]="!selectedCategory()" (click)="filterByCategory('')">All products</button>
          @for (category of categories(); track category) {
            <button type="button" class="chip" [class.active]="selectedCategory() === category" (click)="filterByCategory(category)">{{ category }}</button>
          }
        </div>
        <label class="sort-control">
          <span>Sort by</span>
          <select class="form-control" [ngModel]="sortOption()" (ngModelChange)="sortOption.set($event)">
            <option value="recommended">Recommended</option>
            <option value="name">Name, A to Z</option>
            <option value="price-low">Price, low to high</option>
            <option value="price-high">Price, high to low</option>
          </select>
        </label>
      </div>
    </div>

    @if (loading()) {
      <div class="product-grid" aria-label="Loading products">
        @for (item of [1, 2, 3, 4, 5, 6, 7, 8]; track item) {
          <div class="card product-card skeleton-card">
            <div class="skeleton product-skeleton-image"></div>
            <div class="product-body">
              <div class="skeleton skeleton-line short"></div>
              <div class="skeleton skeleton-line"></div>
              <div class="skeleton skeleton-line medium"></div>
              <div class="skeleton skeleton-line"></div>
            </div>
          </div>
        }
      </div>
    } @else if (loadError()) {
      <div class="error-panel">
        <h2>We couldn’t load the products.</h2>
        <p>Please check your connection and try again.</p>
        <button class="btn btn-primary" type="button" (click)="reload()">Try again</button>
      </div>
    } @else if (visibleProducts().length > 0) {
      <div class="product-grid">
        @for (product of visibleProducts(); track product.id) {
          <article class="card product-card" [class.out-of-stock]="isOutOfStock(product.id)">
            <a class="product-image" [routerLink]="['/products', product.id]" [attr.aria-label]="'View ' + product.name">
              @if (product.image_url && !imageFailed()[product.id]) {
                <img [src]="product.image_url" [alt]="product.name" loading="lazy" (error)="markImageFailed(product.id)" />
              } @else {
                <span class="product-icon" aria-hidden="true">{{ product.category.charAt(0).toUpperCase() }}</span>
              }
              @if (isOutOfStock(product.id)) {
                <span class="oos-banner">Out of stock</span>
              }
            </a>
            <div class="product-body">
              <span class="product-category">{{ product.category }}</span>
              <a [routerLink]="['/products', product.id]" class="product-name">{{ product.name }}</a>
              <p class="product-description">{{ product.description || 'A closer look at the details.' }}</p>
              <div class="product-footer">
                <span class="product-price">\${{ product.price.toFixed(2) }}</span>
                @if (!isOutOfStock(product.id)) {
                  <button class="btn btn-primary btn-sm" type="button" (click)="addToCart(product)" [attr.aria-label]="'Add ' + product.name + ' to cart'">Add to cart</button>
                } @else if (watchedProducts()[product.id]) {
                  <button class="btn btn-notify-active btn-sm" type="button" (click)="unwatchProduct(product.id)">Watching</button>
                } @else {
                  <button class="btn btn-notify btn-sm" type="button" (click)="watchProduct(product.id)">Notify me</button>
                }
              </div>
            </div>
          </article>
        }
      </div>
    } @else {
      <div class="empty-state no-results">
        <span class="empty-mark" aria-hidden="true">⌕</span>
        <h3>No products found</h3>
        <p>Try a different search or clear your selected category.</p>
        <button class="btn btn-secondary" type="button" (click)="clearFilters()">Clear filters</button>
      </div>
    }
  `,
  styles: [`
    .catalog-heading { display: flex; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.6rem; }
    .catalog-heading .eyebrow { display: block; margin-bottom: 0.45rem; color: var(--color-primary); font-size: 0.72rem; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
    .catalog-heading h1 { color: var(--color-gray-900); font-family: var(--font-display); font-size: clamp(2rem, 4vw, 2.8rem); font-weight: 800; letter-spacing: -0.065em; line-height: 1.1; }
    .catalog-heading p { margin-top: 0.5rem; color: var(--color-gray-500); }
    .result-count { padding-bottom: 0.2rem; color: var(--color-gray-500); font-size: 0.85rem; font-weight: 600; white-space: nowrap; }
    .catalog-toolbar { margin-bottom: 1.5rem; }
    .search-box { position: relative; display: flex; max-width: 480px; align-items: center; }
    .search-box .form-control { min-height: 50px; padding-left: 2.75rem; padding-right: 2.75rem; border-color: var(--color-gray-200); box-shadow: var(--shadow-sm); }
    .search-icon { position: absolute; left: 0.9rem; z-index: 1; color: var(--color-gray-500); font-size: 1.6rem; line-height: 1; transform: rotate(-20deg); }
    .clear-search { position: absolute; right: 0.5rem; display: grid; width: 36px; height: 36px; place-items: center; border: 0; border-radius: 50%; background: transparent; color: var(--color-gray-500); cursor: pointer; font-size: 1.3rem; }
    .filter-toggle { display: none; }
    .filter-panel { display: flex; align-items: center; justify-content: space-between; gap: 1rem; margin-top: 1rem; }
    .category-chips { display: flex; flex: 1; flex-wrap: wrap; gap: 0.5rem; }
    .chip { min-height: 40px; padding: 0.4rem 0.9rem; border: 1px solid var(--color-gray-200); border-radius: 999px; background: #fff; color: var(--color-gray-600); cursor: pointer; font-size: 0.82rem; font-weight: 700; transition: all var(--transition); }
    .chip:hover { border-color: var(--color-primary); color: var(--color-primary); }
    .chip.active { border-color: var(--color-primary); background: var(--color-primary); color: #fff; }
    .sort-control { display: flex; flex: 0 0 auto; align-items: center; gap: 0.6rem; color: var(--color-gray-500); font-size: 0.81rem; font-weight: 700; }
    .sort-control .form-control { width: 175px; min-height: 42px; padding-block: 0.4rem; font-size: 0.82rem; }
    .product-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
    .product-card { display: flex; min-width: 0; flex-direction: column; overflow: hidden; transition: transform var(--transition), box-shadow var(--transition); }
    .product-card:hover { box-shadow: var(--shadow); transform: translateY(-3px); }
    .product-image { position: relative; display: grid; aspect-ratio: 1 / 0.86; place-items: center; overflow: hidden; background: #f0f0eb; }
    .product-image img { width: 100%; height: 100%; object-fit: cover; transition: transform 300ms ease; }
    .product-card:hover .product-image img { transform: scale(1.035); }
    .product-icon { color: rgba(23, 72, 63, 0.54); font-family: var(--font-display); font-size: 5rem; font-weight: 800; }
    .product-body { display: flex; flex: 1; flex-direction: column; padding: 1rem 1.05rem 1.05rem; }
    .product-category { overflow: hidden; margin-bottom: 0.25rem; color: var(--color-gray-500); font-size: 0.68rem; font-weight: 800; letter-spacing: 0.1em; text-overflow: ellipsis; text-transform: uppercase; white-space: nowrap; }
    .product-name { display: -webkit-box; min-height: 2.7em; overflow: hidden; color: var(--color-gray-900); font-family: var(--font-display); font-size: 1rem; font-weight: 800; letter-spacing: -0.035em; line-height: 1.35; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
    .product-name:hover { color: var(--color-primary); }
    .product-description { min-height: 2.8em; overflow: hidden; margin: 0.35rem 0 0.9rem; color: var(--color-gray-500); font-size: 0.82rem; line-height: 1.45; text-overflow: ellipsis; }
    .product-footer { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: auto; }
    .product-price { color: var(--color-gray-900); font-size: 1.05rem; font-weight: 800; white-space: nowrap; }
    .out-of-stock .product-image img { opacity: 0.72; }
    .oos-banner { position: absolute; top: 0.75rem; right: 0.75rem; padding: 0.3rem 0.65rem; border-radius: 999px; background: rgba(24, 33, 29, 0.84); color: white; font-size: 0.69rem; font-weight: 800; letter-spacing: 0.04em; text-transform: uppercase; }
    .btn-notify { border-color: var(--color-primary); background: white; color: var(--color-primary); }
    .btn-notify:hover:not(:disabled) { background: var(--color-primary-light); }
    .btn-notify-active { border-color: var(--color-success); background: var(--color-success); color: white; }
    .skeleton-card { pointer-events: none; }
    .product-skeleton-image { aspect-ratio: 1 / 0.86; border-radius: 0; }
    .skeleton-card .product-body { gap: 0.7rem; }
    .skeleton-line { height: 0.85rem; }
    .skeleton-line.short { width: 38%; }
    .skeleton-line.medium { width: 70%; }
    .no-results { margin-top: 1rem; border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
    .empty-mark { display: grid; width: 54px; height: 54px; place-items: center; margin: 0 auto 1rem; border-radius: 50%; background: var(--color-gray-100); color: var(--color-gray-500); font-size: 2rem; }
    @media (max-width: 1050px) { .product-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    @media (max-width: 760px) {
      .catalog-heading { align-items: flex-start; }
      .filter-toggle { display: inline-flex; min-height: 44px; align-items: center; justify-content: center; gap: 0.4rem; margin-top: 0.8rem; padding: 0.5rem 0.85rem; border: 1px solid var(--color-gray-300); border-radius: var(--radius); background: #fff; color: var(--color-gray-700); cursor: pointer; font-size: 0.84rem; font-weight: 700; }
      .filter-count { display: grid; width: 20px; height: 20px; place-items: center; border-radius: 50%; background: var(--color-primary); color: #fff; font-size: 0.7rem; }
      .filter-panel { display: none; align-items: stretch; flex-direction: column; padding: 0.9rem; border: 1px solid var(--color-gray-200); border-radius: var(--radius-lg); background: #fff; }
      .filter-panel.open { display: flex; }
      .category-chips { gap: 0.45rem; }
      .sort-control { justify-content: space-between; }
      .sort-control .form-control { width: min(68%, 240px); }
      .product-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
      .product-body { padding: 0.8rem; }
      .product-footer { align-items: flex-start; flex-direction: column; }
      .product-footer .btn { width: 100%; }
      .product-description { font-size: 0.78rem; }
    }
    @media (min-width: 761px) { .filter-toggle { display: none; } }
    @media (max-width: 390px) {
      .catalog-heading h1 { font-size: 1.8rem; }
      .catalog-heading p { max-width: 250px; font-size: 0.89rem; }
      .product-grid { gap: 0.55rem; }
      .product-body { padding: 0.7rem; }
      .product-name { font-size: 0.91rem; }
      .product-price { font-size: 0.97rem; }
      .product-footer .btn { min-height: 44px; padding-inline: 0.45rem; font-size: 0.78rem; }
    }
  `],
})
export class ProductListComponent implements OnInit {
  readonly products = signal<Product[]>([]);
  readonly categories = signal<string[]>([]);
  readonly loading = signal(true);
  readonly loadError = signal(false);
  readonly searchQuery = signal('');
  readonly selectedCategory = signal('');
  readonly sortOption = signal('recommended');
  readonly filterPanelOpen = signal(false);
  readonly stockMap = signal<Record<string, number>>({});
  readonly watchedProducts = signal<Record<string, boolean>>({});
  readonly imageFailed = signal<Record<string, boolean>>({});
  readonly visibleProducts = computed(() => {
    const products = [...this.products()];
    switch (this.sortOption()) {
      case 'name': return products.sort((a, b) => a.name.localeCompare(b.name));
      case 'price-low': return products.sort((a, b) => a.price - b.price);
      case 'price-high': return products.sort((a, b) => b.price - a.price);
      default: return products;
    }
  });

  private readonly destroyRef = inject(DestroyRef);
  private readonly searchSubject = new Subject<CatalogFilters>();

  constructor(
    private readonly api: ApiService,
    public readonly auth: AuthService,
    private readonly cart: CartService,
    private readonly notify: NotificationService,
    private readonly route: ActivatedRoute,
    private readonly router: Router
  ) {}

  ngOnInit(): void {
    this.searchSubject
      .pipe(
        debounceTime(280),
        distinctUntilChanged((a, b) => a.query === b.query && a.category === b.category),
        switchMap((filters) => {
          const params: { category?: string; search?: string } = {};
          if (filters.category) params.category = filters.category;
          if (filters.query) params.search = filters.query;
          this.loading.set(true);
          this.loadError.set(false);
          return this.api.getProducts(params).pipe(
            catchError(() => {
              this.loading.set(false);
              this.loadError.set(true);
              this.notify.error('Failed to load products');
              return of(null);
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((result) => {
        if (!result) return;
        this.products.set(result.items);
        this.loading.set(false);
        this.loadError.set(false);
        this.imageFailed.set({});
        this.loadInventoryForProducts(result.items);
      });

    this.route.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.selectedCategory.set(params.get('category') ?? '');
        this.requestProducts();
      });

    this.loadCategories();
  }

  private requestProducts(): void {
    this.searchSubject.next({ query: this.searchQuery().trim(), category: this.selectedCategory() });
  }

  reload(): void {
    this.searchSubject.next({ query: this.searchQuery().trim(), category: this.selectedCategory() });
  }

  private loadInventoryForProducts(products: Product[]): void {
    if (products.length === 0) {
      this.stockMap.set({});
      return;
    }
    this.api
      .getBatchInventory(products.map((product) => product.id))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (inventoryMap) => {
          const stock: Record<string, number> = {};
          for (const product of products) {
            stock[product.id] = inventoryMap[product.id]?.available ?? 0;
          }
          this.stockMap.set(stock);
          const sorted = [...this.products()].sort((a, b) => (stock[a.id] === 0 ? 1 : 0) - (stock[b.id] === 0 ? 1 : 0));
          this.products.set(sorted);
        },
        error: () => {
          const stock: Record<string, number> = {};
          for (const product of products) stock[product.id] = -1;
          this.stockMap.set(stock);
        },
      });
  }

  isOutOfStock(productId: string): boolean {
    return this.stockMap()[productId] === 0;
  }

  markImageFailed(productId: string): void {
    this.imageFailed.update((images) => ({ ...images, [productId]: true }));
  }

  watchProduct(productId: string): void {
    const email = this.auth.email();
    if (!email) {
      this.notify.error('Please sign in to get stock notifications');
      return;
    }
    this.api.watchStock(productId, email).subscribe({
      next: () => {
        this.watchedProducts.update((watched) => ({ ...watched, [productId]: true }));
        this.notify.success('We’ll let you know when this item is back in stock');
      },
      error: () => this.notify.error('Failed to subscribe to notifications'),
    });
  }

  unwatchProduct(productId: string): void {
    const email = this.auth.email();
    if (!email) return;
    this.api.unwatchStock(productId, email).subscribe({
      next: () => {
        this.watchedProducts.update((watched) => ({ ...watched, [productId]: false }));
        this.notify.success('Stock notification removed');
      },
      error: () => this.notify.error('Failed to unsubscribe'),
    });
  }

  private loadCategories(): void {
    this.api
      .getCategories()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ next: (result) => this.categories.set(result.categories) });
  }

  onSearch(query: string): void {
    this.searchQuery.set(query);
    this.requestProducts();
  }

  toggleFilters(): void {
    this.filterPanelOpen.update((open) => !open);
  }

  filterByCategory(category: string): void {
    this.selectedCategory.set(category);
    this.filterPanelOpen.set(false);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: category || null },
      queryParamsHandling: 'merge',
    });
    this.requestProducts();
  }

  clearFilters(): void {
    this.searchQuery.set('');
    this.filterByCategory('');
  }

  addToCart(product: Product): void {
    this.cart.addItem(product.id, product.name, product.price, product.image_url);
    this.notify.success(`${product.name} added to cart`);
  }
}
