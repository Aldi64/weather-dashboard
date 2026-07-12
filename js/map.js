// map.js

const maplibregl = window.maplibregl;

const RAINVIEWER_META_URL =
  'https://api.rainviewer.com/public/weather-maps.json';
const RADAR_SOURCE_ID = 'rainviewer-radar';
const RADAR_LAYER_ID = 'rainviewer-radar-layer';
const RADAR_CACHE_TTL = 5 * 60 * 1000;

let map = null;
let marker = null;
let pendingLocation = null;

let radarEnabled = false;
let radarTileUrl = null;
let radarFetchedAt = 0;

const DEFAULT_CENTER = [106.8456, -6.2088];

export function initMap() {
  map = new maplibregl.Map({
    container: 'map',
    style: 'https://tiles.openfreemap.org/styles/liberty',
    center: DEFAULT_CENTER,
    zoom: 12.5,
    pitch: 60,
    bearing: -17,
    attributionControl: false,
  });

  map.addControl(
    new maplibregl.NavigationControl({ visualizePitch: true }),
    'top-right',
  );
  map.addControl(
    new maplibregl.AttributionControl({ compact: true }),
    'top-left',
  );

  map.scrollZoom.disable();
  map.on('load', () => {
    map.scrollZoom.enable({ around: 'center' });

    if (pendingLocation) {
      flyToLocation(pendingLocation);
      pendingLocation = null;
    }
  });

  map.getCanvas().style.cursor = 'grab';
}

function flyToLocation({ latitude, longitude, label }) {
  map.flyTo({
    center: [longitude, latitude],
    zoom: 13.5,
    pitch: 60,
    speed: 0.8,
    curve: 1.3,
  });

  if (marker) marker.remove();

  const el = document.createElement('div');
  el.className = 'map-marker';

  marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
    .setLngLat([longitude, latitude])
    .setPopup(
      new maplibregl.Popup({ offset: 28, closeButton: false }).setText(label),
    )
    .addTo(map);
}

export function updateMapLocation(latitude, longitude, label) {
  if (!map) return;

  if (!map.isStyleLoaded()) {
    pendingLocation = { latitude, longitude, label };
    return;
  }
  flyToLocation({ latitude, longitude, label });
}

// ---------- Precipitation radar overlay ----------

async function getLatestRadarTileUrl() {
  const now = Date.now();
  if (radarTileUrl && now - radarFetchedAt < RADAR_CACHE_TTL) {
    return radarTileUrl;
  }

  const response = await fetch(RAINVIEWER_META_URL);
  if (!response.ok) {
    throw new Error(`RainViewer metadata request failed (${response.status}).`);
  }

  const data = await response.json();
  const frames = data.radar?.past;
  if (!frames || !frames.length) {
    throw new Error('No radar frames available.');
  }

  const latest = frames[frames.length - 1];
  radarTileUrl = `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
  radarFetchedAt = now;
  return radarTileUrl;
}

function addRadarLayer(tileUrlTemplate) {
  if (map.getSource(RADAR_SOURCE_ID)) return;

  map.addSource(RADAR_SOURCE_ID, {
    type: 'raster',
    tiles: [tileUrlTemplate],
    tileSize: 256,
    attribution: 'Radar © RainViewer',
  });

  map.addLayer({
    id: RADAR_LAYER_ID,
    type: 'raster',
    source: RADAR_SOURCE_ID,
    paint: { 'raster-opacity': 0.65 },
  });
}

function removeRadarLayer() {
  if (map.getLayer(RADAR_LAYER_ID)) map.removeLayer(RADAR_LAYER_ID);
  if (map.getSource(RADAR_SOURCE_ID)) map.removeSource(RADAR_SOURCE_ID);
}

export async function setRadarEnabled(enabled) {
  if (enabled === radarEnabled) return radarEnabled;

  if (!enabled) {
    radarEnabled = false;
    if (map && map.isStyleLoaded()) removeRadarLayer();
    return radarEnabled;
  }

  const tileUrl = await getLatestRadarTileUrl();
  radarEnabled = true;

  if (map.isStyleLoaded()) {
    addRadarLayer(tileUrl);
  } else {
    map.once('load', () => addRadarLayer(tileUrl));
  }
  return radarEnabled;
}

export function isRadarEnabled() {
  return radarEnabled;
}
