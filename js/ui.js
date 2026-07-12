// ui.js

import { formatTemp } from './units.js';
import {
  weatherIconSVG,
  moonPhaseIconSVG,
  locationPinIcon,
  outlinePinIcon,
  clockIcon,
  sunriseIcon,
  sunsetIcon,
  radarIcon,
  starIcon,
  windArrowIcon,
  retryIcon,
  removeIcon,
} from './icons.js';

const els = {
  status: document.getElementById('status'),
  current: document.getElementById('current-weather'),
  hourlySection: document.getElementById('hourly-forecast'),
  hourlyScroll: document.getElementById('hourly-scroll'),
  dailySection: document.getElementById('daily-forecast'),
  dailyList: document.getElementById('daily-list'),
  emptyState: document.getElementById('empty-state'),
  recentDropdown: document.getElementById('recent-dropdown'),
  unitToggle: document.getElementById('unit-toggle'),
  daylightSection: document.getElementById('daylight-section'),
  daylightVisual: document.getElementById('daylight-visual'),
  daylightSunriseItem: document.getElementById('daylight-sunrise-item'),
  daylightSunsetItem: document.getElementById('daylight-sunset-item'),
  daylightMoon: document.getElementById('daylight-moon'),
  compareSection: document.getElementById('compare-section'),
  compareGrid: document.getElementById('compare-grid'),
  trendChart: document.getElementById('trend-chart'),
  locationBtn: document.getElementById('location-btn'),
  radarToggle: document.getElementById('radar-toggle'),
};

export function initStaticIcons() {
  els.locationBtn.innerHTML = locationPinIcon(16);
  els.radarToggle.innerHTML = radarIcon(16);
}

const WEATHER_LABELS = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing fog',
  51: 'Light drizzle',
  53: 'Drizzle',
  55: 'Dense drizzle',
  56: 'Freezing drizzle',
  57: 'Freezing drizzle',
  61: 'Slight rain',
  63: 'Rain',
  65: 'Heavy rain',
  66: 'Freezing rain',
  67: 'Freezing rain',
  71: 'Slight snow',
  73: 'Snow',
  75: 'Heavy snow',
  77: 'Snow grains',
  80: 'Rain showers',
  81: 'Rain showers',
  82: 'Violent showers',
  85: 'Snow showers',
  86: 'Snow showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm + hail',
  99: 'Thunderstorm + hail',
};

function getWeatherLabel(code) {
  return WEATHER_LABELS[code] || 'Unknown';
}

const COMPASS_POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

function degreesToCompass(deg) {
  const index = Math.round(deg / 45) % 8;
  return COMPASS_POINTS[index];
}

function windDirectionMarkup(directionDeg) {
  if (directionDeg == null) return '';
  const towardDeg = (directionDeg + 180) % 360;
  return `<span class="wind-arrow" style="transform: rotate(${towardDeg}deg)" title="Wind from ${degreesToCompass(directionDeg)}">${windArrowIcon(14)}</span> ${degreesToCompass(directionDeg)}`;
}

function formatHour(isoString) {
  return new Date(isoString).toLocaleTimeString('en-US', { hour: 'numeric' });
}

function formatDay(isoDateString) {
  return new Date(isoDateString).toLocaleDateString('en-US', {
    weekday: 'short',
  });
}

// ---------- Status (loading / error) ----------

export function showLoading(message = 'Loading weather…') {
  els.status.hidden = false;
  els.status.dataset.type = 'loading';
  els.status.textContent = message;
}

export function showError(message, { retryable = true } = {}) {
  els.status.hidden = false;
  els.status.dataset.type = 'error';
  els.status.innerHTML = `
    <span class="status-message">${message}</span>
    ${retryable ? `<button type="button" id="retry-btn" class="retry-btn">${retryIcon(13)} Retry</button>` : ''}
  `;
}

export function hideStatus() {
  els.status.hidden = true;
  els.status.textContent = '';
}

export function showLoadingSkeleton() {
  hideEmptyState();
  els.current.innerHTML = `
    <div class="temp-gauge-wrap skeleton-shape" style="border-radius: 50%;"></div>
    <div class="current-info">
      <p class="skeleton-line" style="width: 55%; height: 14px;"></p>
      <p class="skeleton-line" style="width: 40%; height: 18px; margin-top: 10px;"></p>
      <div class="current-details" style="margin-top: 14px;">
        <span class="skeleton-line" style="width: 60px; height: 12px;"></span>
        <span class="skeleton-line" style="width: 70px; height: 12px;"></span>
        <span class="skeleton-line" style="width: 65px; height: 12px;"></span>
      </div>
    </div>
  `;
  els.current.hidden = false;
}

// ---------- Empty state ----------

export function showEmptyState() {
  els.emptyState.hidden = false;
  els.current.hidden = true;
  els.hourlySection.hidden = true;
  els.dailySection.hidden = true;
  els.daylightSection.hidden = true;
}

function hideEmptyState() {
  els.emptyState.hidden = true;
}

// ---------- Current conditions ----------

function buildGaugeSVG(value, min, max) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const range = max - min || 1;
  const pct = Math.min(1, Math.max(0, (value - min) / range));
  const dashOffset = circumference * (1 - pct);

  return `
    <div class="temp-gauge-wrap">
      <svg class="temp-gauge" viewBox="0 0 96 96">
        <circle class="gauge-track" cx="48" cy="48" r="${radius}" />
        <circle class="gauge-fill" cx="48" cy="48" r="${radius}"
          style="stroke-dasharray: ${circumference}; stroke-dashoffset: ${dashOffset}" />
      </svg>
      <div class="temp-gauge-value">${formatTemp(value)}</div>
    </div>
  `;
}

function getAqiInfo(aqi) {
  if (aqi == null) return null;
  if (aqi <= 50) return { label: 'Good', className: 'aqi-good' };
  if (aqi <= 100) return { label: 'Moderate', className: 'aqi-moderate' };
  if (aqi <= 150)
    return { label: 'Unhealthy (Sensitive)', className: 'aqi-sensitive' };
  if (aqi <= 200) return { label: 'Unhealthy', className: 'aqi-unhealthy' };
  if (aqi <= 300)
    return { label: 'Very Unhealthy', className: 'aqi-very-unhealthy' };
  return { label: 'Hazardous', className: 'aqi-hazardous' };
}

export function renderCurrent(
  location,
  current,
  todayRange,
  pinned,
  airQuality,
  tip,
) {
  hideEmptyState();
  const label = getWeatherLabel(current.weather_code);
  const placeName =
    [location.name, location.admin1, location.country]
      .filter(Boolean)
      .join(', ') || 'Current location';
  const gauge = buildGaugeSVG(
    current.temperature_2m,
    todayRange.min,
    todayRange.max,
  );

  const aqiValue = airQuality?.current?.us_aqi;
  const aqiInfo = getAqiInfo(aqiValue);
  const aqiBadge = aqiInfo
    ? `<span class="aqi-pill ${aqiInfo.className}" title="US AQI — PM2.5 ${airQuality.current.pm2_5 ?? '?'} µg/m³, PM10 ${airQuality.current.pm10 ?? '?'} µg/m³">AQI ${Math.round(aqiValue)} · ${aqiInfo.label}</span>`
    : '';

  els.current.innerHTML = `
    ${gauge}
    <div class="current-info">
      <p class="current-place">${placeName}</p>
      <p class="current-condition"><span class="condition-icon">${weatherIconSVG(current.weather_code, current.is_day, 22)}</span> ${label}</p>
      <div class="current-details">
        <span>Feels ${formatTemp(current.apparent_temperature)}</span>
        <span>Humidity ${current.relative_humidity_2m}%</span>
        <span>Wind ${Math.round(current.wind_speed_10m)} km/h ${windDirectionMarkup(current.wind_direction_10m)}</span>
        ${aqiBadge}
      </div>
      ${tip ? `<p class="current-tip">${tip}</p>` : ''}
    </div>
    <button type="button" id="pin-btn" class="pin-btn ${pinned ? 'active' : ''}"
      aria-label="${pinned ? 'Remove from comparison' : 'Add to comparison'}"
      title="${pinned ? 'Remove from comparison' : 'Add to comparison'}">
      ${starIcon(pinned, 16)}
    </button>
  `;
  els.current.hidden = false;
}

// ---------- Hourly ----------

export function renderHourly(hourly) {
  const now = Date.now();
  const startIndex = hourly.time.findIndex((t) => new Date(t).getTime() >= now);
  const safeStart = startIndex === -1 ? 0 : startIndex;
  const slice = { start: safeStart, end: safeStart + 12 };

  const cards = [];
  for (let i = slice.start; i < slice.end && i < hourly.time.length; i++) {
    cards.push(`
      <div class="hour-card">
        <p class="hour-time">${formatHour(hourly.time[i])}</p>
        <p class="hour-icon">${weatherIconSVG(hourly.weather_code[i], hourly.is_day[i], 24)}</p>
        <p class="hour-temp">${formatTemp(hourly.temperature_2m[i])}</p>
        <p class="hour-precip">${hourly.precipitation_probability[i]}%</p>
      </div>
    `);
  }

  els.hourlyScroll.innerHTML = cards.join('');
  els.hourlySection.hidden = false;
}

// ---------- Daily ----------

export function renderDaily(daily) {
  const rows = daily.time.map((isoDate, i) => {
    const label = getWeatherLabel(daily.weather_code[i]);
    return `
      <div class="day-row">
        <span class="day-name">${i === 0 ? 'Today' : formatDay(isoDate)}</span>
        <span class="day-icon" title="${label}">${weatherIconSVG(daily.weather_code[i], true, 22)}</span>
        <span class="day-precip">${daily.precipitation_probability_max[i]}%</span>
        <span class="day-range">
          <span class="day-low">${formatTemp(daily.temperature_2m_min[i])}</span>
          <span class="day-high">${formatTemp(daily.temperature_2m_max[i])}</span>
        </span>
      </div>
    `;
  });

  els.dailyList.innerHTML = rows.join('');
  els.dailySection.hidden = false;
}

// ---------- Daylight arc ----------

function formatClockTime(isoString) {
  return new Date(isoString).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function buildDaylightSVG(nowISO, sunriseISO, sunsetISO) {
  const now = new Date(nowISO).getTime();
  const sunrise = new Date(sunriseISO).getTime();
  const sunset = new Date(sunsetISO).getTime();

  const range = sunset - sunrise || 1;
  const pct = Math.min(1, Math.max(0, (now - sunrise) / range));
  const isNight = now < sunrise || now > sunset;

  const p0 = { x: 20, y: 90 };
  const p1 = { x: 150, y: 15 };
  const p2 = { x: 280, y: 90 };
  const t = pct;
  const mx = (1 - t) ** 2 * p0.x + 2 * (1 - t) * t * p1.x + t ** 2 * p2.x;
  const my = (1 - t) ** 2 * p0.y + 2 * (1 - t) * t * p1.y + t ** 2 * p2.y;

  return `
    <svg class="daylight-svg" viewBox="0 0 300 100">
      <line class="daylight-horizon" x1="10" y1="90" x2="290" y2="90" />
      <path class="daylight-arc" d="M ${p0.x} ${p0.y} Q ${p1.x} ${p1.y} ${p2.x} ${p2.y}" />
      <circle class="daylight-marker ${isNight ? 'night' : ''}" cx="${mx}" cy="${my}" r="7" />
    </svg>
  `;
}

// ---------- Moon phase ----------

const SYNODIC_MONTH_MS = 29.53058867 * 24 * 60 * 60 * 1000;
const KNOWN_NEW_MOON_UTC = Date.UTC(2000, 0, 6, 18, 14, 0);

function getMoonPhaseInfo(date) {
  const diff = date.getTime() - KNOWN_NEW_MOON_UTC;
  let phase = (diff % SYNODIC_MONTH_MS) / SYNODIC_MONTH_MS;
  if (phase < 0) phase += 1;

  const illumination = Math.round(
    ((1 - Math.cos(2 * Math.PI * phase)) / 2) * 100,
  );

  if (phase < 0.03 || phase >= 0.97) return { label: 'New Moon', illumination };
  if (phase < 0.22) return { label: 'Waxing Crescent', illumination };
  if (phase < 0.28) return { label: 'First Quarter', illumination };
  if (phase < 0.47) return { label: 'Waxing Gibbous', illumination };
  if (phase < 0.53) return { label: 'Full Moon', illumination };
  if (phase < 0.72) return { label: 'Waning Gibbous', illumination };
  if (phase < 0.78) return { label: 'Last Quarter', illumination };
  return { label: 'Waning Crescent', illumination };
}

export function renderDaylight(current, daily) {
  els.daylightVisual.innerHTML = buildDaylightSVG(
    current.time,
    daily.sunrise[0],
    daily.sunset[0],
  );
  els.daylightSunriseItem.innerHTML = `${sunriseIcon(16)} ${formatClockTime(daily.sunrise[0])}`;
  els.daylightSunsetItem.innerHTML = `${sunsetIcon(16)} ${formatClockTime(daily.sunset[0])}`;

  const moon = getMoonPhaseInfo(new Date(current.time));
  els.daylightMoon.innerHTML = `${moonPhaseIconSVG(moon.label, 16)} ${moon.label}`;
  els.daylightMoon.title = `${moon.illumination}% illuminated`;

  els.daylightSection.hidden = false;
}

// ---------- Trend chart ----------

function smoothPathFrom(points) {
  let d = `M ${points[0].x},${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    const midX = (points[i - 1].x + points[i].x) / 2;
    d += ` C ${midX},${points[i - 1].y} ${midX},${points[i].y} ${points[i].x},${points[i].y}`;
  }
  return d;
}

function smoothContinuationFrom(points) {
  let d = '';
  for (let i = 1; i < points.length; i++) {
    const midX = (points[i - 1].x + points[i].x) / 2;
    d += ` C ${midX},${points[i - 1].y} ${midX},${points[i].y} ${points[i].x},${points[i].y}`;
  }
  return d;
}

function buildTrendSVG(daily) {
  const width = 300;
  const padX = 22;
  const topY = 18;
  const bottomY = 68;
  const n = daily.time.length;

  const allTemps = [...daily.temperature_2m_min, ...daily.temperature_2m_max];
  const minT = Math.min(...allTemps);
  const maxT = Math.max(...allTemps);
  const range = maxT - minT || 1;

  const xFor = (i) => padX + (i * (width - padX * 2)) / (n - 1);
  const yFor = (t) => bottomY - ((t - minT) / range) * (bottomY - topY);

  const maxPoints = daily.temperature_2m_max.map((t, i) => ({
    x: xFor(i),
    y: yFor(t),
  }));
  const minPoints = daily.temperature_2m_min.map((t, i) => ({
    x: xFor(i),
    y: yFor(t),
  }));

  const maxLinePath = smoothPathFrom(maxPoints);
  const minLinePath = smoothPathFrom(minPoints);

  const reversedMin = [...minPoints].reverse();
  const areaPath = `${maxLinePath} L ${minPoints[n - 1].x},${minPoints[n - 1].y} ${smoothContinuationFrom(reversedMin)} Z`;

  const dayLabels = maxPoints
    .map((p, i) => {
      const text = i === 0 ? 'Today' : formatDay(daily.time[i]);
      return `<text class="trend-day-label" x="${p.x}" y="104" text-anchor="middle">${text}</text>`;
    })
    .join('');

  const maxValueLabels = maxPoints
    .map(
      (p, i) =>
        `<text class="trend-value trend-value-max" x="${p.x}" y="${p.y - 9}" text-anchor="middle">${formatTemp(daily.temperature_2m_max[i])}</text>`,
    )
    .join('');

  const minValueLabels = minPoints
    .map(
      (p, i) =>
        `<text class="trend-value trend-value-min" x="${p.x}" y="86" text-anchor="middle">${formatTemp(daily.temperature_2m_min[i])}</text>`,
    )
    .join('');

  const maxDots = maxPoints
    .map(
      (p) =>
        `<circle class="trend-dot trend-dot-max" cx="${p.x}" cy="${p.y}" r="2.5" />`,
    )
    .join('');
  const minDots = minPoints
    .map(
      (p) =>
        `<circle class="trend-dot trend-dot-min" cx="${p.x}" cy="${p.y}" r="2.5" />`,
    )
    .join('');

  return `
    <svg class="trend-svg" viewBox="0 0 ${width} 114">
      <path class="trend-area" d="${areaPath}" />
      <path class="trend-line trend-line-min" d="${minLinePath}" />
      <path class="trend-line trend-line-max" d="${maxLinePath}" />
      ${maxValueLabels}
      ${minValueLabels}
      ${maxDots}
      ${minDots}
      ${dayLabels}
    </svg>
  `;
}

export function renderTrendChart(daily) {
  els.trendChart.innerHTML = buildTrendSVG(daily);
}

// ---------- Compare grid ----------

function placeLabel(city) {
  return (
    [city.name, city.country].filter(Boolean).join(', ') || 'Unknown location'
  );
}

export function renderCompareLoading(pins) {
  if (!pins.length) {
    els.compareSection.hidden = true;
    return;
  }
  els.compareGrid.innerHTML = pins
    .map(
      (city) => `
    <div class="compare-card">
      <p class="compare-name">${placeLabel(city)}</p>
      <p class="compare-skeleton">···</p>
    </div>
  `,
    )
    .join('');
  els.compareSection.hidden = false;
}

export function renderCompare(results) {
  if (!results.length) {
    els.compareSection.hidden = true;
    return;
  }

  els.compareGrid.innerHTML = results
    .map(({ city, current, error }) => {
      const label = placeLabel(city);
      const body =
        error || !current
          ? `<p class="compare-error">Unavailable</p>`
          : `<p class="compare-icon">${weatherIconSVG(current.weather_code, current.is_day, 24)}</p>
         <p class="compare-temp">${formatTemp(current.temperature_2m)}</p>`;

      return `
      <div class="compare-card" data-lat="${city.latitude}" data-lon="${city.longitude}">
        <button type="button" class="compare-remove" data-lat="${city.latitude}" data-lon="${city.longitude}" aria-label="Remove ${label}">${removeIcon(11)}</button>
        <p class="compare-name">${label}</p>
        ${body}
      </div>
    `;
    })
    .join('');
  els.compareSection.hidden = false;
}

// ---------- Recent searches dropdown ----------

export function renderRecentSearches(labels) {
  if (!labels.length) {
    els.recentDropdown.hidden = true;
    return;
  }

  els.recentDropdown.innerHTML = labels
    .map(
      (label) =>
        `<button type="button" class="recent-item" data-label="${label}">${clockIcon(14)} ${label}</button>`,
    )
    .join('');
  els.recentDropdown.hidden = false;
}

export function hideRecentDropdown() {
  els.recentDropdown.hidden = true;
}

export function renderSuggestions(locations) {
  if (!locations.length) {
    els.recentDropdown.hidden = true;
    return;
  }

  els.recentDropdown.innerHTML = locations
    .map((loc, i) => {
      const label = [loc.name, loc.admin1, loc.country]
        .filter(Boolean)
        .join(', ');
      return `<button type="button" class="suggestion-item" data-index="${i}">${outlinePinIcon(14)} ${label}</button>`;
    })
    .join('');
  els.recentDropdown.hidden = false;
}

// ---------- Unit toggle ----------

export function updateUnitToggleUI(unit) {
  els.unitToggle.querySelectorAll('.unit-option').forEach((el) => {
    el.classList.toggle('active', el.dataset.unit === unit);
  });
}
