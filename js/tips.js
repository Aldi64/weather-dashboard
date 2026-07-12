// tips.js

const RAIN_CODES = new Set([
  51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99,
]);
const SNOW_CODES = new Set([71, 73, 75, 77, 85, 86]);

export function getWeatherTip({ current, daily, airQuality }) {
  const code = current.weather_code;
  const precipChance = daily.precipitation_probability_max?.[0] ?? 0;
  const temp = current.temperature_2m;
  const wind = current.wind_speed_10m;
  const aqi = airQuality?.current?.us_aqi;

  if (RAIN_CODES.has(code) || precipChance >= 60) {
    return 'Bring an umbrella — rain is likely.';
  }
  if (SNOW_CODES.has(code)) {
    return 'Snow expected — dress warmly and watch your step.';
  }
  if (temp >= 34) {
    return 'Very hot today — stay hydrated and avoid peak sun.';
  }
  if (temp <= 5) {
    return 'Cold out there — bundle up.';
  }
  if (aqi != null && aqi > 150) {
    return 'Air quality is unhealthy — consider limiting time outdoors.';
  }
  if (wind >= 35) {
    return 'Strong winds today — secure any loose items outside.';
  }
  if (code <= 1 && temp >= 18 && temp <= 28 && wind < 25) {
    return 'Great day for a walk.';
  }
  return 'Have a good day.';
}
