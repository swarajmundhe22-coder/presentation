"""
Finalization script:
1. Update PDF report footer with page numbers on every page
2. Save branded files to Downloads
3. Verify end-to-end
"""
import os
import sys
import shutil
import subprocess

PROJECT_ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def update_pdf_footer():
    """Add page numbers to PDF footer on every page."""
    pdf_path = os.path.join(PROJECT_ROOT, "backend", "app", "services", "report_pdf_service.py")
    
    with open(pdf_path, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Find and update footer section to include page number
    old_footer = """    # Footer line
    canvas.setStrokeColor(BORDER_LIGHT)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN_LEFT, MARGIN_BOTTOM - 4 * mm, PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 4 * mm)
    # Footer text
    canvas.setFont("Helvetica", 6.5)
    canvas.setFillColor(MEDIUM_GREY)
    canvas.drawString(MARGIN_LEFT, MARGIN_BOTTOM - 8 * mm, "Confidential — Proprietary Methodology | Predictive Corrosion Modeling Engine")
    canvas.drawRightString(PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 8 * mm, datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))
    canvas.restoreState()"""
    
    new_footer = """    # Footer line
    canvas.setStrokeColor(BORDER_LIGHT)
    canvas.setLineWidth(0.5)
    canvas.line(MARGIN_LEFT, MARGIN_BOTTOM - 4 * mm, PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 4 * mm)
    # Footer text — page number centered, brand left, date right
    canvas.setFont("Helvetica", 6.5)
    canvas.setFillColor(MEDIUM_GREY)
    canvas.drawString(MARGIN_LEFT, MARGIN_BOTTOM - 8 * mm, "Predictive Corrosion Modeling Engine — Confidential")
    canvas.drawCentredString(PAGE_WIDTH / 2, MARGIN_BOTTOM - 8 * mm, f"Page {doc.page}")
    canvas.drawRightString(PAGE_WIDTH - MARGIN_RIGHT, MARGIN_BOTTOM - 8 * mm, datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"))
    canvas.restoreState()"""
    
    if old_footer in content:
        content = content.replace(old_footer, new_footer)
        with open(pdf_path, 'w', encoding='utf-8') as f:
            f.write(content)
        print("PDF footer updated with page numbers")
        return True
    else:
        print("ERROR: Could not find PDF footer section")
        return False

def save_to_downloads():
    """Save key files to Downloads folder using robocopy."""
    src = PROJECT_ROOT
    dst = r"C:\Users\swara\Downloads\The On Lookers"
    
    # Create destination
    os.makedirs(dst, exist_ok=True)
    
    # Use robocopy for each directory
    dirs = [
        "backend\\app",
        "frontend",
    ]
    
    for d in dirs:
        src_d = os.path.join(src, d).replace("/", "\\")
        dst_d = os.path.join(dst, d).replace("/", "\\")
        os.makedirs(dst_d, exist_ok=True)
        # robocopy with /MIR mirrors directory structure, /XD excludes dirs
        cmd = f'robocopy "{src_d}" "{dst_d}" /S /XD node_modules .git .next-build __pycache__ .next /R:2 /W:1 /NP /NDL /NFL /NJH /NJS'
        result = os.system(cmd)
        if result >= 8:
            print(f"  ERROR copying {d}: robocopy returned {result}")
        else:
            print(f"  Copied: {d}")
    
    # Copy key root files
    root_files = [
        "docker-compose.yml",
        "Dockerfile.backend",
        "backend\\requirements.txt",
        "backend\\alembic.ini",
        "frontend\\package.json",
        "frontend\\tsconfig.json",
        "frontend\\next.config.js",
        "frontend\\tailwind.config.ts",
        "backend\\alembic\\versions\\20260702_01_add_advanced_physics_columns.py",
    ]
    for rf in root_files:
        src_f = os.path.join(src, rf).replace("/", "\\")
        dst_f = os.path.join(dst, rf).replace("/", "\\")
        if os.path.exists(src_f):
            os.makedirs(os.path.dirname(dst_f), exist_ok=True)
            shutil.copy2(src_f, dst_f)
            print(f"  Copied: {rf}")
    
    print(f"\nAll files saved to: {dst}")
    
    # Count files
    total = 0
    for root, dirs, files in os.walk(dst):
        # Skip excluded dirs
        dirs[:] = [d for d in dirs if d not in ('node_modules', '.git', '__pycache__', '.next-build')]
        total += len(files)
    print(f"Total files copied: {total}")
    return dst

def verify_backend():
    """Run a quick verification that the backend still works."""
    try:
        result = subprocess.run(
            [sys.executable, "-X", "utf8", "-c", 
             "from app.services.simulation_service import SimulationService; "
             "from app.models.simulation import SimulationRequest; "
             "from app.models.material import MaterialRead; "
             "from app.models.environment import EnvironmentInput; "
             "from uuid import uuid4; "
             "from datetime import datetime, timezone; "
             "service = SimulationService(); "
             "material = MaterialRead(id=uuid4(), name='Test', alloy_group='ferrous', "
             "density_kg_m3=7850, electrochemical_potential_v=-0.44, "
             "created_at=datetime.now(timezone.utc), updated_at=datetime.now(timezone.utc)); "
             "env = EnvironmentInput(temperature_c=28, relative_humidity_pct=70, "
             "chloride_ppm=5, ph=7, dissolved_oxygen_mg_l=6.5); "
             "req = SimulationRequest(material=material, environment=env, "
             "exposed_area_m2=1.0, exposure_time_hours=87600, "
             "asset_type='bridge_beam', region='mumbai_coastal', "
             "uv_index=7.0, mic_activity='low', soil_resistivity_ohm_cm=4500.0, "
             "criticality='high', coating_type='epoxy', enable_galvanic_assessment=True); "
             "result = service.run_simulation(req, construction_material_key='structural_steel'); "
             "print(f'OK: rate={result.corrosion_rate_mm_per_year:.4f} life={result.estimated_lifespan_years:.1f}'); "
             "print(f'Coating: {result.coating_assessment is not None}'); "
             "print(f'Galvanic: {result.galvanic_assessment is not None}'); "
             "print(f'Pitting: {result.pitting_assessment is not None}'); "
             "print(f'ALL_OK')"],
            cwd=os.path.join(PROJECT_ROOT, "backend"),
            capture_output=True, text=True, timeout=30
        )
        if "ALL_OK" in result.stdout:
            print("\nBackend verification: PASS")
            print(result.stdout.strip())
            return True
        else:
            print("\nBackend verification: FAIL")
            print(result.stdout)
            print(result.stderr)
            return False
    except Exception as e:
        print(f"Backend verification error: {e}")
        return False

if __name__ == "__main__":
    print("=== Step 1: Update PDF footer ===")
    update_pdf_footer()
    
    print("\n=== Step 2: Verify backend ===")
    verify_backend()
    
    print("\n=== Step 3: Save to Downloads ===")
    save_to_downloads()
    
    print("\n=== ALL DONE ===")
