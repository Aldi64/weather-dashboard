// icons.js

import {
  createElement,
  Sun,
  Moon,
  CloudSun,
  CloudMoon,
  Cloud,
  CloudFog,
  CloudDrizzle,
  CloudRain,
  CloudSnow,
  CloudLightning,
  Sunrise,
  Sunset,
  MapPin,
  Clock,
  Radar,
  Star,
  ArrowUp,
  RefreshCw,
  X,
} from 'https://cdn.jsdelivr.net/npm/lucide@latest/+esm';

function renderIcon(
  iconNode,
  { size = 20, strokeWidth = 1.8, fill = 'none', className = '' } = {},
) {
  const el = createElement(iconNode, {
    width: size,
    height: size,
    'stroke-width': strokeWidth,
    fill,
    class: `icon-svg ${className}`.trim(),
  });
  return el.outerHTML;
}

// ---------- Weather condition icons ----------

function iconKeyForCode(code) {
  if (code === 0) return 'clear';
  if ([1, 2].includes(code)) return 'partly-cloudy';
  if (code === 3) return 'cloudy';
  if ([45, 48].includes(code)) return 'fog';
  if ([51, 53, 55, 56, 57].includes(code)) return 'drizzle';
  if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return 'rain';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'thunderstorm';
  return 'cloudy';
}

const WEATHER_ICON_NODES = {
  clear: { day: Sun, night: Moon },
  'partly-cloudy': { day: CloudSun, night: CloudMoon },
  cloudy: { day: Cloud, night: Cloud },
  fog: { day: CloudFog, night: CloudFog },
  drizzle: { day: CloudDrizzle, night: CloudDrizzle },
  rain: { day: CloudRain, night: CloudRain },
  snow: { day: CloudSnow, night: CloudSnow },
  thunderstorm: { day: CloudLightning, night: CloudLightning },
};

export function weatherIconSVG(code, isDay = true, size = 24) {
  const node =
    WEATHER_ICON_NODES[iconKeyForCode(code)][isDay ? 'day' : 'night'];
  return renderIcon(node, { size });
}

// ---------- Moon phase ----------

export function moonPhaseIconSVG(_label, size = 18) {
  return renderIcon(Moon, { size, fill: 'currentColor' });
}

// ---------- Misc UI icons ----------

export function locationPinIcon(size = 16) {
  return renderIcon(MapPin, { size, fill: 'currentColor' });
}

export function outlinePinIcon(size = 14) {
  return renderIcon(MapPin, { size });
}

export function clockIcon(size = 14) {
  return renderIcon(Clock, { size });
}

export function sunriseIcon(size = 16) {
  return renderIcon(Sunrise, { size });
}

export function sunsetIcon(size = 16) {
  return renderIcon(Sunset, { size });
}

export function radarIcon(size = 16) {
  return renderIcon(Radar, { size });
}

export function starIcon(filled, size = 16) {
  return renderIcon(Star, { size, fill: filled ? 'currentColor' : 'none' });
}

export function windArrowIcon(size = 14) {
  return renderIcon(ArrowUp, { size, strokeWidth: 2.2 });
}

export function retryIcon(size = 13) {
  return renderIcon(RefreshCw, { size, strokeWidth: 2 });
}

export function removeIcon(size = 11) {
  return renderIcon(X, { size, strokeWidth: 2.4 });
}
