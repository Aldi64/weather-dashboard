// geolocation.js
export class GeolocationError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'GeolocationError';
    this.code = code; // 'UNSUPPORTED' | 'PERMISSION_DENIED' | 'POSITION_UNAVAILABLE' | 'TIMEOUT'
  }
}

export function getCurrentLocation() {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(
        new GeolocationError(
          'Geolocation is not supported by this browser.',
          'UNSUPPORTED',
        ),
      );
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (err) => {
        const codeMap = {
          1: 'PERMISSION_DENIED',
          2: 'POSITION_UNAVAILABLE',
          3: 'TIMEOUT',
        };
        const code = codeMap[err.code] || 'UNKNOWN';

        const messageMap = {
          PERMISSION_DENIED: 'Location access was denied.',
          POSITION_UNAVAILABLE: 'Your location could not be determined.',
          TIMEOUT: 'Location request timed out.',
          UNKNOWN: 'An unknown location error occurred.',
        };

        reject(new GeolocationError(messageMap[code], code));
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 5 * 60 * 1000,
      },
    );
  });
}
