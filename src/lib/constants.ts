import type {
  MapStyleId,
  NotePriority,
  NoteStatus,
  OrderPriority,
  OrderStatus,
} from "@/types/crm";

export const BUSINESS_CATEGORIES = [
  "Parfumerie",
  "Magasin de cosmétiques",
  "Magasin de produits de beauté",
  "Fournisseur de produits de beauté",
  "Boutique de santé et beauté",
  "Distributeur de produits de beauté",
  "Grossiste en produits de beauté",
  "Technology",
  "Logistics",
  "Retail",
  "Finance",
  "Manufacturing",
  "Hospitality",
  "Healthcare",
  "Real Estate",
  "Food & Beverage",
  "Services",
  "Other",
] as const;

export const CATEGORY_COLORS: Record<string, string> = {
  Parfumerie: "#00D4FF",
  "Magasin de cosmétiques": "#EC4899",
  "Magasin de produits de beauté": "#A855F7",
  "Fournisseur de produits de beauté": "#3B82F6",
  "Boutique de santé et beauté": "#14B8A6",
  "Distributeur de produits de beauté": "#F59E0B",
  "Grossiste en produits de beauté": "#10B981",
  Magasin: "#38BDF8",
  "Boutique de cadeaux": "#FB7185",
  "Centre commercial": "#6366F1",
  Marché: "#FBBF24",
  Technology: "#00D4FF",
  Logistics: "#3B82F6",
  Retail: "#A855F7",
  Finance: "#10B981",
  Manufacturing: "#F59E0B",
  Hospitality: "#EC4899",
  Healthcare: "#14B8A6",
  "Real Estate": "#6366F1",
  "Food & Beverage": "#FB7185",
  Services: "#38BDF8",
  Other: "#94A3B8",
};

export function getCategoryColor(category: string): string {
  return CATEGORY_COLORS[category] ?? "#00D4FF";
}

export const ORDER_STATUSES: OrderStatus[] = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled",
];

export const ORDER_PRIORITIES: OrderPriority[] = [
  "Low",
  "Medium",
  "High",
  "Urgent",
];

export const NOTE_PRIORITIES: NotePriority[] = ["Low", "Medium", "High"];
export const NOTE_STATUSES: NoteStatus[] = ["Open", "Completed"];

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  Pending: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  "In Progress": "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  Completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  Cancelled: "bg-rose-500/15 text-rose-300 border-rose-500/30",
};

export const PRIORITY_STYLES: Record<OrderPriority, string> = {
  Low: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  Medium: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  High: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  Urgent: "bg-rose-500/20 text-rose-300 border-rose-500/40",
};

export const NOTE_STATUS_STYLES: Record<NoteStatus, string> = {
  Open: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  Completed: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export const MAP_STYLES: Record<
  MapStyleId,
  { label: string; url: string }
> = {
  "satellite-streets": {
    label: "Satellite Streets",
    url: "mapbox://styles/mapbox/satellite-streets-v12",
  },
  satellite: {
    label: "Pure Satellite",
    url: "mapbox://styles/mapbox/satellite-v9",
  },
  dark: {
    label: "Dark Command",
    url: "mapbox://styles/mapbox/dark-v11",
  },
};

export const DEFAULT_GLOBE_CAMERA = {
  center: [-7.5, 31.8] as [number, number],
  zoom: 4.8,
  pitch: 18,
  bearing: 0,
};
