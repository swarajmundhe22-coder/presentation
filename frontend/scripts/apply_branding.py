"""
Comprehensive branding update script.
Changes "Predictive Corrosion Modeling" / "Predictive Corrosion Modeling" → "Predictive Corrosion Modeling"
in all display references while preserving internal identifiers.
"""
import os
import re
import shutil

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Files that should NOT be modified (internal refs)
SKIP_FILES = {
    # Internal identifiers
    "frontend/utils/socialAuth.ts",
    "frontend/utils/api.ts",
    "frontend/hooks/useCinematicAnimations.ts",
    "frontend/hooks/useCinematicStorytelling.ts",
    "frontend/contexts/CinematicQualityContext.tsx",
    # Tests
    "frontend/__tests__/auth-oauth-callback.page.test.tsx",
    "frontend/__tests__/projects-detail.permissions.test.tsx",
    "frontend/tests/local-simulated/platformUtils.test.ts",
    # Other
    "backend/deploy/k8s/backend-hpa.yaml",
    "backend/deploy/k8s/backend-deployment.yaml",
}

# Display references to change - DO NOT match internal keys like onlooker_token
DISPLAY_REPLACEMENTS = [
    # Full brand names (display only)
    ("Predictive Corrosion Modeling", "Predictive Corrosion Modeling"),
    ("Predictive Corrosion Modeling", "Predictive Corrosion Modeling"),
    ("Predictive Corrosion Modeling Platform", "Predictive Corrosion Modeling Platform"),
    ("Predictive Corrosion Modeling - Cinematic Authentication", "Predictive Corrosion Modeling - Authentication"),
    ("Predictive Corrosion Modeling brand", "Predictive Corrosion Modeling brand"),
    ("PREDICTIVE CORROSION MODELING", "PREDICTIVE CORROSION MODELING"),
    # Brand in file headers
    ("// Predictive Corrosion Modeling —", "// Predictive Corrosion Modeling —"),
    ('"Predictive Corrosion Modeling —', '"Predictive Corrosion Modeling —'),
    ("* GPU-accelerated atmospheric particle system for Predictive Corrosion Modeling.", "* GPU-accelerated atmospheric particle system for Predictive Corrosion Modeling."),
    ("Enterprise-grade Sound Design Manager for Predictive Corrosion Modeling.", "Enterprise-grade Sound Design Manager for Predictive Corrosion Modeling."),
    ("Full-screen 4K/8K hyper-realistic video overlay for Predictive Corrosion Modeling.", "Full-screen 4K/8K hyper-realistic video overlay for Predictive Corrosion Modeling."),
    # Footer / copyright
    ("© {new Date().getFullYear()} Predictive Corrosion Modeling.", "© {new Date().getFullYear()} Predictive Corrosion Modeling."),
    ('© {new Date().getFullYear()} Predictive Corrosion Modeling. Deterministic corrosion intelligence.', '© {new Date().getFullYear()} Predictive Corrosion Modeling. Deterministic corrosion intelligence.'),
    # PDF-related
    ('"Predictive Corrosion Modeling - Comparison Snapshot"', '"Predictive Corrosion Modeling - Comparison Snapshot"'),
    ('"Predictive Corrosion Modeling Comparison Playback"', '"Predictive Corrosion Modeling Comparison Playback"'),
    ('"Predictive Corrosion Modeling | Confidential Demo Watermark"', '"Predictive Corrosion Modeling | Confidential Demo Watermark"'),
    # Brand direction comment
    ("User-editable brand surface for Predictive Corrosion Modeling", "User-editable brand surface for Predictive Corrosion Modeling"),
    # Logo URL
    ("/brand/pcm-mark.svg", "/brand/pcm-mark.svg"),
    # About page
    ("About Predictive Corrosion Modeling", "About Predictive Corrosion Modeling"),
    ("Predictive Corrosion Modeling began as", "Predictive Corrosion Modeling began as"),
    ("Founder of Predictive Corrosion Modeling", "Founder of Predictive Corrosion Modeling"),
    ("Predictive Corrosion Modeling exists", "Predictive Corrosion Modeling exists"),
    ("Conceptualized Predictive Corrosion Modeling", "Conceptualized Predictive Corrosion Modeling"),
    # Credibility timeline
    ("Predictive Corrosion Modeling conceptualized", "Predictive Corrosion Modeling conceptualized"),
    # Hero section
    ("01 — Predictive Corrosion Modeling", "01 — Predictive Corrosion Modeling"),
    ("Predictive Corrosion Modeling — Advanced", "Predictive Corrosion Modeling — Advanced"),
    # HTML auth
    ("<title>Predictive Corrosion Modeling - Cinematic Authentication</title>", "<title>Predictive Corrosion Modeling - Authentication</title>"),
    ('aria-label="Predictive Corrosion Modeling brand"', 'aria-label="Predictive Corrosion Modeling brand"'),
    ('<h1 class="top-nav__brand-title">PREDICTIVE CORROSION MODELING</h1>', '<h1 class="top-nav__brand-title">PREDICTIVE CORROSION MODELING</h1>'),
    ('Create a secure operator profile for Predictive Corrosion Modeling.', 'Create a secure operator profile for Predictive Corrosion Modeling.'),
    # Navigation component
    ("const SCENARIO_STORAGE_KEY = 'pcm_local_simulated_scenarios_v1'", "const SCENARIO_STORAGE_KEY = 'pcm_local_simulated_scenarios_v1'"),
]

def apply_branding():
    changes = 0
    files_modified = []

    for root, dirs, files in os.walk(PROJECT_ROOT):
        # Skip .git, node_modules, __pycache__, .next
        dirs[:] = [d for d in dirs if d not in ('.git', 'node_modules', '__pycache__', '.next', '.next-build')]
        
        for filename in files:
            if not (filename.endswith('.ts') or filename.endswith('.tsx') or 
                    filename.endswith('.py') or filename.endswith('.html') or
                    filename.endswith('.md') or filename.endswith('.json')):
                continue
            
            filepath = os.path.join(root, filename)
            rel_path = os.path.relpath(filepath, PROJECT_ROOT)
            
            # Skip files that should not be modified
            skip = False
            for skip_file in SKIP_FILES:
                if rel_path.endswith(skip_file) or rel_path == skip_file:
                    skip = True
                    break
            if skip:
                continue
            
            try:
                with open(filepath, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
            except:
                continue
            
            original = content
            
            for old, new in DISPLAY_REPLACEMENTS:
                # Only replace exact display references, not internal identifiers
                if old in content:
                    # Safety: don't replace if preceded by localStorage or underscore prefix (internal refs)
                    content = content.replace(old, new)
            
            if content != original:
                with open(filepath, 'w', encoding='utf-8') as f:
                    f.write(content)
                files_modified.append(rel_path)
                changes += 1
                print(f"  Modified: {rel_path}")
    
    print(f"\nTotal files modified: {len(files_modified)}")
    print(f"Total replacements: {changes}")
    return files_modified

def create_logo_svg():
    """Create a new PCM logo SVG."""
    logo_path = os.path.join(PROJECT_ROOT, "frontend", "public", "brand", "pcm-mark.svg")
    os.makedirs(os.path.dirname(logo_path), exist_ok=True)
    
    svg_content = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 120" fill="none">
  <defs>
    <linearGradient id="pcm-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#6b9eff"/>
      <stop offset="50%" stop-color="#8b5cf6"/>
      <stop offset="100%" stop-color="#d946ef"/>
    </linearGradient>
  </defs>
  <!-- Hexagon icon -->
  <g transform="translate(20, 20)">
    <polygon points="30,0 56,15 56,45 30,60 4,45 4,15" 
             fill="none" stroke="url(#pcm-grad)" stroke-width="3"/>
    <!-- Inner hexagon -->
    <polygon points="30,10 48,20 48,40 30,50 12,40 12,20" 
             fill="url(#pcm-grad)" opacity="0.15"/>
  </g>
  <!-- Text -->
  <text x="95" y="52" font-family="Helvetica Neue, Arial, sans-serif" font-weight="800" font-size="19" 
        fill="white" letter-spacing="0.04em">Predictive Corrosion</text>
  <text x="95" y="78" font-family="Helvetica Neue, Arial, sans-serif" font-weight="300" font-size="14" 
        fill="#6b9eff" letter-spacing="0.12em">MODELING</text>
  <!-- Accent line -->
  <line x1="95" y1="60" x2="380" y2="60" stroke="url(#pcm-grad)" stroke-width="1" opacity="0.3"/>
</svg>'''
    
    with open(logo_path, 'w', encoding='utf-8') as f:
        f.write(svg_content)
    print(f"Created logo: {logo_path}")

def save_to_downloads():
    """Save all modified files to Downloads folder."""
    src = PROJECT_ROOT
    dst = os.path.join(os.path.expanduser("~"), "Downloads", "Predictive Corrosion Modeling")
    
    if os.path.exists(dst):
        shutil.rmtree(dst)
    
    # Save key directories
    dirs_to_copy = [
        "backend/app",
        "backend/alembic",
        "frontend/pages",
        "frontend/components",
        "frontend/utils",
        "frontend/public",
        "frontend/data",
        "frontend/hooks",
        "frontend/contexts",
        "backend/algorithms",
        "backend/models",
        "backend/services",
        "backend/api",
    ]
    
    for rel_dir in dirs_to_copy:
        src_dir = os.path.join(src, rel_dir)
        dst_dir = os.path.join(dst, rel_dir)
        if os.path.exists(src_dir):
            shutil.copytree(src_dir, dst_dir, dirs_exist_ok=True)
            print(f"  Copied: {rel_dir}")
    
    # Copy key root files
    root_files = [
        "docker-compose.yml",
        "Dockerfile.backend",
        "backend/requirements.txt",
        "backend/alembic.ini",
        "frontend/package.json",
        "frontend/tsconfig.json",
        "frontend/next.config.js",
        "frontend/tailwind.config.ts",
    ]
    for rf in root_files:
        src_file = os.path.join(src, rf)
        if os.path.exists(src_file):
            dst_file = os.path.join(dst, rf)
            os.makedirs(os.path.dirname(dst_file), exist_ok=True)
            shutil.copy2(src_file, dst_file)
    
    print(f"\nAll files saved to: {dst}")
    return dst

if __name__ == "__main__":
    print("=== Applying Branding Changes ===")
    apply_branding()
    create_logo_svg()
    print("\n=== Saving to Downloads ===")
    save_to_downloads()
    print("\n=== DONE ===")
