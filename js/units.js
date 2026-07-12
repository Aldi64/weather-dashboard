// units.js

const UNIT_KEY = 'weatherDash:unit';

let currentUnit = readStoredUnit();

function readStoredUnit() {
  try {
    const stored = localStorage.getItem(UNIT_KEY);
    return stored === 'fahrenheit' ? 'fahrenheit' : 'celsius';
  } catch {
    return 'celsius';
  }
}

export function getUnit() {
  return currentUnit;
}

export function setUnit(unit) {
  currentUnit = unit === 'fahrenheit' ? 'fahrenheit' : 'celsius';
  try {
    localStorage.setItem(UNIT_KEY, currentUnit);
  } catch {}
}

export function convertTemp(celsius) {
  return currentUnit === 'fahrenheit' ? (celsius * 9) / 5 + 32 : celsius;
}

export function formatTemp(celsius) {
  return `${Math.round(convertTemp(celsius))}°`;
}
