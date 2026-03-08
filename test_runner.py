import subprocess
import sys
import time
import os

# Start the uvicorn server in the background
server = subprocess.Popen(
    [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", "127.0.0.1", "--port", "8003"],
    stderr=subprocess.PIPE,
    stdout=subprocess.PIPE
)

# Wait for it to boot
print("Waiting for server to start...")
time.sleep(5)

# Run the test client
print("Running Kannada API test...")
env = os.environ.copy()
env["PYTHONIOENCODING"] = "utf-8"
result = subprocess.run(
    [sys.executable, "test_kannada_api.py"],
    capture_output=True,
    text=True,
    encoding="utf-8",
    env=env
)

# Save the output
with open("kannada_test_output.txt", "w", encoding="utf-8") as f:
    f.write(result.stdout)
    if result.returncode != 0:
        f.write("\nErrors:\n" + result.stderr)
        
# Kill the server and get stderr
print("Testing done. Shutting down server...")
server.terminate()
server_stderr = server.stderr.read().decode('utf-8')
with open("server_errors.log", "w", encoding="utf-8") as f:
    f.write(server_stderr)

print(f"Client test script exited with code: {result.returncode}")
