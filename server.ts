import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '30mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateContentResilient(
  ai: GoogleGenAI,
  params: Parameters<GoogleGenAI['models']['generateContent']>[0]
) {
  try {
    return await ai.models.generateContent(params);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const status = (err as { status?: number; code?: number })?.status ?? (err as { code?: number })?.code;
    if (status === 503 || status === 429 || msg.includes('503') || msg.includes('UNAVAILABLE')) {
      return await ai.models.generateContent({
        ...params,
        model: 'gemini-3.8-flash',
      });
    }
    throw err;
  }
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid image data format. Expected base64 data URL.');
  }
  return { mimeType: match[1], data: match[2] };
}

const digitalTwinResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING, description: 'Concise incident operational title.' },
    disasterType: {
      type: Type.STRING,
      description: 'Primary hazard classification (e.g., Urban Flash Flood, Landslide, Wildfire, Structural Collapse).',
    },
    locationName: {
      type: Type.STRING,
      description: 'Visible terrain/environment description (or operator hint). Do NOT invent a specific city name unless provided.',
    },
    executiveSummary: {
      type: Type.STRING,
      description: '2-3 sentence explainable situational summary of the disaster imagery.',
    },
    affectedAreaSqKm: { type: Type.NUMBER },
    damagedStructuresCount: { type: Type.INTEGER },
    detectedVehiclesCount: { type: Type.INTEGER },
    detectedPersonsAtRisk: { type: Type.INTEGER },
    criticalZonesCount: { type: Type.INTEGER },
    accessibleRoadPct: { type: Type.INTEGER },
    detectedObjects: {
      type: Type.ARRAY,
      description: 'Bounding-box detections visible directly in the uploaded imagery.',
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          objectClass: {
            type: Type.STRING,
            description: 'person | building | vehicle | bridge_damage | hazard_front | emergency_unit',
          },
          label: { type: Type.STRING },
          confidence: { type: Type.NUMBER, description: '0-100 confidence percentage' },
          ymin: { type: Type.NUMBER, description: 'Top edge 0-100 percent' },
          xmin: { type: Type.NUMBER, description: 'Left edge 0-100 percent' },
          ymax: { type: Type.NUMBER, description: 'Bottom edge 0-100 percent' },
          xmax: { type: Type.NUMBER, description: 'Right edge 0-100 percent' },
          severity: { type: Type.STRING, description: 'critical | high | moderate | low' },
          notes: { type: Type.STRING },
        },
        required: ['id', 'objectClass', 'label', 'confidence', 'ymin', 'xmin', 'ymax', 'xmax', 'severity', 'notes'],
      },
    },
    affectedRegions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          hazardType: { type: Type.STRING, description: 'flood | landslide | fire | structural' },
          severity: { type: Type.STRING, description: 'critical | high | moderate' },
          depthOrIntensity: { type: Type.STRING },
          areaSqKm: { type: Type.NUMBER },
          polygon: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
              },
              required: ['x', 'y'],
            },
          },
          rationale: { type: Type.STRING },
        },
        required: ['id', 'label', 'hazardType', 'severity', 'depthOrIntensity', 'areaSqKm', 'polygon', 'rationale'],
      },
    },
    detectedBuildings: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          status: { type: Type.STRING, description: 'intact | moderate | severe | collapsed' },
          structureType: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
          occupantEstimate: { type: Type.INTEGER },
          notes: { type: Type.STRING },
        },
        required: ['id', 'label', 'x', 'y', 'status', 'structureType', 'confidence', 'occupantEstimate', 'notes'],
      },
    },
    detectedEntities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          label: { type: Type.STRING },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          category: { type: Type.STRING, description: 'person_stranded | vehicle_trapped | emergency_unit' },
          count: { type: Type.INTEGER },
          urgency: { type: Type.STRING, description: 'critical | high | moderate' },
          notes: { type: Type.STRING },
        },
        required: ['id', 'label', 'x', 'y', 'category', 'count', 'urgency', 'notes'],
      },
    },
    roadSegments: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          status: { type: Type.STRING, description: 'passable | congested | submerged | blocked' },
          points: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                x: { type: Type.NUMBER },
                y: { type: Type.NUMBER },
              },
              required: ['x', 'y'],
            },
          },
          notes: { type: Type.STRING },
        },
        required: ['id', 'name', 'status', 'points', 'notes'],
      },
    },
    facilities: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          type: { type: Type.STRING, description: 'hospital | shelter | helipad | staging' },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          status: { type: Type.STRING, description: 'operational | limited | at_capacity' },
          capacity: { type: Type.STRING },
          notes: { type: Type.STRING },
        },
        required: ['id', 'name', 'type', 'x', 'y', 'status', 'capacity', 'notes'],
      },
    },
    rescueZones: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          title: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'P1 | P2 | P3' },
          x: { type: Type.NUMBER },
          y: { type: Type.NUMBER },
          radius: { type: Type.NUMBER },
          estimatedVictims: { type: Type.INTEGER },
          recommendedUnit: { type: Type.STRING },
          rationale: { type: Type.STRING },
          confidence: { type: Type.NUMBER },
        },
        required: ['id', 'title', 'priority', 'x', 'y', 'radius', 'estimatedVictims', 'recommendedUnit', 'rationale', 'confidence'],
      },
    },
    agentLogs: {
      type: Type.ARRAY,
      description: 'Exactly 5 specialized agents in sequence: vision, geospatial, damage, infrastructure, planning.',
      items: {
        type: Type.OBJECT,
        properties: {
          agentNumber: { type: Type.INTEGER },
          agentId: {
            type: Type.STRING,
            description: 'vision | geospatial | damage | infrastructure | planning',
          },
          agentName: { type: Type.STRING },
          role: { type: Type.STRING },
          durationMs: { type: Type.INTEGER },
          confidence: { type: Type.NUMBER },
          taskDescription: { type: Type.STRING },
          inputSummary: { type: Type.STRING },
          outputSummary: { type: Type.STRING },
          finding: { type: Type.STRING },
          evidence: { type: Type.STRING },
        },
        required: [
          'agentNumber',
          'agentId',
          'agentName',
          'role',
          'durationMs',
          'confidence',
          'taskDescription',
          'inputSummary',
          'outputSummary',
          'finding',
          'evidence',
        ],
      },
    },
    missionTasks: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          zoneId: { type: Type.STRING },
          title: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'P1 | P2 | P3' },
          assignedUnit: { type: Type.STRING },
          unitType: { type: Type.STRING, description: 'swiftwater | usar | airlift | uav | engineering' },
          routeSummary: { type: Type.STRING },
          etaMinutes: { type: Type.INTEGER },
          estimatedSaved: { type: Type.INTEGER },
          rationale: { type: Type.STRING },
        },
        required: [
          'id',
          'title',
          'priority',
          'assignedUnit',
          'unitType',
          'routeSummary',
          'etaMinutes',
          'estimatedSaved',
          'rationale',
        ],
      },
    },
  },
  required: [
    'title',
    'disasterType',
    'locationName',
    'executiveSummary',
    'affectedAreaSqKm',
    'damagedStructuresCount',
    'detectedVehiclesCount',
    'detectedPersonsAtRisk',
    'criticalZonesCount',
    'accessibleRoadPct',
    'detectedObjects',
    'affectedRegions',
    'detectedBuildings',
    'detectedEntities',
    'roadSegments',
    'facilities',
    'rescueZones',
    'agentLogs',
    'missionTasks',
  ],
};

app.post('/api/analyze-disaster', async (req, res) => {
  try {
    const { imageDataUrl, beforeImageDataUrl, sourceType, locationHint, geospatialMeta } = req.body as {
      imageDataUrl?: string;
      beforeImageDataUrl?: string;
      sourceType?: string;
      locationHint?: string;
      geospatialMeta?: {
        hasRealGnss?: boolean;
        lat?: number | null;
        lon?: number | null;
        altitudeMeters?: number | null;
        cameraModel?: string | null;
        focalLengthMm?: number | null;
        capturedTimestamp?: string | null;
      };
    };

    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'An image or video frame payload is required for assessment.' });
      return;
    }

    const { mimeType, data } = parseDataUrl(imageDataUrl);
    const parts: Array<{ inlineData: { mimeType: string; data: string } } | { text: string }> = [];

    if (beforeImageDataUrl && typeof beforeImageDataUrl === 'string') {
      const parsedBefore = parseDataUrl(beforeImageDataUrl);
      parts.push({ inlineData: parsedBefore });
      parts.push({ inlineData: { mimeType, data } });
    } else {
      parts.push({ inlineData: { mimeType, data } });
    }

    const gnssSummary = geospatialMeta?.hasRealGnss
      ? `REAL EMBEDDED GNSS/EXIF METADATA DETECTED: Lat ${geospatialMeta.lat}, Lon ${geospatialMeta.lon}, Altitude ${geospatialMeta.altitudeMeters ?? 'N/A'}m, Camera ${geospatialMeta.cameraModel ?? 'Unknown'}, Focal Length ${geospatialMeta.focalLengthMm ?? 'N/A'}mm, Timestamp ${geospatialMeta.capturedTimestamp ?? 'N/A'}.`
      : `NO EMBEDDED GNSS/EXIF GPS METADATA FOUND IN THIS IMAGE. Do NOT invent fake GPS lat/lon coordinates! Report all locations strictly in image pixel/percentage space and state explicitly in Agent 2 that GNSS metadata is absent.`;

    const pairNote = beforeImageDataUrl
      ? 'Two images are attached: Image 1 is the BEFORE-DISASTER baseline and Image 2 is the AFTER/DURING-DISASTER imagery. Perform change detection comparing Image 1 vs Image 2!'
      : 'Analyze this single disaster reconnaissance frame carefully.';

    const promptText = `You are the RESQVERSE AI 5-Agent Collaborative Disaster Assessment System:
Agent 1: Vision Intelligence Agent (detects people, buildings, vehicles, bridge damage, hazard fronts with bounding boxes)
Agent 2: Geospatial Intelligence Agent (evaluates drone GNSS, camera metadata, orientation & intrinsics)
Agent 3: Damage Assessment Agent (analyzes affected buildings, flooded/burned/landslide areas & severity)
Agent 4: Infrastructure & Accessibility Agent (evaluates road networks, passability, hospitals, shelters, staging areas)
Agent 5: Emergency Response Planning Agent (synthesizes Agents 1-4 into prioritized P1/P2/P3 rescue zones & response plan)

Source Type: ${sourceType || 'Satellite / UAV Imagery'}
${pairNote}
${locationHint ? `Operator Context Hint: "${locationHint}".` : ''}
${gnssSummary}

COORDINATE & BOUNDING BOX RULES:
- Every detectedObjects entry MUST include accurate normalized bounding box coordinates ymin, xmin, ymax, xmax in [0, 100] matching actual visual elements in the disaster image (include 5-9 objects across people, buildings, vehicles, or hazards).
- All x, y coordinates for buildings, entities, roads, facilities, and rescueZones MUST be in [5, 95] matching the visual scene.
- Provide exactly 5 agentLogs entries in sequential order (agentNumber 1..5, agentId: vision, geospatial, damage, infrastructure, planning), showing how each agent's output feeds the next agent's inputSummary and culminates in Agent 5's shared response plan.
- Be strictly truthful to what is visible in the uploaded imagery.`;

    parts.push({ text: promptText });

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: 'gemini-4-hydrogen',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: digitalTwinResponseSchema,
      },
    });

    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI assessment returned an empty payload. Please retry with a clearer frame.' });
      return;
    }

    const parsed = JSON.parse(rawText);
    res.json({ analysis: parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error during AI disaster analysis.';
    console.error('[RESQVERSE /api/analyze-disaster]', err);
    res.status(500).json({ error: message });
  }
});

app.post('/api/mission-brief', async (req, res) => {
  try {
    const { scenarioSummary, query, missionTasks } = req.body as {
      scenarioSummary?: string;
      query?: string;
      missionTasks?: Array<{ title: string; priority: string; status: string; routeSummary: string }>;
    };

    if (!query || typeof query !== 'string') {
      res.status(400).json({ error: 'A commander query is required.' });
      return;
    }

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: 'gemini-4-hydrogen',
      contents: `Incident Context:\n${scenarioSummary ?? 'Active disaster digital twin'}\n\nCurrent Mission Queue:\n${JSON.stringify(missionTasks ?? [], null, 2)}\n\nIncident Commander Question:\n${query}`,
      config: {
        systemInstruction:
          'You are Agent 5 (Emergency Response Planning Agent) of RESQVERSE AI. Provide concise, operational, explainable emergency response guidance grounded in the provided digital twin telemetry and road accessibility data. Keep answers under 140 words with clear numbered action steps.',
      },
    });

    res.json({ reply: (response.text ?? 'Unable to generate mission brief.').trim() });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate tactical mission brief.';
    console.error('[RESQVERSE /api/mission-brief]', err);
    res.status(500).json({ error: message });
  }
});

app.get('/api/capabilities', (_req, res) => {
  const hasGeminiKey = Boolean(process.env.GEMINI_API_KEY);
  const pythonWorkerUrl = process.env.PYTHON_AI_SERVICE_URL || null;

  res.json({
    system: 'RESQVERSE AI',
    tagline: 'From Disaster Imagery to Life-Saving Intelligence.',
    runtime: 'Node.js Express + Vite TypeScript',
    aiInference: {
      geminiVisionConfigured: hasGeminiKey,
      model: 'gemini-4-hydrogen',
      pythonYoloOpencvWorkerConfigured: Boolean(pythonWorkerUrl),
      pythonBlueprintPath: 'backend/main.py',
    },
    integrationEndpoints: [
      { id: 'upload', method: 'POST', path: '/api/upload', description: 'Image & telemetry ingestion' },
      { id: 'detect', method: 'POST', path: '/api/detect-objects', description: 'Object detection (YOLO / Gemini Vision)' },
      { id: 'georeference', method: 'POST', path: '/api/georeference', description: 'GNSS + camera intrinsics projection' },
      { id: 'damage', method: 'POST', path: '/api/damage-assessment', description: 'Damage & ResQ Priority scoring' },
      { id: 'agents', method: 'POST', path: '/api/agent-orchestrate', description: '5-Agent collaborative reasoning' },
      { id: 'report', method: 'POST', path: '/api/report-generate', description: 'Structured assessment dossier synthesis' },
    ],
    limitations: [
      'Preloaded demo scenarios use clearly marked simulated datasets rather than live orbital feeds.',
      'Images without embedded EXIF GNSS coordinates remain in normalized pixel space; GPS coordinates are never fabricated.',
      'Optional Python FastAPI + YOLOv8 + OpenCV worker in backend/main.py requires separate Python runtime deployment.',
    ],
  });
});

app.post('/api/upload', (req, res) => {
  try {
    const { fileName, imageDataUrl, sourceType, geospatialMeta } = req.body as {
      fileName?: string;
      imageDataUrl?: string;
      sourceType?: string;
      geospatialMeta?: { hasRealGnss?: boolean; lat?: number | null; lon?: number | null };
    };

    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'imageDataUrl payload is required.' });
      return;
    }

    const { mimeType, data } = parseDataUrl(imageDataUrl);
    const approxBytes = Math.round((data.length * 3) / 4);

    res.json({
      uploadId: `upload-${Date.now()}`,
      fileName: fileName || 'disaster-frame.jpg',
      mimeType,
      approxBytes,
      sourceType: sourceType || 'UAV / Satellite Imagery',
      hasRealGnss: Boolean(geospatialMeta?.hasRealGnss && geospatialMeta.lat != null && geospatialMeta.lon != null),
      receivedAt: new Date().toISOString(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Upload validation failed.';
    res.status(400).json({ error: message });
  }
});

app.post('/api/detect-objects', async (req, res) => {
  try {
    const { imageDataUrl, sourceType } = req.body as {
      imageDataUrl?: string;
      sourceType?: string;
    };

    if (!imageDataUrl || typeof imageDataUrl !== 'string') {
      res.status(400).json({ error: 'imageDataUrl is required for object detection.' });
      return;
    }

    const pythonWorkerUrl = process.env.PYTHON_AI_SERVICE_URL;
    if (pythonWorkerUrl) {
      const upstream = await fetch(`${pythonWorkerUrl.replace(/\/$/, '')}/detect-objects`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, sourceType }),
      });
      if (upstream.ok) {
        const data = await upstream.json();
        res.json({ engine: 'python_yolo_opencv', ...data });
        return;
      }
    }

    const { mimeType, data } = parseDataUrl(imageDataUrl);
    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          { inlineData: { mimeType, data } },
          {
            text: `Detect disaster-relevant objects (person, building, vehicle, bridge_damage, hazard_front, emergency_unit) in this ${
              sourceType || 'disaster'
            } image. Return normalized [ymin, xmin, ymax, xmax] bounds in 0..100.`,
          },
        ],
      },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            detectedObjects: digitalTwinResponseSchema.properties.detectedObjects,
          },
          required: ['detectedObjects'],
        },
      },
    });

    const parsed = JSON.parse((response.text ?? '{"detectedObjects":[]}').trim());
    res.json({ engine: 'gemini_vision', ...parsed });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Object detection failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/georeference', (req, res) => {
  const { points, gnssMeta, imageWidth = 1280, imageHeight = 720 } = req.body as {
    points?: Array<{ id: string; xPct: number; yPct: number }>;
    gnssMeta?: {
      hasRealGnss?: boolean;
      lat?: number | null;
      lon?: number | null;
      altitudeMeters?: number | null;
      focalLengthMm?: number | null;
      headingDeg?: number | null;
    };
    imageWidth?: number;
    imageHeight?: number;
  };

  if (!Array.isArray(points)) {
    res.status(400).json({ error: 'points array is required.' });
    return;
  }

  const hasValidGnss = Boolean(
    gnssMeta?.hasRealGnss && typeof gnssMeta.lat === 'number' && typeof gnssMeta.lon === 'number'
  );

  if (!hasValidGnss) {
    res.json({
      georeferenced: false,
      mode: 'PIXEL_SPACE_ONLY',
      note: 'No valid GNSS/EXIF coordinates provided. Geographic coordinates are omitted to prevent fabricated GPS claims.',
      records: points.map((p) => ({
        id: p.id,
        imagePx: {
          x: Math.round((p.xPct / 100) * imageWidth),
          y: Math.round((p.yPct / 100) * imageHeight),
        },
        geoCoords: null,
      })),
    });
    return;
  }

  const alt = gnssMeta?.altitudeMeters ?? 350;
  const focal = gnssMeta?.focalLengthMm ?? 35;
  const gsdMeters = Math.max(0.05, Number(((alt / focal) * 0.015).toFixed(3)));
  const spanLat = (imageHeight * gsdMeters) / 111320;
  const cosLat = Math.max(0.1, Math.cos(((gnssMeta!.lat as number) * Math.PI) / 180));
  const spanLon = (imageWidth * gsdMeters) / (111320 * cosLat);

  res.json({
    georeferenced: true,
    mode: 'GNSS_CAMERA_PROJECTION',
    estimatedGsdMeters: gsdMeters,
    records: points.map((p) => ({
      id: p.id,
      imagePx: {
        x: Math.round((p.xPct / 100) * imageWidth),
        y: Math.round((p.yPct / 100) * imageHeight),
      },
      geoCoords: {
        lat: Number(((gnssMeta!.lat as number) + ((50 - p.yPct) / 100) * spanLat).toFixed(6)),
        lon: Number(((gnssMeta!.lon as number) + ((p.xPct - 50) / 100) * spanLon).toFixed(6)),
      },
    })),
  });
});

app.post('/api/damage-assessment', (req, res) => {
  const { zones = [], accessibleRoadPct = 50 } = req.body as {
    zones?: Array<{
      id: string;
      title: string;
      estimatedVictims?: number;
      severityScore?: number;
      blockedNearby?: number;
    }>;
    accessibleRoadPct?: number;
  };

  const assessed = zones.map((z) => {
    const dmg = Math.min(100, z.severityScore ?? 75);
    const people = Math.min(100, (z.estimatedVictims ?? 10) * 2);
    const roadGap = Math.min(100, Math.round((100 - accessibleRoadPct) * 0.8 + (z.blockedNearby ?? 1) * 15));
    const score = Math.round(dmg * 0.35 + people * 0.35 + roadGap * 0.3);
    const level = score >= 75 ? 'Critical' : score >= 55 ? 'High' : score >= 35 ? 'Medium' : 'Low';
    return { id: z.id, title: z.title, score, level };
  });

  res.json({
    model: 'ResQ Priority Index Demo Scoring Engine',
    disclaimer: 'Decision-support prioritization score only; not an official government hazard index.',
    assessedZones: assessed.sort((a, b) => b.score - a.score),
  });
});

app.post('/api/agent-orchestrate', async (req, res) => {
  try {
    const { scenarioTitle, disasterType, summary, detectedCount = 0 } = req.body as {
      scenarioTitle?: string;
      disasterType?: string;
      summary?: string;
      detectedCount?: number;
    };

    const ai = getGeminiClient();
    const response = await generateContentResilient(ai, {
      model: 'gemini-4-hydrogen',
      contents: `Scenario: ${scenarioTitle || 'Active Disaster'}\nType: ${disasterType || 'Unknown'}\nDetections: ${detectedCount}\nContext: ${summary || 'Assessment requested'}\nGenerate concise 1-sentence outputs for the 5 RESQVERSE agents (Vision, Geospatial, Damage, Infrastructure, Planning).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            agents: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  agentNumber: { type: Type.INTEGER },
                  agentName: { type: Type.STRING },
                  finding: { type: Type.STRING },
                },
                required: ['agentNumber', 'agentName', 'finding'],
              },
            },
          },
          required: ['agents'],
        },
      },
    });

    res.json(JSON.parse((response.text ?? '{"agents":[]}').trim()));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Agent orchestration failed.';
    res.status(500).json({ error: message });
  }
});

app.post('/api/report-generate', (req, res) => {
  const { scenarioTitle, disasterType, kpis, tasks = [] } = req.body as {
    scenarioTitle?: string;
    disasterType?: string;
    kpis?: Record<string, number>;
    tasks?: Array<{ priority: string; title: string; assignedUnit: string; etaMinutes: number }>;
  };

  res.json({
    reportId: `RESQ-${Date.now()}`,
    generatedAt: new Date().toISOString(),
    title: `RESQVERSE AI Assessment Dossier — ${scenarioTitle || 'Disaster Sector'}`,
    disasterType: disasterType || 'Multi-Hazard Assessment',
    kpis: kpis || {},
    recommendedActionsCount: tasks.length,
    tasks,
  });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RESQVERSE AI server listening on http://localhost:${PORT}`);
  });
}

startServer();
