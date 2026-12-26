# هواچی architecture proposal

This draft implements the intent of [the brief](product-overview.md) and [requirements](requirements.md) on paper. Only O1 and O2 settle the two owner questions. The platform, provider usage and calculations below still need review. The workspace contains delivery guidance and documents, with no existing runtime, schema, dependency manifest or CI implementation to preserve.

## A1. Deployment and trust boundary

Propose a responsive, static TypeScript web application served over HTTPS. A browser tab owns one location at a time. It requests only the data needed from Open-Meteo, calculates indices locally and renders the dashboard without a profile. No application server, service worker, persistent forecast cache, third-party scripts, analytics or location history are needed. A reload starts at selection. Host local assets and keep the app URL free of location and search state.

Direct access avoids storing precise positions on an application server. It exposes the request to the provider, repeats work across tabs and depends on browser cross-origin access, secure-context geolocation, accurate clocks and current named-zone support. Manual selection remains available without device access. Initial tests use local fixtures and a fixed clock.

Before any live integration, confirm Q4 including audience, display language and direction, target browsers, coverage, allowed API use, attribution, CORS and estimated calls at the proposed cadence. The [provider terms](https://open-meteo.com/en/terms) limit the free service to eligible non-commercial use. The provider may log precise coordinates for 90 days. Explain this **before** sharing. Include linked Open-Meteo credit, CAMS credit with air data, GeoNames with search, applicable license links and notice of derived results. If a key or proxy is required, revisit the data flow, consent, retention and costs before enabling it. Never ship a secret to the client.

## A2. Request and render cycle

1. The selection screen offers a submitted city search and a one-time device fix. The session controller validates the chosen point, owns consent and issues a new selection generation. Only provider adapters receive the point. See [C1–C2](contracts.md).
2. Request weather and air independently in parallel. Each validated response can render immediately. Record receipt time separately for each source. A failed source, missing metric or blocked formula leaves independent readings available.
3. Map timestamps and units once. Build an immutable set of slot values, retaining provenance, coverage and freshness. Derive thermal values per slot **before** aggregating. Use one clock instant per render. See C3–C5.
4. Evaluate warnings and resolve action conflicts once for each time window. All seven views consume the same results. Render units, place, time zone, source status and explanatory text alongside values. No card independently infers safety. See C6–C7 and [UX](ux.md).
5. Re-evaluate at slot and local-date changes, source expiry, visibility restoration and each source update. While visible, refresh due sources after 30 minutes. A failed refresh never resets age. At 60 minutes suppress all live conclusions dependent on that source. Stop, change or page exit invalidates the old generation, including pending callbacks.

## A3. Ownership and traceability

Proposed module boundaries, independent of framework choice. Paths are prospective. Each row covers all acceptance criteria for its requirement unless split explicitly.

| Requirement | Primary responsibility | Contract |
| --- | --- | --- |
| REQ-01 | `src/session/` gates device access and lifecycle. `src/providers/` handles city search. `src/ui/` owns selection. | C1, C2 |
| REQ-02 | `src/domain/time.ts` defines slots and dates. `src/domain/summary.ts` preserves gaps. `src/ui/` orders the seven cards. | C3, C4, C7 |
| REQ-03, REQ-04 | `src/domain/thermal.ts` calculates once. Current and thermal views share hourly series, summary and guidance. | C4–C7 |
| REQ-05 | Forecast adapter and summary reconcile UV maxima and peak intervals. | C2–C4, C6 |
| REQ-06 | Air adapter and summary preserve pollutant units, AQI scale and pollen coverage separately. | C2–C4, C6 |
| REQ-07, REQ-08 | Forecast adapter and summary supply wind, visibility, pressure and dew point. | C2–C4, C6 |
| REQ-09 | `src/domain/advice.ts` is the single policy evaluator and conflict resolver for all views. | C6 |
| REQ-10 | Provider validators isolate upstream schema changes. Thermal module owns formula versions and validity. | C2–C5 |
| REQ-11 | Session controller owns cancellation, clock, freshness, independent retries and status announcements via the views. | C1, C7 |

## A4. Decision boundaries

- **Q1** Approve the AQI field and scale, all category and warning rules, competing thermal priorities, severity ordering and reviewed guidance before activating them. Synthetic rules may exercise tests only. Never treat absent policy as a benign result.
- **Q2** Require independent reference vectors, tolerances, validity ranges and a reviewed radiation-to-MRT method before exposing calculated indices. An approximation can change a category. Keep supplied metrics usable independently.
- **Q3** Review the slot convention, local-day aggregates, pressure and UV behavior in C3–C4 against representative fixtures. D1 includes earlier hours for daily statistics. Warnings and actionable planning start with the current slot.
- **Q4–Q5** Confirm A1, consent duration and freshness defaults, then evaluate comprehension using the three tasks in the requirements. The proposed freshness clock measures successful retrieval, not model age. A provider may return old model output in a new response.

## A5. Incremental delivery and recovery

Start with a fixture-backed selection-to-reading journey and test/CI setup. Add independent source handling and time alignment, then weather and air views. Validate thermal calculations before dependent warnings. Integrate all seven cards and check accessibility, conflict resolution, outage recovery and comprehension before release. [The plan](plan.md) owns the exact order and acceptance gates.

Keep versioned synthetic fixtures and expected outputs under `tests/`. Verify each provider change against them before updating the adapter. Roll back a faulty static release as one asset set with its matching policy and formulas, or withhold the affected outputs if the old version is unsafe. No stored records require migration. Stopping future requests cannot retract a disclosure already made to the provider.
