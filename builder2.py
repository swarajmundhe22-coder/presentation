# This script creates all remaining modules line by line to avoid quoting issues
import os

algo = "backend/app/algorithms"

def write_file(path, lines):
    full = os.path.join(algo, path)
    os.makedirs(os.path.dirname(full), exist_ok=True)
    with open(full, "w") as f:
        for line in lines:
            f.write(line + "\n")
    print(f"Created {full} ({len(lines)} lines)")

# ===== fatigue_engine.py =====
lines = []
lines.append('"""')
lines.append('Fatigue and Fracture Mechanics Engine.')
lines.append('S-N curves (Basquin), Palmgren-Miner cumulative damage, Paris Law.')
lines.append('References: EN 1993-1-9, BS 7608, ASME BPVC VIII Div 2')
lines.append('"""')
lines.append('from __future__ import annotations')
lines.append('import math')
lines.append('from dataclasses import dataclass')
lines.append('from enum import Enum')
lines.append('')  
lines.append('')
lines.append('class FatigueLoadType(str, Enum):')
lines.append('    CONSTANT_AMPLITUDE = "constant_amplitude"')
lines.append('    VARIABLE_AMPLITUDE = "variable_amplitude"')
lines.append('')
lines.append('')
lines.append('@dataclass(frozen=True)')
lines.append('class SNeqCurveParams:')
lines.append('    """S-N curve: N = C * Sa^(-m) (Basquin)"""')
lines.append('    material: str')
lines.append('    fatigue_class: str')
lines.append('    m_exponent: float')
lines.append('    logC: float')
lines.append('    endurance_limit_mpa: float')
lines.append('    description: str')
write_file("fatigue_engine.py", lines)

print("All modules initialized")
