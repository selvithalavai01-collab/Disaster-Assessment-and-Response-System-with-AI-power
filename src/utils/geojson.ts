import { normalizedToLatLon } from '../data/scenarios';
import type { DisasterScenario } from '../types/disaster';

export type GeoFeatureCategory =
  | 'affected_area'
  | 'object_detection'
  | 'infrastructure'
  | 'emergency_resource';

export interface ResqGeoProperties {
  id: string;
  category: GeoFeatureCategory;
  featureKind:
    | 'hazard_zone'
    | 'rescue_zone'
    | 'building'
    | 'person'
    | 'vehicle'
    | 'bridge_damage'
    | 'hazard_front'
    | 'emergency_unit'
    | 'road'
    | 'hospital'
    | 'shelter'
    | 'helipad'
    | 'staging';
  objectClass: string;
  label: string;
  severity: 'critical' | 'high' | 'moderate' | 'low';
  confidence: number | null;
  lat: number | null;
  lon: number | null;
  locationText: string;
  timestamp: string | null;
  notes: string;
  statusText?: string;
  areaSqKm?: number;
  count?: number;
  isAfterImpact?: boolean;
}

export interface ResqGeoPointFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: ResqGeoProperties;
}

export interface ResqGeoPolygonFeature {
  type: 'Feature';
  geometry: {
    type: 'Polygon';
    coordinates: Array<Array<[number, number]>>;
  };
  properties: ResqGeoProperties;
}

export interface ResqGeoLineFeature {
  type: 'Feature';
  geometry: {
    type: 'LineString';
    coordinates: Array<[number, number]>;
  };
  properties: ResqGeoProperties;
}

export type ResqGeoFeature =
  | ResqGeoPointFeature
  | ResqGeoPolygonFeature
  | ResqGeoLineFeature;

export interface ResqGeoFeatureCollection {
  type: 'FeatureCollection';
  hasValidGeoData: boolean;
  reasonIfUnavailable: string | null;
  pointCount: number;
  polygonCount: number;
  lineCount: number;
  features: ResqGeoFeature[];
}

export function isValidGpsCoord(
  lat: unknown,
  lon: unknown
): lat is number {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false;
  if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return false;
  // Reject (0, 0) uninitialized sentinel coordinates
  if (Math.abs(lat) < 0.00001 && Math.abs(lon) < 0.00001) return false;
  return true;
}

function createCirclePolygonCoords(
  centerLat: number,
  centerLon: number,
  radiusMeters: number,
  segments = 24
): Array<[number, number]> {
  const latDegPerM = 1 / 111320;
  const lonDegPerM = 1 / (111320 * Math.max(0.15, Math.cos((centerLat * Math.PI) / 180)));
  const ring: Array<[number, number]> = [];
  for (let i = 0; i < segments; i++) {
    const angle = (i / segments) * Math.PI * 2;
    const lon = Number((centerLon + Math.cos(angle) * radiusMeters * lonDegPerM).toFixed(6));
    const lat = Number((centerLat + Math.sin(angle) * radiusMeters * latDegPerM).toFixed(6));
    ring.push([lon, lat]);
  }
  if (ring.length > 0) {
    ring.push([ring[0][0], ring[0][1]]);
  }
  return ring;
}

export function buildScenarioGeoJson(
  scenario: DisasterScenario,
  timelineProgress = 100
): ResqGeoFeatureCollection {
  const isBefore = timelineProgress < 25;

  // Strictly block plotting image pixel coordinates as real GPS locations
  if (!scenario.hasGeoreference) {
    const hasAnyExplicitDetectionGps = scenario.detectedObjects.some(
      (obj) => obj.geoCoords && isValidGpsCoord(obj.geoCoords.lat, obj.geoCoords.lon)
    );

    if (!hasAnyExplicitDetectionGps) {
      return {
        type: 'FeatureCollection',
        hasValidGeoData: false,
        reasonIfUnavailable:
          'Active scenario detections only contain image pixel coordinates (no valid EXIF GPS / GNSS coordinates). Pixel coordinates cannot be plotted on a geographic world map.',
        pointCount: 0,
        polygonCount: 0,
        lineCount: 0,
        features: [],
      };
    }
  }

  const center = scenario.centerCoords;
  const span = scenario.geoSpan;
  const canProjectNormalized = Boolean(
    scenario.hasGeoreference &&
      center &&
      span &&
      isValidGpsCoord(center.lat, center.lon)
  );

  const features: ResqGeoFeature[] = [];
  let pointCount = 0;
  let polygonCount = 0;
  let lineCount = 0;

  // 1. GeoJSON Polygon features for Affected / Hazard Zones
  if (canProjectNormalized && center && span && !isBefore) {
    scenario.affectedRegions.forEach((reg) => {
      if (!reg.polygon || reg.polygon.length < 3) return;
      const ring: Array<[number, number]> = [];
      reg.polygon.forEach((pt) => {
        const ll = normalizedToLatLon(pt.x, pt.y, center, span);
        if (isValidGpsCoord(ll.lat, ll.lon)) {
          ring.push([ll.lon, ll.lat]);
        }
      });
      if (ring.length >= 3) {
        // Close Polygon linear ring per GeoJSON RFC 7946
        ring.push([ring[0][0], ring[0][1]]);
        const sumLon = ring.slice(0, -1).reduce((s, c) => s + c[0], 0);
        const sumLat = ring.slice(0, -1).reduce((s, c) => s + c[1], 0);
        const cLon = Number((sumLon / (ring.length - 1)).toFixed(5));
        const cLat = Number((sumLat / (ring.length - 1)).toFixed(5));

        features.push({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [ring] },
          properties: {
            id: `poly-${reg.id}`,
            category: 'affected_area',
            featureKind: 'hazard_zone',
            objectClass: `${reg.hazardType}_zone`,
            label: reg.label,
            severity: reg.severity,
            confidence: 94,
            lat: cLat,
            lon: cLon,
            locationText: `${cLat.toFixed(5)}°N, ${cLon.toFixed(5)}°E · ${reg.areaSqKm} km²`,
            timestamp: scenario.capturedAt,
            notes: `${reg.depthOrIntensity}. ${reg.rationale}`,
            areaSqKm: reg.areaSqKm,
          },
        });
        polygonCount += 1;

        // Also add a clickable centroid marker for the Hazard Zone
        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [cLon, cLat] },
          properties: {
            id: `hazpt-${reg.id}`,
            category: 'affected_area',
            featureKind: 'hazard_zone',
            objectClass: `hazard_zone (${reg.hazardType})`,
            label: reg.label,
            severity: reg.severity,
            confidence: 94,
            lat: cLat,
            lon: cLon,
            locationText: `${cLat.toFixed(5)}°N, ${cLon.toFixed(5)}°E`,
            timestamp: scenario.capturedAt,
            notes: `${reg.depthOrIntensity}. ${reg.rationale}`,
            areaSqKm: reg.areaSqKm,
          },
        });
        pointCount += 1;
      }
    });
  }

  // 2. GeoJSON Point features from primary detection records (detectedObjects)
  scenario.detectedObjects.forEach((obj) => {
    let lat: number | null = obj.geoCoords?.lat ?? null;
    let lon: number | null = obj.geoCoords?.lon ?? null;

    if (!isValidGpsCoord(lat, lon) && canProjectNormalized && center && span) {
      const projected = normalizedToLatLon(
        obj.imageCoords.xPct,
        obj.imageCoords.yPct,
        center,
        span
      );
      lat = projected.lat;
      lon = projected.lon;
    }

    if (!isValidGpsCoord(lat, lon)) return;

    const mappedKind: ResqGeoProperties['featureKind'] =
      obj.objectClass === 'person'
        ? 'person'
        : obj.objectClass === 'vehicle'
        ? 'vehicle'
        : obj.objectClass === 'bridge_damage'
        ? 'bridge_damage'
        : obj.objectClass === 'hazard_front'
        ? 'hazard_front'
        : obj.objectClass === 'emergency_unit'
        ? 'emergency_unit'
        : 'building';

    features.push({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [lon as number, lat as number],
      },
      properties: {
        id: `obj-${obj.id}`,
        category: 'object_detection',
        featureKind: mappedKind,
        objectClass: obj.objectClass,
        label: obj.label,
        severity: obj.severity,
        confidence: obj.confidence,
        lat: lat as number,
        lon: lon as number,
        locationText: `${(lat as number).toFixed(5)}°, ${(lon as number).toFixed(5)}° (px ${obj.imageCoords.xPx}, ${obj.imageCoords.yPx})`,
        timestamp: obj.timestamp,
        notes: obj.notes,
      },
    });
    pointCount += 1;
  });

  // 3. Additional georeferenced buildings & entity clusters (skip duplicates close to primary detections)
  if (canProjectNormalized && center && span) {
    scenario.detectedBuildings.forEach((b) => {
      const ll = normalizedToLatLon(b.x, b.y, center, span);
      if (!isValidGpsCoord(ll.lat, ll.lon)) return;

      const sev: ResqGeoProperties['severity'] = isBefore
        ? 'low'
        : b.status === 'collapsed'
        ? 'critical'
        : b.status === 'severe'
        ? 'high'
        : b.status === 'moderate'
        ? 'moderate'
        : 'low';

      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [ll.lon, ll.lat] },
        properties: {
          id: `bld-${b.id}`,
          category: 'object_detection',
          featureKind: 'building',
          objectClass: 'building',
          label: b.label,
          severity: sev,
          confidence: b.confidence,
          lat: ll.lat,
          lon: ll.lon,
          locationText: `${ll.lat.toFixed(5)}°, ${ll.lon.toFixed(5)}°`,
          timestamp: scenario.capturedAt,
          notes: `${b.structureType} · Est. occupants: ${b.occupantEstimate}. ${b.notes}`,
          statusText: isBefore ? 'INTACT' : b.status.toUpperCase(),
        },
      });
      pointCount += 1;
    });

    if (!isBefore) {
      scenario.detectedEntities.forEach((ent) => {
        const ll = normalizedToLatLon(ent.x, ent.y, center, span);
        if (!isValidGpsCoord(ll.lat, ll.lon)) return;

        const kind: ResqGeoProperties['featureKind'] =
          ent.category === 'person_stranded'
            ? 'person'
            : ent.category === 'vehicle_trapped'
            ? 'vehicle'
            : 'emergency_unit';

        const objCls =
          ent.category === 'person_stranded'
            ? 'person'
            : ent.category === 'vehicle_trapped'
            ? 'vehicle'
            : 'emergency_unit';

        features.push({
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [ll.lon, ll.lat] },
          properties: {
            id: `ent-${ent.id}`,
            category: 'object_detection',
            featureKind: kind,
            objectClass: objCls,
            label: ent.label,
            severity: ent.urgency === 'critical' ? 'critical' : ent.urgency === 'high' ? 'high' : 'moderate',
            confidence: 93,
            lat: ll.lat,
            lon: ll.lon,
            locationText: `${ll.lat.toFixed(5)}°, ${ll.lon.toFixed(5)}°`,
            timestamp: scenario.capturedAt,
            notes: `Count: ${ent.count}. ${ent.notes}`,
            count: ent.count,
          },
        });
        pointCount += 1;
      });
    }

    // 4. Road LineStrings + Facilities (Infrastructure)
    scenario.roadSegments.forEach((road) => {
      const coords: Array<[number, number]> = [];
      road.points.forEach((p) => {
        const ll = normalizedToLatLon(p.x, p.y, center, span);
        if (isValidGpsCoord(ll.lat, ll.lon)) coords.push([ll.lon, ll.lat]);
      });
      if (coords.length < 2) return;
      const effectiveStatus = isBefore ? 'passable' : road.status;
      const sev: ResqGeoProperties['severity'] =
        effectiveStatus === 'blocked'
          ? 'critical'
          : effectiveStatus === 'submerged'
          ? 'high'
          : effectiveStatus === 'congested'
          ? 'moderate'
          : 'low';

      features.push({
        type: 'Feature',
        geometry: { type: 'LineString', coordinates: coords },
        properties: {
          id: `road-${road.id}`,
          category: 'infrastructure',
          featureKind: 'road',
          objectClass: 'road_corridor',
          label: road.name,
          severity: sev,
          confidence: 95,
          lat: coords[0][1],
          lon: coords[0][0],
          locationText: `${coords[0][1].toFixed(5)}°, ${coords[0][0].toFixed(5)}°`,
          timestamp: scenario.capturedAt,
          notes: road.notes,
          statusText: effectiveStatus.toUpperCase(),
        },
      });
      lineCount += 1;
    });

    scenario.facilities.forEach((fac) => {
      const ll = normalizedToLatLon(fac.x, fac.y, center, span);
      if (!isValidGpsCoord(ll.lat, ll.lon)) return;
      const cat: GeoFeatureCategory =
        fac.type === 'hospital' || fac.type === 'shelter'
          ? 'infrastructure'
          : 'emergency_resource';

      features.push({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [ll.lon, ll.lat] },
        properties: {
          id: `fac-${fac.id}`,
          category: cat,
          featureKind: fac.type,
          objectClass: fac.type,
          label: fac.name,
          severity: fac.status === 'operational' ? 'low' : 'moderate',
          confidence: 98,
          lat: ll.lat,
          lon: ll.lon,
          locationText: `${ll.lat.toFixed(5)}°, ${ll.lon.toFixed(5)}°`,
          timestamp: scenario.capturedAt,
          notes: `${fac.capacity}. ${fac.notes}`,
          statusText: fac.status.toUpperCase(),
        },
      });
      pointCount += 1;
    });

    // 5. GeoJSON Polygon + Point features for Rescue Zones
    if (!isBefore) {
      scenario.rescueZones.forEach((zone) => {
        const ll = normalizedToLatLon(zone.x, zone.y, center, span);
        if (!isValidGpsCoord(ll.lat, ll.lon)) return;
        const radiusMeters = Math.max(80, zone.radius * 16);
        const ring = createCirclePolygonCoords(ll.lat, ll.lon, radiusMeters);

        features.push({
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [ring] },
          properties: {
            id: `rzpoly-${zone.id}`,
            category: 'emergency_resource',
            featureKind: 'rescue_zone',
            objectClass: `rescue_zone (${zone.priority})`,
            label: `[${zone.priority}] ${zone.title}`,
            severity: zone.priority === 'P1' ? 'critical' : zone.priority === 'P2' ? 'high' : 'moderate',
            confidence: zone.confidence,
            lat: ll.lat,
            lon: ll.lon,
            locationText: `${ll.lat.toFixed(5)}°, ${ll.lon.toFixed(5)}°`,
            timestamp: scenario.capturedAt,
            notes: `At risk: ~${zone.estimatedVictims} civilians · Recommended: ${zone.recommendedUnit}. ${zone.rationale}`,
            statusText: zone.priority,
          },
        });
        polygonCount += 1;
      });
    }
  }

  if (features.length === 0) {
    return {
      type: 'FeatureCollection',
      hasValidGeoData: false,
      reasonIfUnavailable:
        'No valid geographic coordinates (latitude/longitude) were found in the current detection records.',
      pointCount: 0,
      polygonCount: 0,
      lineCount: 0,
      features: [],
    };
  }

  return {
    type: 'FeatureCollection',
    hasValidGeoData: true,
    reasonIfUnavailable: null,
    pointCount,
    polygonCount,
    lineCount,
    features,
  };
}
