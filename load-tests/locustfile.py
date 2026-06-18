"""
NexuShop Load Tests -- Locust

Simulates realistic e-commerce traffic patterns:
  - 60% product browsing (public, no auth)
  - 20% authenticated order placement (full saga)
  - 15% search and category filtering
  -  5% auth flow (register / login)

Usage:
  pip install -r load-tests/requirements.txt
  locust -f load-tests/locustfile.py --host=http://localhost:8000
  # Open http://localhost:8089 for the Locust web UI
"""

import random
import string

from locust import HttpUser, between, task, events
from locust.exception import StopUser


def random_email():
    tag = "".join(random.choices(string.ascii_lowercase + string.digits, k=8))
    return f"loadtest-{tag}@nexushop.com"


class ShopperUser(HttpUser):
    """Simulates a typical e-commerce shopper."""

    wait_time = between(1, 5)

    def on_start(self):
        self.token = None
        self.email = random_email()
        self.password = "LoadTest123!"
        self.product_ids = []
        self._register_and_login()

    def _register_and_login(self):
        # Register
        self.client.post(
            "/auth/register",
            json={
                "email": self.email,
                "password": self.password,
                "name": "Load Test User",
            },
            name="/auth/register",
        )
        # Login
        resp = self.client.post(
            "/auth/login",
            json={"email": self.email, "password": self.password},
            name="/auth/login",
        )
        if resp.status_code == 200:
            self.token = resp.json().get("access_token")

    def _auth_headers(self):
        if self.token:
            return {"Authorization": f"Bearer {self.token}"}
        return {}

    def _refresh_products(self):
        resp = self.client.get("/products", name="/products")
        if resp.status_code == 200:
            items = resp.json().get("items", [])
            self.product_ids = [p["id"] for p in items]

    # ---- Tasks (weighted by realistic traffic) ----

    @task(12)
    def browse_products(self):
        """Browse the product catalog (most common action)."""
        self.client.get("/products", name="/products")

    @task(3)
    def search_products(self):
        """Search products by keyword."""
        queries = ["keyboard", "mouse", "usb", "desk", "cable", "ssd"]
        q = random.choice(queries)
        self.client.get(f"/products?search={q}", name="/products?search=[query]")

    @task(3)
    def filter_by_category(self):
        """Filter products by category."""
        categories = ["Electronics", "Office", "Audio", "Storage"]
        cat = random.choice(categories)
        self.client.get(f"/products?category={cat}", name="/products?category=[cat]")

    @task(5)
    def view_product_detail(self):
        """View a single product page."""
        if not self.product_ids:
            self._refresh_products()
        if self.product_ids:
            pid = random.choice(self.product_ids)
            self.client.get(f"/products/{pid}", name="/products/[id]")

    @task(3)
    def check_inventory(self):
        """Check inventory for products (batch)."""
        if not self.product_ids:
            self._refresh_products()
        if self.product_ids:
            sample = random.sample(self.product_ids, min(5, len(self.product_ids)))
            self.client.post(
                "/inventory/batch",
                json={"product_ids": sample},
                name="/inventory/batch",
            )

    @task(4)
    def place_order(self):
        """Place an order (triggers full saga)."""
        if not self.token:
            self._register_and_login()
        if not self.product_ids:
            self._refresh_products()
        if not self.product_ids:
            return

        pid = random.choice(self.product_ids)
        # Get product details for order
        resp = self.client.get(f"/products/{pid}", name="/products/[id]")
        if resp.status_code != 200:
            return

        product = resp.json()
        self.client.post(
            "/orders",
            json={
                "customer_email": self.email,
                "items": [
                    {
                        "product_id": pid,
                        "product_name": product.get("name", "Product"),
                        "quantity": random.randint(1, 3),
                        "unit_price": product.get("price", 9.99),
                    }
                ],
            },
            headers=self._auth_headers(),
            name="/orders",
        )

    @task(2)
    def view_orders(self):
        """Check order history."""
        if not self.token:
            return
        self.client.get(
            f"/orders?customer_email={self.email}",
            headers=self._auth_headers(),
            name="/orders?customer_email=[email]",
        )

    @task(1)
    def check_circuits(self):
        """Check circuit breaker status."""
        self.client.get("/gateway/circuits", name="/gateway/circuits")

    @task(1)
    def health_check(self):
        """Hit the health endpoint."""
        self.client.get("/health", name="/health")


class BrowseOnlyUser(HttpUser):
    """Simulates an unauthenticated visitor who only browses."""

    wait_time = between(2, 8)
    weight = 3

    def on_start(self):
        self.product_ids = []

    @task(5)
    def browse_products(self):
        resp = self.client.get("/products", name="/products")
        if resp.status_code == 200:
            items = resp.json().get("items", [])
            self.product_ids = [p["id"] for p in items]

    @task(3)
    def view_product(self):
        if self.product_ids:
            pid = random.choice(self.product_ids)
            self.client.get(f"/products/{pid}", name="/products/[id]")

    @task(2)
    def search(self):
        queries = ["keyboard", "mouse", "monitor", "headphones"]
        self.client.get(
            f"/products?search={random.choice(queries)}",
            name="/products?search=[query]",
        )

    @task(2)
    def check_stock(self):
        if self.product_ids:
            sample = random.sample(self.product_ids, min(3, len(self.product_ids)))
            self.client.post(
                "/inventory/batch",
                json={"product_ids": sample},
                name="/inventory/batch",
            )
