// api.js

const GEOCODE_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
const REVERSE_GEOCODE_URL =
  'https://api.bigdatacloud.net/data/reverse-geocode-client';
const AIR_QUALITY_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';

export class WeatherApiError extends Error {
  constructor(message, type) {
    super(message);
    this.name = 'WeatherApiError';
    this.type = type; // 'NOT_FOUND' | 'NETWORK' | 'RATE_LIMIT' | 'ABORTED' | 'UNKNOWN'
  }
}

export async function geocodeCity(cityName, { signal } = {}) {
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(cityName)}&count=1&language=en&format=json`;

  let response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new WeatherApiError('Search cancelled.', 'ABORTED');
    }
    throw new WeatherApiError(
      'Network error while searching for city.',
      'NETWORK',
    );
  }

  if (response.status === 429) {
    throw new WeatherApiError(
      'Too many requests — please slow down.',
      'RATE_LIMIT',
    );
  }
  if (!response.ok) {
    throw new WeatherApiError(
      `Geocoding failed (${response.status}).`,
      'UNKNOWN',
    );
  }

  const data = await response.json();

  // Open-Meteo returns
  if (!data.results || data.results.length === 0) {
    throw new WeatherApiError(
      `No city found matching "${cityName}".`,
      'NOT_FOUND',
    );
  }

  const match = data.results[0];
  return {
    name: match.name,
    country: match.country,
    admin1: match.admin1, // state/region, e.g. "Jakarta"
    latitude: match.latitude,
    longitude: match.longitude,
  };
}

export async function searchCitySuggestions(query, { signal } = {}) {
  const url = `${GEOCODE_URL}?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
  const data = await fetchJSON(url, signal, 'searching for cities');

  return (data.results || []).map((r) => ({
    name: r.name,
    country: r.country,
    admin1: r.admin1,
    latitude: r.latitude,
    longitude: r.longitude,
  }));
}

async function fetchJSON(url, signal, context) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new WeatherApiError('Request cancelled.', 'ABORTED');
    }
    throw new WeatherApiError(`Network error while ${context}.`, 'NETWORK');
  }

  if (response.status === 429) {
    throw new WeatherApiError(
      'Too many requests — please slow down.',
      'RATE_LIMIT',
    );
  }
  if (!response.ok) {
    throw new WeatherApiError(
      `Request failed while ${context} (${response.status}).`,
      'UNKNOWN',
    );
  }

  return response.json();
}

export async function fetchWeather({ latitude, longitude }, { signal } = {}) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: [
      'temperature_2m',
      'apparent_temperature',
      'is_day',
      'precipitation',
      'weather_code',
      'wind_speed_10m',
      'wind_direction_10m',
      'relative_humidity_2m',
    ].join(','),
    hourly: [
      'temperature_2m',
      'weather_code',
      'precipitation_probability',
      'is_day',
    ].join(','),
    daily: [
      'weather_code',
      'temperature_2m_max',
      'temperature_2m_min',
      'precipitation_probability_max',
      'sunrise',
      'sunset',
    ].join(','),
    timezone: 'auto',
    forecast_days: '5',
  });

  return fetchJSON(
    `${FORECAST_URL}?${params.toString()}`,
    signal,
    'fetching weather',
  );
}

export async function fetchCurrentConditions(
  { latitude, longitude },
  { signal } = {},
) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: ['temperature_2m', 'weather_code', 'is_day'].join(','),
    timezone: 'auto',
  });

  return fetchJSON(
    `${FORECAST_URL}?${params.toString()}`,
    signal,
    'fetching weather',
  );
}

export async function fetchAirQuality(
  { latitude, longitude },
  { signal } = {},
) {
  const params = new URLSearchParams({
    latitude,
    longitude,
    current: ['us_aqi', 'pm2_5', 'pm10'].join(','),
    timezone: 'auto',
  });

  return fetchJSON(
    `${AIR_QUALITY_URL}?${params.toString()}`,
    signal,
    'fetching air quality',
  );
}

export async function getWeatherForLocation(location, { signal } = {}) {
  const [weather, airQuality] = await Promise.all([
    fetchWeather(location, { signal }),
    fetchAirQuality(location, { signal }).catch(() => null),
  ]);
  return { location, weather, airQuality };
}

export async function getWeatherForCity(cityName, { signal } = {}) {
  const location = await geocodeCity(cityName, { signal });
  return getWeatherForLocation(location, { signal });
}

export async function reverseGeocode({ latitude, longitude }, { signal } = {}) {
  const url = `${REVERSE_GEOCODE_URL}?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`;

  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;

    const data = await response.json();
    return {
      name: data.city || data.locality || data.principalSubdivision || null,
      admin1: data.principalSubdivision || null,
      country: data.countryName || null,
    };
  } catch {
    return null;
  }
}

export async function getWeatherForCoords(coords, { signal } = {}) {
  const [weather, place, airQuality] = await Promise.all([
    fetchWeather(coords, { signal }),
    reverseGeocode(coords, { signal }),
    fetchAirQuality(coords, { signal }).catch(() => null),
  ]);

  const location = place ? { ...coords, ...place } : coords;
  return { location, weather, airQuality };
}
