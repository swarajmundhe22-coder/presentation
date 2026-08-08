import os

BASE = "backend/app/algorithms"

def w(path, content):
    full = os.path.join(BASE, path) if not os.path.isabs(path) else path
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        f.write(content)
    print(f"Written {len(content)} bytes to {full}")

print("Builder ready - creating modules...")

# Create fatigue engine
fatigue = open("backend/app/algorithms/iso9223.py", "r").read()[:100]  # Test read
print(f"Can read iso9223.py: {len(fatigue)} chars")
