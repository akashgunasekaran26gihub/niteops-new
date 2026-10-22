#!/usr/bin/env python3
"""
NitechSpark Commercial License Issuance Tool
Issues cryptographically signed, tamper-proof 1-year licenses for clients.
Usage:
  python issue_license.py --client "Partum Solutions" --client-id "PARTUM-SOLUTIONS-001" --days 365 --max-hosts 50 --output partum_solutions.lic
"""

import argparse
import base64
import json
import os
import sys
from datetime import datetime, timezone, timedelta
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives import hashes, serialization

KEY_DIR = os.path.dirname(os.path.abspath(__file__))
PRIVATE_KEY_PATH = os.path.join(KEY_DIR, "vendor_private_key.pem")

def load_private_key():
    if not os.path.exists(PRIVATE_KEY_PATH):
        raise FileNotFoundError(f"Private key not found at {PRIVATE_KEY_PATH}. Run generate_keys.py first.")
    with open(PRIVATE_KEY_PATH, "rb") as f:
        return serialization.load_pem_private_key(f.read(), password=None)

def issue_license(client_name: str, client_id: str, days: int, max_hosts: int, output_file: str):
    private_key = load_private_key()

    now = datetime.now(timezone.utc)
    expires = now + timedelta(days=days)

    license_data = {
        "client_name": client_name,
        "client_id": client_id,
        "vendor": "NitechSpark Technologies",
        "issued_at_utc": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "expires_at_utc": expires.strftime("%Y-%m-%dT%H:%M:%SZ"),
        "valid_days": days,
        "max_workstations": max_hosts,
        "features": [
            "endpoint_idle_monitoring",
            "ultraviewer_session_tracking",
            "prometheus_http_service_discovery",
            "dynamic_network_reconnection",
            "security_alerts"
        ]
    }

    # Canonical JSON string for signature
    canonical_json = json.dumps(license_data, sort_keys=True, separators=(',', ':')).encode('utf-8')

    # Sign with RSA-PSS SHA-256
    signature = private_key.sign(
        canonical_json,
        padding.PSS(
            mgf=padding.MGF1(hashes.SHA256()),
            salt_length=padding.PSS.MAX_LENGTH
        ),
        hashes.SHA256()
    )

    full_license = {
        "_notice": "DO NOT MODIFY THIS FILE. Any modification invalidates cryptographic signature.",
        "license_data": license_data,
        "signature_base64": base64.b64encode(signature).decode('utf-8')
    }

    with open(output_file, "w", encoding="utf-8") as f:
        json.dump(full_license, f, indent=2)

    print("=================================================================")
    print("  NitechSpark Cryptographic License Successfully Issued")
    print("=================================================================")
    print(f"  Client Name : {client_name} ({client_id})")
    print(f"  Issued At   : {license_data['issued_at_utc']}")
    print(f"  Expires At  : {license_data['expires_at_utc']} ({days} days valid)")
    print(f"  Max Hosts   : {max_hosts}")
    print(f"  License File: {output_file}")
    print("=================================================================")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Issue NitechSpark Cryptographic License")
    parser.add_argument("--client", required=True, help="Client organization name (e.g. 'Partum Solutions')")
    parser.add_argument("--client-id", required=True, help="Unique Client ID (e.g. 'PARTUM-SOLUTIONS-001')")
    parser.add_argument("--days", type=int, default=365, help="Validity period in days (default: 365 = 1 year)")
    parser.add_argument("--max-hosts", type=int, default=50, help="Maximum allowed workstations (default: 50)")
    parser.add_argument("--output", default="license.lic", help="Output license filepath")

    args = parser.parse_args()
    issue_license(args.client, args.client_id, args.days, args.max_hosts, args.output)
