"""
test_kannada_api.py
Test script to verify the /chat API endpoint translates Kannada queries,
routes them, and translates the response back to Kannada.
"""

import requests
import sys

# Optional: set IO encoding to save cleanly
import io

URL = "http://127.0.0.1:8000/chat"
payload = {"message": "ಎಷ್ಟು FIR ತೆರೆದಿವೆ?"} # "How many FIRs are open?"

print("=" * 60)
print("KSP AI API Kannada Test")
print("=" * 60)
print(f"POST {URL}")
print(f"Payload: {payload}")
print("-" * 60)

try:
    response = requests.post(URL, json=payload, timeout=30)
    print(f"Status Code: {response.status_code}")
    print(f"Response JSON: {response.json()}")
except Exception as e:
    print(f"ERROR: {e}")

print("=" * 60)
