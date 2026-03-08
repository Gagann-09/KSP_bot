import subprocess
import sys
import time
import requests
import os

print("Starting uvicorn server...")
env = os.environ.copy()
env["PYTHONIOENCODING"] = "utf-8"

server = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8005"],
    stdout=sys.stdout,
    stderr=sys.stderr,
    env=env
)

print("Waiting for port 8005 to open...")
up = False
for _ in range(15):
    try:
        r = requests.get("http://127.0.0.1:8005/health")
        if r.status_code == 200:
            up = True
            break
    except requests.ConnectionError:
        pass
    time.sleep(1)

if not up:
    print("Server failed to start in time!")
    server.terminate()
    sys.exit(1)

print("Server is UP! Sending Kannada query...")
payload = {"message": "ಎಷ್ಟು FIR ತೆರೆದಿವೆ?"} # "How many FIRs are open?"

try:
    response = requests.post("http://127.0.0.1:8005/chat", json=payload, timeout=30)
    print("STATUS CODE:", response.status_code)
    print("JSON:", response.json())
except Exception as e:
    print("API hit failed:", e)

print("Shutting down...")
server.terminate()
