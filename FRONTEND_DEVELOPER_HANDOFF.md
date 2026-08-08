# Frontend Developer Handoff

This document is a factual implementation contract for the current web application. Where the requested target state is not present in the checked-in source, that gap is called out explicitly so the new frontend architecture is built against reality, not assumptions.

## 1. System Overview & Core Purpose

The application is a corrosion-intelligence and infrastructure-risk platform. Its business function is to help engineers, asset owners, and operators estimate corrosion severity, asset risk, and lifecycle impact across cities, environments, materials, and infrastructure types.

The mission of the system is to translate calibrated environmental data into explainable engineering outputs. The current frontend emphasizes deterministic, physics-based assessment rather than generative or probabilistic black-box predictions.

The core problems it solves are:

1. Ranking cities and regions by corrosive severity so users can compare deployment environments.
2. Estimating corrosion rate, service-life impact, and risk classification for infrastructure assets.
3. Providing explainable confidence signals tied to published study data, ISO-derived data, inferred data, and user-calibrated data.
4. Supporting project workflows for simulations, reports, comparisons, dashboards, and visual intelligence views.
5. Exposing an operator-style interface for regional intelligence, public prediction, and compliance-oriented reporting.

Primary user personas and use cases:

1. Infrastructure engineer: reviews city calibration, asset selection, material choices, corrosion outputs, and mitigation guidance.
2. Project manager / program lead: compares scenarios, monitors project activity, and consumes reports.
3. Operations or reliability analyst: inspects dashboards, environmental contexts, and time-based trends.
4. Administrator / governance user: manages users, audit logs, integrations, and tenant-level controls.
5. Sales / pre-sales / solution specialist: uses public-facing or demo flows to communicate platform value.
6. Internal developer / technical operator: validates the data model, API contract, and visualization behavior.

## 2. System Architecture & End-to-End Workflow

The frontend is a Next.js application. The active entry points are [frontend/pages/_app.tsx](frontend/pages/_app.tsx) and [frontend/pages/index.tsx](frontend/pages/index.tsx). `_app` wraps every route in Framer Motion page transitions and loads the global stylesheets. `index.tsx` renders [frontend/components/HomePageNew.tsx](frontend/components/HomePageNew.tsx).

The shared presentation shell is [frontend/components/LayoutShell.tsx](frontend/components/LayoutShell.tsx). It provides the fixed top navigation, scroll progress indicator, background ambience, page header region, and content container.

The frontend data flow is:

1. A user interacts with a page, form, search field, card, or visualization.
2. A page component or hook reads local state and, when needed, calls a helper in [frontend/utils/api.ts](frontend/utils/api.ts).
3. `apiFetch` attaches `onlooker_token` from browser localStorage as a Bearer token when present.
4. The request is sent to the backend at `http://localhost:8000/api/v1` by default, unless `NEXT_PUBLIC_API_BASE_URL` overrides it.
5. The FastAPI backend in [backend/app/main.py](backend/app/main.py) receives the request, applies CORS, correlation IDs, resilience shedding, logging, metrics, and security headers, then routes into [backend/app/api/router.py](backend/app/api/router.py).
6. Domain routes hand off to service and repository layers for materials, environment, simulation, reports, auth, intelligence, billing, analytics, projects, comparison sets, visualization, and related modules.
7. The backend returns JSON or binary payloads, which the frontend renders into tables, cards, charts, modals, and downloads.
8. On 401 responses, the frontend clears stale auth tokens and redirects to `/auth/login` with a `next` return target.

Backend integration surface mounted under `/api/v1` includes health, materials, environment, simulation, reports, copilot, billing, analytics, ops, audit logs, dossier, deck, consortium, compare, comparison sets, auth, demo, integrations, infrastructure, intelligence, tenants, projects, public predict, and visualization.

Auth and session management workflow:

1. Login, registration, and OAuth callback pages store `onlooker_token`, `onlooker_refresh_token`, and `onlooker_email` in localStorage.
2. The profile page reads those values and may fall back to JWT parsing.
3. `apiFetch` sends the access token automatically on every request.
4. If a backend call returns 401 and the user is not already on an auth page, the frontend removes stale tokens and redirects to login.
5. The browser history uses `replace()` for the auth redirect to avoid back-button loops.

This is a browser-session model, not a server-session-cookie model in the checked-in frontend. If the new architecture requires stronger session semantics, that needs an explicit new contract.

External integrations visible in the source include Firebase-linked auth flows, Google GenAI dependencies in the package manifest, and visualization tooling across deck, map, 3D, and simulation surfaces. The backend also exposes Prometheus-ready observability and audit logging.

## 3. Complete Dataset & Geospatial Context

The checked-in frontend dataset lives in [frontend/data/modelData.ts](frontend/data/modelData.ts). The file header says it is generated by [generate_model_data.py](generate_model_data.py) and should not be edited manually.

Important factual mismatch: the checked-in frontend dataset does not currently expose the user-requested geospatial fields. There are no structured latitude, longitude, timezone, population, or service-availability fields in the `CityData` shape. The source file only contains rank, name, severityFactor, riskClassification, description, humidity, temperature, chloride, so2, dataSource, citation, and assets.

Another important mismatch: the checked-in frontend dataset contains 95 city rows and 93 unique city names after de-duplication of repeated records. The file header claims 123 ISO-9223-calibrated cities, but that count is not reflected in the current `CITIES` array checked into the frontend.

Repeated city-name records exist for Dehradun and Aurangabad, each with different ranks.

The canonical dataset source levels are:

1. PUBLISHED_STUDY: field-validated from published corrosion studies or equivalent research.
2. ISO_STANDARD: derived from ISO 9223 plus official climatological records.
3. INFERRED: estimated from climate analogues and regional proxies.
4. USER_CALIBRATED: engineer-provided site-specific field data.

The dataset is consumed by the home page, cities page, dashboard, infrastructure page, simulations page, corrosion atlas page, and environments page. The current frontend also uses city data to drive seasonal corrosion estimates and confidence badges.

Source, structure, and update model:

1. [generate_model_data.py](generate_model_data.py) is the generation source.
2. The generated output is checked into [frontend/data/modelData.ts](frontend/data/modelData.ts).
3. Manual edits in that file will be overwritten by regeneration.
4. The current update frequency is build-time or generator-run driven, not live-synced.
5. The application does not currently include a runtime geospatial enrichment layer for city metadata.

Current checked-in unique city inventory, in first-appearance order:

Mumbai; Pune; Kolhapur; Sangvi; Nashik; Aurangabad; Nagpur; Amravati; Malkapur; Solapur; Delhi; Chennai; Kolkata; Bengaluru; Hyderabad; Ahmedabad; Jaipur; Lucknow; Surat; Chandigarh; Bhopal; Indore; Kochi; Visakhapatnam; Patna; Thiruvananthapuram; Guwahati; Varanasi; Coimbatore; Bhubaneswar; Madurai; Agra; Dehradun; Jammu; Amritsar; Singapore; Dubai; Shanghai; London; New York; Thane; Navi Mumbai; Ratnagiri; Jalgaon; Dhule; Chandrapur; Latur; Mysore; Mangalore; Hubli; Vijayawada; Salem; Kozhikode; Tiruchirappalli; Belagavi; Vadodara; Rajkot; Bhavnagar; Jamnagar; Gandhinagar; Porbandar; Ranchi; Jamshedpur; Cuttack; Siliguri; Dhanbad; Puri; Srinagar; Shimla; Udaipur; Jodhpur; Kota; Haridwar; Mathura; Tirupati; Warangal; Nellore; Kanyakumari; Ooty / Udhagamandalam; Pondicherry / Puducherry; Shillong; Gangtok; Imphal; Aizawl; Agartala; Itanagar; Panaji / Goa; Bikaner; Ajmer; Rourkela; Sambalpur; Bokaro; Bilaspur.

If the new frontend architecture truly requires 123 cities with coordinates, timezone, population, and service status, those fields need to be added upstream and then consumed through a new typed geospatial contract. They are not available in the current frontend dataset.

## 4. Frontend Structure & Component Inventory

Site map and route inventory in the checked-in frontend:

1. Public and top-level pages: `/`, `/about`, `/billing`, `/cities`, `/consortium`, `/copilot`, `/corrosion-atlas`, `/credibility`, `/dashboard`, `/demo`, `/dossier`, `/environments`, `/expertise`, `/infrastructure`, `/intelligence`, `/materials`, `/ops`, `/projects`, `/simulated-local`.
2. Auth pages: `/auth/login`, `/auth/register`, `/auth/profile`, `/auth/oauth/callback`.
3. Admin pages: `/admin/audit-logs`, `/admin/governance`, `/admin/integrations`, `/admin/users`.
4. Project subroutes: `/projects/[id]`, `/projects/[id]/activity`, `/projects/[id]/comparison-sets`, `/projects/[id]/insights`, `/projects/[id]/reports`.
5. Report subroutes: `/reports`, `/reports/[id]`.
6. Simulation subroutes: `/simulations`, `/simulations/[id]`, `/simulations/compare`.
7. Patent subroutes: `/patents/new`, `/patents/[patentId]`, `/patents/[patentId]/submit`.
8. Visualization subroutes: `/visualization/global-risk-atlas`, `/visualization/mission-control`.

Shared shell behavior in [frontend/components/LayoutShell.tsx](frontend/components/LayoutShell.tsx):

1. Fixed top navigation with a branded logo, primary navigation links, and auth action.
2. Desktop navigation shown at medium breakpoints and above.
3. Mobile drawer navigation with backdrop, slide-in panel, and close button.
4. Scroll-progress bar across the top of the viewport.
5. Background ambience with grid overlay and glow orbs.
6. Page header region with title and subtitle rendered above page content.

Major reusable components and their purpose:

1. [frontend/components/HomePageNew.tsx](frontend/components/HomePageNew.tsx): homepage composition, hero, coverage, feature presentation, and top-level marketing narrative.
2. [frontend/components/CinematicHud.tsx](frontend/components/CinematicHud.tsx): cinematic overlay and HUD-style framing.
3. [frontend/components/FilterBar.tsx](frontend/components/FilterBar.tsx): filter control row for list-style browsing screens.
4. [frontend/components/TableShell.tsx](frontend/components/TableShell.tsx): structured table wrapper.
5. [frontend/components/ComparePanel.tsx](frontend/components/ComparePanel.tsx): side-by-side comparison UI.
6. [frontend/components/ReportViewer.tsx](frontend/components/ReportViewer.tsx): report reading and export presentation.
7. [frontend/components/SimulationPlaybackPanel.tsx](frontend/components/SimulationPlaybackPanel.tsx): timeline, playback, and simulation review controls.
8. [frontend/components/VisualizationPanel.tsx](frontend/components/VisualizationPanel.tsx): reusable visualization container.
9. [frontend/components/BabylonTwinStage.tsx](frontend/components/BabylonTwinStage.tsx): 3D / digital-twin rendering stage.
10. [frontend/components/CinematicScene.tsx](frontend/components/CinematicScene.tsx): scroll or scene-based motion composition.
11. [frontend/components/CinematicWebGLBackdrop.tsx](frontend/components/CinematicWebGLBackdrop.tsx): WebGL background layer.
12. [frontend/components/GlobalRiskAtlasMap.tsx](frontend/components/GlobalRiskAtlasMap.tsx): geospatial atlas rendering.
13. [frontend/components/DataConfidenceBadge.tsx](frontend/components/DataConfidenceBadge.tsx): confidence and source indicator for city data.
14. [frontend/components/CalibrationOverridePanel.tsx](frontend/components/CalibrationOverridePanel.tsx): manual calibration override UI.
15. [frontend/components/LoadingSkeleton.tsx](frontend/components/LoadingSkeleton.tsx): loading-state placeholder.

Main hooks and client state helpers:

1. [frontend/hooks/useApi.ts](frontend/hooks/useApi.ts): API orchestration wrapper.
2. [frontend/hooks/useCinematicAnimations.ts](frontend/hooks/useCinematicAnimations.ts): motion sequencing.
3. [frontend/hooks/useCinematicScrollChoreography.ts](frontend/hooks/useCinematicScrollChoreography.ts): scroll-driven motion logic.
4. [frontend/hooks/useIntelligence.ts](frontend/hooks/useIntelligence.ts): atlas, IoT, satellite, and maintenance history management.
5. [frontend/hooks/useUrlQueryState.ts](frontend/hooks/useUrlQueryState.ts): URL-synchronized state.
6. [frontend/hooks/useDebouncedValue.ts](frontend/hooks/useDebouncedValue.ts): delayed input handling.
7. [frontend/hooks/useWebXRSession.ts](frontend/hooks/useWebXRSession.ts): XR session control.
8. [frontend/contexts/CinematicQualityContext.tsx](frontend/contexts/CinematicQualityContext.tsx): cinematic quality preferences.

Responsive design requirements visible in the current frontend code:

1. The top navigation collapses into a mobile drawer below the `md` breakpoint.
2. Page grids switch between single-column mobile, two-column tablet, and multi-column desktop layouts.
3. Cards, filters, and controls use dense but touch-friendly spacing.
4. Hero and section typography scale aggressively upward on larger screens.
5. Motion and parallax remain present but should not block content on narrow devices.

## 5. Feature-by-Feature Functional Specification

Homepage:

1. User lands on `/`.
2. The app renders [frontend/components/HomePageNew.tsx](frontend/components/HomePageNew.tsx).
3. The page introduces the platform mission, presents the cities coverage preview, and shows feature cards.
4. The content uses motion and scroll-triggered animation, but the functional requirement is information delivery, not animation alone.
5. The page should fail gracefully if any section data is unavailable by rendering the page shell and omitting the missing block.

Cities page:

1. User opens `/cities`.
2. The page renders a hero stat block, search/sort controls, ISO category legend, a grid/list toggle, paginated city cards, and pagination controls.
3. Search filters by city name, risk classification, description, and citation.
4. Sort options include rank, name, severity, temperature, humidity, chloride, and SO2.
5. Grid mode shows richer cards; list mode shows compact rows.
6. Empty-state behavior shows a no-results message and a clear-filters action.
7. Data-confidence badges are displayed per city and must be clickable for detail context when not compact.

Dashboard and analytical pages:

1. Users expect summary tiles, environmental or risk charts, and project-level context.
2. Page content should use the same tokenized design language as the cities page and shell.
3. Loading states should appear while API data resolves.
4. Any partial data should render the available subset rather than blocking the whole page.

Projects, reports, simulations, and comparison flows:

1. Users create, inspect, and compare projects and simulations.
2. The UI must support detail navigation, activity tracking, PDF/report export, and comparison-set workflows.
3. The frontend should surface backend validation errors clearly, especially version conflicts and stale updates.
4. Comparison views should preserve the previous selection state when navigating between detail and compare pages.

Auth flow:

1. A user signs in, registers, or completes OAuth.
2. The frontend stores tokens locally.
3. The app redirects to the intended next page when available.
4. If auth fails or expires, the user is returned to login with a safe next target.

Edge cases and error handling:

1. Offline or network failures should produce a clear request-failed state and not corrupt local data.
2. Invalid search or filter input should be sanitized before use in queries.
3. Missing city data should fall back to empty states rather than placeholder hallucinations.
4. Unauthorized API responses should clear stale credentials immediately.
5. Backend request shedding or overload should be surfaced as a retryable failure.

Interaction patterns:

1. Click interactions should be immediate and stateful, with no hidden navigation latency where avoidable.
2. Form submission should show a loading state and a terminal success or error state.
3. Navigation between page groups should preserve shell context and auth state.
4. Client state should persist only where it is clearly intended, such as token storage or search preferences.

## 6. Data Display Requirements

City-calibrated data is currently visualized as cards, badges, legends, tables, and likely map overlays in the atlas pages. The current frontend cities page specifically renders environmental metrics, ISO category labels, seasonal corrosion estimates, and confidence badges.

Sorting, filtering, and search requirements:

1. Search must be text-based and resilient to case differences.
2. Sorting should support both ascending and descending toggles for each supported field.
3. Filters should not mutate the source array in place.
4. A visible empty state is required when no results match.

Loading-state requirements:

1. Use skeletons or shimmer placeholders for data-heavy pages while requests are pending.
2. Avoid layout shift when results arrive.
3. For dynamic content such as reports, simulation playback, and atlas overlays, loading should be localized to the affected region.

Refresh and update requirements:

1. The current frontend does not expose a websocket or live push channel in the inspected code.
2. Data refresh is request-driven and must be initiated by user action or route load.
3. If live refresh is added in the new architecture, it needs a separate invalidation policy and a visible freshness indicator.

## Implementation Notes for the Redesign

1. Preserve the existing API base contract unless the backend changes with the frontend.
2. Preserve the auth token names if the current backend remains unchanged.
3. Keep the dark, cinematic, glassmorphic visual language unless the new design system intentionally replaces it.
4. Treat the missing geospatial metadata as a hard dependency gap.
5. Treat the 95-row checked-in city dataset as the current source of truth until the generator is updated.

## Appendix: Source Files Worth Treating as Primary References

1. [frontend/pages/_app.tsx](frontend/pages/_app.tsx)
2. [frontend/pages/index.tsx](frontend/pages/index.tsx)
3. [frontend/pages/cities/index.tsx](frontend/pages/cities/index.tsx)
4. [frontend/components/LayoutShell.tsx](frontend/components/LayoutShell.tsx)
5. [frontend/components/HomePageNew.tsx](frontend/components/HomePageNew.tsx)
6. [frontend/data/modelData.ts](frontend/data/modelData.ts)
7. [frontend/utils/api.ts](frontend/utils/api.ts)
8. [frontend/components/DataConfidenceBadge.tsx](frontend/components/DataConfidenceBadge.tsx)
9. [frontend/hooks/useIntelligence.ts](frontend/hooks/useIntelligence.ts)
10. [backend/app/main.py](backend/app/main.py)
11. [backend/app/api/router.py](backend/app/api/router.py)
12. [backend_master_system.txt](backend_master_system.txt)
