import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Navigation, Clock, Route } from 'lucide-react';

const createPinIcon = (color = '#16A34A', label = '') =>
  L.divIcon({
    className: 'custom-foodrescue-pin',
    html: `<div style="background:${color};color:white;border:2.5px solid white;border-radius:9999px;width:28px;height:28px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;box-shadow:0 3px 10px rgba(0,0,0,0.28);">${label}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

const EMPTY_MARKERS = [];
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[char]));

export default function LeafletMap({
  mode = 'overview', // 'overview' | 'picker' | 'route'
  center = [12.9716, 77.5946],
  zoom = 12,
  markers = EMPTY_MARKERS,
  pickedLocation = null,
  onPickLocation,
  pickup = null, // { lat, lng, label }
  dropoff = null, // { lat, lng, label }
  height = '320px',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const [routeSummary, setRouteSummary] = useState(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = layerGroup;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Picker click listener
  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== 'picker' || !onPickLocation) return undefined;

    const handleClick = (e) => {
      onPickLocation({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };

    map.on('click', handleClick);
    return () => map.off('click', handleClick);
  }, [mode, onPickLocation]);

  const pickedLat = pickedLocation?.lat ?? null;
  const pickedLng = pickedLocation?.lng ?? null;
  const pickupLat = pickup?.lat ?? null;
  const pickupLng = pickup?.lng ?? null;
  const pickupLabel = pickup?.label || 'Donor';
  const dropoffLat = dropoff?.lat ?? null;
  const dropoffLng = dropoff?.lng ?? null;
  const dropoffLabel = dropoff?.label || 'NGO';
  const markersKey = JSON.stringify(markers);

  // Render markers and OSRM routes
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    setRouteSummary(null);

    if (mode === 'picker') {
      if (pickedLat != null && pickedLng != null) {
        const pos = [pickedLat, pickedLng];
        L.marker(pos, { icon: createPinIcon('#16A34A', 'P') })
          .addTo(group)
          .bindPopup(`Selected Location (${pickedLat}, ${pickedLng})`);
        map.setView(pos, 14);
      }
      return;
    }

    if (mode === 'overview') {
      const parsedMarkers = JSON.parse(markersKey);
      const validMarkers = parsedMarkers.filter((m) => m.lat != null && m.lng != null);
      validMarkers.forEach((m, idx) => {
        L.marker([m.lat, m.lng], { icon: createPinIcon(m.color || '#16A34A', `${idx + 1}`) })
          .addTo(group)
          .bindPopup(`<div style="font-size:13px;"><strong>${escapeHtml(m.title)}</strong><br/>${escapeHtml(m.subtitle)}</div>`);
      });
      if (validMarkers.length > 0) {
        const bounds = L.latLngBounds(validMarkers.map((m) => [m.lat, m.lng]));
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
      return;
    }

    if (mode === 'route' && pickupLat != null && pickupLng != null && dropoffLat != null && dropoffLng != null) {
      const pCoords = [pickupLat, pickupLng];
      const dCoords = [dropoffLat, dropoffLng];

      L.marker(pCoords, { icon: createPinIcon('#16A34A', 'A') })
        .addTo(group)
        .bindPopup(`<strong>Pickup:</strong> ${escapeHtml(pickupLabel)}`);

      L.marker(dCoords, { icon: createPinIcon('#14532D', 'B') })
        .addTo(group)
        .bindPopup(`<strong>Drop-off:</strong> ${escapeHtml(dropoffLabel)}`);

      map.fitBounds(L.latLngBounds([pCoords, dCoords]), { padding: [45, 45], maxZoom: 14 });

      let cancelled = false;
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${dropoffLng},${dropoffLat}?overview=full&geometries=geojson&steps=true`;

      fetch(osrmUrl)
        .then((res) => res.json())
        .then((data) => {
          if (cancelled || !group) return;
          if (data.code === 'Ok' && data.routes?.length > 0) {
            const route = data.routes[0];
            const latLngs = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
            L.polyline(latLngs, { color: '#16A34A', weight: 5, opacity: 0.85 }).addTo(group);

            const steps = (route.legs?.[0]?.steps || [])
              .slice(0, 6)
              .map((s) => {
                if (s.maneuver?.instruction) return s.maneuver.instruction;
                const action = [s.maneuver?.type, s.maneuver?.modifier].filter(Boolean).join(' ');
                return s.name ? `${action} onto ${s.name}` : action;
              })
              .filter(Boolean);

            setRouteSummary({
              distanceKm: (route.distance / 1000).toFixed(1),
              durationMin: Math.max(1, Math.round(route.duration / 60)),
              steps,
              source: 'OSRM Live Routing',
            });
          } else {
            throw new Error('No OSRM route');
          }
        })
        .catch(() => {
          if (cancelled || !group) return;
          L.polyline([pCoords, dCoords], {
            color: '#16A34A',
            weight: 3,
            dashArray: '6, 8',
          }).addTo(group);
          setRouteSummary({
            distanceKm: null,
            durationMin: null,
            steps: ['Follow local roads from pickup A to drop-off B.'],
            source: 'Direct Path Fallback',
          });
        });

      return () => {
        cancelled = true;
      };
    }
  }, [mode, markersKey, pickedLat, pickedLng, pickupLat, pickupLng, pickupLabel, dropoffLat, dropoffLng, dropoffLabel]);

  return (
    <div className="space-y-3">
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-100"
      />

      {mode === 'route' && routeSummary && (
        <div className="rounded-xl border border-emerald-200 bg-[#DCFCE7]/50 p-3.5 text-xs text-[#14532D]">
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <div className="flex items-center gap-4">
              {routeSummary.distanceKm && (
                <span className="inline-flex items-center gap-1.5">
                  <Route className="h-4 w-4 text-[#16A34A]" />
                  Distance: {routeSummary.distanceKm} km
                </span>
              )}
              {routeSummary.durationMin && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-[#16A34A]" />
                  Est. Drive: {routeSummary.durationMin} mins
                </span>
              )}
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] opacity-80">
              <Navigation className="h-3.5 w-3.5" />
              {routeSummary.source}
            </span>
          </div>

          {routeSummary.steps?.length > 0 && (
            <ol className="mt-2.5 list-decimal list-inside space-y-1 text-slate-700">
              {routeSummary.steps.map((step, i) => (
                <li key={i} className="capitalize">
                  {step}
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </div>
  );
}
