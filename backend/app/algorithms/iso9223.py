"""
ISO 9223 / ISO 9224 / ISO 9225 / ISO 9226 Atmospheric Corrosivity Classification.

Implements international standard for classifying atmospheric corrosivity
based on environmental parameters with standard first-year corrosion rates
for reference metals (carbon steel, zinc, copper, aluminium) across
categories C1 through CX.
"""

from __future__ import annotations
import math
from dataclasses import dataclass
from enum import Enum
from typing import Literal


class CorrosivityCategory(str, Enum):
    C1 = "C1"
    C2 = "C2"
    C3 = "C3"
    C4 = "C4"
    C5 = "C5"
    CX = "CX"


@dataclass(frozen=True)
class ReferenceMetalCorrosionRates:
    carbon_steel_min: float
    carbon_steel_max: float
    zinc_min: float
    zinc_max: float
    copper_min: float
    copper_max: float
    aluminium_min: float
    aluminium_max: float


ISO9223_REFERENCE_RATES = {
    CorrosivityCategory.C1: ReferenceMetalCorrosionRates(0.0, 1.3, 0.0, 0.1, 0.0, 0.1, 0.0, 0.0),
    CorrosivityCategory.C2: ReferenceMetalCorrosionRates(1.3, 25.0, 0.1, 0.7, 0.1, 0.6, 0.0, 0.1),
    CorrosivityCategory.C3: ReferenceMetalCorrosionRates(25.0, 50.0, 0.7, 2.1, 0.6, 1.3, 0.1, 0.3),
    CorrosivityCategory.C4: ReferenceMetalCorrosionRates(50.0, 80.0, 2.1, 4.2, 1.3, 2.8, 0.3, 0.6),
    CorrosivityCategory.C5: ReferenceMetalCorrosionRates(80.0, 200.0, 4.2, 8.4, 2.8, 5.6, 0.6, 1.3),
    CorrosivityCategory.CX: ReferenceMetalCorrosionRates(200.0, 700.0, 8.4, 25.0, 5.6, 10.0, 1.3, 5.0),
}


class TimeOfWetnessCategory(str, Enum):
    T1 = "T1"
    T2 = "T2"
    T3 = "T3"
    T4 = "T4"
    T5 = "T5"


def time_of_wetness_hours(annual_mean_rh_pct: float, annual_mean_temp_c: float) -> float:
    if annual_mean_rh_pct <= 40.0:
        rh_factor = 0.02
    elif annual_mean_rh_pct <= 60.0:
        rh_factor = 0.02 + (annual_mean_rh_pct - 40.0) / 20.0 * 0.13
    elif annual_mean_rh_pct <= 80.0:
        rh_factor = 0.15 + (annual_mean_rh_pct - 60.0) / 20.0 * 0.35
    else:
        rh_factor = 0.50 + (annual_mean_rh_pct - 80.0) / 20.0 * 0.40
    if annual_mean_temp_c <= 0:
        temp_factor = 0.0
    elif annual_mean_temp_c <= 10:
        temp_factor = 0.7 + annual_mean_temp_c / 10.0 * 0.3
    else:
        temp_factor = 1.0
    annual_hours = 365.25 * 24.0
    return max(0.0, min(annual_hours * rh_factor * temp_factor, annual_hours))


def classify_tow(tow_hours: float) -> TimeOfWetnessCategory:
    if tow_hours <= 10:
        return TimeOfWetnessCategory.T1
    if tow_hours <= 250:
        return TimeOfWetnessCategory.T2
    if tow_hours <= 2500:
        return TimeOfWetnessCategory.T3
    if tow_hours <= 5500:
        return TimeOfWetnessCategory.T4
    return TimeOfWetnessCategory.T5


class SulphurDioxideCategory(str, Enum):
    P0 = "P0"
    P1 = "P1"
    P2 = "P2"
    P3 = "P3"


def classify_so2(so2_mg: float) -> SulphurDioxideCategory:
    if so2_mg <= 5:
        return SulphurDioxideCategory.P0
    if so2_mg <= 30:
        return SulphurDioxideCategory.P1
    if so2_mg <= 90:
        return SulphurDioxideCategory.P2
    return SulphurDioxideCategory.P3


class ChlorideCategory(str, Enum):
    S0 = "S0"
    S1 = "S1"
    S2 = "S2"
    S3 = "S3"


def classify_chloride(cl_mg: float) -> ChlorideCategory:
    if cl_mg <= 3:
        return ChlorideCategory.S0
    if cl_mg <= 60:
        return ChlorideCategory.S1
    if cl_mg <= 300:
        return ChlorideCategory.S2
    return ChlorideCategory.S3


@dataclass(frozen=True)
class CorrosivityEnvironmentalInput:
    annual_mean_temperature_c: float
    annual_mean_rh_pct: float
    so2_deposition_mg_m2_day: float
    chloride_deposition_mg_m2_day: float
    tow_hours_per_year: float | None = None


@dataclass(frozen=True)
class CorrosivityClassificationResult:
    category: CorrosivityCategory
    category_name: str
    tow_category: TimeOfWetnessCategory
    so2_category: SulphurDioxideCategory
    chloride_category: ChlorideCategory
    tow_hours_per_year: float
    estimated_carbon_steel_rate_um_per_year: float
    estimated_zinc_rate_um_per_year: float
    estimated_copper_rate_um_per_year: float
    estimated_aluminium_rate_um_per_year: float
    classification_method: str
    confidence_description: str


def classify_from_environment(env: CorrosivityEnvironmentalInput) -> CorrosivityClassificationResult:
    tow = env.tow_hours_per_year
    if tow is None:
        tow = time_of_wetness_hours(env.annual_mean_rh_pct, env.annual_mean_temperature_c)
    tow_cat = classify_tow(tow)
    so2_cat = classify_so2(env.so2_deposition_mg_m2_day)
    cl_cat = classify_chloride(env.chloride_deposition_mg_m2_day)
    r = env.annual_mean_temperature_c
    h = env.annual_mean_rh_pct
    so2 = env.so2_deposition_mg_m2_day
    cl = env.chloride_deposition_mg_m2_day
    t = max(tow, 1.0)
    cs = 7.0 * (1.0 + (r - 20.0) * 0.018) * (1.0 + 0.15 * math.log10(max(so2, 0.1) + 1.0)) * (1.0 + 0.12 * math.log10(max(cl, 0.1) + 1.0)) * (t / 2000.0)
    zn = 0.5 * (1.0 + (r - 20.0) * 0.022) * (1.0 + 0.25 * math.log10(max(so2, 0.1) + 1.0)) * (t / 2000.0)
    cu = 0.35 * (1.0 + (r - 20.0) * 0.015) * (1.0 + 0.18 * math.log10(max(so2, 0.1) + 1.0)) * (1.0 + 0.10 * math.log10(max(cl, 0.1) + 1.0)) * (t / 2000.0)
    al = 0.02 * (1.0 + 0.08 * math.log10(max(cl, 0.1) + 1.0)) * (t / 2000.0)
    cs = max(0.1, cs)
    zn = max(0.05, zn)
    cu = max(0.05, cu)
    al = max(0.0, al)
    if cs <= 1.3:
        cat = CorrosivityCategory.C1
    elif cs <= 25.0:
        cat = CorrosivityCategory.C2
    elif cs <= 50.0:
        cat = CorrosivityCategory.C3
    elif cs <= 80.0:
        cat = CorrosivityCategory.C4
    elif cs <= 200.0:
        cat = CorrosivityCategory.C5
    else:
        cat = CorrosivityCategory.CX
    cat_names = {CorrosivityCategory.C1: "Very low", CorrosivityCategory.C2: "Low", CorrosivityCategory.C3: "Medium", CorrosivityCategory.C4: "High", CorrosivityCategory.C5: "Very high", CorrosivityCategory.CX: "Extreme"}
    if tow_cat in (TimeOfWetnessCategory.T4, TimeOfWetnessCategory.T5) and cl_cat in (ChlorideCategory.S2, ChlorideCategory.S3):
        conf = "High confidence - well-characterised aggressive environment"
    elif so2_cat == SulphurDioxideCategory.P0 and cl_cat == ChlorideCategory.S0:
        conf = "Moderate confidence - low-pollution environment"
    else:
        conf = "Standard confidence - ISO 9223 estimation method"
    return CorrosivityClassificationResult(category=cat, category_name=cat_names[cat], tow_category=tow_cat, so2_category=so2_cat, chloride_category=cl_cat, tow_hours_per_year=round(tow, 1), estimated_carbon_steel_rate_um_per_year=round(cs, 2), estimated_zinc_rate_um_per_year=round(zn, 3), estimated_copper_rate_um_per_year=round(cu, 3), estimated_aluminium_rate_um_per_year=round(al, 4), classification_method="ISO 9223:2012 Clause 8 - Environmental parameter estimation", confidence_description=conf)


def long_term_corrosion_depth(first_year_rate: float, years: float, category: CorrosivityCategory) -> float:
    n = 0.5
    if category == CorrosivityCategory.C5:
        n = 0.6
    elif category == CorrosivityCategory.CX:
        n = 0.7
    return first_year_rate * (years ** n)


def remaining_life_years(first_year_rate: float, corrosion_allowance: float, category: CorrosivityCategory) -> float:
    n = 0.5
    if category == CorrosivityCategory.C5:
        n = 0.6
    elif category == CorrosivityCategory.CX:
        n = 0.7
    if first_year_rate <= 0:
        return 999.0
    return max(0.0, min((corrosion_allowance / first_year_rate) ** (1.0 / n), 999.0))


def um_to_mm(rate_um: float) -> float:
    return rate_um / 1000.0


def mm_to_um(rate_mm: float) -> float:
    return rate_mm * 1000.0
