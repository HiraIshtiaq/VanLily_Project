export const MAP_HTML = `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"
  integrity="sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=" crossorigin="">
<style>
html, body, #map { height: 100%; margin: 0; background: #f3ede2; }
.pin { width: 20px; height: 20px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
  border: 3px solid #fff; box-shadow: 0 1px 5px rgba(0,0,0,.45); box-sizing: border-box; }
</style>
</head>
<body>
<div id="map"></div>
<script>
function post(message) {
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify(message));
}
</script>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"
  integrity="sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=" crossorigin=""
  onerror="post({ type: 'error' })"></script>
<script>
if (window.L) {
  var map = L.map('map', { zoomControl: true });
  var layer = L.layerGroup().addTo(map);
  var framed = '';
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(map);
  map.attributionControl.setPrefix(false);
  map.on('click', function (event) {
    var point = event.latlng.wrap();
    post({ type: 'press', latitude: point.lat, longitude: point.lng });
  });
  window.setMarkers = function (markers, frameKey) {
    layer.clearLayers();
    var points = markers.map(function (item) {
      var pin = document.createElement('div');
      pin.className = 'pin';
      pin.style.background = item.color;
      var marker = L.marker([item.latitude, item.longitude], {
        icon: L.divIcon({ html: pin, className: '', iconSize: [20, 20], iconAnchor: [10, 24] })
      }).addTo(layer);
      if (item.label) {
        var label = document.createElement('span');
        label.textContent = item.label;
        marker.bindTooltip(label, { permanent: true, direction: 'top', offset: [0, -24] });
      }
      return [item.latitude, item.longitude];
    });
    if (points.length && frameKey !== framed) {
      framed = frameKey;
      map.fitBounds(points, { padding: [50, 50], maxZoom: 16 });
    }
  };
  post({ type: 'ready' });
}
</script>
</body>
</html>`;
