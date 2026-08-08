"""Apply remaining edits to simulations/index.tsx."""
import sys

filepath = sys.argv[1] if len(sys.argv) > 1 else "frontend/pages/simulations/index.tsx"

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# 2. Update publicPredict call - use exact indentation (8 spaces)
old_api = '''        city_name: city.name,
        asset_name: assetSelection.asset.name,
        material_names: materials,
        exposed_area_m2: 1.0,
        exposure_time_hours: 87600,
      });'''

new_api = '''        city_name: city.name,
        asset_name: assetSelection.asset.name,
        material_names: materials,
        exposed_area_m2: 1.0,
        exposure_time_hours: 87600,
        coating_type: coatingType || null,
        coating_age_years: coatingAgeYears || null,
        coating_dft_um: coatingDftUm || null,
        loading_stress_mpa: loadingStressMpa || null,
        fatigue_cycles_per_year: fatigueCyclesPerYear || null,
        enable_galvanic_assessment: enableGalvanic,
      });'''

if old_api in content:
    content = content.replace(old_api, new_api, 1)
    print("2. API call updated")
    changes += 1
else:
    print("2. ERROR: Could not find API call - searching for partial match...")
    # Try finding a partial match
    idx = content.find('exposed_area_m2: 1.0')
    if idx >= 0:
        print(f"   Found 'exposed_area_m2' at index {idx}")
    idx2 = content.find('exposure_time_hours: 87600')
    if idx2 >= 0:
        print(f"   Found 'exposure_time_hours' at index {idx2}")

# 4. Add coating/loading params to final-review step
# Find a unique string in the review env section
old_review_end = '''                <div className="flex justify-between text-sm">
                        <span className="text-tertiary">{f.label}</span>
                        <span className="text-primary/80 font-mono">{f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>'''

new_review_end = '''                <div className="flex justify-between text-sm">
                        <span className="text-tertiary">{f.label}</span>
                        <span className="text-primary/80 font-mono">{f.value}</span>
                      </div>
                    ))}
                  </div>
                  {coatingType && (
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] mt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-3 h-3 text-cyan-400" />
                        <span className="text-sm text-tertiary font-bold uppercase tracking-wider">Coating and Loading</span>
                      </div>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between"><span className="text-tertiary">Coating</span><span className="text-primary/80">{coatingType} ({coatingDftUm}um, {coatingAgeYears}yr)</span></div>
                        <div className="flex justify-between"><span className="text-tertiary">Stress</span><span className="text-primary/80">{loadingStressMpa > 0 ? loadingStressMpa + ' MPa' : 'Not applied'}</span></div>
                        <div className="flex justify-between"><span className="text-tertiary">Fatigue</span><span className="text-primary/80">{fatigueCyclesPerYear > 0 ? fatigueCyclesPerYear.toLocaleString() + ' cycles/yr' : 'None'}</span></div>
                        <div className="flex justify-between"><span className="text-tertiary">Galvanic</span><span className="text-primary/80">{enableGalvanic ? 'Enabled' : 'Disabled'}</span></div>
                      </div>
                    </div>
                  )}
                </div>'''

if old_review_end in content:
    content = content.replace(old_review_end, new_review_end, 1)
    print("4. Review step updated")
    changes += 1
else:
    print("4. ERROR: Could not find review section - trying alternative match...")
    # Try a shorter match
    alt_old = '                    ].map(f => ('
    idx = content.find(alt_old)
    if idx >= 0:
        print(f"   Found map section at index {idx}")
        # Show surrounding context
        print(f"   Context: ...{content[idx:idx+500]}...")


with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

if changes == 2:
    print(f"\nAll {changes} remaining changes applied successfully")
elif changes > 0:
    print(f"\n{changes}/2 changes applied")
else:
    print("\nNo changes applied - see debug output above")
