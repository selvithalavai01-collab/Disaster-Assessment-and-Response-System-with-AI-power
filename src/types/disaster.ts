export type TimelineStage = 'before' | 'during' | 'after';

export type TwinViewMode = 'composite' | 'satellite' | 'thermal' | 'vector';

export type BuildingDamageLevel = 'intact' | 'moderate' | 'severe' | 'collapsed';

export type EntityCategory = 'person_stranded' | 'vehicle_trapped' | 'emergency_unit';

export type RoadStatus = 'passable' | 'congested' | 'submerged' | 'blocked';

export type FacilityType = 'hospital' | 'shelter' | 'helipad' | 'staging';

export type RescuePriority = 'P1' | 'P2' | 'P3';

export type MissionStatus = 'pending' | 'dispatched' | 'on_scene' | 'resolved';

export type DataProvenance = 'demo_dataset' | 'live_gemini_ai';

export type PipelineStageId =
  | 'preprocessing'
  | 'object_detection'
  | 'damage_assessment'
  | 'georeferencing'
  | 'geospatial_analysis'
  | 'response_planning';

export type StageStatus = 'idle' | 'running' | 'completed' | 'error';

export interface PipelineStageState {
  id: PipelineStageId;
  label: string;
  status: StageStatus;
  detail: string;
}

export interface GeospatialMetadata {
  hasRealGnss: boolean;
  lat: number | null;
  lon: number | null;
  altitudeMeters: number | null;
  headingDeg: number | null;
  cameraModel: string | null;
  focalLengthMm: number | null;
  capturedTimestamp: string | null;
  georeferenceNote: string;
}

export interface DetectedObjectBox {
  id: string;
  objectClass: 'person' | 'building' | 'vehicle' | 'bridge_damage' | 'hazard_front' | 'emergency_unit';
  label: string;
  confidence: number;
  /** Normalized [ymin, xmin, ymax, xmax] in 0..100 image space */
  bbox: [number, number, number, number];
  imageCoords: {
    xPct: number;
    yPct: number;
    xPx: number;
    yPx: number;
  };
  geoCoords: { lat: number; lon: number } | null;
  timestamp: string | null;
  severity: 'critical' | 'high' | 'moderate' | 'low';
  notes: string;
}

export interface AffectedRegion {
  id: string;
  label: string;
  hazardType: 'flood' | 'landslide' | 'fire' | 'structural';
  severity: 'critical' | 'high' | 'moderate';
  depthOrIntensity: string;
  areaSqKm: number;
  /** Normalized 0-100 polygon points for image-space Twin */
  polygon: Array<{ x: number; y: number }>;
  rationale: string;
}

export interface DetectedBuilding {
  id: string;
  label: string;
  x: number;
  y: number;
  status: BuildingDamageLevel;
  structureType: string;
  confidence: number;
  occupantEstimate: number;
  notes: string;
}

export interface DetectedEntity {
  id: string;
  label: string;
  x: number;
  y: number;
  category: EntityCategory;
  count: number;
  urgency: 'critical' | 'high' | 'moderate';
  coordinates: string;
  notes: string;
}

export interface RoadSegment {
  id: string;
  name: string;
  status: RoadStatus;
  points: Array<{ x: number; y: number }>;
  notes: string;
}

export interface EmergencyFacility {
  id: string;
  name: string;
  type: FacilityType;
  x: number;
  y: number;
  status: 'operational' | 'limited' | 'at_capacity';
  capacity: string;
  notes: string;
}

export interface RescueZone {
  id: string;
  title: string;
  priority: RescuePriority;
  x: number;
  y: number;
  radius: number;
  estimatedVictims: number;
  recommendedUnit: string;
  coordinates: string;
  rationale: string;
  confidence: number;
}

export interface AgentLogEntry {
  agentNumber: 1 | 2 | 3 | 4 | 5;
  agentId: 'vision' | 'geospatial' | 'damage' | 'infrastructure' | 'planning';
  agentName: string;
  role: string;
  status: 'idle' | 'processing' | 'verified';
  durationMs: number;
  confidence: number;
  taskDescription: string;
  inputSummary: string;
  outputSummary: string;
  finding: string;
  evidence: string;
}

export interface MissionTask {
  id: string;
  zoneId?: string;
  title: string;
  priority: RescuePriority;
  assignedUnit: string;
  unitType: 'swiftwater' | 'usar' | 'airlift' | 'uav' | 'engineering';
  routeSummary: string;
  etaMinutes: number;
  estimatedSaved: number;
  status: MissionStatus;
  rationale: string;
}

export interface TimelineMetricsPoint {
  timeLabel: string;
  progress: number;
  affectedAreaPct: number;
  roadAccessPct: number;
  evacuatedPct: number;
  summary: string;
}

export interface DisasterScenario {
  id: string;
  title: string;
  sectorCode: string;
  disasterType: string;
  missionStatusLabel: string;
  provenance: DataProvenance;
  sourcePlatform: string;
  locationName: string;
  /** True only when real GNSS/georeferenced coordinates exist */
  hasGeoreference: boolean;
  centerCoords: { lat: number; lon: number } | null;
  /** Bounding span in degrees used for mapping normalized 0-100 points to real Leaflet lat/lon when georeferenced */
  geoSpan: { latDelta: number; lonDelta: number } | null;
  boundingBoxLabel: string;
  capturedAt: string;
  beforeImageUrl: string;
  duringImageUrl: string;
  imageDimensions: { width: number; height: number };
  geospatialMeta: GeospatialMetadata;
  isCustomUpload?: boolean;
  executiveSummary: string;
  kpis: {
    affectedAreaSqKm: number;
    damagedStructures: number;
    detectedVehicles: number;
    detectedPersonsAtRisk: number;
    criticalZones: number;
    accessibleRoadPct: number;
    analysisProgressPct: number;
  };
  detectedObjects: DetectedObjectBox[];
  affectedRegions: AffectedRegion[];
  detectedBuildings: DetectedBuilding[];
  detectedEntities: DetectedEntity[];
  roadSegments: RoadSegment[];
  facilities: EmergencyFacility[];
  rescueZones: RescueZone[];
  agentLogs: AgentLogEntry[];
  missionTasks: MissionTask[];
  timelineCurve: TimelineMetricsPoint[];
}

export interface DigitalTwinLayerState {
  floodZones: boolean;
  buildings: boolean;
  entities: boolean;
  roads: boolean;
  facilities: boolean;
  rescueZones: boolean;
  geoGrid: boolean;
  scanSweep: boolean;
}

export type SelectedTwinObject =
  | { kind: 'region'; item: AffectedRegion }
  | { kind: 'building'; item: DetectedBuilding }
  | { kind: 'entity'; item: DetectedEntity }
  | { kind: 'road'; item: RoadSegment }
  | { kind: 'facility'; item: EmergencyFacility }
  | { kind: 'rescueZone'; item: RescueZone }
  | null;
