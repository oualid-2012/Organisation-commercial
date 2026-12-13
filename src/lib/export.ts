import Papa from "papaparse";
import * as XLSX from "xlsx";
import type { Business } from "@/types/crm";

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function toExportRows(businesses: Business[]) {
  return businesses.map((b) => ({
    id: b.id,
    name: b.name,
    latitude: b.latitude,
    longitude: b.longitude,
    address: b.address,
    city: b.city,
    country: b.country,
    phone: b.phone,
    contact_person: b.contact_person,
    category: b.category,
    description: b.description,
    is_demo: b.is_demo,
    created_at: b.created_at,
  }));
}

export function exportBusinessesToCSV(businesses: Business[]) {
  const csv = Papa.unparse(toExportRows(businesses));
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const date = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `globe-crm-businesses-${date}.csv`);
}

export function exportBusinessesToXLSX(businesses: Business[]) {
  const worksheet = XLSX.utils.json_to_sheet(toExportRows(businesses));
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Businesses");
  const buffer = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const date = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `globe-crm-businesses-${date}.xlsx`);
}

export function downloadTemplateCSV() {
  const sampleRows = [
    {
      name: "Example Partner HQ",
      phone: "+33 1 40 00 00 00",
      address: "1 Place de la Défense",
      city: "Paris",
      country: "France",
      latitude: "48.8919",
      longitude: "2.2389",
      category: "Technology",
      contact_person: "Jane Doe",
      description: "Optional notes about this business",
    },
    {
      name: "Needs Geocoding Office",
      phone: "+44 20 7946 0000",
      address: "1 Canada Square",
      city: "London",
      country: "United Kingdom",
      latitude: "",
      longitude: "",
      category: "Finance",
      contact_person: "John Smith",
      description: "Leave lat/lng empty to test address geocoding confirmation",
    },
  ];
  const csv = Papa.unparse(sampleRows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  triggerDownload(blob, "globe-crm-import-template.csv");
}
