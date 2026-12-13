"use client";

import { useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Crosshair,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { BUSINESS_CATEGORIES } from "@/lib/constants";
import { businessSchema } from "@/lib/validators";
import type { Business, BusinessInput, GeocodeCandidate } from "@/types/crm";

interface BusinessFormModalProps {
  open: boolean;
  hidden?: boolean;
  editingBusiness: Business | null;
  pickedCoords: { latitude: number; longitude: number } | null;
  onClearPickedCoords: () => void;
  onRequestPickOnGlobe: () => void;
  onClose: () => void;
  onSubmit: (input: BusinessInput, editingId: string | null) => Promise<void>;
}

export function BusinessFormModal({
  open,
  hidden = false,
  editingBusiness,
  pickedCoords,
  onClearPickedCoords,
  onRequestPickOnGlobe,
  onClose,
  onSubmit,
}: BusinessFormModalProps) {
  const [name, setName] = useState(() => editingBusiness?.name ?? "");
  const [category, setCategory] = useState<string>(
    () => editingBusiness?.category ?? "Technology"
  );
  const [address, setAddress] = useState(() => editingBusiness?.address ?? "");
  const [city, setCity] = useState(() => editingBusiness?.city ?? "");
  const [country, setCountry] = useState(() => editingBusiness?.country ?? "");
  const [latitude, setLatitude] = useState(() =>
    editingBusiness ? String(editingBusiness.latitude) : ""
  );
  const [longitude, setLongitude] = useState(() =>
    editingBusiness ? String(editingBusiness.longitude) : ""
  );
  const [phone, setPhone] = useState(() => editingBusiness?.phone ?? "");
  const [contactPerson, setContactPerson] = useState(
    () => editingBusiness?.contact_person ?? ""
  );
  const [description, setDescription] = useState(
    () => editingBusiness?.description ?? ""
  );

  const [geocoding, setGeocoding] = useState(false);
  const [geocodeError, setGeocodeError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<GeocodeCandidate[]>([]);
  const [confirmedLocationLabel, setConfirmedLocationLabel] = useState<
    string | null
  >(null);

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open || hidden) return null;

  const effectiveLatitude = pickedCoords
    ? String(pickedCoords.latitude)
    : latitude;
  const effectiveLongitude = pickedCoords
    ? String(pickedCoords.longitude)
    : longitude;
  const effectiveConfirmedLabel = pickedCoords
    ? `Picked directly from 3D Globe (${pickedCoords.latitude}, ${pickedCoords.longitude})`
    : confirmedLocationLabel;

  async function handleGeocodeAddress() {
    setGeocodeError(null);
    setCandidates([]);
    setConfirmedLocationLabel(null);

    if (!address.trim() && !city.trim() && !country.trim()) {
      setGeocodeError(
        "Enter an address, city, or country first to search for GPS coordinates."
      );
      return;
    }

    setGeocoding(true);
    try {
      const response = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: address.trim(),
          city: city.trim(),
          country: country.trim(),
        }),
      });
      const data = (await response.json()) as {
        candidates?: GeocodeCandidate[];
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || "Failed to geocode address");
      }
      if (!data.candidates || data.candidates.length === 0) {
        setGeocodeError(
          "No matching coordinates found. Refine the address or enter coordinates manually."
        );
      } else {
        setCandidates(data.candidates);
      }
    } catch (err) {
      setGeocodeError(
        err instanceof Error ? err.message : "Geocoding request failed"
      );
    } finally {
      setGeocoding(false);
    }
  }

  function handleConfirmCandidate(candidate: GeocodeCandidate) {
    onClearPickedCoords();
    setLatitude(String(candidate.latitude));
    setLongitude(String(candidate.longitude));
    if (!city.trim() && candidate.city) setCity(candidate.city);
    if (!country.trim() && candidate.country) setCountry(candidate.country);
    setConfirmedLocationLabel(candidate.place_name);
    setCandidates([]);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    const parsedLat =
      effectiveLatitude.trim() === "" ? NaN : Number(effectiveLatitude.trim());
    const parsedLng =
      effectiveLongitude.trim() === ""
        ? NaN
        : Number(effectiveLongitude.trim());

    const result = businessSchema.safeParse({
      name,
      latitude: parsedLat,
      longitude: parsedLng,
      address,
      city,
      country,
      phone,
      contact_person: contactPerson,
      category,
      description,
    });

    if (!result.success) {
      setFormError(result.error.issues[0]?.message || "Invalid business data");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(result.data, editingBusiness?.id ?? null);
      onClose();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save business"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-2xl glass-panel rounded-2xl border border-cyan-400/25 p-6 shadow-2xl my-8">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              {editingBusiness ? "Edit Business" : "Register New Business"}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Provide verified commercial details and exact GPS coordinates.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {formError && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Business Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Acme Logistics HQ"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Full Address *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="1 Place de la Défense"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                City *
              </label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Paris"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Country *
              </label>
              <input
                type="text"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                placeholder="France"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+33 1 40 00 00 00"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>
          </div>

          {/* GPS Coordinates + Explicit Confirmation Geocoder */}
          <div className="p-3.5 rounded-xl bg-slate-900/65 border border-cyan-400/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                <span>GPS Coordinates *</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleGeocodeAddress}
                  disabled={geocoding}
                  className="px-2.5 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-[11px] font-medium flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
                >
                  {geocoding ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Search className="w-3 h-3" />
                  )}
                  <span>Geocode Address</span>
                </button>
                <button
                  type="button"
                  onClick={onRequestPickOnGlobe}
                  className="px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-500/25 border border-blue-400/35 text-blue-200 text-[11px] font-medium flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>Pick on Globe</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Latitude (-90 to 90)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={effectiveLatitude}
                  onChange={(e) => {
                    onClearPickedCoords();
                    setLatitude(e.target.value);
                  }}
                  placeholder="48.8919"
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/10 font-mono-code text-xs text-cyan-300 focus:outline-none focus:border-cyan-400/60"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">
                  Longitude (-180 to 180)
                </label>
                <input
                  type="number"
                  step="any"
                  required
                  value={effectiveLongitude}
                  onChange={(e) => {
                    onClearPickedCoords();
                    setLongitude(e.target.value);
                  }}
                  placeholder="2.2389"
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950/80 border border-white/10 font-mono-code text-xs text-cyan-300 focus:outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            {geocodeError && (
              <div className="text-[11px] text-amber-300 bg-amber-500/10 border border-amber-400/30 rounded-lg p-2">
                {geocodeError}
              </div>
            )}

            {effectiveConfirmedLabel && (
              <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 rounded-lg p-2 flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  Confirmed: {effectiveConfirmedLabel}
                </span>
              </div>
            )}

            {candidates.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-medium text-cyan-200">
                  Select and confirm the exact resolved location:
                </div>
                <div className="max-h-36 overflow-y-auto space-y-1.5">
                  {candidates.map((c, idx) => (
                    <div
                      key={`${c.latitude}-${c.longitude}-${idx}`}
                      className="p-2 rounded-lg bg-slate-950/80 border border-white/10 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-white truncate">
                          {c.place_name}
                        </div>
                        <div className="text-[10px] font-mono-code text-cyan-400">
                          {c.latitude.toFixed(5)}, {c.longitude.toFixed(5)} ·{" "}
                          {c.provider}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleConfirmCandidate(c)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold shrink-0 cursor-pointer"
                      >
                        Confirm &amp; Use
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Contact Person
              </label>
              <input
                type="text"
                value={contactPerson}
                onChange={(e) => setContactPerson(e.target.value)}
                placeholder="Claire Moreau"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Commercial hub details..."
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-xs font-semibold text-white flex items-center gap-2 shadow-lg shadow-cyan-500/20 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>
                {editingBusiness ? "Save Changes" : "Create Business"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
