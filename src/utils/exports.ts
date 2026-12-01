import { jsPDF } from 'jspdf';
import type { DisasterScenario, RescueZone } from '../types/disaster';
import { buildScenarioGeoJson, isValidGpsCoord } from './geojson';

export interface PriorityWeights {
  damageSeverity: number;
  peopleAffected: number;
  roadInaccessibility: number;
  facilityProximity: number;
  resourceGap: number;
}

export interface PriorityScoreItem {
  zoneId: string;
  title: string;
  coordinates: string;
  score: number;
  level: 'Critical' | 'High' | 'Medium' | 'Low';
  factors: {
    damageSeverity: number;
    peopleAffected: number;
    roadInaccessibility: number;
    facilityProximity: number;
    resourceGap: number;
  };
  explanation: string;
  recommendedUnit: string;
}

export const DEFAULT_PRIORITY_WEIGHTS: PriorityWeights = {
  damageSeverity: 30,
  peopleAffected: 30,
  roadInaccessibility: 20,
  facilityProximity: 10,
  resourceGap: 10,
};

export function haversineMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Number((R * c).toFixed(2));
}

export function computeResqPriorityIndex(
  scenario: DisasterScenario,
  weights: PriorityWeights = DEFAULT_PRIORITY_WEIGHTS
): PriorityScoreItem[] {
  const totalWeight =
    weights.damageSeverity +
      weights.peopleAffected +
      weights.roadInaccessibility +
      weights.facilityProximity +
      weights.resourceGap || 100;

  const roadInaccessBase = Math.max(0, Math.min(100, 100 - scenario.kpis.accessibleRoadPct));
  const maxVictims = Math.max(
    1,
    ...scenario.rescueZones.map((z) => z.estimatedVictims),
    40
  );

  const scoreZone = (zone: RescueZone): PriorityScoreItem => {
    // 1. Damage severity near zone (check nearby buildings & regions)
    const nearbyBuildings = scenario.detectedBuildings.filter(
      (b) => Math.hypot(b.x - zone.x, b.y - zone.y) < 28
    );
    const maxBldScore = nearbyBuildings.reduce((best, b) => {
      const val =
        b.status === 'collapsed'
          ? 96
          : b.status === 'severe'
          ? 84
          : b.status === 'moderate'
          ? 62
          : 25;
      return Math.max(best, val);
    }, zone.priority === 'P1' ? 88 : zone.priority === 'P2' ? 68 : 44);

    // 2. People affected factor
    const peopleFactor = Math.min(
      100,
      Math.round((zone.estimatedVictims / maxVictims) * 85 + (zone.priority === 'P1' ? 15 : 5))
    );

    // 3. Road inaccessibility factor
    const nearbyBlockedRoads = scenario.roadSegments.filter((r) =>
      r.points.some((p) => Math.hypot(p.x - zone.x, p.y - zone.y) < 30) &&
      (r.status === 'blocked' || r.status === 'submerged')
    ).length;
    const roadFactor = Math.min(100, Math.round(roadInaccessBase * 0.75 + nearbyBlockedRoads * 18));

    // 4. Facility proximity risk (farther from operational hospital/helipad => higher urgency)
    const minDistFac = scenario.facilities.reduce((minD, f) => {
      const d = Math.hypot(f.x - zone.x, f.y - zone.y);
      return Math.min(minD, d);
    }, 60);
    const facilityFactor = Math.min(100, Math.round(minDistFac * 1.45));

    // 5. Emergency resource availability gap
    const activeUnitsNear = scenario.detectedEntities.filter(
      (e) =>
        e.category === 'emergency_unit' && Math.hypot(e.x - zone.x, e.y - zone.y) < 22
    ).length;
    const resourceFactor = activeUnitsNear > 0 ? 45 : 85;

    const weighted =
      (maxBldScore * weights.damageSeverity +
        peopleFactor * weights.peopleAffected +
        roadFactor * weights.roadInaccessibility +
        facilityFactor * weights.facilityProximity +
        resourceFactor * weights.resourceGap) /
      totalWeight;

    const score = Math.round(weighted);
    const level: PriorityScoreItem['level'] =
      score >= 75 ? 'Critical' : score >= 55 ? 'High' : score >= 35 ? 'Medium' : 'Low';

    const reasons: string[] = [];
    if (zone.estimatedVictims > 0) {
      reasons.push(`possible people affected (${zone.estimatedVictims} civilians)`);
    }
    if (maxBldScore >= 75) {
      reasons.push('severe hazard / structural impact detected');
    } else if (maxBldScore >= 55) {
      reasons.push('moderate structural exposure detected');
    }
    if (roadFactor >= 60) {
      reasons.push('limited road accessibility');
    }
    if (activeUnitsNear === 0) {
      reasons.push('no on-site unit currently positioned inside zone');
    }

    return {
      zoneId: zone.id,
      title: zone.title,
      coordinates: zone.coordinates,
      score,
      level,
      factors: {
        damageSeverity: maxBldScore,
        peopleAffected: peopleFactor,
        roadInaccessibility: roadFactor,
        facilityProximity: facilityFactor,
        resourceGap: resourceFactor,
      },
      explanation: `Priority: ${level} — ${reasons.join(', ')}.`,
      recommendedUnit: zone.recommendedUnit,
    };
  };

  return scenario.rescueZones.map(scoreZone).sort((a, b) => b.score - a.score);
}

function triggerBlobDownload(filename: string, content: BlobPart, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1200);
}

export function buildGeoJsonString(scenario: DisasterScenario): {
  filename: string;
  content: string;
  mimeType: string;
} {
  const geoCollection = buildScenarioGeoJson(scenario, 100);

  const fallbackPixelFeatures =
    !geoCollection.hasValidGeoData
      ? scenario.detectedObjects.map((obj) => ({
          type: 'Feature',
          geometry: null,
          properties: {
            id: obj.id,
            objectClass: obj.objectClass,
            label: obj.label,
            confidence: obj.confidence,
            boundingBoxPct: obj.bbox,
            imageCoordinatesPx: [obj.imageCoords.xPx, obj.imageCoords.yPx],
            georeferenceStatus: 'PIXEL_SPACE_ONLY',
            timestamp: obj.timestamp,
            severity: obj.severity,
            notes: obj.notes,
          },
        }))
      : geoCollection.features;

  const payload = {
    type: 'FeatureCollection',
    metadata: {
      system: 'RESQVERSE AI',
      scenario: scenario.title,
      provenance: scenario.provenance,
      hasGeoreference: geoCollection.hasValidGeoData,
      pointCount: geoCollection.pointCount,
      polygonCount: geoCollection.polygonCount,
      exportedAt: new Date().toISOString(),
    },
    features: fallbackPixelFeatures.filter(
      (f) =>
        f.geometry === null ||
        f.geometry.type !== 'Point' ||
        isValidGpsCoord(f.geometry.coordinates[1], f.geometry.coordinates[0])
    ),
  };

  return {
    filename: `${scenario.sectorCode.toLowerCase()}-detections.geojson`,
    content: JSON.stringify(payload, null, 2),
    mimeType: 'application/geo+json;charset=utf-8',
  };
}

export function downloadGeoJson(scenario: DisasterScenario) {
  const { filename, content, mimeType } = buildGeoJsonString(scenario);
  triggerBlobDownload(filename, content, mimeType);
}

export function buildDetectionsCsvString(scenario: DisasterScenario): {
  filename: string;
  content: string;
  mimeType: string;
} {
  const header = [
    'id',
    'object_class',
    'label',
    'confidence_pct',
    'bbox_ymin_xmin_ymax_xmax',
    'image_x_px',
    'image_y_px',
    'latitude',
    'longitude',
    'timestamp',
    'severity',
  ].join(',');

  const escapeCsv = (val: string | number | null | undefined) => {
    const str = val === null || val === undefined ? '' : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };

  const rows = scenario.detectedObjects.map((obj) =>
    [
      escapeCsv(obj.id),
      escapeCsv(obj.objectClass),
      escapeCsv(obj.label),
      obj.confidence,
      escapeCsv(`[${obj.bbox.map((v) => Math.round(v)).join(' ')}]`),
      obj.imageCoords.xPx,
      obj.imageCoords.yPx,
      obj.geoCoords ? obj.geoCoords.lat : 'UNAVAILABLE_NO_GNSS',
      obj.geoCoords ? obj.geoCoords.lon : 'UNAVAILABLE_NO_GNSS',
      escapeCsv(obj.timestamp ?? 'N/A'),
      escapeCsv(obj.severity),
    ].join(',')
  );

  return {
    filename: `${scenario.sectorCode.toLowerCase()}-detections.csv`,
    content: [header, ...rows].join('\n'),
    mimeType: 'text/csv;charset=utf-8',
  };
}

export function downloadDetectionsCsv(scenario: DisasterScenario) {
  const { filename, content, mimeType } = buildDetectionsCsvString(scenario);
  triggerBlobDownload(filename, content, mimeType);
}

export function buildAssessmentJsonString(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[]
): { filename: string; content: string; mimeType: string } {
  const payload = {
    generatedBy: 'RESQVERSE AI',
    exportedAt: new Date().toISOString(),
    provenance: scenario.provenance,
    missionOverview: {
      title: scenario.title,
      sectorCode: scenario.sectorCode,
      disasterType: scenario.disasterType,
      missionStatus: scenario.missionStatusLabel,
      locationName: scenario.locationName,
      hasGeoreference: scenario.hasGeoreference,
      kpis: scenario.kpis,
    },
    geospatialMetadata: scenario.geospatialMeta,
    detectedObjects: scenario.detectedObjects,
    affectedRegions: scenario.affectedRegions,
    resqPriorityIndex: priorityResults,
    missionTasks: scenario.missionTasks,
  };

  return {
    filename: `${scenario.sectorCode.toLowerCase()}-assessment.json`,
    content: JSON.stringify(payload, null, 2),
    mimeType: 'application/json;charset=utf-8',
  };
}

export function downloadAssessmentJson(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[]
) {
  const { filename, content, mimeType } = buildAssessmentJsonString(scenario, priorityResults);
  triggerBlobDownload(filename, content, mimeType);
}

function buildPdfDocument(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[],
  meanErrorMeters: number | null
): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;
  const left = 42;
  const maxW = 510;

  const ensureSpace = (needed = 40) => {
    if (y + needed > 790) {
      doc.addPage();
      y = 48;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('RESQVERSE AI — Disaster Assessment & Response Report', left, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90);
  doc.text(
    `Sector: ${scenario.sectorCode}  |  Provenance: ${
      scenario.provenance === 'live_gemini_ai' ? 'Live Gemini Vision AI' : 'Demo Dataset'
    }  |  Generated: ${new Date().toISOString().slice(0, 19)} UTC`,
    left,
    y
  );
  doc.setTextColor(20);
  y += 22;

  const addSection = (heading: string, bodyLines: string[]) => {
    ensureSpace(50);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(heading, left, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    bodyLines.forEach((line) => {
      const wrapped = doc.splitTextToSize(line, maxW) as string[];
      ensureSpace(wrapped.length * 12 + 6);
      doc.text(wrapped, left, y);
      y += wrapped.length * 12 + 3;
    });
    y += 8;
  };

  addSection('1. Mission Overview', [
    `Scenario: ${scenario.title} (${scenario.disasterType})`,
    `Location: ${scenario.locationName}`,
    `Executive Summary: ${scenario.executiveSummary}`,
  ]);

  addSection('2. Affected Area & Damage Summary', [
    `Affected Area: ${scenario.kpis.affectedAreaSqKm} km² | Damaged Structures: ${scenario.kpis.damagedStructures} | Detected Vehicles: ${scenario.kpis.detectedVehicles} | Persons at Risk: ${scenario.kpis.detectedPersonsAtRisk} | Accessible Roads: ${scenario.kpis.accessibleRoadPct}%`,
    ...scenario.affectedRegions.map(
      (r) => `- ${r.label} (${r.severity.toUpperCase()}): ${r.depthOrIntensity}, ${r.areaSqKm} km²`
    ),
  ]);

  addSection(
    '3. Object Detection & Geospatial Records',
    scenario.detectedObjects.slice(0, 8).map(
      (o) =>
        `- [${o.objectClass}] ${o.label} | Conf: ${o.confidence}% | BBox: [${o.bbox
          .map((v) => Math.round(v))
          .join(',')}] | Geo: ${
          o.geoCoords ? `${o.geoCoords.lat}, ${o.geoCoords.lon}` : 'No GNSS (Pixel Only)'
        }`
    )
  );

  addSection(
    '4. ResQ Priority Index (Decision-Support Demo Model)',
    priorityResults.map(
      (p) => `- Score ${p.score}/100 [${p.level}] ${p.title} — ${p.explanation}`
    )
  );

  addSection(
    '5. Emergency Response Recommendations',
    scenario.missionTasks.map(
      (t, idx) =>
        `${idx + 1}. [${t.priority}] ${t.title} — Unit: ${t.assignedUnit} | Route: ${t.routeSummary} (ETA ${t.etaMinutes} min)`
    )
  );

  addSection('6. Georeferencing & Location Accuracy Evaluation', [
    `Georeference Status: ${scenario.geospatialMeta.georeferenceNote}`,
    meanErrorMeters !== null
      ? `Measured Mean Positional Error against provided ground-truth checkpoints: ${meanErrorMeters.toFixed(
          2
        )} m (Target <= 10.0 m).`
      : 'Mean Positional Error: Unmeasured (no ground-truth coordinates supplied for verification).',
  ]);

  return doc;
}

export function downloadPdfReport(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[],
  meanErrorMeters: number | null
) {
  const doc = buildPdfDocument(scenario, priorityResults, meanErrorMeters);
  doc.save(`${scenario.sectorCode.toLowerCase()}-disaster-report.pdf`);
}

function renderMapCanvas(scenario: DisasterScenario): HTMLCanvasElement | null {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#050914';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y < canvas.height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  // Affected regions
  scenario.affectedRegions.forEach((reg) => {
    ctx.beginPath();
    reg.polygon.forEach((p, idx) => {
      const px = (p.x / 100) * canvas.width;
      const py = (p.y / 100) * canvas.height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = reg.hazardType === 'fire' ? 'rgba(239,68,68,0.28)' : 'rgba(34,211,238,0.24)';
    ctx.fill();
    ctx.strokeStyle = reg.hazardType === 'fire' ? '#ef4444' : '#22d3ee';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Roads
  scenario.roadSegments.forEach((rd) => {
    ctx.beginPath();
    rd.points.forEach((p, idx) => {
      const px = (p.x / 100) * canvas.width;
      const py = (p.y / 100) * canvas.height;
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.strokeStyle =
      rd.status === 'passable'
        ? '#10b981'
        : rd.status === 'congested'
        ? '#f59e0b'
        : '#ef4444';
    ctx.lineWidth = 5;
    ctx.stroke();
  });

  // Rescue zones
  scenario.rescueZones.forEach((z) => {
    const cx = (z.x / 100) * canvas.width;
    const cy = (z.y / 100) * canvas.height;
    const r = (z.radius / 100) * canvas.width;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = z.priority === 'P1' ? '#f43f5e' : '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(`${z.priority}: ${z.title}`, cx - r, cy - r - 8);
  });

  // Header strip
  ctx.fillStyle = 'rgba(10, 17, 32, 0.9)';
  ctx.fillRect(0, 0, canvas.width, 48);
  ctx.fillStyle = '#22d3ee';
  ctx.font = 'bold 16px sans-serif';
  ctx.fillText(`RESQVERSE AI — Tactical Map Snapshot · ${scenario.title}`, 20, 30);

  return canvas;
}

export function downloadMapVisualizationPng(scenario: DisasterScenario) {
  const canvas = renderMapCanvas(scenario);
  if (!canvas) return;
  canvas.toBlob((blob) => {
    if (!blob) return;
    triggerBlobDownload(
      `${scenario.sectorCode.toLowerCase()}-map-visualization.png`,
      blob,
      'image/png'
    );
  }, 'image/png');
}

export function buildActionPlanString(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[],
  tasks = scenario.missionTasks
): { filename: string; content: string; mimeType: string } {
  const lines = [
    `# RESQVERSE AI — Emergency Action Plan`,
    `**Tagline:** From Disaster Imagery to Life-Saving Intelligence.`,
    `**Scenario:** ${scenario.title} (${scenario.disasterType})`,
    `**Sector Code:** ${scenario.sectorCode}`,
    `**Data Provenance:** ${scenario.provenance === 'live_gemini_ai' ? 'Live Gemini Vision Analysis' : 'Simulated Demo Data'}`,
    `**Generated:** ${new Date().toISOString()}`,
    ``,
    `## Executive Summary`,
    scenario.executiveSummary,
    ``,
    `## Key Impact Telemetry`,
    `- Affected Area: ${scenario.kpis.affectedAreaSqKm} km²`,
    `- Damaged Structures: ${scenario.kpis.damagedStructures}`,
    `- Estimated Persons at Risk: ${scenario.kpis.detectedPersonsAtRisk}`,
    `- Accessible Roads: ${scenario.kpis.accessibleRoadPct}%`,
    ``,
    `## Top Priority Zones (ResQ Priority Index)`,
    ...priorityResults.map(
      (p, i) => `${i + 1}. **${p.title}** — Score ${p.score}/100 (${p.level}) | Recommended: ${p.recommendedUnit}\n   - ${p.explanation}`
    ),
    ``,
    `## Prioritized Dispatch Queue`,
    ...tasks.map(
      (t, i) =>
        `${i + 1}. **[${t.priority}] ${t.title}** (${t.status.toUpperCase()})\n   - Unit: ${t.assignedUnit}\n   - Route: ${t.routeSummary} (ETA ${t.etaMinutes} min · Est. Assisted: ${t.estimatedSaved})\n   - Rationale: ${t.rationale}`
    ),
    ``,
    `> *Decision-support plan generated by RESQVERSE AI. Final tactical dispatch must be verified by Incident Command.*`,
  ];

  return {
    filename: `${scenario.sectorCode.toLowerCase()}-emergency-action-plan.md`,
    content: lines.join('\n'),
    mimeType: 'text/markdown;charset=utf-8',
  };
}

export function downloadActionPlanMarkdown(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[],
  tasks = scenario.missionTasks
) {
  const { filename, content, mimeType } = buildActionPlanString(scenario, priorityResults, tasks);
  triggerBlobDownload(filename, content, mimeType);
}

export interface ScenarioDownloadLinkEntry {
  url: string;
  filename: string;
}

export type DownloadFormatId = 'pdf' | 'geojson' | 'csv' | 'json' | 'png' | 'md';

export function createScenarioDownloadLinks(
  scenario: DisasterScenario,
  priorityResults: PriorityScoreItem[],
  tasks: DisasterScenario['missionTasks'],
  meanErrorMeters: number | null
): {
  links: Record<DownloadFormatId, ScenarioDownloadLinkEntry>;
  revokeAll: () => void;
} {
  const createdUrls: string[] = [];
  const makeUrl = (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    createdUrls.push(url);
    return url;
  };

  const pdfDoc = buildPdfDocument(scenario, priorityResults, meanErrorMeters);
  const pdfBlob = pdfDoc.output('blob');

  const geo = buildGeoJsonString(scenario);
  const csv = buildDetectionsCsvString(scenario);
  const json = buildAssessmentJsonString(scenario, priorityResults);
  const md = buildActionPlanString(scenario, priorityResults, tasks);

  const canvas = renderMapCanvas(scenario);
  let pngUrl = '';
  if (canvas) {
    // Synchronous DataURL fallback for immediate href availability on <a> tag
    pngUrl = canvas.toDataURL('image/png');
  }

  return {
    links: {
      pdf: {
        url: makeUrl(pdfBlob),
        filename: `${scenario.sectorCode.toLowerCase()}-disaster-report.pdf`,
      },
      geojson: {
        url: makeUrl(new Blob([geo.content], { type: geo.mimeType })),
        filename: geo.filename,
      },
      csv: {
        url: makeUrl(new Blob([csv.content], { type: csv.mimeType })),
        filename: csv.filename,
      },
      json: {
        url: makeUrl(new Blob([json.content], { type: json.mimeType })),
        filename: json.filename,
      },
      png: {
        url: pngUrl,
        filename: `${scenario.sectorCode.toLowerCase()}-map-visualization.png`,
      },
      md: {
        url: makeUrl(new Blob([md.content], { type: md.mimeType })),
        filename: md.filename,
      },
    },
    revokeAll: () => {
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
    },
  };
}
