# Weather Dashboard

A vanilla HTML/CSS/JS weather dashboard built as an async/await + Fetch API learning exercise —
now grown into a fairly full-featured app. Uses [Open-Meteo](https://open-meteo.com) as its
primary data source (weather, geocoding, air quality — all free, no API key), plus a few other
free/keyless APIs for specific features (see below).

## Run it

You can't just double-click `index.html` because it uses ES modules (`type="module"`),
which browsers block over the `file://` protocol for security reasons. Serve it locally instead:

```bash
# from this folder
python3 -m http.server 8080
# then open http://localhost:8080
```

Or use the VS Code "Live Server" extension, or `npx serve`.

## Architecture

| File                | Responsibility                                                                            |
| ------------------- | ----------------------------------------------------------------------------------------- |
| `js/geolocation.js` | Promise-wraps the callback-based Geolocation API                                          |
| `js/api.js`         | All network calls — chained + parallel fetches, `AbortController`, custom error types     |
| `js/cache.js`       | localStorage caching with expiry + recent searches                                        |
| `js/compare.js`     | Pinned-city storage for the multi-city comparison grid                                    |
| `js/tips.js`        | Rule-based "bring an umbrella" / "great day for a walk" tip line                          |
| `js/icons.js`       | Lucide icon wrapper (loaded via CDN as ES modules, no build step)                         |
| `js/units.js`       | °C/°F conversion + persisted preference                                                   |
| `js/map.js`         | Interactive 3D map (MapLibre GL JS + OpenFreeMap) + precipitation radar overlay           |
| `js/weather-fx.js`  | Animated canvas background (rain/snow/fog/clear/storm), intensity-scaled by precipitation |
| `js/ui.js`          | Pure DOM rendering — every render function, all the hand-built SVG visualizations         |
| `js/utils.js`       | `debounce`                                                                                |
| `js/app.js`         | Orchestration — the only module that crosses layers, wires everything together            |

## Features built

**Search & location**

- Debounced autocomplete with disambiguation (no more silently guessing "London" = London, UK)
- "Use my location" with reverse geocoding for a real place name
- Recent searches dropdown, retry button on failed requests, loading skeleton while fetching

**The hero**

- Interactive 3D map — pitched camera, real building extrusion at street zoom, drag to rotate/tilt (MapLibre + OpenFreeMap)
- Toggleable precipitation radar overlay (RainViewer)
- Current conditions floating over the map, with a brass gauge ring showing where "now" sits between today's low/high
- Animated background (rain, snow, fog, clear, cloudy, thunderstorm w/ lightning flashes) that scales in intensity with actual precipitation amount

**Forecast & data**

- 12-hour hourly strip and 5-day forecast, both with day/night-aware icons
- Temperature trend chart (hand-built SVG area chart, no charting library)
- Sunrise/sunset arc + calculated moon phase
- AQI badge (Open-Meteo Air Quality API) and wind direction arrow with compass label
- Rule-based weather tip (umbrella / hydration / air quality / wind warnings, prioritized)
- °C/°F toggle — converts purely at the display layer, no re-fetch needed

**Multi-city & extras**

- Pin up to 4 cities for side-by-side comparison, fetched in parallel
- Cache-first (10 min TTL): repeat searches skip the network entirely
- In-flight request cancellation (typing a new city cancels the stale search)
- Distinct error states: not found / network / rate-limited / permission denied, each with a working retry

## Design system

- **Color:** deep atmospheric navy + brass/copper accent, evoking old weather instruments (barometers, dials) rather than a generic dark-mode palette
- **Type:** Fraunces (display/numerals) + Inter (body) + IBM Plex Mono (data readouts — hourly temps, times, precip %)
- **Icons:** [Lucide](https://lucide.dev), loaded via CDN — no emoji anywhere in the UI
- **Signature element:** the gauge ring around the current temperature is real data — it fills based on today's min/max range, not decoration

## External services used (all free, no API key)

- [Open-Meteo](https://open-meteo.com) — weather, geocoding, air quality
- [OpenFreeMap](https://openfreemap.org) + [MapLibre GL JS](https://maplibre.org) — the 3D map
- [RainViewer](https://www.rainviewer.com) — precipitation radar tiles
- [BigDataCloud](https://www.bigdatacloud.com) — reverse geocoding for "use my location"
- [Lucide](https://lucide.dev) — icon set
