"""Idempotently seed the database with the NexuShop demo catalog and stock."""

import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.main import create_app
from app.extensions import db
from app.models import Product

PRODUCTS = json.loads(
    Path(__file__).with_name("demo-products.json").read_text(encoding="utf-8")
)


def seed_inventory(products):
    """Add starter stock for demo products without resetting existing quantities."""
    inventory_url = os.environ.get(
        "INVENTORY_SERVICE_URL", "http://localhost:8003"
    ).rstrip("/")
    seeded = 0
    existing = 0

    for product in products:
        try:
            with urlopen(f"{inventory_url}/inventory/{product.id}", timeout=2):
                existing += 1
                continue
        except HTTPError as error:
            if error.code != 404:
                print(f"Could not check stock for {product.name}: {error}")
                continue
        except URLError as error:
            print(f"Inventory service is unavailable; stock was not seeded: {error}")
            return

        payload = json.dumps({"product_id": product.id, "quantity": 24}).encode()
        request = Request(
            f"{inventory_url}/inventory",
            data=payload,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        try:
            with urlopen(request, timeout=2):
                seeded += 1
        except (HTTPError, URLError) as error:
            print(f"Could not seed stock for {product.name}: {error}")

    print(
        f"Seeded stock for {seeded} products; left {existing} existing entries alone."
    )


def seed():
    app = create_app()
    with app.app_context():
        products = []
        added = 0
        fixed_images = 0

        for product_data in PRODUCTS:
            product = Product.query.filter_by(name=product_data["name"]).first()
            if product is None:
                product = Product(**product_data)
                db.session.add(product)
                added += 1
            elif not product.image_url or "example.com" in product.image_url:
                product.image_url = product_data["image_url"]
                fixed_images += 1
            products.append(product)

        db.session.commit()
        print(
            f"Demo catalog ready: {len(products)} products "
            f"({added} added, {fixed_images} placeholder images fixed)."
        )
        seed_inventory(products)


if __name__ == "__main__":
    seed()
