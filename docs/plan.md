# هواچی implementation plan

**Design for owner review · 2026-12-22 · No implementation authorized**

Start with **S-01**, a small, offline journey from city selection to a current forecast. It tests the interaction and the delivery pipeline without sharing a location or choosing a warning threshold. The remaining slices build the seven-card dashboard in [the product brief](product-overview.md). An approved design and separate authorization for the selected slice are needed before build.

## Design at a glance

- [Requirements](requirements.md) identify the five candidate journeys, 11 requirements and 25 acceptance criteria. [UX](ux.md) describes selection, consent, failure recovery and an accessible alternative to each chart.
- [Architecture](design.md) proposes a static TypeScript web app. In one browser tab, select a place, fetch weather and air independently, normalize to the same local timeline, calculate indices, aggregate and resolve advice once for every view. [Contracts](contracts.md) C1–C7 define what to accept, withhold and display.
- [Threat model](threat-model.md) and [test plan](test-plan.md) define controls and evidence. All validation below is planned. No code, tests, dependencies, deployment or CI changes are included in this phase.

### Decisions already made

**O1** When unhealthy AQI and high dew point coincide, recommend keeping windows closed and explain that air quality takes priority. Apply that decision across every card and daily advice. **O2** Precise device coordinates may go to Open-Meteo with explicit consent. The app must also handle refusal. The answers settle priority and permission. Numeric definitions and consent lifetime still need review.

### Proposed defaults and trade-offs

| Decision | Benefit and cost |
| --- | --- |
| Direct HTTPS provider calls, local calculation and memory-only state | Limits who receives a point. Reload requires selection again. Each tab consumes quota and a private API key would require a design change. [Provider terms](https://open-meteo.com/en/terms) restrict free use and describe possible 90-day coordinate logging. |
| Submitted city search or a single device fix, shared on refresh until stop, change or exit | Supports users who decline device location. The point will not follow a traveler. Choosing another place invalidates all old callbacks. |
| Current forecast interval plus 23 more, D1 today through D7 in the place’s zone | Consistent timing across views. Full-day statistics can include elapsed conditions. Advice excludes elapsed intervals. Boundary gaps and partial days remain visible. |
| Visible-page refresh at 30 minutes, stale at 60 minutes since valid receipt, independent per source | Limits traffic and isolates failures. Receipt age cannot establish model age. Suppress dependent live conclusions on expiry. |
| Cap air at D5, show pollen only where supported, retain weather warnings through D7 | Preserves shorter coverage without inferring safety. Unknown air quality blocks advice to open windows. |
| General dashboard advice only | Proposed exclusions include accounts, personalized medical guidance, continuous tracking, push notifications and official warning integration. |

## Decisions to review

The requirements’ Q IDs are retained. The proposed values above and in C1–C7 are reviewable defaults. A deferred decision blocks only the affected work.

| Question | Owner input and evidence needed | Effect if open |
| --- | --- | --- |
| Q1 · Risk rules | Select the AQI standard and approve each hazard’s units, thresholds, equality, severity, thermal precedence, wording and example outcomes. Include dew point, clothing, sun, driving and wind advice. | Defer the AQI field choice and every dependent category, alert and recommendation. Synthetic rules stay in tests. |
| Q2 · Thermal calculations | Approve the radiation inputs, MRT estimate, UTCI, Heat Index and Wind Chill methods, domains and conversions with independent reference cases and tolerances. | Defer calculated indices and dependent advice. Keep supplied metrics available. |
| Q3 · Time and statistics | Review C2–C4 against representative provider fixtures, including non-hour offsets, time changes, pressure endpoints, UV discrepancies and daily highs vs means. | No final sign-off on affected aggregates and timestamps. |
| Q4 · Delivery and privacy | First choose platform, language and direction, target browsers, toolchain and CI host. Persian RTL is proposed. Before external requests confirm launch regions, access terms, attribution, browser access, call budget, consent, storage, source limits and refresh defaults. | A fixture-only start can proceed once the initial choices are made. Keep external requests disabled until eligibility and data flow are confirmed. Revisit architecture if credentials are required. |
| Q5 · Comprehension | Agree participants and success criteria for choosing an outdoor time, explaining the window conflict and distinguishing missing AQI from low risk. | Record observed results separately from technical tests. No usability claim until evaluated. |

## Ordered slices

All paths are proposed. Each slice requires its listed dependencies, approved scope and the relevant decisions above. Use synthetic data in tests. Each slice includes the shared checks below and the named tests for the behavior it adds. **Partial** means evidence toward an AC only. The matrix identifies the final acceptance slice. Never record a full AC pass from a partial journey.

### S-01 · Select a fixture city and see a reading

- **Requires** a versioned baseline and Q4 initial platform and tooling choices. Assign one owner for project setup, dependencies, lockfile and CI.
- **Paths** `package.json`, lockfile, tool and CI configuration, `index.html`, `src/session/`, `src/ui/{selection,current}/`, `tests/{fixtures,journeys}/`. Inject a local test source into a preview. Keep test data visibly identified and out of a live build.
- **Outcome** Submit a city query, select a named fixture, see its temperature, unit and loading/update state, then clear it. Empty, no-match and retry cases are visible. No device prompt or external request.
- **Check** AC-01a, AC-01b, AC-01c, AC-03a and AC-11a (partial), using subsets of T-01a–c, T-03a, T-11a and T-A11Y-01. **T-S01** is a browser check for this slice. With a fixed clock and two named cities, choose the second result. Assert its exact fixture temperature and unit, update time, keyboard-accessible clear action, empty readings after clearing and zero external calls. SEC-01, SEC-02, SEC-04–06, SEC-10.
- **Rollback** Revert the scaffold and fixture preview together to the recorded baseline. Preserve reviewed documents and unrelated changes.

### S-02 · Location authority and independent source recovery

- **Requires** S-01, Q4 consent, data handling, cadence and limits. Keep transport mocked until external use is cleared.
- **Paths** `src/session/`, `src/providers/{search,transport}.ts`, `src/ui/{selection,status}/`, `tests/{session,providers,journeys}/`.
- **Outcome** Add device selection, denial and manual fallback, bounded transport, two independent source lifecycles, refresh, stop and recovery. Authorized selection is required even with previously granted browser permission.
- **Check** AC-01a, AC-01b, AC-01c, AC-11a (partial), AC-11b via T-01a–c and T-11a–b. Test delayed callbacks, stop mid-flight, no storage and 30/60-minute boundaries. SEC-01–08, SEC-10. Repeat with integrated cards in S-07.
- **Rollback** Disable external transport and device selection, invalidate any pending session and restore the local preview.

### S-03 · Forecast timeline and current readings

- **Requires** S-02 and Q3 timing and coverage choices. Q4 provider gates apply before enabling any real endpoint, here and in later slices.
- **Paths** `src/providers/forecast.ts`, `src/domain/{time,summary}.ts`, `src/ui/current/`, `tests/{providers,domain,fixtures}/`.
- **Outcome** Normalize the Forecast fields, show supplied current readings and build shared hourly and daily reducers. Leave gated values unavailable.
- **Check** AC-02b, AC-02c, AC-03a and AC-10a (last two partial) via T-02b–c, T-03a and T-10a. Check clock changes, interval ends, gaps, units and invalid values. SEC-03–08, SEC-10.
- **Rollback** Disable the Forecast adapter and dependent summaries. Restore the prior preview without substituting test readings for live ones.

### S-04 · Sun, wind and driving conditions

- **Requires** S-03 and Q3 daily statistics and UV rules. Independent of S-05 and S-06 when paths are separate.
- **Paths** `src/domain/weather.ts`, `src/ui/{sun,wind,visibility}/`, `tests/weather/`.
- **Outcome** Present UV peaks, wind and gusts, visibility, pressure and dew point with accessible series and daily extremes. Reserve advice for S-07.
- **Check** AC-05a, AC-07a, AC-08a (partial) via T-05a, T-07a, T-08a for data and presentation, including tied and mismatched UV peaks and insufficient pressure endpoints. SEC-06–08, SEC-10.
- **Rollback** Withdraw the affected view and its reducer together, keeping the shared clock and source handling.

### S-05 · Air quality and pollen

- **Requires** S-03, Q1 AQI scale, Q3 aggregation and Q4 air coverage and terms review.
- **Paths** `src/providers/air.ts`, `src/domain/air.ts`, `src/ui/air/`, `tests/air/`.
- **Outcome** Show air readings and species-specific pollen coverage, preserve gaps, cap at D5 and tag later dates as unavailable for alerts.
- **Check** AC-06a, AC-06b, AC-06c (partial until alerts) and AC-10a via T-06a–c and T-10a across both sources. Include true zero, malformed data, unsupported and unknown coverage. SEC-03–08, SEC-10.
- **Rollback** Disable air requests and displays, show unavailable coverage and withhold ventilation advice. Keep weather independent.

### S-06 · Thermal calculations and shared chart

- **Requires** S-03 and signed-off Q2 reference cases. Q1 gates stress categories and recommendations separately.
- **Paths** `src/providers/forecast.ts` for approved radiation inputs, `src/domain/thermal.ts`, `src/ui/{thermal,current}/`, `tests/thermal/`.
- **Outcome** Derive indices per interval, share UTCI across cards and aggregate applicable values. Show the same series in chart and table.
- **Check** AC-03a, AC-03b (partial), AC-04a (partial), AC-04b, AC-04c, AC-10b, AC-10c via T-03a–b, T-04a–c and T-10b–c. Include independent vectors, missing inputs and out-of-domain slots. SEC-07–10.
- **Rollback** Disable the affected formula, category and dependent advice. Restore the reviewed formula set only if still valid.

### S-07 · Resolve advice and verify the complete dashboard

- **Requires** S-04, S-05, S-06, approved Q1 policy with independent cases, and Q2–Q4 sign-off for live behavior. Agree Q5 measures before the study.
- **Paths** `src/domain/advice.ts`, versioned policy data, `src/ui/` including alerts and shared dashboard, `tests/{policy,journeys}/`.
- **Outcome** Assemble seven cards, hourly and daily warnings, explanations and one conflict resolver. Recheck stale and incomplete data, keyboard and screen reader flows, chosen locale and attribution. Evaluate the Q5 tasks separately.
- **Check** AC-02a, AC-03b, AC-04a, AC-05a, AC-06c, AC-07a, AC-08a, AC-09a, AC-09b, AC-09c, AC-11a. Run T-09a–c plus the complete test matrix and SEC-01–10 on the same candidate. Require O1 across cards and O2 across all request paths.
- **Rollback** Withhold affected conclusions globally and restore the last compatible reviewed bundle. Preserve independent readings. If safe separation fails, withdraw the candidate.

S-04 through S-06 may proceed independently after S-03 when their decisions are ready. Keep one writer for shared files, fixtures and generated artifacts. Serialize changes to shared setup, tests using the same port or cache, and integration into the dashboard. Every rollback requires rechecking the retained paths. Already transmitted data cannot be recalled.

## Requirement to delivery map

Each row links the [requirements](requirements.md) to [architecture A3](design.md), [contracts](contracts.md), the [UX card and acceptance mapping](ux.md) and [test scenarios](test-plan.md). The final column names where acceptance is due. Earlier slices may contribute evidence.

| Requirement | Acceptance criteria | Design | Tests | Acceptance slice in AC order |
| --- | --- | --- | --- | --- |
| REQ-01 Location | AC-01a, AC-01b, AC-01c | Session and selection, C1–C2 | T-01a, T-01b, T-01c | All S-02 |
| REQ-02 Dashboard and coverage | AC-02a, AC-02b, AC-02c | Dashboard and clock, C3–C4, C7 | T-02a, T-02b, T-02c | S-07, S-03, S-03 |
| REQ-03 Current | AC-03a, AC-03b | Current view, C4–C6 | T-03a, T-03b | S-06, S-07 |
| REQ-04 Thermal | AC-04a, AC-04b, AC-04c | Thermal engine, C4–C6 | T-04a, T-04b, T-04c | S-07, S-06, S-06 |
| REQ-05 Sun | AC-05a | UV reducer, C2–C4, C6 | T-05a | S-07 after S-04 |
| REQ-06 Air and pollen | AC-06a, AC-06b, AC-06c | Air adapter and alerts, C2–C4, C6 | T-06a, T-06b, T-06c | S-05, S-05, S-07 |
| REQ-07 Wind | AC-07a | Gust reducer, C2–C4, C6 | T-07a | S-07 after S-04 |
| REQ-08 Visibility | AC-08a | Visibility and pressure reducer, C2–C4, C6 | T-08a | S-07 after S-04 |
| REQ-09 Alerts | AC-09a, AC-09b, AC-09c | Shared resolver, C6–C7 | T-09a, T-09b, T-09c | All S-07 |
| REQ-10 Indicators | AC-10a, AC-10b, AC-10c | Adapters and formulas, C2–C5 | T-10a, T-10b, T-10c | S-05, S-06, S-06 |
| REQ-11 Recovery | AC-11a, AC-11b | Session clock, C1, C7 | T-11a, T-11b | S-07 after S-02, S-02 |

## Baseline and build evidence

The design inspection on 2026-12-22 found [AGENTS.md](../AGENTS.md) at the root, no nested instructions, [setup guidance](../CODEX-START.md), role configuration, the overview and a [verification template](verification-template.md). There is no application, manifest, lockfile, test runner, CI workflow or repository scan configuration. Both `git status --short --branch` and `git rev-parse HEAD` reported no Git repository. Establish the intended versioned workspace and record its base and local changes before building. No Git initialization or changes to protected settings are part of this design.

`node --version` returned `v26.15.1` and `npm.cmd --version` returned `11.21.3`. The project has no pinned versions. PowerShell did not find standalone `tsc`, `eslint`, `prettier`, `playwright`, `gitleaks`, `trivy` or `semgrep` on PATH. No project build, lint, test or scan command exists to verify.

### Proposed checks for S-01 and later

The following names are planning targets only. Establish and pin the actual toolchain in S-01. Record observed commands and results against each candidate. Local tools, browser binaries, synthetic data, a disposable test origin and a chosen CI provider are prerequisites.

| Purpose | Proposed invocation or evidence |
| --- | --- |
| Reproducible install | `npm ci` from a reviewed lockfile on a pinned Node version |
| Format, lint, types, production build | `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run build` |
| Unit, integration and browser journeys | `npm run test:unit`, `npm run test:integration`, `npm run test:e2e` with offline provider doubles, explicit discovery counts and no unexplained skips |
| Secrets, dependencies, static security | Pin and configure a redacting secret scanner, `npm audit` including development dependencies and a local static ruleset. Record tool versions, scope, findings and triage. |
| Acceptance and review | Independent code review, QA and security on the same frozen candidate. Include manual accessibility evidence. |

Configure CI to check every required job outcome including absent, skipped, cancelled or failed jobs. Keep CI pending until evidence covers the exact candidate. Under AGENTS.md a failed or missing required check, unmet criterion in scope, exposed secret, blocking defect or unresolved high/critical risk means HOLD. Save build evidence in `docs/reports/<slice-id>.md`. Approval of a design or slice never authorizes merging or deployment.
