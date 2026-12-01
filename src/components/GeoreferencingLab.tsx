import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Download,
  Target,
} from 'lucide-react';
import type { DisasterScenario } from '../types/disaster';
import {
  downloadDetectionsCsv,
  downloadAssessmentJson,
  downloadGeoJson,
  haversineMeters,
} from '../utils/exports';

interface GeoreferencingLabProps {
  scenario: DisasterScenario;
  onMeanErrorChange?: (meanErrorMeters: number | null) => void;
}

interface GroundTruthRow {
  objectId: string;
  label: string;
  estimatedLat: number | null;
  estimatedLon: number | null;
  gtLatInput: string;
  gtLonInput: string;
  sourceNote: 'none' | 'demo_calibration' | 'user_entered';
}

export const GeoreferencingLab: React.FC<GeoreferencingLabProps> = ({
  scenario,
  onMeanErrorChange,
}) => {
  const [rows, setRows] = useState<GroundTruthRow[]>([]);

  // Initialize accuracy checkpoints whenever active scenario changes
  useEffect(() => {
    const initialRows: GroundTruthRow[] = scenario.detectedObjects.slice(0, 4).map((obj, idx) => {
      // For demo scenarios with real geoCoords, provide optional sample calibration offset;
      // for un-georeferenced uploads, leave ground-truth blank so we never fabricate accuracy.
      const hasGeo = obj.geoCoords !== null;
      const sampleOffsetLat = idx % 2 === 0 ? 0.000042 : -0.000035;
      const sampleOffsetLon = idx % 2 === 0 ? -0.000038 : 0.000048;

      const shouldPrepopulateDemo = hasGeo && scenario.provenance === 'demo_dataset';

      return {
        objectId: obj.id,
        label: obj.label,
        estimatedLat: obj.geoCoords?.lat ?? null,
        estimatedLon: obj.geoCoords?.lon ?? null,
        gtLatInput:
          shouldPrepopulateDemo && obj.geoCoords
            ? (obj.geoCoords.lat + sampleOffsetLat).toFixed(6)
            : '',
        gtLonInput:
          shouldPrepopulateDemo && obj.geoCoords
            ? (obj.geoCoords.lon + sampleOffsetLon).toFixed(6)
            : '',
        sourceNote: shouldPrepopulateDemo ? 'demo_calibration' : 'none',
      };
    });
    setRows(initialRows);
  }, [scenario]);

  const measuredErrors = rows
    .map((r) => {
      if (r.estimatedLat === null || r.estimatedLon === null) return null;
      const gtLat = parseFloat(r.gtLatInput);
      const gtLon = parseFloat(r.gtLonInput);
      if (!Number.isFinite(gtLat) || !Number.isFinite(gtLon)) return null;
      return {
        objectId: r.objectId,
        errorMeters: haversineMeters(r.estimatedLat, r.estimatedLon, gtLat, gtLon),
        sourceNote: r.sourceNote,
      };
    })
    .filter((v): v is NonNullable<typeof v> => v !== null);

  const meanErrorMeters =
    measuredErrors.length > 0
      ? Number(
          (
            measuredErrors.reduce((sum, e) => sum + e.errorMeters, 0) /
            measuredErrors.length
          ).toFixed(2)
        )
      : null;

  useEffect(() => {
    onMeanErrorChange?.(meanErrorMeters);
  }, [meanErrorMeters, onMeanErrorChange]);

  const updateRowCoord = (
    objectId: string,
    field: 'gtLatInput' | 'gtLonInput',
    value: string
  ) => {
    setRows((prev) =>
      prev.map((r) =>
        r.objectId === objectId ? { ...r, [field]: value, sourceNote: 'user_entered' } : r
      )
    );
  };

  const geo = scenario.geospatialMeta;

  return (
    <section
      id="georeferencing-lab"
      className="scroll-mt-20 border-t border-sky-400/25 bg-gradient-to-b from-[#112657] to-[#15295E] py-16 lg:py-20"
    >
      <div className="mx-auto max-w-[1440px] px-6 lg:px-10 space-y-8">
        {/* Header & Export Buttons */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Compass className="w-4 h-4 shrink-0" />
              <span>Georeferencing &amp; Location Accuracy Module</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Camera Intrinsics, GNSS Telemetry &amp; Positional Error
            </h2>
            <p className="text-sm text-slate-400">
              Inspect UAV GNSS coordinates, camera orientation, focal intrinsics, and export
              georeferenced detections. Evaluate real Haversine positional error against the ≤10m
              target whenever ground-truth coordinates are supplied.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => downloadGeoJson(scenario)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-400/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-xs font-semibold text-cyan-200 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export GeoJSON</span>
            </button>
            <button
              type="button"
              onClick={() => downloadDetectionsCsv(scenario)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={() => downloadAssessmentJson(scenario, [])}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-400/50 text-xs font-semibold text-slate-100 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-300" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        {/* Sensor & Camera Metadata Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#182E66] p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-semibold text-white">
                UAV GNSS &amp; Camera Intrinsics
              </h3>
              <span
                className={`text-xs font-mono ${
                  geo.hasRealGnss ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {geo.hasRealGnss ? 'GNSS Valid' : 'Approximate / Unavailable'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Latitude</span>
                <span className="font-mono text-white font-semibold tabular-nums">
                  {geo.lat !== null ? `${geo.lat.toFixed(6)}°` : 'Unavailable'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Longitude</span>
                <span className="font-mono text-white font-semibold tabular-nums">
                  {geo.lon !== null ? `${geo.lon.toFixed(6)}°` : 'Unavailable'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Altitude (AGL)</span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {geo.altitudeMeters !== null ? `${geo.altitudeMeters} m` : 'Unavailable'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Camera Orientation</span>
                <span className="font-mono text-cyan-300 tabular-nums">
                  {geo.headingDeg !== null ? `Heading ${geo.headingDeg}°` : 'Unavailable'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Camera Sensor</span>
                <span className="font-mono text-slate-200 truncate block">
                  {geo.cameraModel ?? 'Standard Optical'}
                </span>
              </div>
              <div className="rounded-lg border border-slate-800 bg-indigo-950/65 p-3">
                <span className="text-slate-400 block">Focal Length / Resolution</span>
                <span className="font-mono text-slate-200 tabular-nums">
                  {geo.focalLengthMm ? `${geo.focalLengthMm}mm · ` : ''}
                  {scenario.imageDimensions.width}×{scenario.imageDimensions.height}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed border-t border-slate-800 pt-3">
              {geo.georeferenceNote}
            </p>
          </div>

          {/* Location Accuracy Evaluation Section */}
          <div className="lg:col-span-7 rounded-xl border border-cyan-500/20 bg-[#182E66] p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-2">
                  <Target className="w-4 h-4 text-cyan-300" />
                  <span>Location Accuracy Evaluation (Target ≤ 10.0 m)</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Computes real Haversine distance between predicted coordinates and ground-truth
                  survey points.
                </p>
              </div>

              <div className="text-left sm:text-right shrink-0">
                <p className="text-[11px] font-mono text-slate-400">Mean Positional Error</p>
                {meanErrorMeters !== null ? (
                  <p
                    className={`font-mono text-lg font-bold tabular-nums inline-flex items-center gap-1.5 ${
                      meanErrorMeters <= 10 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {meanErrorMeters <= 10 && <CheckCircle2 className="w-4 h-4" />}
                    <span>{meanErrorMeters.toFixed(2)} m</span>
                  </p>
                ) : (
                  <p className="font-mono text-xs text-amber-300">
                    Unmeasured (Ground Truth Needed)
                  </p>
                )}
              </div>
            </div>

            {!scenario.hasGeoreference ? (
              <div className="rounded-lg border border-amber-500/35 bg-amber-950/25 p-4 text-xs text-amber-200 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  Positional accuracy cannot be evaluated because the active image does not contain
                  embedded GNSS metadata. Upload a georeferenced UAV photo with EXIF GPS or switch
                  to a calibrated demo sector.
                </span>
              </div>
            ) : (
              <div className="overflow-x-auto resq-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400">
                      <th className="py-2 pr-3">Detection</th>
                      <th className="py-2 px-2">Estimated Lat / Lon</th>
                      <th className="py-2 px-2">Ground-Truth Lat</th>
                      <th className="py-2 px-2">Ground-Truth Lon</th>
                      <th className="py-2 pl-2 text-right">Error (m)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/70">
                    {rows.map((r) => {
                      const errObj = measuredErrors.find((m) => m.objectId === r.objectId);
                      return (
                        <tr key={r.objectId}>
                          <td className="py-2.5 pr-3 font-medium text-slate-200 max-w-[160px] truncate">
                            {r.label}
                          </td>
                          <td className="py-2.5 px-2 font-mono text-[11px] text-cyan-300 tabular-nums whitespace-nowrap">
                            {r.estimatedLat !== null && r.estimatedLon !== null
                              ? `${r.estimatedLat.toFixed(5)}, ${r.estimatedLon.toFixed(5)}`
                              : 'N/A'}
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="text"
                              value={r.gtLatInput}
                              onChange={(e) =>
                                updateRowCoord(r.objectId, 'gtLatInput', e.target.value)
                              }
                              placeholder="Enter GT Lat"
                              className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-white focus:border-cyan-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 px-2">
                            <input
                              type="text"
                              value={r.gtLonInput}
                              onChange={(e) =>
                                updateRowCoord(r.objectId, 'gtLonInput', e.target.value)
                              }
                              placeholder="Enter GT Lon"
                              className="w-28 rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-white focus:border-cyan-400 focus:outline-none"
                            />
                          </td>
                          <td className="py-2.5 pl-2 text-right font-mono tabular-nums whitespace-nowrap">
                            {errObj ? (
                              <span
                                className={
                                  errObj.errorMeters <= 10 ? 'text-emerald-300' : 'text-amber-300'
                                }
                              >
                                {errObj.errorMeters.toFixed(2)} m
                              </span>
                            ) : (
                              <span className="text-slate-500">--</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="mt-3 text-[11px] text-slate-400">
                  {scenario.provenance === 'demo_dataset' &&
                  rows.some((r) => r.sourceNote === 'demo_calibration')
                    ? 'Demo calibration sample points pre-filled; edit any Ground-Truth Lat/Lon input to verify live Haversine error calculation.'
                    : 'Enter field survey GPS coordinates above to measure real positional error against the ≤10 m benchmark.'}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
