import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import {
  AlertCircle,
  Crosshair,
  Layers,
  Loader2,
  MapPin,
  Maximize2,
  Minimize2,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';
import {
  buildScenarioGeoJson,
  isValidGpsCoord,
  type ResqGeoFeature,
  type ResqGeoProperties,
} from '../utils/geojson';

interface InteractiveDisasterMapProps {
  scenario: DisasterScenario;
  timelineProgress: number;
  onJumpToSection?: (sectionId: string) => void;
  onSelectGeoreferencedDemo?: () => void;
}

interface MapLayersVisibility {
  satelliteBase: boolean;
  affectedArea: boolean;
  objectDetections: boolean;
  infrastructure: boolean;
  emergencyResources: boolean;
}

function getSeverityColor(severity: ResqGeoProperties['severity']): string {
  switch (severity) {
    case 'critical':
      return '#f43f5e';
    case 'high':
      return '#f97316';
    case 'moderate':
      return '#f59e0b';
    default:
      return '#10b981';
  }
}

function getClassSvgPath(kind: ResqGeoProperties['featureKind']): string {
  switch (kind) {
    case 'person':
      return '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>';
    case 'building':
      return '<rect width="16" height="20" x="4" y="2" rx="2"/><path d="M9 22v-4h6v4"/><path d="M8 6h.01"/><path d="M16 6h.01"/><path d="M12 6h.01"/><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/>';
    case 'vehicle':
      return '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>';
    case 'bridge_damage':
    case 'hazard_front':
    case 'hazard_zone':
      return '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4"/><path d="M12 17h.01"/>';
    case 'hospital':
      return '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/><path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/>';
    case 'shelter':
      return '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>';
    case 'helipad':
    case 'staging':
      return '<path d="M6 4v16"/><path d="M18 4v16"/><path d="M6 12h12"/>';
    default:
      return '<polygon points="3 11 22 2 13 21 11 13 3 11"/>';
  }
}

function createClassMarkerIcon(props: ResqGeoProperties): L.DivIcon {
  const sevColor = getSeverityColor(props.severity);

  let bg = sevColor;
  let border = '#ffffff';
  let shapeRadius = '9999px';
  let size = 30;
  let extraRing = '';

  if (props.featureKind === 'building') {
    shapeRadius = '7px';
    size = 28;
  } else if (props.featureKind === 'vehicle') {
    shapeRadius = '9px';
    size = 28;
    bg = props.severity === 'critical' ? '#f43f5e' : '#f59e0b';
  } else if (
    props.featureKind === 'hazard_zone' ||
    props.featureKind === 'hazard_front' ||
    props.featureKind === 'bridge_damage'
  ) {
    shapeRadius = '8px';
    size = 30;
    bg = props.severity === 'critical' ? '#e11d48' : '#ea580c';
    extraRing = 'box-shadow: 0 0 0 4px rgba(244,63,94,0.32), 0 4px 12px rgba(0,0,0,0.55);';
  } else if (props.featureKind === 'person') {
    shapeRadius = '9999px';
    size = 30;
    bg = '#e11d48';
    extraRing = 'box-shadow: 0 0 0 4px rgba(244,63,94,0.35), 0 4px 12px rgba(0,0,0,0.55);';
  } else if (props.featureKind === 'hospital') {
    shapeRadius = '8px';
    size = 30;
    bg = '#059669';
  } else if (props.featureKind === 'shelter') {
    shapeRadius = '8px';
    size = 29;
    bg = '#2563eb';
  } else if (props.featureKind === 'helipad' || props.featureKind === 'staging') {
    shapeRadius = '8px';
    size = 29;
    bg = '#0891b2';
    border = '#a5f3fc';
  } else if (props.featureKind === 'emergency_unit') {
    shapeRadius = '9999px';
    size = 29;
    bg = '#06b6d4';
    border = '#ecfeff';
  }

  const badgeHtml =
    props.count && props.count > 1
      ? `<span style="position:absolute;top:-6px;right:-7px;background:#0f172a;color:#f8fafc;border:1.5px solid #ffffff;border-radius:9999px;padding:0 4px;font-size:9px;font-weight:700;font-family:monospace;line-height:14px;">${props.count}</span>`
      : '';

  const html = `
    <div style="position:relative;width:${size}px;height:${size}px;border-radius:${shapeRadius};background:${bg};border:2px solid ${border};display:flex;align-items:center;justify-content:center;${extraRing || 'box-shadow: 0 3px 10px rgba(0,0,0,0.5);'}cursor:pointer;">
      <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        ${getClassSvgPath(props.featureKind)}
      </svg>
      ${badgeHtml}
    </div>
  `;

  return L.divIcon({
    className: 'resq-div-icon',
    html,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -(size / 2 + 4)],
  });
}

function buildPopupElement(props: ResqGeoProperties): HTMLElement {
  const root = document.createElement('div');
  root.style.minWidth = '210px';
  root.style.maxWidth = '270px';
  root.style.fontSize = '12px';
  root.style.lineHeight = '1.45';

  const topRow = document.createElement('div');
  topRow.style.display = 'flex';
  topRow.style.alignItems = 'center';
  topRow.style.justifyContent = 'space-between';
  topRow.style.gap = '8px';
  topRow.style.marginBottom = '4px';

  const clsSpan = document.createElement('span');
  clsSpan.textContent = props.objectClass.toUpperCase();
  clsSpan.style.fontFamily = 'monospace';
  clsSpan.style.fontSize = '10px';
  clsSpan.style.fontWeight = '700';
  clsSpan.style.color = '#67e8f9';

  const sevSpan = document.createElement('span');
  sevSpan.textContent = props.severity.toUpperCase();
  sevSpan.style.fontFamily = 'monospace';
  sevSpan.style.fontSize = '10px';
  sevSpan.style.fontWeight = '700';
  sevSpan.style.color = getSeverityColor(props.severity);

  topRow.appendChild(clsSpan);
  topRow.appendChild(sevSpan);

  const titleEl = document.createElement('div');
  titleEl.textContent = props.label;
  titleEl.style.fontWeight = '700';
  titleEl.style.color = '#ffffff';
  titleEl.style.marginBottom = '6px';

  const metaEl = document.createElement('div');
  metaEl.style.fontSize = '11px';
  metaEl.style.color = '#cbd5e1';
  metaEl.style.marginBottom = '4px';

  const confLine = document.createElement('div');
  confLine.textContent = `Confidence: ${props.confidence !== null ? `${props.confidence}%` : 'Verified'}${props.statusText ? ` · Status: ${props.statusText}` : ''}`;

  const locLine = document.createElement('div');
  locLine.textContent = `Location: ${props.locationText}`;
  locLine.style.fontFamily = 'monospace';
  locLine.style.fontSize = '10.5px';
  locLine.style.color = '#a5f3fc';
  locLine.style.marginTop = '2px';

  metaEl.appendChild(confLine);
  metaEl.appendChild(locLine);

  const notesEl = document.createElement('div');
  notesEl.textContent = props.notes;
  notesEl.style.fontSize = '11px';
  notesEl.style.color = '#94a3b8';
  notesEl.style.borderTop = '1px solid rgba(148,163,184,0.22)';
  notesEl.style.paddingTop = '4px';
  notesEl.style.marginTop = '4px';

  root.appendChild(topRow);
  root.appendChild(titleEl);
  root.appendChild(metaEl);
  root.appendChild(notesEl);
  return root;
}

export const InteractiveDisasterMap: React.FC<InteractiveDisasterMapProps> = ({
  scenario,
  timelineProgress,
  onJumpToSection,
  onSelectGeoreferencedDemo,
}) => {
  const mapWrapperRef = useRef<HTMLDivElement | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const lastBoundsRef = useRef<L.LatLngBounds | null>(null);
  const tileLayersRef = useRef<{
    osm: L.TileLayer;
    satellite: L.TileLayer;
  } | null>(null);
  const overlayGroupsRef = useRef<{
    affectedArea: L.FeatureGroup;
    objectDetections: L.FeatureGroup;
    infrastructure: L.FeatureGroup;
    emergencyResources: L.FeatureGroup;
  } | null>(null);

  const [layers, setLayers] = useState<MapLayersVisibility>({
    satelliteBase: true,
    affectedArea: true,
    objectDetections: true,
    infrastructure: true,
    emergencyResources: true,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchStatus, setSearchStatus] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [selectedFeature, setSelectedFeature] = useState<ResqGeoProperties | null>(null);

  const geoCollection = useMemo(
    () => buildScenarioGeoJson(scenario, timelineProgress),
    [scenario, timelineProgress]
  );

  // Clear selected marker when switching scenarios
  useEffect(() => {
    setSelectedFeature(null);
  }, [scenario.id]);

  // Initialize Leaflet map once and attach ResizeObserver so SVG/marker panes never clip
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const initialCenter: [number, number] =
      scenario.centerCoords && isValidGpsCoord(scenario.centerCoords.lat, scenario.centerCoords.lon)
        ? [scenario.centerCoords.lat, scenario.centerCoords.lon]
        : [13.0124, 80.2587];

    const map = L.map(mapContainerRef.current, {
      center: initialCenter,
      zoom: 15,
      zoomControl: false,
    });

    const osmLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    const satelliteLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
        maxZoom: 19,
      }
    );

    satelliteLayer.addTo(map);

    const affectedArea = L.featureGroup().addTo(map);
    const objectDetections = L.featureGroup().addTo(map);
    const infrastructure = L.featureGroup().addTo(map);
    const emergencyResources = L.featureGroup().addTo(map);

    tileLayersRef.current = { osm: osmLayer, satellite: satelliteLayer };
    overlayGroupsRef.current = {
      affectedArea,
      objectDetections,
      infrastructure,
      emergencyResources,
    };
    mapInstanceRef.current = map;

    const rafId = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize();
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      map.remove();
      mapInstanceRef.current = null;
      tileLayersRef.current = null;
      overlayGroupsRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch between Satellite and OpenStreetMap base layers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const tiles = tileLayersRef.current;
    if (!map || !tiles) return;

    if (layers.satelliteBase) {
      if (map.hasLayer(tiles.osm)) map.removeLayer(tiles.osm);
      if (!map.hasLayer(tiles.satellite)) tiles.satellite.addTo(map);
    } else {
      if (map.hasLayer(tiles.satellite)) map.removeLayer(tiles.satellite);
      if (!map.hasLayer(tiles.osm)) tiles.osm.addTo(map);
    }
  }, [layers.satelliteBase]);

  // Render GeoJSON Point, Polygon, and LineString features and fit map bounds cleanly
  useEffect(() => {
    const map = mapInstanceRef.current;
    const groups = overlayGroupsRef.current;
    if (!map || !groups) return;

    groups.affectedArea.clearLayers();
    groups.objectDetections.clearLayers();
    groups.infrastructure.clearLayers();
    groups.emergencyResources.clearLayers();
    lastBoundsRef.current = null;

    if (!geoCollection.hasValidGeoData || geoCollection.features.length === 0) {
      return;
    }

    const combinedBounds = L.latLngBounds([]);

    const renderFeatureCategory = (
      category: ResqGeoProperties['category'],
      targetGroup: L.FeatureGroup,
      visible: boolean
    ) => {
      if (!visible) return;
      const subset = geoCollection.features.filter((f) => f.properties.category === category);
      if (subset.length === 0) return;

      const geoLayer = L.geoJSON(
        {
          type: 'FeatureCollection',
          features: subset,
        } as GeoJSON.GeoJsonObject,
        {
          style: (feature) => {
            const props = feature?.properties as ResqGeoProperties | undefined;
            if (!props) return { color: '#22d3ee', weight: 2 };

            if (props.featureKind === 'road') {
              const status = props.statusText?.toLowerCase();
              const roadColor =
                status === 'passable'
                  ? '#10b981'
                  : status === 'congested'
                  ? '#f59e0b'
                  : status === 'submerged'
                  ? '#38bdf8'
                  : '#ef4444';
              return {
                color: roadColor,
                weight: 4.5,
                opacity: 0.92,
                dashArray: status === 'blocked' ? '8 6' : undefined,
              };
            }

            if (props.featureKind === 'rescue_zone') {
              const pColor = props.statusText === 'P1' ? '#f43f5e' : '#f59e0b';
              return {
                color: pColor,
                weight: 2.2,
                fillColor: pColor,
                fillOpacity: 0.18,
                dashArray: '5 4',
              };
            }

            // Hazard zone Polygon styling
            const hazColor =
              props.objectClass.includes('fire')
                ? '#ef4444'
                : props.objectClass.includes('landslide')
                ? '#f59e0b'
                : props.severity === 'critical'
                ? '#22d3ee'
                : '#3b82f6';
            return {
              color: hazColor,
              weight: 2.2,
              fillColor: hazColor,
              fillOpacity: 0.24,
              dashArray: '5 4',
            };
          },
          pointToLayer: (feature, latlng) => {
            const props = feature.properties as ResqGeoProperties;
            return L.marker(latlng, {
              icon: createClassMarkerIcon(props),
              title: props.label,
              riseOnHover: true,
            });
          },
          onEachFeature: (feature, layer) => {
            const props = feature.properties as ResqGeoProperties;
            layer.bindPopup(buildPopupElement(props), { maxWidth: 290 });
            layer.on('click', () => {
              setSelectedFeature(props);
            });
          },
        }
      );

      geoLayer.addTo(targetGroup);
      const b = geoLayer.getBounds();
      if (b.isValid()) {
        combinedBounds.extend(b);
      }
    };

    renderFeatureCategory('affected_area', groups.affectedArea, layers.affectedArea);
    renderFeatureCategory('infrastructure', groups.infrastructure, layers.infrastructure);
    renderFeatureCategory('emergency_resource', groups.emergencyResources, layers.emergencyResources);
    renderFeatureCategory('object_detection', groups.objectDetections, layers.objectDetections);

    // Ensure full-scenario coordinate bounds even if some layers are currently toggled off
    if (!combinedBounds.isValid()) {
      geoCollection.features.forEach((f: ResqGeoFeature) => {
        if (f.geometry.type === 'Point') {
          combinedBounds.extend([f.geometry.coordinates[1], f.geometry.coordinates[0]]);
        } else if (f.geometry.type === 'LineString') {
          f.geometry.coordinates.forEach(([lon, lat]) => combinedBounds.extend([lat, lon]));
        } else if (f.geometry.type === 'Polygon') {
          f.geometry.coordinates[0]?.forEach(([lon, lat]) => combinedBounds.extend([lat, lon]));
        }
      });
    }

    if (combinedBounds.isValid()) {
      lastBoundsRef.current = combinedBounds;
      map.invalidateSize();
      if (combinedBounds.getNorthEast().equals(combinedBounds.getSouthWest())) {
        map.setView(combinedBounds.getCenter(), 16, { animate: true });
      } else {
        map.fitBounds(combinedBounds, {
          padding: [44, 44],
          maxZoom: 16,
          animate: true,
        });
      }
    }
  }, [geoCollection, layers]);

  const handleSearchLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setIsSearching(true);
    setSearchStatus(null);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`
      );
      const results = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (!results.length) {
        setSearchStatus('No matching location found on OpenStreetMap.');
        return;
      }
      const lat = parseFloat(results[0].lat);
      const lon = parseFloat(results[0].lon);
      mapInstanceRef.current?.setView([lat, lon], 14, { animate: true });
      setSearchStatus(`Centered on: ${results[0].display_name.split(',').slice(0, 2).join(',')}`);
    } catch {
      setSearchStatus('Location search unavailable (network timeout).');
    } finally {
      setIsSearching(false);
    }
  };

  const handleResetSector = () => {
    if (geoCollection.hasValidGeoData && lastBoundsRef.current?.isValid()) {
      mapInstanceRef.current?.invalidateSize();
      if (lastBoundsRef.current.getNorthEast().equals(lastBoundsRef.current.getSouthWest())) {
        mapInstanceRef.current?.setView(lastBoundsRef.current.getCenter(), 16, { animate: true });
      } else {
        mapInstanceRef.current?.fitBounds(lastBoundsRef.current, {
          padding: [44, 44],
          maxZoom: 16,
          animate: true,
        });
      }
      setSearchStatus(`Fitted map to ${scenario.sectorCode}: ${scenario.locationName}`);
    } else if (scenario.hasGeoreference && scenario.centerCoords) {
      mapInstanceRef.current?.setView(
        [scenario.centerCoords.lat, scenario.centerCoords.lon],
        15,
        { animate: true }
      );
      setSearchStatus(`Centered on ${scenario.sectorCode}: ${scenario.locationName}`);
    } else {
      setSearchStatus('Active imagery has pixel coordinates only (no valid GPS coordinates to plot).');
    }
  };

  const handleToggleFullscreen = async () => {
    const el = mapWrapperRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setTimeout(() => mapInstanceRef.current?.invalidateSize(), 150);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleLayer = (key: keyof MapLayersVisibility) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section
      id="disaster-map"
      className="scroll-mt-20 border-t border-sky-400/25 bg-gradient-to-b from-[#0F2C52] to-[#102954] py-14 lg:py-16"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-6">
        {/* Section Header + Location Search */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-mono text-cyan-300">
              Interactive Geographical Map · Leaflet GeoJSON &amp; OpenStreetMap
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Geospatial Disaster &amp; Infrastructure Map
            </h2>
            <p className="text-sm text-slate-400">
              Renders georeferenced GeoJSON Points and Polygons for detected buildings, stranded
              people, vehicles, hazard zones, road corridors, hospitals, and shelters.
            </p>
          </div>

          <form onSubmit={handleSearchLocation} className="flex items-center gap-2 w-full lg:w-96">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search city, bridge, or sector..."
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 pl-9 pr-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-4 py-2 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Locate'}
            </button>
          </form>
        </div>

        {/* Truthful Georeference Notice when uploaded ordinary image lacks GNSS */}
        {!geoCollection.hasValidGeoData && (
          <div className="rounded-xl border border-amber-500/40 bg-amber-950/30 px-4 py-3 flex items-start gap-3 text-xs text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">No Valid Geographic GPS Coordinates Available:</span>{' '}
              {geoCollection.reasonIfUnavailable} Inspect detections in image pixel space inside the
              Annotated Image Viewer below or switch to a georeferenced sector.
            </div>
          </div>
        )}

        {searchStatus && (
          <p className="text-xs font-mono text-cyan-300">{searchStatus}</p>
        )}

        {/* Map Container + Floating Layer & Legend Controls */}
        <div
          ref={mapWrapperRef}
          className={`rounded-xl border border-cyan-500/20 bg-[#152E60] overflow-hidden grid grid-cols-1 lg:grid-cols-12 ${
            isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''
          }`}
        >
          {/* Left Layer Control & Legend Rail */}
          <aside className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-800 p-5 flex flex-col justify-between gap-6 bg-[#152E60]">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-mono text-cyan-300 flex items-center gap-2">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Map Layer Controls</span>
                </p>
                {geoCollection.hasValidGeoData && (
                  <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                    {geoCollection.pointCount}P · {geoCollection.polygonCount}Z
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {(
                  [
                    ['satelliteBase', 'Satellite Imagery Layer (Esri)'],
                    ['affectedArea', 'Affected Hazard Zones (Polygon)'],
                    ['objectDetections', 'Detections (Buildings, People, Vehicles)'],
                    ['infrastructure', 'Infrastructure (Roads & Hospitals)'],
                    ['emergencyResources', 'Emergency Rescue Zones & Helipads'],
                  ] as Array<[keyof MapLayersVisibility, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleLayer(key)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg border text-xs transition-colors cursor-pointer ${
                      layers[key]
                        ? 'border-cyan-500/40 bg-slate-900 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-500'
                    }`}
                  >
                    <span className="truncate pr-2">{label}</span>
                    <span className="font-mono text-[11px] text-cyan-300 shrink-0">
                      {layers[key] ? 'ON' : 'OFF'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Map Damage & Resource Legend */}
            <div className="border-t border-slate-800 pt-4 space-y-2.5">
              <p className="text-xs font-mono text-slate-400">Class &amp; Severity Legend</p>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                  <span>People / Critical</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-orange-500 shrink-0" />
                  <span>Buildings / Severe</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-amber-400 shrink-0" />
                  <span>Vehicles / Moderate</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 shrink-0" />
                  <span>Intact / Hospital</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-xs bg-blue-500 shrink-0" />
                  <span>Shelter Facility</span>
                </span>
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shrink-0" />
                  <span>Units / Helipad</span>
                </span>
              </div>
            </div>
          </aside>

          {/* Leaflet Map Viewport (isolated z-0 so internal leaflet z-400/1000 panes stay below TopNav) */}
          <div className="lg:col-span-9 flex flex-col">
            <div className="relative z-0 isolate min-h-[460px] lg:min-h-[540px] flex-1">
              <div ref={mapContainerRef} className="w-full h-full min-h-[460px] lg:min-h-[540px]" />

              {/* Clear Non-GPS Overlay Inside Map Viewport when only Pixel Coordinates exist */}
              {!geoCollection.hasValidGeoData && (
                <div className="pointer-events-none absolute inset-0 z-[350] flex items-center justify-center p-6 bg-slate-950/55 backdrop-blur-[2px]">
                  <div className="pointer-events-auto max-w-md rounded-xl border border-amber-400/50 bg-[#10234E]/95 p-5 text-center space-y-3 shadow-2xl">
                    <div className="mx-auto w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-300">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold text-white">
                      Map Markers Hidden — Image Pixel Coordinates Only
                    </h3>
                    <p className="text-xs text-sky-100/85 leading-relaxed">
                      {geoCollection.reasonIfUnavailable}
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                      {onJumpToSection && (
                        <button
                          type="button"
                          onClick={() => onJumpToSection('image-video-analysis')}
                          className="px-3 py-1.5 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold cursor-pointer"
                        >
                          Inspect Pixel Bounding Boxes
                        </button>
                      )}
                      {onSelectGeoreferencedDemo && (
                        <button
                          type="button"
                          onClick={onSelectGeoreferencedDemo}
                          className="px-3 py-1.5 rounded-lg border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 text-amber-200 text-xs font-semibold cursor-pointer"
                        >
                          Load GNSS Demo Sector
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Floating Map Zoom & Fullscreen Controls */}
              <div className="absolute top-3 right-3 z-[400] flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => mapInstanceRef.current?.zoomIn()}
                  aria-label="Zoom in map"
                  className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-900 text-slate-100 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => mapInstanceRef.current?.zoomOut()}
                  aria-label="Zoom out map"
                  className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-900 text-slate-100 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleResetSector}
                  aria-label="Fit map to disaster sector markers"
                  title="Fit map to valid disaster markers"
                  className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-900 text-cyan-300 flex items-center justify-center shadow-md cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleFullscreen}
                  aria-label="Toggle fullscreen map"
                  className="w-9 h-9 rounded-lg border border-slate-700 bg-slate-950/90 hover:bg-slate-900 text-slate-100 flex items-center justify-center shadow-md cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Clickable Marker Detail Readout Bar */}
            <div className="border-t border-slate-800 bg-indigo-950/75 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
              {selectedFeature ? (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                    <span className="font-mono text-cyan-300 font-semibold uppercase">
                      {selectedFeature.objectClass}
                    </span>
                    <span className="text-white font-semibold">{selectedFeature.label}</span>
                    {selectedFeature.confidence !== null && (
                      <span className="font-mono text-emerald-300">
                        ({selectedFeature.confidence}% conf)
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 font-mono text-[11px] text-sky-200 tabular-nums">
                    <span>{selectedFeature.locationText}</span>
                    <button
                      type="button"
                      onClick={() => setSelectedFeature(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <span className="text-sky-100/85">
                    {geoCollection.hasValidGeoData
                      ? `Plotted ${geoCollection.pointCount} GeoJSON Points, ${geoCollection.polygonCount} Polygons, and ${geoCollection.lineCount} Road Corridors for ${scenario.sectorCode}.`
                      : `No real GPS coordinates available for ${scenario.sectorCode} — markers omitted.`}
                  </span>
                  <span className="font-mono text-[11px] text-cyan-300">
                    Click any map marker or zone to inspect details
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
