export type UserRole = "admin" | "viewer";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface Business {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  country: string;
  phone: string;
  contact_person: string;
  category: string;
  description: string;
  is_demo: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface BusinessInput {
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  country: string;
  phone: string;
  contact_person: string;
  category: string;
  description: string;
  is_demo?: boolean;
}

export type OrderStatus = "Pending" | "In Progress" | "Completed" | "Cancelled";
export type OrderPriority = "Low" | "Medium" | "High" | "Urgent";

export interface Order {
  id: string;
  business_id: string;
  title: string;
  product_name: string;
  quantity: number;
  price: number | null;
  order_date: string;
  delivery_date: string | null;
  description: string;
  priority: OrderPriority;
  status: OrderStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderInput {
  business_id: string;
  title: string;
  product_name: string;
  quantity: number;
  price: number | null;
  order_date: string;
  delivery_date: string | null;
  description: string;
  priority: OrderPriority;
  status: OrderStatus;
}

export type NotePriority = "Low" | "Medium" | "High";
export type NoteStatus = "Open" | "Completed";

export interface Note {
  id: string;
  business_id: string;
  title: string;
  description: string;
  priority: NotePriority;
  status: NoteStatus;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NoteInput {
  business_id: string;
  title: string;
  description: string;
  priority: NotePriority;
  status: NoteStatus;
}

export type ActivityEntityType = "business" | "order" | "note" | "import";

export interface ActivityLog {
  id: string;
  business_id: string | null;
  actor_id: string | null;
  entity_type: ActivityEntityType;
  entity_id: string | null;
  action: string;
  summary: string;
  metadata: Record<string, unknown>;
  created_at: string;
}

export interface GeocodeCandidate {
  place_name: string;
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  country: string;
  provider: "mapbox" | "nominatim";
}

export type ImportRowStatus =
  | "ready"
  | "missing_gps"
  | "pending_confirmation"
  | "confirmed"
  | "invalid";

export interface ImportPreviewRow {
  rowIndex: number;
  name: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  category: string;
  contact_person: string;
  description: string;
  status: ImportRowStatus;
  validationError: string | null;
  geocodedCandidate: GeocodeCandidate | null;
  geocodeError: string | null;
  isGeocoding: boolean;
}

export type ActiveView = "globe" | "dashboard" | "orders" | "notes";
export type DetailTab = "overview" | "orders" | "notes" | "history";
export type MapStyleId = "satellite-streets" | "satellite" | "dark";
export type MapProjectionMode = "globe" | "mercator";

export interface ToastMessage {
  id: string;
  type: "success" | "error" | "info";
  title: string;
  description?: string;
}
