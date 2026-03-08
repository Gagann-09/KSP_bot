"""
test_api.py
Test script to verify the /chat API endpoint.
"""

import requests

URL = "http://127.0.0.1:8000/chat"
payload = {"message": "How many cases are open?"}

print("=" * 60)
print("KSP AI API Test")
print("=" * 60)
print(f"POST {URL}")
print(f"Payload: {payload}")
print("-" * 60)

try:
    response = requests.post(URL, json=payload, timeout=30)
    print(f"Status Code: {response.status_code}")
    print(f"Response JSON: {response.json()}")
except requests.exceptions.ConnectionError:
    print("ERROR: Could not connect to the server. Is uvicorn running?")
except Exception as e:
    print(f"ERROR: {e}")

print("=" * 60)
