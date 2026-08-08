"""Add coating/loading review section to simulations/index.tsx."""
import sys

filepath = sys.argv[1] if len(sys.argv) > 1 else "frontend/pages/simulations/index.tsx"

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# Find the exact section between Environment and Configuration in final-review step
old_review_section = '''                <p className="text-sm text-tertiary mt-2">
                  {useCustomEnv ? "\u26a0\ufe0f Custom parameters" : "\u2705 Regional defaults"}
                </p>
              </div>

              {/* Simulation Configuration */}'''

new_review_section = '''                <p className="text-sm text-tertiary mt-2">
                  {useCustomEnv ? "\u26a0\ufe0f Custom parameters" : "\u2705 Regional defaults"}
                </p>
              </div>

              {/* Coating & Loading Summary */}
              {coatingType && (
                <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                  <div className="flex items-center gap-2 mb-3">
                    <Shield className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Coating &amp; Loading</span>
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between"><span className="text-tertiary">Coating</span><span className="text-primary/80">{coatingType} ({coatingDftUm}\u00b5m, {coatingAgeYears}yr)</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Stress</span><span className="text-primary/80">{loadingStressMpa > 0 ? loadingStressMpa + ' MPa' : 'Not applied'}</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Fatigue</span><span className="text-primary/80">{fatigueCyclesPerYear > 0 ? fatigueCyclesPerYear.toLocaleString() + ' cycles/yr' : 'None'}</span></div>
                    <div className="flex justify-between"><span className="text-tertiary">Galvanic</span><span className="text-primary/80">{enableGalvanic ? 'Enabled' : 'Disabled'}</span></div>
                  </div>
                </div>
              )}

              {/* Simulation Configuration */}'''

if old_review_section in content:
    content = content.replace(old_review_section, new_review_section, 1)
    print("Review section updated: Coating & Loading summary added")
    changes += 1
else:
    print("ERROR: Could not find review section")
    # Try to find the import
    idx = content.find("Custom parameters")
    if idx >= 0:
        print(f"  Found 'Custom parameters' at index {idx}")
        print(f"  Context around it: ...{content[idx-80:idx+200]}...")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

if changes > 0:
    print("Done")
else:
    print("No changes applied")
