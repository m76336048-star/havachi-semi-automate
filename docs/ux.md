# Dashboard experience

Design proposal for owner review. [Requirements](requirements.md) govern scope and acceptance. A responsive browser experience is assumed. Persian and right-to-left layout are proposed given the product name, with language, translations, units and launch regions still to be approved. Isolate left-to-right numbers, units and place names in bidirectional text. No personal profile is required.

## Location and consent

The first screen offers a labelled city search and a separate **Use precise location** action. Submitting a city query sends the typed name to Open-Meteo geocoding. Show a loading status, then named results with region and country so similarly named places can be distinguished. For an empty query or more than 100 Unicode code points after trimming, explain the limit inline and send nothing. No results or network failure leaves the query editable and offers retry. Selecting a result opens the dashboard and requests forecasts for that city's coordinates.

Before device permission is requested, explain that precise coordinates will be sent to Open-Meteo for forecasts and repeated refreshes while this location is active. The provider's [free-service privacy terms](https://open-meteo.com/en/terms) say troubleshooting logs may contain coordinates and are deleted after 90 days. Present explicit **Agree and use location** and **Cancel** controls, and link the terms. Consent applies to this selected point until stop, change or page exit. The app requests device position once and keeps the point in memory. System denial, timeout or unsupported location leaves manual search and retry available. Stop sharing or change location clears prior readings, cancels further requests and prevents late responses replacing the selection. The interface cannot recall data already sent to the provider.

## Dashboard and time

Display the selected place, its time zone, change location, stop sharing when relevant, and refresh controls above seven headed cards. Each card offers current readings with units and an hourly or daily view as appropriate. Current represents the forecast interval containing now. The 24-hour view contains that slot and the following 23. D1 is today at the selected place, through D7 six local dates later. Include dates, local time and offset when repeated hours would otherwise be ambiguous. Summaries with missing samples say **Partial**, empty summaries say **Unavailable**, and measured zero remains a value. For an index outside its valid domain, show inapplicable and the count of excluded hours. Missing required inputs still reduce coverage.

Daily statistics cover the full local day. Today's warning and advice outlook excludes elapsed slots. Label UV and gust periods by the start of the applicable interval. Preserve local minutes even for an interval starting off the hour. If the two feeds disagree on the place's time zone, explain the mismatch, withhold combined advice and offer reselection. Use the interval and coverage rules in [C3–C4](contracts.md).

Forecast and air quality each show loading, last successful update and source-specific error states. Propose automatic refresh every 30 minutes while the page is visible, plus manual refresh and retry. At 60 minutes or more since successful receipt label that source stale and suppress its dependent advice and warnings. On failure retain still-fresh independent data, identify the failed source, and offer retry. On recovery clear the error. Display unavailable for data without a usable result.

## Card and acceptance mapping

Each row describes the entry point and successful outcome. Location and shared states above apply throughout. Advice and severity are gated by Q1 and derived calculations by Q2. Until approved, show an explicit unavailable state for dependent results and do not invent risk categories or guidance.

| Acceptance | Entry point and visible outcome |
| --- | --- |
| AC-01a, AC-01b, AC-01c | Location controls use the consent, failure, retry and replacement flows above. |
| AC-02a, AC-02b, AC-02c | The dashboard presents seven cards with units, local dates and hourly slots. Missing samples stay visible as gaps and partial or unavailable summaries. |
| AC-03a, AC-03b | Current conditions shows temperature, humidity, apparent temperature and UTCI consistent with thermal comfort. Its hourly chart and equivalent table compare the latter two, with approved time-specific clothing or timing advice. |
| AC-04a, AC-04b, AC-04c | Thermal comfort shows current UTCI and category, apparent temperature, Heat Index, Wind Chill and wet bulb where applicable. The 24-hour view highlights Heat Index high, Wind Chill low and wet-bulb maximum. Seven dates show UTCI low and high, apparent temperature high, Heat Index and wet-bulb highs and Wind Chill low. |
| AC-05a | Sun and UV shows current UV, today's maximum, its local peak hour and D1–D7 maxima. Approved exposure advice includes its relevant period. Earliest tied hourly peak is proposed. If the provider's daily maximum differs from the highest hourly value, show the daily maximum and separately label the highest hourly interval, without implying an exact time for the daily maximum. |
| AC-06a, AC-06b, AC-06c | Air quality identifies the AQI scale. Show AQI, PM2.5, PM10, ozone, NO₂ and SO₂ now and hourly for up to 24 slots, then daily AQI maxima through D5. Show pollen now and separate daily highs by species where available, distinguishing confirmed unsupported coverage, unknown missing data and measured zero. D6 and D7 state air forecast unavailable while retaining other weather warnings. |
| AC-07a | Wind shows current speed, direction and gusts, 24 hourly readings and D1–D7 gust maxima. Approved strong-wind caution identifies its time. |
| AC-08a | Visibility and pressure shows current and hourly visibility, pressure and dew point, then daily minimum visibility, pressure trend and maximum dew point. Proposed pressure trend compares last and first available mean sea level pressure samples and identifies a partial day. Approved driving guidance identifies its time. |
| AC-09a, AC-09b, AC-09c | Alerts show active risks, their periods, 24-hour and seven-day outlooks and daily advice. Where unhealthy AQI and high dew point overlap, say keep windows closed because air is unhealthy and suppress conflicting ventilation advice throughout. For missing or stale AQI explain that air quality cannot be assessed and withhold advice to open windows. |
| AC-10a, AC-10b, AC-10c | Label values and units consistently across cards and identify sources. Calculated values use approved reference methods and tolerances. Missing input displays unavailable, while out-of-domain results display inapplicable and independent readings remain usable. Formula validation is covered by the test plan. |
| AC-11a, AC-11b | Source-specific loading, timestamps, stale labels, failures and recovery follow the shared states above. |

## Accessible interaction

Use semantic landmarks, a page heading and card headings. Tab order follows visual reading order from location controls through each card and its controls. All actions work with keyboard, with visible focus. Place focus on the consent dialog heading when opened, contain focus while modal, allow Escape to cancel and return focus to its trigger. A location change returns focus to the selector or new dashboard heading without unexpected navigation. Announce loading, errors and completion in a restrained status region without repeatedly announcing every forecast value.

Each chart has a labelled title, units, time zone and an accessible table with every time and value, including gaps. Neither severity nor missing data relies on color alone. Provide text labels and sufficient contrast, avoid hover-only information, allow zoom and reflow on narrow screens, and respect reduced motion. Render repeated local hours with offsets in both chart and table. Provide understandable attribution to Open-Meteo and applicable data providers.

## Validation and open decisions

Proposed usability tasks ask users to choose an outdoor time, explain conflicting ventilation advice, find a missing AQI forecast, and complete location selection by keyboard. Success thresholds remain unapproved. Q1 and Q2 block live classification, advice and dependent calculations. Q3 must settle UV peak reconciliation and aggregation. Q4 must settle platform, language, consent lifetime, freshness, geocoding and provider terms. Q5 must settle usability measures. No user testing or implementation has occurred.
