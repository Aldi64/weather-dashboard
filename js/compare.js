// compare.js

const PINS_KEY = 'weatherDash:pins';
const MAX_PINS = 4;

function keyFor(city) {
  return `${city.latitude.toFixed(2)},${city.longitude.toFixed(2)}`;
}

export function getPinnedCities() {
  try {
    const raw = localStorage.getItem(PINS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function save(pins) {
  try {
    localStorage.setItem(PINS_KEY, JSON.stringify(pins));
  } catch {}
}

export function isPinned(city, pins = getPinnedCities()) {
  const target = keyFor(city);
  return pins.some((p) => keyFor(p) === target);
}

export function addPinnedCity(city) {
  const pins = getPinnedCities();
  if (isPinned(city, pins) || pins.length >= MAX_PINS) return pins;

  const updated = [
    ...pins,
    {
      name: city.name || null,
      country: city.country || null,
      latitude: city.latitude,
      longitude: city.longitude,
    },
  ];
  save(updated);
  return updated;
}

export function removePinnedCity(city) {
  const updated = getPinnedCities().filter((p) => keyFor(p) !== keyFor(city));
  save(updated);
  return updated;
}
