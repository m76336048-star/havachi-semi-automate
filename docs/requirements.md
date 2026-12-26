# هواچی product requirements

Design draft for owner review. The [product overview](product-overview.md) supplies the goals (§1), inferred audiences (§2), seven cards and Open-Meteo inputs (§3), trade-offs and uncertainties (§§4–5). Two owner answers in this conversation settle the following decisions.

- **O1** Unhealthy outdoor air takes priority over high dew point. Keep windows closed.
- **O2** The app may send precise device coordinates to Open-Meteo with explicit user consent.

## Users and journeys

An outdoor planner compares thermal stress with the UV peak to choose a time and clothing. A household checks air quality, pollen and dew point before ventilating. A driver compares hourly visibility with daily minima. A cyclist or coastal visitor checks gust timing. Someone managing an outdoor space checks tomorrow’s alerts before securing loose objects. These are candidate journeys. User demand, launch markets and comprehension remain unverified.

## Scope and acceptance

The scope is a general dashboard requiring no personal profile. **Brief** and **owner** identify explicit scope. **Proposal** identifies an assumption for approval, including how to handle gaps. Proposed criteria specify testable outcomes pending approval. Policy-dependent cases use approved reference fixtures once available. No numeric risk or medical policy is implied.

### REQ-01 — Select a location and control sharing (O2, §5)

- **AC-01a · Owner** Given no consent, when the dashboard opens, then no device coordinates are sent. When the user explicitly agrees to share precise location with Open-Meteo and device permission succeeds, then forecast requests may use that precise location.
- **AC-01b · Proposal** Given denial, timeout or unsupported geolocation, when selection fails, then explain the failure, send no device coordinates and offer manual location selection and retry. Manual selection works without device permission.
- **AC-01c · Proposal** Given an active location, when it changes or sharing is stopped, then stop further requests for the previous location, clear its displayed data and ignore its late responses. Show the new location or return to selection.

### REQ-02 — Align dashboard time and coverage (§§1, 3, 5)

- **AC-02a · Brief** Given full coverage for a selected place, when opened without a profile, then the dashboard exposes the seven cards in REQ-03 through REQ-09 with values and applicable units.
- **AC-02b · Proposal** Given a clock instant, when viewing any card, then current means the forecast interval containing that instant, the rolling window contains that hour and 23 subsequent hourly slots, and D1–D7 are today through six days later in the selected place’s time zone. Distinguish repeated hours and respect short and long local days.
- **AC-02c · Proposal** Given gaps, when viewing a series or summary, then preserve the missing slots, distinguish zero from unavailable, label incomplete summaries as partial and show unavailable when no valid samples exist. Never present missing coverage as low risk.

### REQ-03 — Current conditions (§3, brief)

- **AC-03a** Given current weather and valid derived inputs, when viewing current conditions, then show temperature, humidity, apparent temperature and UTCI consistent with the thermal card.
- **AC-03b** Given a forecast with changing thermal conditions, when inspecting the 24-hour chart, then users can compare UTCI and apparent temperature by hour and see general timing or clothing advice tied to those conditions and times.

### REQ-04 — Thermal comfort (§3, brief)

- **AC-04a** Given valid inputs, when viewing thermal comfort, then show current UTCI and stress category, apparent temperature, Heat Index, Wind Chill and wet-bulb temperature where applicable.
- **AC-04b** Given 24 hourly slots, when reviewing the outlook, then show hourly UTCI and apparent temperature and highlight the window’s Heat Index high, Wind Chill low and wet-bulb maximum.
- **AC-04c** Given seven local days, when viewing each day, then show UTCI low and high, apparent temperature, Heat Index and wet-bulb highs, and Wind Chill low. Using the apparent temperature high is proposed.

### REQ-05 — Sun and UV (§3, brief)

- **AC-05a** Given complete UV data, when viewing the card, then show current UV index, today’s maximum and local peak hour, D1–D7 daily maxima and exposure guidance associated with the forecast. For tied hourly peaks use the earliest occurrence by proposal.

### REQ-06 — Air quality and pollen (§§3–5)

- **AC-06a · Brief** Given air data, when opening the card, then show current AQI, PM2.5, PM10, ozone, NO₂ and SO₂, hourly air quality up to 24 hours and daily forecasts up to D5. Identify the applicable AQI scale.
- **AC-06b · Brief and proposal** Given pollen coverage, when viewing pollen, then show current values and a separate multi-day outlook where available. Distinguish confirmed unsupported coverage, missing data of unknown cause and measured zero by proposal.
- **AC-06c · Proposal** Given a seven-day warning outlook, when air data ends, then mark uncovered days including D6 and D7 as lacking an air forecast, retain available weather warnings and never extend the last AQI value.

### REQ-07 — Wind and gusts (§§2–3, brief)

- **AC-07a** Given wind data, when viewing the card, then show speed, direction and gusts now and hourly for 24 hours, and each day’s maximum gust for D1–D7. A qualifying strong-wind fixture produces caution tied to the affected time.

### REQ-08 — Visibility and pressure (§§2–3, brief)

- **AC-08a** Given full weather data, when viewing the card, then show visibility, pressure and dew point now and hourly for 24 hours, and each day’s minimum visibility, pressure trend and dew point maximum for D1–D7. Choosing the maximum over the mean is proposed. A qualifying low-visibility fixture produces driving guidance for the affected time.

### REQ-09 — Alerts and daily advice (§§2–5, O1)

- **AC-09a · Brief** Given approved rules for UTCI, UV, AQI, wind, visibility and temperature, when each input falls below, at or above each boundary, then the active warnings, risk levels, 24-hour outlook and D1–D7 outlook with daily advice match the expected severity, timing and action for that fixture.
- **AC-09b · Owner** Given unhealthy AQI and high dew point for the same period, when any card or daily advice offers ventilation guidance, then recommend keeping windows closed, cite unhealthy air as the deciding factor and suppress conflicting advice to open them.
- **AC-09c · Proposal** Given missing or stale AQI, when high dew point would trigger ventilation, then explain that air quality cannot be assessed and withhold advice to open windows.

### REQ-10 — Source and validate indicators (§3)

- **AC-10a · Brief** Given Open-Meteo Forecast and Air Quality fixtures, when mapping them, then weather and air readings match their respective sources after documented unit conversions. Use supplied `apparent_temperature`, `wet_bulb_temperature_2m`, `uv_index`, `uv_index_max`, `wind_speed_10m`, `wind_gusts_10m` and `visibility` where specified.
- **AC-10b · Brief** Given approved reference cases, when estimating mean radiant temperature from radiation and calculating UTCI from that estimate, temperature, humidity and wind, then results meet approved tolerances. Heat Index and Wind Chill must likewise match their approved formula references.
- **AC-10c · Proposal** Given missing required inputs or an out-of-domain calculation, when deriving indices, then mark the affected result unavailable or inapplicable, withhold dependent classifications and retain independent readings.

### REQ-11 — Freshness and recovery (§5, proposal)

- **AC-11a** Given a selected place, when a fetch starts, then indicate loading. On success show the last successful update for each source. At its stale boundary label retained data as stale and suppress dependent live advice and warnings.
- **AC-11b** Given one or both providers fail, when viewing the dashboard, then identify each affected source, keep independent results usable and offer retry. Successful retry restores the relevant data and clears its error.

## Decisions still needed

| ID | Question and affected work |
| --- | --- |
| Q1 | Which AQI scale, units, severity boundaries, equality rules, competing thermal priorities and guidance text are approved? Defer live classifications and recommendations in REQ-03 through REQ-09 until reviewed. O1 remains fixed. |
| Q2 | Which radiation fields, MRT method, thermal formulas, validity domains, reference cases and tolerances govern REQ-10? Defer dependent calculations and acceptance until settled. |
| Q3 | Approve time windows, partial-day behavior, wind direction and pressure mapping, pressure trend, UV peak reconciliation and daily statistics? Resolve against provider fixtures before accepting REQ-02 through REQ-09. |
| Q4 | Which platform, language, launch regions, manual location method, consent duration, storage, refresh interval and stale boundary apply? Confirm API terms, usage budget and regional coverage before committing to live requests in REQ-01, REQ-06, REQ-10 and REQ-11. |
| Q5 | What constitutes successful comprehension? Proposed study tasks are selecting an outdoor time, explaining O1 and distinguishing unavailable AQI from low risk. No pass rate is yet agreed. |

**Proposed exclusions** include profiles, individualized medical advice, background tracking, push delivery and official warning integration. The dashboard’s own warnings are in scope. Revisit exclusions separately if launch needs change.
