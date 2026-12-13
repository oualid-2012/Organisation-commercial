"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { BusinessDetailSidebar } from "@/components/business/BusinessDetailSidebar";
import { BusinessFormModal } from "@/components/business/BusinessFormModal";
import { DeleteConfirmModal } from "@/components/common/DeleteConfirmModal";
import { ToastContainer } from "@/components/common/ToastContainer";
import { DashboardView } from "@/components/dashboard/DashboardView";
import { ImportModal } from "@/components/import/ImportModal";
import { BottomBar } from "@/components/layout/BottomBar";
import { LeftSidebar } from "@/components/layout/LeftSidebar";
import { TopBar } from "@/components/layout/TopBar";
import { GlobeMap, type GlobeMapHandle } from "@/components/map/GlobeMap";
import { NoteFormModal } from "@/components/notes/NoteFormModal";
import { NotesHubView } from "@/components/notes/NotesHubView";
import { OrderFormModal } from "@/components/orders/OrderFormModal";
import { OrdersManagerView } from "@/components/orders/OrdersManagerView";
import { exportBusinessesToCSV, exportBusinessesToXLSX } from "@/lib/export";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  LocalDemoCrmRepository,
  SupabaseCrmRepository,
  type CrmRepository,
} from "@/lib/supabase/repository";
import type {
  ActiveView,
  ActivityLog,
  Business,
  BusinessInput,
  DetailTab,
  MapProjectionMode,
  MapStyleId,
  Note,
  NoteInput,
  NoteStatus,
  Order,
  OrderInput,
  OrderStatus,
  Profile,
  ToastMessage,
} from "@/types/crm";

export function GlobeCrmApp() {
  const router = useRouter();
  const shellRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GlobeMapHandle | null>(null);

  const [repo, setRepo] = useState<CrmRepository | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Navigation & layout state
  const [activeView, setActiveView] = useState<ActiveView>("globe");
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(
    null
  );
  const [detailTab, setDetailTab] = useState<DetailTab>("overview");
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCity, setSelectedCity] = useState("All");
  const [selectedCategory, setSelectedCategory] = useState("All");

  // Map state
  const [mapStyle, setMapStyle] = useState<MapStyleId>("satellite-streets");
  const [projection, setProjection] = useState<MapProjectionMode>("globe");
  const [show3dBuildings, setShow3dBuildings] = useState(true);
  const [showClusters, setShowClusters] = useState(true);

  // Modals & Pick Location Mode
  const [businessModalOpen, setBusinessModalOpen] = useState(false);
  const [editingBusiness, setEditingBusiness] = useState<Business | null>(null);
  const [pickLocationMode, setPickLocationMode] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [defaultOrderBusinessId, setDefaultOrderBusinessId] = useState<
    string | null
  >(null);

  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [defaultNoteBusinessId, setDefaultNoteBusinessId] = useState<
    string | null
  >(null);

  const [importModalOpen, setImportModalOpen] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<
    | { type: "business"; item: Business }
    | { type: "order"; item: Order }
    | { type: "note"; item: Note }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback(
    (type: ToastMessage["type"], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const refreshData = useCallback(async (activeRepo: CrmRepository) => {
    setLoading(true);
    setLoadError(null);
    try {
      const snap = await activeRepo.fetchAll();
      setProfile(snap.profile);
      setBusinesses(snap.businesses);
      setOrders(snap.orders);
      setNotes(snap.notes);
      setActivityLogs(snap.activityLogs);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load CRM data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Initialize repository (Supabase if configured, else redirect to /login unless demo mode enabled)
  useEffect(() => {
    let cancelled = false;

    async function initialize() {
      const supabaseReady = isSupabaseConfigured();
      let activeRepo: CrmRepository | null = null;

      if (supabaseReady) {
        activeRepo = new SupabaseCrmRepository();
      } else {
        const params = new URLSearchParams(window.location.search);
        const demoRequested =
          params.get("demo") === "1" ||
          window.localStorage.getItem("globe_crm_demo_mode") === "1";

        if (demoRequested) {
          window.localStorage.setItem("globe_crm_demo_mode", "1");
          activeRepo = new LocalDemoCrmRepository();
        } else {
          router.replace("/login");
          return;
        }
      }

      try {
        const snap = await activeRepo.fetchAll();
        if (cancelled) return;
        setRepo(activeRepo);
        setProfile(snap.profile);
        setBusinesses(snap.businesses);
        setOrders(snap.orders);
        setNotes(snap.notes);
        setActivityLogs(snap.activityLogs);
        setLoadError(null);
      } catch (err) {
        if (cancelled) return;
        setRepo(activeRepo);
        setLoadError(
          err instanceof Error ? err.message : "Failed to load CRM data"
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void initialize();
    return () => {
      cancelled = true;
    };
  }, [router]);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const isDemoMode = repo?.mode === "local-demo";
  const isAdmin = isDemoMode || profile?.role === "admin";

  const filteredBusinesses = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const seen = new Set<string>();
    return businesses.filter((b) => {
      const dedupeKey = `${b.name.trim().toLowerCase()}|${b.latitude.toFixed(4)}|${b.longitude.toFixed(4)}`;
      if (seen.has(dedupeKey)) return false;
      seen.add(dedupeKey);
      if (selectedCity !== "All" && b.city !== selectedCity) return false;
      if (selectedCategory !== "All" && b.category !== selectedCategory)
        return false;
      if (q) {
        const hay = `${b.name} ${b.city} ${b.country} ${b.category} ${b.contact_person} ${b.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [businesses, searchTerm, selectedCity, selectedCategory]);

  const selectedBusiness = useMemo(
    () => businesses.find((b) => b.id === selectedBusinessId) ?? null,
    [businesses, selectedBusinessId]
  );

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => o.status === "Pending").length,
    [orders]
  );
  const openNotesCount = useMemo(
    () => notes.filter((n) => n.status === "Open").length,
    [notes]
  );
  const highPriorityTasksCount = useMemo(() => {
    const highNotes = notes.filter(
      (n) => n.status === "Open" && n.priority === "High"
    ).length;
    const highOrders = orders.filter(
      (o) =>
        (o.status === "Pending" || o.status === "In Progress") &&
        (o.priority === "High" || o.priority === "Urgent")
    ).length;
    return highNotes + highOrders;
  }, [notes, orders]);

  function handleSelectBusiness(
    business: Business,
    initialTab: DetailTab = "overview"
  ) {
    setSelectedBusinessId(business.id);
    setDetailTab(initialTab);
    setActiveView("globe");
    mapRef.current?.flyTo(business.longitude, business.latitude, 16.5);
  }

  function handleSelectCity(city: string) {
    setSelectedCity(city);
    setActiveView("globe");
    const match = businesses.find((b) => b.city === city);
    if (match) {
      mapRef.current?.flyTo(match.longitude, match.latitude, 11.5);
    }
  }

  async function handleSaveBusiness(
    input: BusinessInput,
    editingId: string | null
  ) {
    if (!repo) return;
    if (editingId) {
      const updated = await repo.updateBusiness(editingId, input);
      await refreshData(repo);
      setSelectedBusinessId(updated.id);
      mapRef.current?.flyTo(updated.longitude, updated.latitude, 16.5);
      pushToast("success", "Business updated", updated.name);
    } else {
      const created = await repo.createBusiness(input);
      await refreshData(repo);
      setSelectedBusinessId(created.id);
      setDetailTab("overview");
      setActiveView("globe");
      mapRef.current?.flyTo(created.longitude, created.latitude, 16.5);
      pushToast("success", "Business registered", created.name);
    }
  }

  async function handleBatchImport(inputs: BusinessInput[]) {
    if (!repo) return;
    const created = await repo.batchImportBusinesses(inputs);
    await refreshData(repo);
    pushToast(
      "success",
      "Import complete",
      `Imported ${created.length} business${created.length === 1 ? "" : "es"}`
    );
  }

  async function handleSaveOrder(input: OrderInput, editingId: string | null) {
    if (!repo) return;
    if (editingId) {
      const updated = await repo.updateOrder(editingId, input);
      await refreshData(repo);
      pushToast("success", "Order updated", updated.title);
    } else {
      const created = await repo.createOrder(input);
      await refreshData(repo);
      pushToast("success", "Order created", created.title);
    }
  }

  async function handleChangeOrderStatus(orderId: string, status: OrderStatus) {
    if (!repo) return;
    try {
      const updated = await repo.updateOrderStatus(orderId, status);
      await refreshData(repo);
      pushToast("info", "Order status updated", `${updated.title} → ${status}`);
    } catch (err) {
      pushToast(
        "error",
        "Failed to update order status",
        err instanceof Error ? err.message : undefined
      );
    }
  }

  async function handleSaveNote(input: NoteInput, editingId: string | null) {
    if (!repo) return;
    if (editingId) {
      const updated = await repo.updateNote(editingId, input);
      await refreshData(repo);
      pushToast("success", "Note updated", updated.title);
    } else {
      const created = await repo.createNote(input);
      await refreshData(repo);
      pushToast("success", "Note added", created.title);
    }
  }

  async function handleToggleNoteStatus(noteId: string, nextStatus: NoteStatus) {
    if (!repo) return;
    try {
      const updated = await repo.toggleNoteStatus(noteId, nextStatus);
      await refreshData(repo);
      pushToast(
        "info",
        nextStatus === "Completed" ? "Note completed" : "Note reopened",
        updated.title
      );
    } catch (err) {
      pushToast(
        "error",
        "Failed to update note",
        err instanceof Error ? err.message : undefined
      );
    }
  }

  async function handleConfirmDelete() {
    if (!repo || !deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "business") {
        await repo.deleteBusiness(deleteTarget.item.id, deleteTarget.item.name);
        if (selectedBusinessId === deleteTarget.item.id) {
          setSelectedBusinessId(null);
        }
        pushToast("success", "Business deleted", deleteTarget.item.name);
      } else if (deleteTarget.type === "order") {
        await repo.deleteOrder(
          deleteTarget.item.id,
          deleteTarget.item.title,
          deleteTarget.item.business_id
        );
        pushToast("success", "Order deleted", deleteTarget.item.title);
      } else {
        await repo.deleteNote(
          deleteTarget.item.id,
          deleteTarget.item.title,
          deleteTarget.item.business_id
        );
        pushToast("success", "Note deleted", deleteTarget.item.title);
      }
      await refreshData(repo);
      setDeleteTarget(null);
    } catch (err) {
      pushToast(
        "error",
        "Deletion failed",
        err instanceof Error ? err.message : undefined
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleLoadDemo() {
    if (!repo) return;
    try {
      await repo.loadDemoDataset();
      await refreshData(repo);
      pushToast(
        "success",
        "Demo dataset loaded",
        "All sample records are labeled [DEMO]."
      );
    } catch (err) {
      pushToast(
        "error",
        "Failed to load demo data",
        err instanceof Error ? err.message : undefined
      );
    }
  }

  async function handleSignOut() {
    if (isDemoMode) {
      window.localStorage.removeItem("globe_crm_demo_mode");
      router.push("/login");
      return;
    }
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleToggleFullscreen() {
    if (!shellRef.current) return;
    if (!document.fullscreenElement) {
      await shellRef.current.requestFullscreen();
    } else {
      await document.exitFullscreen();
    }
  }

  return (
    <div
      ref={shellRef}
      className={`h-screen w-screen overflow-hidden bg-[#070B14] text-white flex flex-col select-none ${
        theme === "light" ? "light-mode" : ""
      }`}
    >
      <TopBar
        activeView={activeView}
        onChangeView={setActiveView}
        businesses={businesses}
        orders={orders}
        profile={profile}
        isDemoMode={isDemoMode}
        isAdmin={isAdmin}
        theme={theme}
        onToggleTheme={() =>
          setTheme((prev) => (prev === "dark" ? "light" : "dark"))
        }
        onSelectBusiness={(b, tab) => handleSelectBusiness(b, tab ?? "overview")}
        onSelectCity={handleSelectCity}
        onAddBusiness={() => {
          setEditingBusiness(null);
          setPickedCoords(null);
          setBusinessModalOpen(true);
        }}
        onOpenImport={() => setImportModalOpen(true)}
        onExportCSV={() => {
          exportBusinessesToCSV(filteredBusinesses);
          pushToast("info", "Exported CSV", `${filteredBusinesses.length} businesses`);
        }}
        onExportXLSX={() => {
          exportBusinessesToXLSX(filteredBusinesses);
          pushToast("info", "Exported Excel", `${filteredBusinesses.length} businesses`);
        }}
        onSignOut={handleSignOut}
        onToggleLeftSidebar={() => setLeftSidebarOpen((v) => !v)}
      />

      {loadError && (
        <div className="px-4 py-2 bg-rose-500/15 border-b border-rose-500/30 text-xs text-rose-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{loadError}</span>
          </div>
          {repo && (
            <button
              type="button"
              onClick={() => refreshData(repo)}
              className="px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {/* Main Workspace */}
      <div className="relative flex-1 flex min-h-0 overflow-hidden">
        {activeView === "globe" && (
          <LeftSidebar
            open={leftSidebarOpen}
            onClose={() => setLeftSidebarOpen(false)}
            businesses={businesses}
            filteredBusinesses={filteredBusinesses}
            orders={orders}
            notes={notes}
            selectedBusinessId={selectedBusinessId}
            searchTerm={searchTerm}
            onSearchTermChange={setSearchTerm}
            selectedCity={selectedCity}
            onCityChange={setSelectedCity}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            loading={loading}
            isAdmin={isAdmin}
            onSelectBusiness={(b) => handleSelectBusiness(b, "overview")}
            onAddBusiness={() => {
              setEditingBusiness(null);
              setPickedCoords(null);
              setBusinessModalOpen(true);
            }}
            onLoadDemo={handleLoadDemo}
          />
        )}

        {/* Center 3D Globe + View Overlays */}
        <main className="relative flex-1 min-w-0 h-full overflow-hidden">
          <GlobeMap
            ref={mapRef}
            businesses={filteredBusinesses}
            selectedBusinessId={selectedBusinessId}
            onSelectBusiness={(b) => handleSelectBusiness(b, "overview")}
            mapStyle={mapStyle}
            projection={projection}
            show3dBuildings={show3dBuildings}
            showClusters={showClusters}
            pickLocationMode={pickLocationMode}
            onPickLocation={(coords) => {
              setPickedCoords(coords);
              setPickLocationMode(false);
              setBusinessModalOpen(true);
            }}
          />

          {activeView === "dashboard" && (
            <DashboardView
              businesses={businesses}
              orders={orders}
              notes={notes}
              activityLogs={activityLogs}
              isAdmin={isAdmin}
              onClose={() => setActiveView("globe")}
              onSelectCityOnGlobe={handleSelectCity}
              onSelectBusiness={(b, tab) =>
                handleSelectBusiness(b, tab ?? "overview")
              }
              onToggleNoteStatus={handleToggleNoteStatus}
            />
          )}

          {activeView === "orders" && (
            <OrdersManagerView
              businesses={businesses}
              orders={orders}
              isAdmin={isAdmin}
              onClose={() => setActiveView("globe")}
              onAddOrder={() => {
                setEditingOrder(null);
                setDefaultOrderBusinessId(selectedBusinessId);
                setOrderModalOpen(true);
              }}
              onEditOrder={(order) => {
                setEditingOrder(order);
                setDefaultOrderBusinessId(order.business_id);
                setOrderModalOpen(true);
              }}
              onChangeStatus={handleChangeOrderStatus}
              onDeleteOrder={(order) =>
                setDeleteTarget({ type: "order", item: order })
              }
              onJumpToBusiness={(b) => handleSelectBusiness(b, "orders")}
            />
          )}

          {activeView === "notes" && (
            <NotesHubView
              businesses={businesses}
              notes={notes}
              isAdmin={isAdmin}
              onClose={() => setActiveView("globe")}
              onAddNote={() => {
                setEditingNote(null);
                setDefaultNoteBusinessId(selectedBusinessId);
                setNoteModalOpen(true);
              }}
              onEditNote={(note) => {
                setEditingNote(note);
                setDefaultNoteBusinessId(note.business_id);
                setNoteModalOpen(true);
              }}
              onToggleStatus={handleToggleNoteStatus}
              onDeleteNote={(note) =>
                setDeleteTarget({ type: "note", item: note })
              }
              onJumpToBusiness={(b) => handleSelectBusiness(b, "notes")}
            />
          )}
        </main>

        {/* Right Selected Business Details Sidebar */}
        {activeView === "globe" && selectedBusiness && (
          <BusinessDetailSidebar
            business={selectedBusiness}
            activeTab={detailTab}
            onChangeTab={setDetailTab}
            orders={orders}
            notes={notes}
            activityLogs={activityLogs}
            isAdmin={isAdmin}
            onClose={() => setSelectedBusinessId(null)}
            onFlyTo={(b) => mapRef.current?.flyTo(b.longitude, b.latitude, 16.5)}
            onEditBusiness={(b) => {
              setEditingBusiness(b);
              setPickedCoords(null);
              setBusinessModalOpen(true);
            }}
            onDeleteBusiness={(b) =>
              setDeleteTarget({ type: "business", item: b })
            }
            onAddOrder={(businessId) => {
              setEditingOrder(null);
              setDefaultOrderBusinessId(businessId);
              setOrderModalOpen(true);
            }}
            onEditOrder={(order) => {
              setEditingOrder(order);
              setDefaultOrderBusinessId(order.business_id);
              setOrderModalOpen(true);
            }}
            onChangeOrderStatus={handleChangeOrderStatus}
            onDeleteOrder={(order) =>
              setDeleteTarget({ type: "order", item: order })
            }
            onAddNote={(businessId) => {
              setEditingNote(null);
              setDefaultNoteBusinessId(businessId);
              setNoteModalOpen(true);
            }}
            onEditNote={(note) => {
              setEditingNote(note);
              setDefaultNoteBusinessId(note.business_id);
              setNoteModalOpen(true);
            }}
            onToggleNoteStatus={handleToggleNoteStatus}
            onDeleteNote={(note) =>
              setDeleteTarget({ type: "note", item: note })
            }
            onCopySuccess={(coordStr) =>
              pushToast("info", "Coordinates copied", coordStr)
            }
          />
        )}
      </div>

      <BottomBar
        visibleBusinesses={filteredBusinesses.length}
        totalBusinesses={businesses.length}
        pendingOrders={pendingOrdersCount}
        openNotes={openNotesCount}
        highPriorityTasks={highPriorityTasksCount}
        mapStyle={mapStyle}
        onChangeMapStyle={setMapStyle}
        projection={projection}
        onToggleProjection={() =>
          setProjection((p) => (p === "globe" ? "mercator" : "globe"))
        }
        show3dBuildings={show3dBuildings}
        onToggle3dBuildings={() => setShow3dBuildings((v) => !v)}
        showClusters={showClusters}
        onToggleClusters={() => setShowClusters((v) => !v)}
        onResetCamera={() => {
          setSelectedBusinessId(null);
          mapRef.current?.resetCamera();
        }}
        onZoomIn={() => mapRef.current?.zoomIn()}
        onZoomOut={() => mapRef.current?.zoomOut()}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
      />

      {/* Modals */}
      {businessModalOpen && (
        <BusinessFormModal
          key={editingBusiness?.id ?? "new-business"}
          open={businessModalOpen}
          hidden={pickLocationMode}
          editingBusiness={editingBusiness}
          pickedCoords={pickedCoords}
          onClearPickedCoords={() => setPickedCoords(null)}
          onRequestPickOnGlobe={() => {
            setActiveView("globe");
            setPickLocationMode(true);
            pushToast(
              "info",
              "Pick coordinates on globe",
              "Click anywhere on the 3D Earth to capture latitude and longitude."
            );
          }}
          onClose={() => {
            setBusinessModalOpen(false);
            setEditingBusiness(null);
            setPickedCoords(null);
            setPickLocationMode(false);
          }}
          onSubmit={handleSaveBusiness}
        />
      )}

      {orderModalOpen && (
        <OrderFormModal
          key={editingOrder?.id ?? defaultOrderBusinessId ?? "new-order"}
          open={orderModalOpen}
          businesses={businesses}
          defaultBusinessId={defaultOrderBusinessId}
          editingOrder={editingOrder}
          onClose={() => {
            setOrderModalOpen(false);
            setEditingOrder(null);
          }}
          onSubmit={handleSaveOrder}
        />
      )}

      {noteModalOpen && (
        <NoteFormModal
          key={editingNote?.id ?? defaultNoteBusinessId ?? "new-note"}
          open={noteModalOpen}
          businesses={businesses}
          defaultBusinessId={defaultNoteBusinessId}
          editingNote={editingNote}
          onClose={() => {
            setNoteModalOpen(false);
            setEditingNote(null);
          }}
          onSubmit={handleSaveNote}
        />
      )}

      <ImportModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onImport={handleBatchImport}
      />

      <DeleteConfirmModal
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === "business"
            ? `Delete ${deleteTarget.item.name}?`
            : deleteTarget?.type === "order"
            ? `Delete order "${deleteTarget.item.title}"?`
            : deleteTarget?.type === "note"
            ? `Delete note "${deleteTarget.item.title}"?`
            : "Confirm deletion"
        }
        description={
          deleteTarget?.type === "business"
            ? "This will permanently delete the business and cascade-delete all linked orders and notes. This action cannot be undone."
            : "This record will be permanently removed from the database."
        }
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </div>
  );
}
