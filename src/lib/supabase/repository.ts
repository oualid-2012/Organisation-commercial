import { createDemoDataset } from "@/lib/demo-data";
import { PARFUMERIES_BUSINESSES } from "@/lib/parfumeries-data";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import type {
  ActivityEntityType,
  ActivityLog,
  Business,
  BusinessInput,
  Note,
  NoteInput,
  NoteStatus,
  Order,
  OrderInput,
  OrderStatus,
  Profile,
} from "@/types/crm";

export interface CrmSnapshot {
  profile: Profile | null;
  businesses: Business[];
  orders: Order[];
  notes: Note[];
  activityLogs: ActivityLog[];
}

export interface CrmRepository {
  mode: "supabase" | "local-demo";
  fetchAll(): Promise<CrmSnapshot>;
  createBusiness(input: BusinessInput): Promise<Business>;
  updateBusiness(id: string, input: BusinessInput): Promise<Business>;
  deleteBusiness(id: string, name: string): Promise<void>;
  batchImportBusinesses(inputs: BusinessInput[]): Promise<Business[]>;
  createOrder(input: OrderInput): Promise<Order>;
  updateOrder(id: string, input: OrderInput): Promise<Order>;
  updateOrderStatus(id: string, status: OrderStatus): Promise<Order>;
  deleteOrder(id: string, title: string, businessId: string): Promise<void>;
  createNote(input: NoteInput): Promise<Note>;
  updateNote(id: string, input: NoteInput): Promise<Note>;
  toggleNoteStatus(id: string, status: NoteStatus): Promise<Note>;
  deleteNote(id: string, title: string, businessId: string): Promise<void>;
  loadDemoDataset(): Promise<void>;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export class SupabaseCrmRepository implements CrmRepository {
  mode = "supabase" as const;

  private async getCurrentUserId(): Promise<string | null> {
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase.auth.getUser();
    return data.user?.id ?? null;
  }

  private async logActivity(params: {
    business_id: string | null;
    entity_type: ActivityEntityType;
    entity_id: string | null;
    action: string;
    summary: string;
    metadata?: Record<string, unknown>;
  }) {
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();
    const { error } = await supabase.from("activity_logs").insert({
      business_id: params.business_id,
      actor_id: actorId,
      entity_type: params.entity_type,
      entity_id: params.entity_id,
      action: params.action,
      summary: params.summary,
      metadata: params.metadata ?? {},
    });
    if (error) {
      // Activity log insertion failure should not block primary mutation if RLS denies viewer,
      // though admin mutations should succeed cleanly.
      console.warn("Failed to record activity log:", error.message);
    }
  }

  async fetchAll(): Promise<CrmSnapshot> {
    const supabase = getSupabaseBrowserClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    let profile: Profile | null = null;
    if (user) {
      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();
      profile = (profileData as Profile | null) ?? null;
    }

    const [bRes, oRes, nRes, aRes] = await Promise.all([
      supabase
        .from("businesses")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("notes")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);

    if (bRes.error) throw new Error(bRes.error.message);
    if (oRes.error) throw new Error(oRes.error.message);
    if (nRes.error) throw new Error(nRes.error.message);
    if (aRes.error) throw new Error(aRes.error.message);

    return {
      profile,
      businesses: (bRes.data ?? []) as Business[],
      orders: ((oRes.data ?? []) as Order[]).map((o) => ({
        ...o,
        price: o.price !== null && o.price !== undefined ? Number(o.price) : null,
      })),
      notes: (nRes.data ?? []) as Note[],
      activityLogs: (aRes.data ?? []) as ActivityLog[],
    };
  }

  async createBusiness(input: BusinessInput): Promise<Business> {
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();
    const { data, error } = await supabase
      .from("businesses")
      .insert({
        ...input,
        is_demo: Boolean(input.is_demo),
        created_by: actorId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    const created = data as Business;
    await this.logActivity({
      business_id: created.id,
      entity_type: "business",
      entity_id: created.id,
      action: "created",
      summary: `Created business '${created.name}' in ${created.city}, ${created.country}`,
    });
    return created;
  }

  async updateBusiness(id: string, input: BusinessInput): Promise<Business> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("businesses")
      .update({
        name: input.name,
        latitude: input.latitude,
        longitude: input.longitude,
        address: input.address,
        city: input.city,
        country: input.country,
        phone: input.phone,
        contact_person: input.contact_person,
        category: input.category,
        description: input.description,
      })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updated = data as Business;
    await this.logActivity({
      business_id: updated.id,
      entity_type: "business",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated business profile for '${updated.name}'`,
    });
    return updated;
  }

  async deleteBusiness(id: string, name: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("businesses").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await this.logActivity({
      business_id: null,
      entity_type: "business",
      entity_id: id,
      action: "deleted",
      summary: `Deleted business '${name}' and its linked records`,
    });
  }

  async batchImportBusinesses(inputs: BusinessInput[]): Promise<Business[]> {
    if (inputs.length === 0) return [];
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();

    // Fetch existing businesses to prevent duplicate imports
    const { data: existingData } = await supabase
      .from("businesses")
      .select("name, latitude, longitude");

    const seen = new Set<string>(
      (existingData ?? []).map(
        (b: { name: string; latitude: number; longitude: number }) =>
          `${b.name.trim().toLowerCase()}|${Number(b.latitude).toFixed(4)}|${Number(b.longitude).toFixed(4)}`
      )
    );

    const uniqueInputs = inputs.filter((input) => {
      const key = `${input.name.trim().toLowerCase()}|${input.latitude.toFixed(4)}|${input.longitude.toFixed(4)}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (uniqueInputs.length === 0) return [];

    const rows = uniqueInputs.map((input) => ({
      ...input,
      is_demo: Boolean(input.is_demo),
      created_by: actorId,
    }));

    const { data, error } = await supabase
      .from("businesses")
      .insert(rows)
      .select();

    if (error) throw new Error(error.message);
    const inserted = (data ?? []) as Business[];

    await this.logActivity({
      business_id: null,
      entity_type: "import",
      entity_id: null,
      action: "batch_imported",
      summary: `Imported ${inserted.length} business${inserted.length === 1 ? "" : "es"} from file`,
      metadata: { count: inserted.length },
    });

    return inserted;
  }

  async createOrder(input: OrderInput): Promise<Order> {
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();
    const { data, error } = await supabase
      .from("orders")
      .insert({
        ...input,
        created_by: actorId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    const created = {
      ...(data as Order),
      price: data.price !== null && data.price !== undefined ? Number(data.price) : null,
    };
    await this.logActivity({
      business_id: created.business_id,
      entity_type: "order",
      entity_id: created.id,
      action: "created",
      summary: `Created order '${created.title}' (${created.quantity}x ${created.product_name})`,
    });
    return created;
  }

  async updateOrder(id: string, input: OrderInput): Promise<Order> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("orders")
      .update(input)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updated = {
      ...(data as Order),
      price: data.price !== null && data.price !== undefined ? Number(data.price) : null,
    };
    await this.logActivity({
      business_id: updated.business_id,
      entity_type: "order",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated order '${updated.title}' (${updated.status})`,
    });
    return updated;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("orders")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updated = {
      ...(data as Order),
      price: data.price !== null && data.price !== undefined ? Number(data.price) : null,
    };
    await this.logActivity({
      business_id: updated.business_id,
      entity_type: "order",
      entity_id: updated.id,
      action: "status_changed",
      summary: `Changed order '${updated.title}' status to ${status}`,
    });
    return updated;
  }

  async deleteOrder(id: string, title: string, businessId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await this.logActivity({
      business_id: businessId,
      entity_type: "order",
      entity_id: id,
      action: "deleted",
      summary: `Deleted order '${title}'`,
    });
  }

  async createNote(input: NoteInput): Promise<Note> {
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();
    const { data, error } = await supabase
      .from("notes")
      .insert({
        ...input,
        created_by: actorId,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);
    const created = data as Note;
    await this.logActivity({
      business_id: created.business_id,
      entity_type: "note",
      entity_id: created.id,
      action: "created",
      summary: `Added ${created.priority.toLowerCase()}-priority note '${created.title}'`,
    });
    return created;
  }

  async updateNote(id: string, input: NoteInput): Promise<Note> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("notes")
      .update(input)
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updated = data as Note;
    await this.logActivity({
      business_id: updated.business_id,
      entity_type: "note",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated note '${updated.title}'`,
    });
    return updated;
  }

  async toggleNoteStatus(id: string, status: NoteStatus): Promise<Note> {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase
      .from("notes")
      .update({ status })
      .eq("id", id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    const updated = data as Note;
    await this.logActivity({
      business_id: updated.business_id,
      entity_type: "note",
      entity_id: updated.id,
      action: status === "Completed" ? "completed" : "reopened",
      summary: `${status === "Completed" ? "Completed" : "Reopened"} note '${updated.title}'`,
    });
    return updated;
  }

  async deleteNote(id: string, title: string, businessId: string): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) throw new Error(error.message);

    await this.logActivity({
      business_id: businessId,
      entity_type: "note",
      entity_id: id,
      action: "deleted",
      summary: `Deleted note '${title}'`,
    });
  }

  async loadDemoDataset(): Promise<void> {
    const supabase = getSupabaseBrowserClient();
    const actorId = await this.getCurrentUserId();
    const demo = createDemoDataset(actorId);

    const businessPayload = demo.businesses.map((b) => ({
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
      is_demo: true,
      created_by: actorId,
    }));

    const { data: insertedBusinesses, error: bError } = await supabase
      .from("businesses")
      .insert(businessPayload)
      .select();

    if (bError) throw new Error(bError.message);
    const createdBusinesses = (insertedBusinesses ?? []) as Business[];
    const idMap = new Map<string, string>();
    demo.businesses.forEach((orig, index) => {
      if (createdBusinesses[index]) {
        idMap.set(orig.id, createdBusinesses[index].id);
      }
    });

    const ordersPayload = demo.orders
      .filter((o) => idMap.has(o.business_id))
      .map((o) => ({
        business_id: idMap.get(o.business_id)!,
        title: o.title,
        product_name: o.product_name,
        quantity: o.quantity,
        price: o.price,
        order_date: o.order_date,
        delivery_date: o.delivery_date,
        description: o.description,
        priority: o.priority,
        status: o.status,
        created_by: actorId,
      }));

    if (ordersPayload.length > 0) {
      const { error: oError } = await supabase.from("orders").insert(ordersPayload);
      if (oError) throw new Error(oError.message);
    }

    const notesPayload = demo.notes
      .filter((n) => idMap.has(n.business_id))
      .map((n) => ({
        business_id: idMap.get(n.business_id)!,
        title: n.title,
        description: n.description,
        priority: n.priority,
        status: n.status,
        created_by: actorId,
      }));

    if (notesPayload.length > 0) {
      const { error: nError } = await supabase.from("notes").insert(notesPayload);
      if (nError) throw new Error(nError.message);
    }

    await this.logActivity({
      business_id: null,
      entity_type: "import",
      entity_id: null,
      action: "seeded_demo",
      summary: `[DEMO] Loaded ${createdBusinesses.length} labeled demo businesses with linked orders and notes`,
      metadata: { is_demo: true },
    });
  }
}

const LOCAL_STORAGE_KEY = "globe_crm_parfumeries_v2";

export class LocalDemoCrmRepository implements CrmRepository {
  mode = "local-demo" as const;

  private demoProfile: Profile = {
    id: "demo-admin-user",
    email: "admin@globe-crm.local",
    full_name: "Admin",
    role: "admin",
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  private createInitialSnapshot(): CrmSnapshot {
    return {
      profile: this.demoProfile,
      businesses: PARFUMERIES_BUSINESSES,
      orders: [],
      notes: [],
      activityLogs: [
        {
          id: "40000000-0000-4000-8000-000000000120",
          business_id: null,
          actor_id: this.demoProfile.id,
          entity_type: "import",
          entity_id: null,
          action: "imported_excel",
          summary: `Loaded ${PARFUMERIES_BUSINESSES.length} verified parfumeries from localisation farfumrie.xlsx`,
          metadata: { source: "asset/localisation farfumrie.xlsx" },
          created_at: new Date().toISOString(),
        },
      ],
    };
  }

  private readStore(): CrmSnapshot {
    if (typeof window === "undefined") {
      return this.createInitialSnapshot();
    }
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      const snap = this.createInitialSnapshot();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snap));
      return snap;
    }
    try {
      const parsed = JSON.parse(raw) as CrmSnapshot;
      return {
        profile: this.demoProfile,
        businesses: parsed.businesses ?? [],
        orders: parsed.orders ?? [],
        notes: parsed.notes ?? [],
        activityLogs: parsed.activityLogs ?? [],
      };
    } catch {
      const snap = this.createInitialSnapshot();
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snap));
      return snap;
    }
  }

  private writeStore(snapshot: CrmSnapshot) {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(snapshot));
    }
  }

  private appendActivity(
    snap: CrmSnapshot,
    params: Omit<ActivityLog, "id" | "actor_id" | "created_at">
  ) {
    const log: ActivityLog = {
      ...params,
      id: generateId(),
      actor_id: this.demoProfile.id,
      created_at: new Date().toISOString(),
    };
    snap.activityLogs = [log, ...snap.activityLogs].slice(0, 100);
  }

  async fetchAll(): Promise<CrmSnapshot> {
    return this.readStore();
  }

  async createBusiness(input: BusinessInput): Promise<Business> {
    const snap = this.readStore();
    const now = new Date().toISOString();
    const created: Business = {
      ...input,
      id: generateId(),
      is_demo: Boolean(input.is_demo),
      created_by: this.demoProfile.id,
      created_at: now,
      updated_at: now,
    };
    snap.businesses = [created, ...snap.businesses];
    this.appendActivity(snap, {
      business_id: created.id,
      entity_type: "business",
      entity_id: created.id,
      action: "created",
      summary: `Created business '${created.name}' in ${created.city}, ${created.country}`,
      metadata: {},
    });
    this.writeStore(snap);
    return created;
  }

  async updateBusiness(id: string, input: BusinessInput): Promise<Business> {
    const snap = this.readStore();
    const existing = snap.businesses.find((b) => b.id === id);
    if (!existing) throw new Error("Business not found");
    const updated: Business = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString(),
    };
    snap.businesses = snap.businesses.map((b) => (b.id === id ? updated : b));
    this.appendActivity(snap, {
      business_id: updated.id,
      entity_type: "business",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated business profile for '${updated.name}'`,
      metadata: {},
    });
    this.writeStore(snap);
    return updated;
  }

  async deleteBusiness(id: string, name: string): Promise<void> {
    const snap = this.readStore();
    snap.businesses = snap.businesses.filter((b) => b.id !== id);
    snap.orders = snap.orders.filter((o) => o.business_id !== id);
    snap.notes = snap.notes.filter((n) => n.business_id !== id);
    this.appendActivity(snap, {
      business_id: null,
      entity_type: "business",
      entity_id: id,
      action: "deleted",
      summary: `Deleted business '${name}' and its linked records`,
      metadata: {},
    });
    this.writeStore(snap);
  }

  async batchImportBusinesses(inputs: BusinessInput[]): Promise<Business[]> {
    const snap = this.readStore();
    const now = new Date().toISOString();
    const created = inputs.map((input) => ({
      ...input,
      id: generateId(),
      is_demo: Boolean(input.is_demo),
      created_by: this.demoProfile.id,
      created_at: now,
      updated_at: now,
    }));
    snap.businesses = [...created, ...snap.businesses];
    this.appendActivity(snap, {
      business_id: null,
      entity_type: "import",
      entity_id: null,
      action: "batch_imported",
      summary: `Imported ${created.length} business${created.length === 1 ? "" : "es"} from file`,
      metadata: { count: created.length },
    });
    this.writeStore(snap);
    return created;
  }

  async createOrder(input: OrderInput): Promise<Order> {
    const snap = this.readStore();
    const now = new Date().toISOString();
    const created: Order = {
      ...input,
      id: generateId(),
      created_by: this.demoProfile.id,
      created_at: now,
      updated_at: now,
    };
    snap.orders = [created, ...snap.orders];
    this.appendActivity(snap, {
      business_id: created.business_id,
      entity_type: "order",
      entity_id: created.id,
      action: "created",
      summary: `Created order '${created.title}' (${created.quantity}x ${created.product_name})`,
      metadata: {},
    });
    this.writeStore(snap);
    return created;
  }

  async updateOrder(id: string, input: OrderInput): Promise<Order> {
    const snap = this.readStore();
    const existing = snap.orders.find((o) => o.id === id);
    if (!existing) throw new Error("Order not found");
    const updated: Order = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString(),
    };
    snap.orders = snap.orders.map((o) => (o.id === id ? updated : o));
    this.appendActivity(snap, {
      business_id: updated.business_id,
      entity_type: "order",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated order '${updated.title}' (${updated.status})`,
      metadata: {},
    });
    this.writeStore(snap);
    return updated;
  }

  async updateOrderStatus(id: string, status: OrderStatus): Promise<Order> {
    const snap = this.readStore();
    const existing = snap.orders.find((o) => o.id === id);
    if (!existing) throw new Error("Order not found");
    const updated: Order = {
      ...existing,
      status,
      updated_at: new Date().toISOString(),
    };
    snap.orders = snap.orders.map((o) => (o.id === id ? updated : o));
    this.appendActivity(snap, {
      business_id: updated.business_id,
      entity_type: "order",
      entity_id: updated.id,
      action: "status_changed",
      summary: `Changed order '${updated.title}' status to ${status}`,
      metadata: {},
    });
    this.writeStore(snap);
    return updated;
  }

  async deleteOrder(id: string, title: string, businessId: string): Promise<void> {
    const snap = this.readStore();
    snap.orders = snap.orders.filter((o) => o.id !== id);
    this.appendActivity(snap, {
      business_id: businessId,
      entity_type: "order",
      entity_id: id,
      action: "deleted",
      summary: `Deleted order '${title}'`,
      metadata: {},
    });
    this.writeStore(snap);
  }

  async createNote(input: NoteInput): Promise<Note> {
    const snap = this.readStore();
    const now = new Date().toISOString();
    const created: Note = {
      ...input,
      id: generateId(),
      created_by: this.demoProfile.id,
      created_at: now,
      updated_at: now,
    };
    snap.notes = [created, ...snap.notes];
    this.appendActivity(snap, {
      business_id: created.business_id,
      entity_type: "note",
      entity_id: created.id,
      action: "created",
      summary: `Added ${created.priority.toLowerCase()}-priority note '${created.title}'`,
      metadata: {},
    });
    this.writeStore(snap);
    return created;
  }

  async updateNote(id: string, input: NoteInput): Promise<Note> {
    const snap = this.readStore();
    const existing = snap.notes.find((n) => n.id === id);
    if (!existing) throw new Error("Note not found");
    const updated: Note = {
      ...existing,
      ...input,
      updated_at: new Date().toISOString(),
    };
    snap.notes = snap.notes.map((n) => (n.id === id ? updated : n));
    this.appendActivity(snap, {
      business_id: updated.business_id,
      entity_type: "note",
      entity_id: updated.id,
      action: "updated",
      summary: `Updated note '${updated.title}'`,
      metadata: {},
    });
    this.writeStore(snap);
    return updated;
  }

  async toggleNoteStatus(id: string, status: NoteStatus): Promise<Note> {
    const snap = this.readStore();
    const existing = snap.notes.find((n) => n.id === id);
    if (!existing) throw new Error("Note not found");
    const updated: Note = {
      ...existing,
      status,
      updated_at: new Date().toISOString(),
    };
    snap.notes = snap.notes.map((n) => (n.id === id ? updated : n));
    this.appendActivity(snap, {
      business_id: updated.business_id,
      entity_type: "note",
      entity_id: updated.id,
      action: status === "Completed" ? "completed" : "reopened",
      summary: `${status === "Completed" ? "Completed" : "Reopened"} note '${updated.title}'`,
      metadata: {},
    });
    this.writeStore(snap);
    return updated;
  }

  async deleteNote(id: string, title: string, businessId: string): Promise<void> {
    const snap = this.readStore();
    snap.notes = snap.notes.filter((n) => n.id !== id);
    this.appendActivity(snap, {
      business_id: businessId,
      entity_type: "note",
      entity_id: id,
      action: "deleted",
      summary: `Deleted note '${title}'`,
      metadata: {},
    });
    this.writeStore(snap);
  }

  async loadDemoDataset(): Promise<void> {
    const demo = createDemoDataset(this.demoProfile.id);
    this.writeStore({
      profile: this.demoProfile,
      ...demo,
    });
  }
}
