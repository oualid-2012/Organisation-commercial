"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  MapPin,
  Search,
  Upload,
  X,
} from "lucide-react";
import { downloadTemplateCSV } from "@/lib/export";
import { parseBusinessFile } from "@/lib/import-parser";
import type {
  BusinessInput,
  GeocodeCandidate,
  ImportPreviewRow,
} from "@/types/crm";

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (rows: BusinessInput[]) => Promise<void>;
}

export function ImportModal({ open, onClose, onImport }: ImportModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState<string>("");
  const [rows, setRows] = useState<ImportPreviewRow[]>([]);
  const [parseError, setParseError] = useState<string | null>(null);
  const [batchGeocoding, setBatchGeocoding] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);

  const counts = useMemo(() => {
    const ready = rows.filter((r) => r.status === "ready").length;
    const confirmed = rows.filter((r) => r.status === "confirmed").length;
    const pending = rows.filter(
      (r) => r.status === "pending_confirmation"
    ).length;
    const missingGps = rows.filter((r) => r.status === "missing_gps").length;
    const invalid = rows.filter((r) => r.status === "invalid").length;
    return {
      ready,
      confirmed,
      importable: ready + confirmed,
      pending,
      missingGps,
      invalid,
    };
  }, [rows]);

  if (!open) return null;

  function resetWizard() {
    setStep(1);
    setFileName("");
    setRows([]);
    setParseError(null);
    setBatchGeocoding(false);
    setImporting(false);
    setImportSummary(null);
  }

  function handleClose() {
    resetWizard();
    onClose();
  }

  async function handleFileSelected(file: File | null) {
    if (!file) return;
    setParseError(null);
    try {
      const parsed = await parseBusinessFile(file);
      if (parsed.length === 0) {
        throw new Error("The uploaded file does not contain any data rows.");
      }
      setFileName(file.name);
      setRows(parsed);
      setStep(2);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to parse import file"
      );
    }
  }

  async function geocodeSingleRow(rowIndex: number) {
    const target = rows.find((r) => r.rowIndex === rowIndex);
    if (!target) return;

    setRows((prev) =>
      prev.map((r) =>
        r.rowIndex === rowIndex
          ? { ...r, isGeocoding: true, geocodeError: null }
          : r
      )
    );

    try {
      const res = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: target.address,
          city: target.city,
          country: target.country,
        }),
      });
      const data = (await res.json()) as {
        candidates?: GeocodeCandidate[];
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Geocoding failed");

      const top = data.candidates?.[0] ?? null;
      if (!top) {
        setRows((prev) =>
          prev.map((r) =>
            r.rowIndex === rowIndex
              ? {
                  ...r,
                  isGeocoding: false,
                  geocodeError: "No matching address found",
                }
              : r
          )
        );
        return;
      }

      setRows((prev) =>
        prev.map((r) =>
          r.rowIndex === rowIndex
            ? {
                ...r,
                isGeocoding: false,
                geocodedCandidate: top,
                status: "pending_confirmation",
              }
            : r
        )
      );
    } catch (err) {
      setRows((prev) =>
        prev.map((r) =>
          r.rowIndex === rowIndex
            ? {
                ...r,
                isGeocoding: false,
                geocodeError:
                  err instanceof Error ? err.message : "Geocode error",
              }
            : r
        )
      );
    }
  }

  async function handleGeocodeAllMissing() {
    const missing = rows.filter((r) => r.status === "missing_gps");
    if (missing.length === 0) return;
    setBatchGeocoding(true);
    for (const row of missing) {
      await geocodeSingleRow(row.rowIndex);
    }
    setBatchGeocoding(false);
  }

  function confirmRow(rowIndex: number) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowIndex !== rowIndex || !r.geocodedCandidate) return r;
        return {
          ...r,
          latitude: r.geocodedCandidate.latitude,
          longitude: r.geocodedCandidate.longitude,
          status: "confirmed",
          validationError: null,
        };
      })
    );
  }

  function rejectRow(rowIndex: number) {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowIndex !== rowIndex) return r;
        return {
          ...r,
          geocodedCandidate: null,
          status: "missing_gps",
          geocodeError: "Location rejected by user — will be skipped",
        };
      })
    );
  }

  function confirmAllResolved() {
    setRows((prev) =>
      prev.map((r) => {
        if (r.status !== "pending_confirmation" || !r.geocodedCandidate) {
          return r;
        }
        return {
          ...r,
          latitude: r.geocodedCandidate.latitude,
          longitude: r.geocodedCandidate.longitude,
          status: "confirmed",
          validationError: null,
        };
      })
    );
  }

  async function handleExecuteImport() {
    const validRows = rows.filter(
      (r) =>
        (r.status === "ready" || r.status === "confirmed") &&
        r.latitude !== null &&
        r.longitude !== null
    );

    if (validRows.length === 0) return;

    const payload: BusinessInput[] = validRows.map((r) => ({
      name: r.name,
      phone: r.phone,
      address: r.address,
      city: r.city,
      country: r.country,
      latitude: r.latitude!,
      longitude: r.longitude!,
      category: r.category || "Other",
      contact_person: r.contact_person,
      description: r.description,
    }));

    setImporting(true);
    setParseError(null);
    try {
      await onImport(payload);
      setImportSummary({
        imported: payload.length,
        skipped: rows.length - payload.length,
      });
      setStep(3);
    } catch (err) {
      setParseError(
        err instanceof Error ? err.message : "Failed to import businesses"
      );
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-5xl glass-panel rounded-2xl border border-cyan-400/25 p-6 shadow-2xl my-6">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-cyan-400" />
              <span>Import Businesses (CSV / Excel)</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Expected columns: name, phone, address, city, country, latitude,
              longitude, category, contact_person
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {parseError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{parseError}</span>
          </div>
        )}

        {/* Step 1: Upload */}
        {step === 1 && (
          <div className="mt-5 space-y-4">
            <label className="block border-2 border-dashed border-cyan-400/30 hover:border-cyan-400/60 rounded-2xl p-10 text-center bg-slate-900/50 transition cursor-pointer">
              <input
                type="file"
                accept=".csv,.xlsx,.xls"
                className="hidden"
                onChange={(e) =>
                  handleFileSelected(e.target.files?.[0] ?? null)
                }
              />
              <Upload className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
              <div className="text-sm font-semibold text-white">
                Click to select a CSV or XLSX file
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Rows missing GPS coordinates will be flagged for interactive
                address geocoding and your explicit confirmation before import.
              </p>
            </label>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={downloadTemplateCSV}
                className="px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-xs text-cyan-300 flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Sample CSV Template</span>
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-slate-800/80 text-xs text-slate-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Preview & Explicit Geocoding Confirmation */}
        {step === 2 && (
          <div className="mt-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-slate-900/80 border border-white/10 text-slate-300">
                  File: <strong className="text-white">{fileName}</strong>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-emerald-300">
                  Importable: {counts.importable}
                </span>
                {counts.missingGps > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 text-amber-300">
                    Missing GPS: {counts.missingGps}
                  </span>
                )}
                {counts.pending > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                    Needs Confirmation: {counts.pending}
                  </span>
                )}
                {counts.invalid > 0 && (
                  <span className="px-2.5 py-1 rounded-lg bg-rose-500/15 border border-rose-400/30 text-rose-300">
                    Invalid: {counts.invalid}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {counts.missingGps > 0 && (
                  <button
                    type="button"
                    disabled={batchGeocoding}
                    onClick={handleGeocodeAllMissing}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 font-medium flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    {batchGeocoding ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Geocode All Missing ({counts.missingGps})</span>
                  </button>
                )}

                {counts.pending > 0 && (
                  <button
                    type="button"
                    onClick={confirmAllResolved}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Confirm {counts.pending} Resolved Rows</span>
                  </button>
                )}
              </div>
            </div>

            <div className="max-h-96 overflow-auto rounded-xl border border-white/10 bg-slate-950/60">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="sticky top-0 bg-slate-900/95 border-b border-white/10 text-[11px] uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="py-2.5 px-3">#</th>
                    <th className="py-2.5 px-3">Business &amp; Category</th>
                    <th className="py-2.5 px-3">Address</th>
                    <th className="py-2.5 px-3">GPS / Resolution</th>
                    <th className="py-2.5 px-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {rows.map((r) => (
                    <tr key={r.rowIndex} className="align-top">
                      <td className="py-2.5 px-3 text-slate-500">
                        {r.rowIndex}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="font-semibold text-white">
                          {r.name || "—"}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {r.category}
                          {r.contact_person ? ` · ${r.contact_person}` : ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        <div>{r.address || "—"}</div>
                        <div className="text-[11px] text-slate-400">
                          {[r.city, r.country].filter(Boolean).join(", ")}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 space-y-1.5">
                        {r.latitude !== null && r.longitude !== null ? (
                          <div className="font-mono-code text-[11px] text-cyan-300">
                            {r.latitude.toFixed(5)}, {r.longitude.toFixed(5)}
                          </div>
                        ) : r.status === "pending_confirmation" &&
                          r.geocodedCandidate ? (
                          <div className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/30 space-y-1.5">
                            <div className="text-[11px] text-white">
                              Resolved: {r.geocodedCandidate.place_name}
                            </div>
                            <div className="font-mono-code text-[10px] text-cyan-300">
                              {r.geocodedCandidate.latitude.toFixed(5)},{" "}
                              {r.geocodedCandidate.longitude.toFixed(5)}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => confirmRow(r.rowIndex)}
                                className="px-2 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[10px] font-semibold cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => rejectRow(r.rowIndex)}
                                className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/35 text-rose-200 text-[10px] cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ) : r.status === "missing_gps" ? (
                          <div className="space-y-1">
                            <button
                              type="button"
                              disabled={r.isGeocoding}
                              onClick={() => geocodeSingleRow(r.rowIndex)}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-400/30 text-cyan-200 text-[11px] flex items-center gap-1 cursor-pointer"
                            >
                              {r.isGeocoding ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <MapPin className="w-3 h-3" />
                              )}
                              <span>Geocode Address</span>
                            </button>
                            {r.geocodeError && (
                              <div className="text-[10px] text-amber-300">
                                {r.geocodeError}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-[11px] text-rose-300">
                            {r.validationError}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                            r.status === "ready" || r.status === "confirmed"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-400/30"
                              : r.status === "pending_confirmation"
                              ? "bg-cyan-500/15 text-cyan-300 border-cyan-400/30"
                              : r.status === "missing_gps"
                              ? "bg-amber-500/15 text-amber-300 border-amber-400/30"
                              : "bg-rose-500/15 text-rose-300 border-rose-400/30"
                          }`}
                        >
                          {r.status === "ready"
                            ? "Ready"
                            : r.status === "confirmed"
                            ? "Confirmed"
                            : r.status === "pending_confirmation"
                            ? "Confirm GPS"
                            : r.status === "missing_gps"
                            ? "Missing GPS"
                            : "Invalid"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={resetWizard}
                className="px-4 py-2 rounded-xl bg-slate-800/80 text-xs text-slate-300 cursor-pointer"
              >
                Choose Different File
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">
                  Only Ready &amp; Confirmed rows ({counts.importable}) will be
                  imported.
                </span>
                <button
                  type="button"
                  disabled={importing || counts.importable === 0}
                  onClick={handleExecuteImport}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {importing && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  )}
                  <span>Import {counts.importable} Businesses</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Complete */}
        {step === 3 && importSummary && (
          <div className="mt-6 py-8 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">
                Import Complete
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Successfully imported{" "}
                <strong className="text-emerald-300">
                  {importSummary.imported}
                </strong>{" "}
                business{importSummary.imported === 1 ? "" : "es"}
                {importSummary.skipped > 0
                  ? ` (${importSummary.skipped} unconfirmed/invalid row${
                      importSummary.skipped === 1 ? "" : "s"
                    } skipped)`
                  : "."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white cursor-pointer"
            >
              Explore on 3D Globe
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
