# هواچی data and behavior contracts

Draft v1 for [requirements](requirements.md) and [architecture](design.md). Examples are synthetic. These are internal browser interfaces and proposed external requests. No live response has been verified. Document changes to units, slot semantics, required fields or policy behavior as a new contract version and rerun affected fixtures. Ignore additive unknown provider fields. Keep formula and rule versions distinct from the contract version.

## C1. Location and request authority

- Start unselected. A city search sends only the trimmed query and fixed search options on submit after explaining the recipient. Accept 1–100 Unicode code points after trimming. Reject empty or longer input locally without truncation. Display escaped place, region and country for disambiguation. Require explicit selection. No matches and failed search are distinct, retryable states.
- Explain that Open-Meteo will receive the precise point for forecasts and repeated refreshes until stop, change or page exit. Disclose [possible 90-day provider logging](https://open-meteo.com/en/terms). Require affirmative consent before requesting a single device fix, even if browser permission already exists. Denied, unsupported, timed-out and invalid fixes produce a reason, retry and manual alternative without coordinate requests. No continuous tracking or reverse geocoding.
- A selection contains a generation, mode (city or device), display label, latitude and longitude. Accept only finite WGS84 values within inclusive ±90° and ±180° respectively. Zero is valid. Only a confirmed city point or consented device point can authorize forecast requests. Never show coordinates in place of the device label.
- On stop, change or page exit, invalidate the generation before cancelling work. Clear location, search results, snapshots, timers and consent. Restart unselected on page restoration. Match every callback to its generation and latest operation ID, including geolocation and search. Discard late results. Keep precise points out of application URLs, logs, storage and error messages. The provider request query necessarily carries the point.

## C2. Provider adapters

Use HTTPS GET, fixed endpoints and encoded parameters. Omit credentials and referrer, reject redirects, request no store and render returned labels as plain text. Proposed limits per fetch are 10 seconds including body read, 64 KiB decoded for search and 2 MiB decoded for each forecast. Accept at most five search results, 240 hourly rows and eight daily rows per response. See [SEC-05](threat-model.md). Fixtures check request construction, units, time alignment and local browser behavior. Verify real provider access and CORS separately with an authorized synthetic location before enabling live use.

| Source and reference | Request | Expected result |
| --- | --- | --- |
| [Geocoding](https://open-meteo.com/en/docs/geocoding-api) | `geocoding-api.open-meteo.com/v1/search` with `name`, `count=5`, `format=json` | Optional `results[]` of name, optional admin1 and country, latitude and longitude. Absent or empty results on valid success mean no matches. Reject malformed entries. |
| [Forecast](https://open-meteo.com/en/docs) | `api.open-meteo.com/v1/forecast` with `forecast_days=8`, `temperature_unit=celsius`, `wind_speed_unit=ms`, hourly fields below and `daily=uv_index_max` | Hourly values and a separate daily UV series. Extra day supplies boundary samples for D7. |
| [Air quality](https://open-meteo.com/en/docs/air-quality-api) | `air-quality-api.open-meteo.com/v1/air-quality` with `forecast_days=5` and hourly fields below | Independent air and pollen series capped at D5 even if more data arrives. Shorter coverage is valid. |

Both forecast requests include the selected latitude and longitude, `timezone=auto`, `timeformat=unixtime`, and a fixed `hourly` list. Each response supplies a supported named zone, `hourly.time[]` in epoch seconds, parallel metric arrays and `hourly_units`. Check daily time, units and values separately. Use the first valid forecast zone for the selection. Reject conflicting zones for cross-source use, explain the mismatch and offer reselection. Never substitute the viewer's zone.

| Source | Fields | Canonical units or handling |
| --- | --- | --- |
| Forecast | `temperature_2m`, `apparent_temperature`, `wet_bulb_temperature_2m`, `dew_point_2m` | °C supplied directly |
| Forecast | `relative_humidity_2m`, `pressure_msl`, `visibility` | %, hPa at mean sea level, m. Divide m by 1,000 for km display only. |
| Forecast | `wind_speed_10m`, `wind_direction_10m`, `wind_gusts_10m` | m/s, degrees, m/s. Map 360° to 0°. |
| Forecast | `uv_index`, daily `uv_index_max` | UV index |
| Forecast, gated by Q2 | Candidate `shortwave_radiation` and any other approved MRT inputs | W/m² for radiation. No assumption that one field suffices. |
| Air | One of `us_aqi` or `european_aqi` after Q1 | Scale-tagged index. Never convert or mix scales. |
| Air | `pm2_5`, `pm10`, `ozone`, `nitrogen_dioxide`, `sulphur_dioxide` | µg/m³ |
| Air | `alder_pollen`, `birch_pollen`, `grass_pollen`, `mugwort_pollen`, `olive_pollen`, `ragweed_pollen` | grains/m³ by species, subject to coverage |

Reject non-success HTTP, provider errors, invalid JSON, missing or ambiguous hourly timeline, duplicate or unordered times, or no usable readings as source failures. Permit gaps on the hourly grid. An absent field, wrong unit or length mismatch disables that series only. Treat nulls, non-numbers, non-finite values, humidity outside 0–100%, direction outside 0–360°, nonpositive pressure and negative speed, gust, visibility, UV, AQI or concentration as missing samples. Never coerce to zero. Validate before rounding. Preserve actual zero.

Reject a timeline with no samples in the requested window. A missing current slot on an otherwise usable grid stays missing. Treat an incompatible second zone or grid as a source error for the incoming response. Preserve the established selection clock, apply C7 to any retained snapshot and suspend combined advice until the conflict clears or the user reselects.

## C3. Clock and interval alignment

Use absolute seconds for joins and named-zone conversions for presentation and dates. The [Forecast documentation](https://open-meteo.com/en/docs) describes fixed-offset daily boundaries and preceding-hour fields.

1. Use the returned hourly grid, including its minute offset. For an anchor sample `a`, the current start is `a + 3600 × floor((now − a) / 3600)`. Show that interval and the next 23 starts, even if some values are absent. Keep real minute offsets and distinguish repeated local times by UTC offset. Never index by local hour alone. Reject an incompatible grid for joint advice.
2. For slot [t, t + 3600), take instant fields at t. Use Forecast UV mean, maximum gust and any preceding-hour radiation means stamped **t + 3600**. For example, the 10:00–11:00 slot uses 10:00 temperature and 11:00 gust. A missing end sample leaves a gap. Do not shift instant air fields. Label current values as forecasts.
3. Group slots by the local date of their start. D1 is today, D7 is six calendar dates later. Generate expected starts from the same grid between successive local day boundaries, including 23- and 25-hour days. Include earlier D1 slots in statistics. A 03:30 offset may place a UTC-aligned slot at local 03:30. Do not force it to 03:00. Mark incomplete boundary coverage partial when intervals straddle midnight or padding is absent.

## C4. Values, summaries and card outputs

A sample carries source, metric, start, unit and either a value or reason (missing, unsupported, outside forecast, inapplicable or pending policy). A summary records expected, valid and known-inapplicable counts, coverage and value. Reduce only valid values. Exclude known-inapplicable slots from the required count and report their number. If all slots are known-inapplicable, show inapplicable. If required slots remain but none are valid, show unavailable with reason. Some valid values plus any missing required slots means partial. For example, gusts [0, missing, 8] yield a partial maximum of 8 m/s with 2 of 3 samples. Never interpolate gaps or carry values forward.

| View | Current and rolling 24 slots | Daily |
| --- | --- | --- |
| Current | Temperature, humidity, apparent temperature and UTCI. Chart UTCI and apparent temperature with timed advice. | Shared guidance |
| Thermal | UTCI and category, apparent temperature, Heat Index, Wind Chill and wet bulb. Same chart plus window highs for Heat Index and wet bulb and low for Wind Chill. | UTCI min/max, apparent, Heat Index and wet-bulb maxima, Wind Chill minimum |
| Sun | Current UV and today's peak | D1–D7 UV maxima per rule below |
| Air | AQI with scale and five pollutants now and hourly. Current pollen separately. | Through D5, daily maximum AQI and separate species maxima where available. D6–D7 air unavailable in alerts. |
| Wind | Speed, direction and gusts | Maximum gust |
| Visibility | Visibility, pressure and dew point | Minimum visibility, maximum dew point, last valid minus first valid pressure in hPa. Positive rises, negative falls, zero is steady. Require at least two samples. For partial days show actual endpoint times and label partial. |
| Alerts | Active warnings and hourly risk by hazard | D1–D7 highest known severity per hazard and timed advice per C6 |

Use `uv_index_max` only if the provider day exactly matches the local date boundaries. Otherwise use the local hourly maximum with provenance and coverage. Use the earliest tied highest hourly slot by instant. If it differs from the supplied maximum, show the two distinctly and leave the provider peak time unknown. With gaps label the highest available hour as partial. Never invent a peak time from a daily value.

Pollen support requires positive evidence. Only label unsupported when a reviewed coverage rule or explicit provider evidence confirms it. Absent fields alone mean unknown. A returned zero remains zero. Do not imply coverage throughout Europe or all five days.

## C5. Derived calculations

Each versioned formula takes validated, unrounded inputs from the same slot and returns a value in °C or a reason. MRT requires approved radiation inputs and method. UTCI requires that MRT, temperature, humidity and wind. Heat Index and Wind Chill require separately approved formulas, input units, domains and conversion rules. Missing input disables only dependent outputs. Outside-domain inputs return inapplicable. Until Q2 supplies independent reference cases and tolerances, return pending for unapproved calculations. Never substitute apparent temperature for UTCI.

## C6. Classification and conflict resolution

Q1 must define versioned rules with metric, scale, unit, bounds and inclusivity, ordered severity, action, reason and time scope. Test below, at and above every boundary. Never ship fixture thresholds. Apply only approved rules to fresh, valid, unrounded inputs for UTCI, UV, AQI, wind, visibility and temperature. Include thermal stress categories, dew point and apparent-temperature advice in policy review. Missing rules or inputs produce unknown for affected conclusions.

Use the current slot for active warnings and the next 23 for the remaining hourly outlook. Evaluate daily warnings over the current and later slots of D1 and all slots of D2–D7. Retain the highest known severity **per hazard**, its affected times and explicit gaps. Never issue an all-clear from incomplete coverage. Keep independent weather warnings when air ends.

Resolve actions once per affected period. Unhealthy air overrides high dew point everywhere. Emit **keep windows closed** with the air-quality reason and remove opposing advice. If AQI is missing, stale or unclassified, explain uncertainty and withhold opening advice. A daily recommendation must not suggest opening over a period containing an unhealthy or unknown slot. Keep distinct times explicit. Withhold other unresolved conflicting actions until Q1 establishes priority. Views may only display resolved actions.

## C7. Source state and recovery

Track weather and air independently by generation, operation ID, loading state, last validated snapshot, receipt instant and error. On selection start both loads. On success replace that source atomically, clear its error and recompute everything dependent on it. Never fill gaps from an older snapshot. A failure identifies the source and reason (timeout, offline/network, throttling, provider or invalid data), retains any same-selection snapshot with its original time and offers retry. No raw provider error text reaches the UI.

Manual refresh requests both sources. Retry targets the failed source. Coalesce in-flight duplicates. While visible, schedule each source 30 minutes after its last attempt, honoring any longer provider retry delay. On resume recheck age and fetch once if due. At age **≥60 minutes** since successful receipt, mark retained readings stale and suppress dependent live classifications, warnings and advice even while refreshing. For example, a 09:00 success and 09:30 failure leave a visible failure with the 09:00 timestamp. At 10:00 that snapshot is stale. A valid 10:02 retry clears only its own error and restores eligible conclusions.
