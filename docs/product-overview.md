# هواچی | Weather and thermal comfort

## 1. Executive Summary

هواچی is a proposed weather app powered by Open-Meteo. It helps people decide when to go outside, what to wear, how to plan a drive, and when to ventilate a room. Seven dashboard cards pair current conditions with forecasts and general recommendations. The product emphasizes thermal comfort, ultraviolet exposure, air quality, wind, and visibility. It requires no personalization.

**User problem (inferred)**

A temperature reading alone leaves users to work out how heat stress, sunlight, wind, and air quality affect the same activity. They also need to know whether waiting a few hours would change the decision.

**Value proposition**

The app connects a condition to a time window and a practical action. For example, when the Universal Thermal Climate Index (UTCI) indicates severe heat stress in the afternoon, the app can suggest moving outdoor activity to the morning. How often this guidance helps users change their plans remains unverified.

## 2. Target Audience & Use Cases

**Inferred personas** reflect the decisions the app supports. Segment priorities, demand, and launch markets remain unconfirmed.

| Inferred persona | Decision | How the app helps |
| --- | --- | --- |
| Person planning outdoor activity | When should I go out, and what should I wear? | Compare hourly thermal stress with the UV peak. Check recommendations about timing, layers, shade, and sun protection. |
| Household member managing ventilation | Should I open the windows? | Check the air quality index (AQI), available pollen data, and dew point. The guidance may favor closing windows during unhealthy air or ventilating when dew point is high. |
| Driver | When might visibility deteriorate? | Use hourly visibility and daily minima to anticipate low visibility. The app can suggest reducing speed. |
| Cyclist or coastal visitor | Will wind affect my plans? | Inspect hourly wind and gusts alongside daily peak gusts. The app advises caution during strong winds. |
| Person responsible for an outdoor space | Do I need to prepare for tomorrow’s gusts? | Use forecast warnings to decide when to secure lightweight objects. |

## 3. Capabilities & Architecture

### Dashboard and forecast behavior

| Card | Current information | Forecast and interpretation |
| --- | --- | --- |
| Current conditions | Temperature, humidity, apparent temperature, UTCI | A 24-hour chart with guidance based on UTCI and apparent temperature. |
| Thermal comfort | UTCI and stress category, apparent temperature, Heat Index, Wind Chill, wet-bulb temperature | Hourly UTCI and apparent temperature for 24 hours. Heat Index emphasizes highs, Wind Chill lows, and wet-bulb temperature the next 24-hour maximum. Seven-day summaries show daily UTCI lows and highs, apparent temperature means or highs, Heat Index and wet-bulb highs, and Wind Chill lows. |
| Sun and UV | UV index | Today’s maximum, peak hour, and daily maxima for the next seven days inform sun-exposure guidance. |
| Air quality and pollen | AQI, PM2.5, PM10, ozone, NO₂, SO₂, and pollen where covered | Hourly air quality up to 24 hours and daily forecasts up to five days. Pollen has a separate multi-day outlook where available. |
| Wind and gusts | Speed, direction, gusts | Hourly conditions for 24 hours and daily maximum gusts for seven days. |
| Visibility and pressure | Visibility, pressure, dew point | Hourly values for 24 hours. Seven-day summaries show daily minimum visibility, pressure trends, and mean or maximum dew point. |
| Alerts and daily advice | Active warnings and risk levels | The dashboard shows 24-hour and seven-day warning outlooks with daily advice. Alerts depend on thresholds for UTCI, UV, AQI, wind, visibility, and temperature. |

### Open-Meteo integrations and calculations

| Dependency | Role in the app |
| --- | --- |
| Open-Meteo Forecast API | Temperature, humidity, pressure, and dew point at current, hourly, and daily intervals. |
| Named Open-Meteo fields | Apparent temperature and wet-bulb temperature are supplied directly through `apparent_temperature` and `wet_bulb_temperature_2m`. Other mapped fields are `uv_index`, `uv_index_max`, `wind_speed_10m`, `wind_gusts_10m`, and `visibility`. |
| Open-Meteo Air Quality API | Air quality for up to five days and multi-day pollen forecasts in covered areas of Europe. |
| Calculated UTCI | Use temperature, humidity, wind, and mean radiant temperature (MRT). Estimate MRT from solar or radiation data. |
| Calculated Heat Index and Wind Chill | Use standard formulas. Candidate inputs include temperature, humidity, and wind. The exact formula and inputs for each index remain unspecified. |

**Inferred processing flow**

The app retrieves readings and forecasts, calculates derived indices, prepares hourly and daily summaries, and applies thresholds to generate dashboard warnings and recommendations.

**Open architecture decisions** include where calculations run, how often data refreshes, whether the app stores results, and whether it supports push notifications or integrates with an official warning service.

## 4. Differentiation & Trade-offs

**Product assessment (inferred)**

The strongest potential differentiator is the connection between exposure, timing, and action. A competitive advantage remains unverified.

| Design choice | Potential strength | Trade-off or constraint |
| --- | --- | --- |
| Five thermal indicators on one card | Users can examine heat, cold, and humidity-related conditions alongside a thermal stress category. | Several readings may suggest different actions. Which indicator should take precedence remains an open question. |
| General guidance without required personalization | A person can use the recommendations without configuring an individual profile. | General guidance may miss individual sensitivities or differences in activity intensity. |
| Daily statistics tailored to each metric | A low-visibility minimum and a gust maximum each highlight the condition relevant to the decision. | A daily extreme alone does not tell users when it occurs. The hourly views matter for scheduling. |
| Combined weather and air-quality outlook | Users can consider multiple exposures in one place. | Coverage varies by metric and region. A seven-day warning view could imply more certainty than the five-day air-quality horizon supports. |

## 5. Risks, Assumptions & Open Questions

**Proposed priorities by product impact**

The first four decisions determine how the app classifies conditions, handles missing forecasts, and resolves conflicting advice.

| Priority | Open issue | Risk and decision to resolve |
| --- | --- | --- |
| 1 | Thresholds are qualitative. Numeric cutoffs, units, the AQI standard, and severity boundaries remain undefined. | Different implementations could classify the same reading differently. Which definitions govern each warning and recommendation, including values exactly at a boundary? |
| 2 | UTCI depends on an approximated MRT. The radiation fields, estimation method, index formulas, and validation criteria are absent. | Calculation choices could change a stress category. Which inputs, formulas, and reference cases will establish acceptable results, including when an input is missing? |
| 3 | Seven-day alerts extend beyond the five-day AQI forecast. Pollen availability is regional. | Users could interpret unavailable data as low risk. What will days six and seven show for AQI, and how will unsupported pollen coverage be distinguished from a low reading? |
| 4 | Individual cards can suggest opposing actions. High dew point favors ventilation while unhealthy AQI favors closed windows. | Daily advice could contradict itself. Which recommendation takes precedence, and how will the app explain the conflict? |
| 5 | Wind direction lacks an explicit field mapping. Visibility is mapped hourly despite current and daily displays. UV peak time and the pressure trend lack calculation rules. | Cards may disagree about timing or values. Which fields and aggregation rules supply each display? How are the local day, next 24 hours, and current reading defined? |
| 6 | Location selection, refresh cadence, stale-data handling, and warning delivery beyond the dashboard are unspecified. | Users may rely on an outdated or irrelevant warning. How will the app identify the location, show freshness, handle outages, and communicate changes? |

**Product assumption to test**

Users can interpret several indicators together and choose an appropriate action without personalization. Usability and success criteria remain unverified. A proposed test would ask users to select an outdoor time, explain conflicting ventilation advice, and distinguish missing AQI data from a low-risk forecast.
