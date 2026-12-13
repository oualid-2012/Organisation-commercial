import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { ImportPreviewRow } from "@/types/crm";

type RawRecord = Record<string, unknown>;

const HEADER_ALIASES: Record<string, string[]> = {
  name: ["name", "nom", "business_name", "business", "company", "company_name"],
  phone: ["phone", "phone_number", "telephone", "téléphone", "tel", "mobile"],
  address: ["address", "adresse", "full_address", "street", "street_address", "location"],
  city: ["city", "ville", "town", "municipality"],
  country: ["country", "pays", "nation", "region"],
  latitude: ["latitude", "lat", "gps_lat", "y"],
  longitude: ["longitude", "lng", "lon", "long", "gps_lng", "x"],
  category: ["category", "categorie", "catégorie", "business_category", "sector", "industry", "type"],
  contact_person: ["contact_person", "contact", "contact_name", "owner", "representative"],
  description: ["description", "notes", "summary", "about", "avis"],
  localisation: ["localisation", "maps_url", "google_maps", "url", "link"],
};

function extractCoordsFromGoogleMapsUrl(url: string): { lat: number; lng: number } | null {
  if (!url) return null;
  const dMatch = url.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (dMatch) {
    const lat = Number(dMatch[1]);
    const lng = Number(dMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  const atMatch = url.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    const lat = Number(atMatch[1]);
    const lng = Number(atMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return { lat, lng };
    }
  }
  return null;
}

function normalizeKey(key: string): string {
  return key.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

function getField(normalizedRow: Record<string, string>, canonical: string): string {
  const aliases = HEADER_ALIASES[canonical] ?? [canonical];
  for (const alias of aliases) {
    const val = normalizedRow[alias];
    if (val !== undefined && val !== "") {
      return val.trim();
    }
  }
  return "";
}

function parseCoordinate(raw: string, min: number, max: number): number | null {
  if (!raw || raw.trim() === "") return null;
  const cleaned = raw.trim().replace(",", ".");
  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < min || num > max) {
    return null;
  }
  return num;
}

function mapRawRow(raw: RawRecord, rowIndex: number): ImportPreviewRow {
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    normalized[normalizeKey(k)] = v === null || v === undefined ? "" : String(v).trim();
  }

  const name = getField(normalized, "name");
  const phone = getField(normalized, "phone");
  const address = getField(normalized, "address");
  const city = getField(normalized, "city");
  const country = getField(normalized, "country");
  const rawLat = getField(normalized, "latitude");
  const rawLng = getField(normalized, "longitude");
  const localisationUrl = getField(normalized, "localisation");
  const category = getField(normalized, "category") || "Other";
  const contact_person = getField(normalized, "contact_person");
  const description = getField(normalized, "description");

  let latitude = parseCoordinate(rawLat, -90, 90);
  let longitude = parseCoordinate(rawLng, -180, 180);

  if ((latitude === null || longitude === null) && localisationUrl) {
    const extracted = extractCoordsFromGoogleMapsUrl(localisationUrl);
    if (extracted) {
      latitude = extracted.lat;
      longitude = extracted.lng;
    }
  }

  const missingRequired: string[] = [];
  if (!name) missingRequired.push("name");
  if (!address) missingRequired.push("address");
  if (!city) missingRequired.push("city");
  if (!country) missingRequired.push("country");

  let status: ImportPreviewRow["status"] = "ready";
  let validationError: string | null = null;

  if (missingRequired.length > 0) {
    status = "invalid";
    validationError = `Missing required fields: ${missingRequired.join(", ")}`;
  } else if (latitude === null || longitude === null) {
    status = "missing_gps";
    if (rawLat !== "" || rawLng !== "") {
      validationError = "Invalid GPS coordinate format or out-of-range value";
    }
  }

  return {
    rowIndex,
    name,
    phone,
    address,
    city,
    country,
    latitude,
    longitude,
    category,
    contact_person,
    description,
    status,
    validationError,
    geocodedCandidate: null,
    geocodeError: null,
    isGeocoding: false,
  };
}

export async function parseBusinessFile(file: File): Promise<ImportPreviewRow[]> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".csv")) {
    const text = await file.text();
    const parsed = Papa.parse<RawRecord>(text, {
      header: true,
      skipEmptyLines: true,
    });
    if (parsed.errors.length > 0 && parsed.data.length === 0) {
      throw new Error(parsed.errors[0].message || "Failed to parse CSV file");
    }
    return parsed.data.map((row, idx) => mapRawRow(row, idx + 1));
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls")) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const firstSheetName = workbook.SheetNames[0];
    if (!firstSheetName) {
      throw new Error("Workbook does not contain any sheets");
    }
    const sheet = workbook.Sheets[firstSheetName];
    const rows = XLSX.utils.sheet_to_json<RawRecord>(sheet, { defval: "" });
    return rows.map((row, idx) => mapRawRow(row, idx + 1));
  }

  throw new Error("Unsupported file format. Please upload a .csv or .xlsx file.");
}
