"""Edit simulations/index.tsx to add coating/loading/fatigue UI inputs."""
import sys

filepath = sys.argv[1] if len(sys.argv) > 1 else "frontend/pages/simulations/index.tsx"

with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

changes = 0

# 1. Add state variables after useCustomEnv line
old_state = 'const [useCustomEnv, setUseCustomEnv] = useState(false);'
new_state = old_state + '''\n  /* \u2500\u2500\u2500 Coating & Loading Parameters \u2500\u2500\u2500 */\n  const [coatingType, setCoatingType] = useState<string>("");\n  const [coatingAgeYears, setCoatingAgeYears] = useState<number>(0);\n  const [coatingDftUm, setCoatingDftUm] = useState<number>(250);\n  const [loadingStressMpa, setLoadingStressMpa] = useState<number>(0);\n  const [fatigueCyclesPerYear, setFatigueCyclesPerYear] = useState<number>(100000);\n  const [enableGalvanic, setEnableGalvanic] = useState<boolean>(false);'''
if old_state in content:
    content = content.replace(old_state, new_state, 1)
    print("1. State variables added")
    changes += 1
else:
    print("1. ERROR: Could not find useCustomEnv state")

# 2. Update publicPredict call to include coating/loading params
old_api = '''        const response = await publicPredict({
        city_name: city.name,
        asset_name: assetSelection.asset.name,
        material_names: materials,
        exposed_area_m2: 1.0,
        exposure_time_hours: 87600,
      });'''
new_api = '''        const response = await publicPredict({
        city_name: city.name,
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
    print("2. ERROR: Could not find API call")

# 3. Add coating/loading UI section in verify-environment step
old_env_end = '''            {useCustomEnv && (
              <button onClick={restoreDefaults} className="neo-btn !px-4 !py-2 mb-5 text-amber-400 border-amber-400/20">
                <RotateCcw className="w-3.5 h-3.5" /> Restore Regional Defaults
              </button>
            )}'''

new_env_with_coating = '''            {useCustomEnv && (
              <button onClick={restoreDefaults} className="neo-btn !px-4 !py-2 mb-4 text-amber-400 border-amber-400/20">
                <RotateCcw className="w-3.5 h-3.5" /> Restore Regional Defaults
              </button>
            )}

            {/* \u2500\u2500 Coating, Loading & Fatigue Parameters \u2500\u2500 */}
            <div className="mb-5">
              <div className="flex items-center gap-2.5 mb-3">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                  <Shield className="w-3.5 h-3.5 text-cyan-400" />
                </div>
                <h4 className="text-base font-black tracking-tight !mb-0">Coating, Loading &amp; Fatigue</h4>
                <p className="text-xs text-tertiary font-mono">Optional \u2014 leave blank for baseline simulation</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <Shield className="w-2.5 h-2.5" /> Coating Type
                  </span>
                  <select
                    value={coatingType}
                    onChange={e => setCoatingType(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all"
                  >
                    <option value="">None (bare substrate)</option>
                    <option value="epoxy">Epoxy (Bisphenol-A)</option>
                    <option value="polyurethane">Polyurethane</option>
                    <option value="zinc_rich">Zinc-Rich Primer</option>
                    <option value="acrylic">Acrylic</option>
                    <option value="bitumen">Bitumen</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full border border-tertiary" /> Coating DFT (\u00b5m)
                  </span>
                  <input
                    type="number"
                    value={coatingDftUm}
                    onChange={e => setCoatingDftUm(Number(e.target.value))}
                    min={0} max={1000}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <Clock className="w-2.5 h-2.5" /> Coating Age (years)
                  </span>
                  <input
                    type="number"
                    value={coatingAgeYears}
                    onChange={e => setCoatingAgeYears(Number(e.target.value))}
                    min={0} max={100}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5" /> Loading Stress (MPa)
                  </span>
                  <input
                    type="number"
                    value={loadingStressMpa}
                    onChange={e => setLoadingStressMpa(Number(e.target.value))}
                    min={0} max={2000}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <Activity className="w-2.5 h-2.5" /> Fatigue Cycles/yr
                  </span>
                  <input
                    type="number"
                    value={fatigueCyclesPerYear}
                    onChange={e => setFatigueCyclesPerYear(Number(e.target.value))}
                    min={0} max={10000000} step={1000}
                    className="w-full px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] text-sm text-white/85 focus:outline-none focus:border-accent/50 transition-all"
                  />
                </div>
                <div className="space-y-1">
                  <span className="text-xs text-tertiary flex items-center gap-1">
                    <Zap className="w-2.5 h-2.5" /> Galvanic Assessment
                  </span>
                  <label className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.04] border border-white/[0.08] cursor-pointer hover:bg-white/[0.06] transition-all">
                    <input
                      type="checkbox"
                      checked={enableGalvanic}
                      onChange={e => setEnableGalvanic(e.target.checked)}
                      className="w-4 h-4 rounded accent-accent"
                    />
                    <span className="text-sm text-white/70">Enable galvanic pair analysis</span>
                  </label>
                </div>
              </div>
            </div>'''
if old_env_end in content:
    content = content.replace(old_env_end, new_env_with_coating, 1)
    print("3. Coating/loading UI section added")
    changes += 1
else:
    print("3. ERROR: Could not find env restore button section")

# 4. Add coating/loading params to final-review step
old_review_env = '''                    ].map(f => (
                      <div key={f.label} className="flex justify-between text-sm">
                        <span className="text-tertiary">{f.label}</span>
                        <span className="text-primary/80 font-mono">{f.value}</span>
                      </div>
                    ))}
                  </div>
                </div>'''

new_review_env = '''                    ].map(f => (
                      <div key={f.label} className="flex justify-between text-sm">
                        <span className="text-tertiary">{f.label}</span>
                        <span className="text-primary/80 font-mono">{f.value}</span>
                      </div>
                    ))}
                  </div>
                  {coatingType && (
                    <div className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.04] mt-3">
                      <div className="flex items-center gap-2 mb-2">
                        <Shield className="w-3 h-3 text-cyan-400" />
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
                </div>'''
if old_review_env in content:
    content = content.replace(old_review_env, new_review_env, 1)
    print("4. Review step updated")
    changes += 1
else:
    print("4. ERROR: Could not find review env section")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

if changes == 4:
    print(f"\nAll {changes} changes applied successfully")
elif changes > 0:
    print(f"\n{changes}/4 changes applied")
else:
    print("\nNo changes applied - manual intervention needed")
    sys.exit(1)
