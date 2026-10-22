#!/usr/bin/env python3
"""
NitechSpark Cryptographic License Key Pair Generator
Generates RSA-4096 Private Key (kept by Vendor ONLY) and Public Key (embedded in software).
"""

import os
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives import serialization

KEY_DIR = os.path.dirname(os.path.abspath(__file__))
PRIVATE_KEY_PATH = os.path.join(KEY_DIR, "vendor_private_key.pem")
PUBLIC_KEY_PATH = os.path.join(KEY_DIR, "vendor_public_key.pem")

def generate_key_pair():
    print("[*] Generating RSA-4096 Vendor Key Pair...")
    private_key = rsa.generate_private_key(
        public_exponent=65537,
        key_size=4096
    )

    # Save Private Key (NEVER distribute to clients)
    with open(PRIVATE_KEY_PATH, "wb") as f:
        f.write(private_key.private_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PrivateFormat.PKCS8,
            encryption_algorithm=serialization.NoEncryption()
        ))
    print(f"[+] Private key saved to: {PRIVATE_KEY_PATH}")
    print("    >>> WARNING: Keep this private key safe! NEVER distribute to clients.")

    # Save Public Key (Embedded into client binaries)
    public_key = private_key.public_key()
    with open(PUBLIC_KEY_PATH, "wb") as f:
        f.write(public_key.public_bytes(
            encoding=serialization.Encoding.PEM,
            format=serialization.PublicFormat.SubjectPublicKeyInfo
        ))
    print(f"[+] Public key saved to:  {PUBLIC_KEY_PATH}")

if __name__ == "__main__":
    generate_key_pair()
