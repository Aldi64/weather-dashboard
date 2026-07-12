// app.js

import {
  getWeatherForCity,
  getWeatherForCoords,
  getWeatherForLocation,
  fetchCurrentConditions,
  searchCitySuggestions,
  WeatherApiError,
} from './api.js';
import { getCurrentLocation, GeolocationError } from './geolocation.js';
import {
  getCacheKey,
  getCached,
  setCache,
  addRecentSearch,
  getRecentSearches,
} from './cache.js';
import {
  showLoading,
  showError,
  hideStatus,
  showEmptyState,
  showLoadingSkeleton,
  renderCurrent,
  renderHourly,
  renderDaily,
  renderDaylight,
  renderTrendChart,
  renderRecentSearches,
  renderSuggestions,
  hideRecentDropdown,
  updateUnitToggleUI,
  renderCompareLoading,
  renderCompare,
  initStaticIcons,
} from './ui.js';
import { debounce } from './utils.js';
import {
  initMap,
  updateMapLocation,
  setRadarEnabled,
  isRadarEnabled,
} from './map.js';
import { initWeatherFX, setWeatherEffect } from './weather-fx.js';
import { getUnit, setUnit } from './units.js';
import {
  getPinnedCities,
  addPinnedCity,
  removePinnedCity,
  isPinned,
} from './compare.js';
import { getWeatherTip } from './tips.js';

const searchInput = document.getElementById('search-input');
const locationBtn = document.getElementById('location-btn');
const searchWrap = document.querySelector('.search-wrap');
const recentDropdown = document.getElementById('recent-dropdown');
const unitToggle = document.getElementById('unit-toggle');
const currentWeatherEl = document.getElementById('current-weather');
const compareGrid = document.getElementById('compare-grid');
const radarToggle = document.getElementById('radar-toggle');

let lastResult = null;

let activeController = null;

let suggestController = null;
let currentSuggestions = [];

let retryAction = null;

async function loadWeather(query) {
  if (activeController) {
    activeController.abort();
  }
  activeController = new AbortController();
  const { signal } = activeController;

  retryAction = () => loadWeather(query);

  const cacheKey = getCacheKey(query);
  const cached = getCached(cacheKey);

  if (cached) {
    // Cache hit
    hideStatus();
    renderResult(cached);
    return;
  }

  const loadingMessage =
    typeof query === 'string'
      ? `Searching for "${query}"…`
      : query.name
        ? `Loading ${query.name}…`
        : 'Getting your local weather…';
  showLoading(loadingMessage);
  showLoadingSkeleton();

  try {
    const result =
      typeof query === 'string'
        ? await getWeatherForCity(query, { signal })
        : query.name
          ? await getWeatherForLocation(query, { signal })
          : await getWeatherForCoords(query, { signal });

    setCache(cacheKey, result);

    const label = [result.location.name, result.location.country]
      .filter(Boolean)
      .join(', ');
    if (label) addRecentSearch(label); // covers both string search and suggestion clicks

    hideStatus();
    renderResult(result);
  } catch (err) {
    if (err instanceof WeatherApiError && err.type === 'ABORTED') {
      return;
    }

    const message =
      err instanceof WeatherApiError || err instanceof GeolocationError
        ? err.message
        : 'Something went wrong. Please try again.';

    showError(message);

    if (lastResult) {
      renderWeatherUI(lastResult);
    } else {
      showEmptyState();
    }
  }
}

function renderWeatherUI({ location, weather, airQuality }) {
  const todayRange = {
    min: weather.daily.temperature_2m_min[0],
    max: weather.daily.temperature_2m_max[0],
  };
  const tip = getWeatherTip({
    current: weather.current,
    daily: weather.daily,
    airQuality,
  });
  renderCurrent(
    location,
    weather.current,
    todayRange,
    isPinned(location),
    airQuality,
    tip,
  );
  renderHourly(weather.hourly);
  renderDaily(weather.daily);
  renderTrendChart(weather.daily);
  renderDaylight(weather.current, weather.daily);
}

function renderResult(result) {
  lastResult = result;
  renderWeatherUI(result);

  const { location, weather } = result;
  const placeLabel =
    [location.name, location.country].filter(Boolean).join(', ') ||
    'Your location';
  updateMapLocation(location.latitude, location.longitude, placeLabel);
  setWeatherEffect(
    weather.current.weather_code,
    weather.current.is_day,
    weather.current.precipitation,
  );
}

// ---------- Event wiring ----------

const handleAutocompleteInput = debounce(async (value) => {
  if (suggestController) suggestController.abort();
  suggestController = new AbortController();

  try {
    const results = await searchCitySuggestions(value, {
      signal: suggestController.signal,
    });
    currentSuggestions = results;
    renderSuggestions(results);
  } catch (err) {
    if (err.name !== 'AbortError') {
      currentSuggestions = [];
      hideRecentDropdown();
    }
  }
}, 300);

searchInput.addEventListener('input', (event) => {
  const value = event.target.value.trim();
  if (!value) {
    currentSuggestions = [];
    renderRecentSearches(getRecentSearches());
    return;
  }
  handleAutocompleteInput(value);
});

document.getElementById('search-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const value = searchInput.value.trim();
  hideRecentDropdown();
  if (value.length >= 2) loadWeather(value);
});

locationBtn.addEventListener('click', () => {
  const attempt = async () => {
    try {
      showLoading('Getting your location…');
      const coords = await getCurrentLocation();
      await loadWeather(coords);
    } catch (err) {
      const message =
        err instanceof GeolocationError
          ? err.message
          : 'Could not get your location.';
      retryAction = attempt;
      showError(message);
    }
  };
  attempt();
});

// ---------- Retry ----------

document.getElementById('status').addEventListener('click', (event) => {
  if (event.target.closest('#retry-btn')) {
    retryAction?.();
  }
});

// ---------- Recent searches ----------

searchInput.addEventListener('focus', () => {
  if (!searchInput.value.trim()) {
    renderRecentSearches(getRecentSearches());
  }
});

document.addEventListener('click', (event) => {
  if (!searchWrap.contains(event.target)) hideRecentDropdown();
});

recentDropdown.addEventListener('click', (event) => {
  const suggestionBtn = event.target.closest('.suggestion-item');
  if (suggestionBtn) {
    const location =
      currentSuggestions[parseInt(suggestionBtn.dataset.index, 10)];
    if (!location) return;
    searchInput.value = location.name;
    hideRecentDropdown();
    loadWeather(location); // full location object → getWeatherForLocation, no re-geocode
    return;
  }

  const recentBtn = event.target.closest('.recent-item');
  if (recentBtn) {
    const label = recentBtn.dataset.label;
    searchInput.value = label;
    hideRecentDropdown();
    loadWeather(label);
  }
});

// ---------- Radar overlay ----------

function updateRadarToggleUI() {
  radarToggle.classList.toggle('active', isRadarEnabled());
}

radarToggle.addEventListener('click', async () => {
  radarToggle.disabled = true;
  try {
    await setRadarEnabled(!isRadarEnabled());
  } catch {
    showError('Could not load radar data — please try again.');
  } finally {
    updateRadarToggleUI();
    radarToggle.disabled = false;
  }
});

// ---------- Compare ----------

async function refreshCompareSection() {
  const pins = getPinnedCities();
  if (!pins.length) {
    renderCompare([]);
    return;
  }

  renderCompareLoading(pins);

  const results = await Promise.all(
    pins.map(async (city) => {
      try {
        const data = await fetchCurrentConditions(city);
        return { city, current: data.current };
      } catch {
        return { city, error: true };
      }
    }),
  );

  renderCompare(results);
}

currentWeatherEl.addEventListener('click', (event) => {
  const btn = event.target.closest('#pin-btn');
  if (!btn || !lastResult) return;

  const { location } = lastResult;
  if (isPinned(location)) {
    removePinnedCity(location);
  } else {
    addPinnedCity(location);
  }

  renderWeatherUI(lastResult); // refresh the star state
  refreshCompareSection();
});

compareGrid.addEventListener('click', (event) => {
  const removeBtn = event.target.closest('.compare-remove');
  if (removeBtn) {
    removePinnedCity({
      latitude: parseFloat(removeBtn.dataset.lat),
      longitude: parseFloat(removeBtn.dataset.lon),
    });
    refreshCompareSection();
    if (lastResult) renderWeatherUI(lastResult); // star may need to clear
    return;
  }

  const card = event.target.closest('.compare-card');
  if (card && card.dataset.lat) {
    loadWeather({
      latitude: parseFloat(card.dataset.lat),
      longitude: parseFloat(card.dataset.lon),
    });
  }
});

unitToggle.addEventListener('click', (event) => {
  const option = event.target.closest('.unit-option');
  if (!option) return;

  const unit = option.dataset.unit;
  if (unit === getUnit()) return;

  setUnit(unit);
  updateUnitToggleUI(unit);

  if (lastResult) renderWeatherUI(lastResult);
});
updateUnitToggleUI(getUnit());

// ---------- Initial state ----------

initMap();
initWeatherFX();
initStaticIcons();
refreshCompareSection();

showEmptyState();
