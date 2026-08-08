import os, base64

ALGO = "backend/app/algorithms"

def w(path, content):
    full = os.path.join(ALGO, path) if not os.path.isabs(path) else path
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as fh:
        fh.write(content)
    print(f"Written {len(content)}b to {full}")

# 1. Fatigue engine
w("fatigue_engine.py", base64.b64decode("").decode())
print("Fatigue engine done")
