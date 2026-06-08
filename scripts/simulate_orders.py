"""
simulate_orders.py
──────────────────
Script de demostración para el video tutorial.
Simula eventos de pedidos en tiempo real contra la TrackingApi.

Uso:
  pip install requests
  python simulate_orders.py --url http://localhost:5000 --token <JWT_TOKEN>

Para obtener el token, primero haz login:
  python simulate_orders.py --login --url http://localhost:5000
"""

import argparse
import requests
import time
import random
import json
from datetime import datetime, timedelta

CUSTOMERS = [
    "Ana García", "Carlos López", "María Martínez", "José Rodríguez", "Laura Sánchez",
    "Pablo Fernández", "Elena Ruiz", "Diego Torres", "Carmen Jiménez", "Alejandro Moreno",
    "Isabel Navarro", "Rubén Castillo", "Sofía Herrera", "Javier Romero", "Lucía Domínguez"
]
PRODUCTS = [
    "Laptop Pro 15", "Smartphone X12", "Auriculares BT", "Teclado mecánico", "Monitor 4K",
    "Ratón inalámbrico", "Webcam HD", "Disco SSD 1TB", "Tablet 10\"", "Impresora láser",
    "Silla ergonómica", "Hub USB-C", "Cargador rápido", "Altavoz Bluetooth", "Cable HDMI 2m"
]
STATUSES  = ["Pending", "Preparing", "Shipped", "OutForDelivery", "Delivered"]
NOTES     = {
    "Pending":        "Pedido recibido en el sistema",
    "Preparing":      "Preparando en almacén",
    "Shipped":        "Paquete recogido por transportista",
    "OutForDelivery": "En camino a la dirección del cliente",
    "Delivered":      "Entregado con éxito"
}


def get_token(base_url: str, username="admin", password="admin123") -> str:
    resp = requests.post(f"{base_url}/api/auth/login",
                         json={"username": username, "password": password})
    resp.raise_for_status()
    token = resp.json()["token"]
    print(f"✅ Token obtenido para '{username}'")
    return token


def create_order(base_url: str, headers: dict) -> str:
    order = {
        "orderId": f"ORD-{random.randint(1000, 9999)}",
        "customerName": random.choice(CUSTOMERS),
        "product": random.choice(PRODUCTS),
        "status": "Pending",
        "estimatedDelivery": (datetime.utcnow() + timedelta(days=random.randint(1, 5))).isoformat()
    }
    resp = requests.post(f"{base_url}/api/orders", json=order, headers=headers)
    resp.raise_for_status()
    created = resp.json()
    print(f"\n📦 Pedido creado: {created['orderId']} — {created['customerName']} ({created['product']})")
    return created["id"], created["orderId"], created["customerName"]


def update_status(base_url: str, headers: dict, order_id: str, order_ref: str, new_status: str):
    payload = {
        "orderId": order_id,
        "newStatus": new_status,
        "note": NOTES.get(new_status, "")
    }
    resp = requests.patch(f"{base_url}/api/orders/{order_id}/status", json=payload, headers=headers)
    resp.raise_for_status()
    print(f"   🔄 {order_ref} → {new_status} ({NOTES.get(new_status, '')})")


def run_demo(base_url: str, token: str, num_orders: int = 3, delay: float = 2.0):
    headers = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}
    print(f"\n🚀 Iniciando simulación: {num_orders} pedidos con delay de {delay}s entre estados\n")
    print("=" * 60)

    for i in range(num_orders):
        try:
            order_id, order_ref, customer = create_order(base_url, headers)
            time.sleep(delay)

            for status in STATUSES[1:]:  # skip Pending, already set
                update_status(base_url, headers, order_id, order_ref, status)
                time.sleep(delay)

                if status == "Delivered":
                    print(f"   ✅ {order_ref} entregado a {customer}")

        except requests.HTTPError as e:
            print(f"❌ Error HTTP: {e.response.status_code} — {e.response.text}")
        except Exception as e:
            print(f"❌ Error: {e}")

        if i < num_orders - 1:
            print()
            time.sleep(delay)

    print("\n" + "=" * 60)
    print("✨ Simulación completada. Revisa el dashboard.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Simulador de pedidos para Order Tracking demo")
    parser.add_argument("--url",    default="http://localhost:5000", help="URL base de la API")
    parser.add_argument("--token",  default="",    help="JWT token (si ya lo tienes)")
    parser.add_argument("--login",  action="store_true", help="Hacer login y mostrar token")
    parser.add_argument("--orders", type=int, default=3,  help="Número de pedidos a simular")
    parser.add_argument("--delay",  type=float, default=2.0, help="Segundos entre actualizaciones")
    args = parser.parse_args()

    if args.login or not args.token:
        token = get_token(args.url)
        print(f"\nToken JWT:\n{token}\n")
        if args.login:
            exit(0)
    else:
        token = args.token

    run_demo(args.url, token, args.orders, args.delay)
