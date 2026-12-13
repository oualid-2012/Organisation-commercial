"use client";

import { useState } from "react";
import {
  Calendar,
  ClipboardList,
  Copy,
  Edit3,
  ExternalLink,
  History,
  Info,
  MapPin,
  Navigation,
  Phone,
  StickyNote,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { BusinessOrdersTab } from "@/components/business/BusinessOrdersTab";
import { BusinessNotesTab } from "@/components/business/BusinessNotesTab";
import { getCategoryColor } from "@/lib/constants";
import {
  formatCoordinates,
  formatDate,
  formatDateTime,
} from "@/lib/format";
import type {
  ActivityLog,
  Business,
  DetailTab,
  Note,
  NoteStatus,
  Order,
  OrderStatus,
} from "@/types/crm";

interface BusinessDetailSidebarProps {
  business: Business | null;
  activeTab: DetailTab;
  onChangeTab: (tab: DetailTab) => void;
  orders: Order[];
  notes: Note[];
  activityLogs: ActivityLog[];
  isAdmin: boolean;
  onClose: () => void;
  onFlyTo: (business: Business) => void;
  onEditBusiness: (business: Business) => void;
  onDeleteBusiness: (business: Business) => void;
  onAddOrder: (businessId: string) => void;
  onEditOrder: (order: Order) => void;
  onChangeOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (order: Order) => void;
  onAddNote: (businessId: string) => void;
  onEditNote: (note: Note) => void;
  onToggleNoteStatus: (noteId: string, nextStatus: NoteStatus) => void;
  onDeleteNote: (note: Note) => void;
  onCopySuccess: (text: string) => void;
}

export function BusinessDetailSidebar({
  business,
  activeTab,
  onChangeTab,
  orders,
  notes,
  activityLogs,
  isAdmin,
  onClose,
  onFlyTo,
  onEditBusiness,
  onDeleteBusiness,
  onAddOrder,
  onEditOrder,
  onChangeOrderStatus,
  onDeleteOrder,
  onAddNote,
  onEditNote,
  onToggleNoteStatus,
  onDeleteNote,
  onCopySuccess,
}: BusinessDetailSidebarProps) {
  const [copied, setCopied] = useState(false);

  if (!business) return null;

  const businessOrders = orders.filter((o) => o.business_id === business.id);
  const businessNotes = notes.filter((n) => n.business_id === business.id);
  const businessLogs = activityLogs.filter(
    (l) => l.business_id === business.id
  );
  const categoryColor = getCategoryColor(business.category);

  async function handleCopyCoords() {
    if (!business) return;
    const coordStr = `${business.latitude}, ${business.longitude}`;
    try {
      await navigator.clipboard.writeText(coordStr);
      setCopied(true);
      onCopySuccess(coordStr);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  }

  const tabs: Array<{
    id: DetailTab;
    label: string;
    icon: typeof Info;
    count?: number;
  }> = [
    { id: "overview", label: "Overview", icon: Info },
    {
      id: "orders",
      label: "Orders",
      icon: ClipboardList,
      count: businessOrders.length,
    },
    {
      id: "notes",
      label: "Notes",
      icon: StickyNote,
      count: businessNotes.length,
    },
    {
      id: "history",
      label: "History",
      icon: History,
      count: businessLogs.length,
    },
  ];

  return (
    <aside className="fixed lg:relative z-30 top-14 lg:top-0 bottom-12 lg:bottom-0 right-0 w-96 max-w-[94vw] h-[calc(100%-6.5rem)] lg:h-full glass-panel border-l border-white/10 flex flex-col shrink-0 shadow-2xl">
      {/* Header */}
      <div className="p-4 border-b border-white/10 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor: categoryColor,
                  boxShadow: `0 0 10px ${categoryColor}`,
                }}
              />
              <h2 className="font-display text-base font-bold text-white truncate">
                {business.name}
              </h2>
              {business.is_demo && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[9px] font-semibold">
                  DEMO
                </span>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-1 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">
                {business.city}, {business.country}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-white/10 text-slate-400 hover:text-white transition cursor-pointer shrink-0"
            title="Close details"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Action Strip */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onFlyTo(business)}
            className="flex-1 px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-xs font-medium flex items-center justify-center gap-1.5 transition cursor-pointer"
          >
            <Navigation className="w-3.5 h-3.5" />
            <span>Fly To</span>
          </button>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${business.latitude},${business.longitude}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-medium flex items-center justify-center gap-1.5 transition"
            title="Open exact location in Google Maps"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Google Maps</span>
          </a>
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onEditBusiness(business)}
                className="px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-blue-400" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteBusiness(business)}
                className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-rose-500/20 border border-white/10 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                title="Delete Business"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>

        {/* 4 Tabs */}
        <div className="grid grid-cols-4 gap-1 p-1 rounded-xl bg-slate-900/80 border border-white/10">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`py-1.5 px-1 rounded-lg text-[11px] font-medium flex items-center justify-center gap-1 transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Icon className="w-3 h-3 shrink-0" />
                <span className="truncate">{t.label}</span>
                {t.count !== undefined && (
                  <span
                    className={`text-[9px] px-1 rounded-full ${
                      active ? "bg-white/20 text-white" : "bg-white/10 text-slate-300"
                    }`}
                  >
                    {t.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "overview" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="glass-card rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Orders
                </div>
                <div className="mt-1 text-lg font-bold text-white">
                  {businessOrders.length}
                </div>
                <div className="text-[10px] text-cyan-300">
                  {
                    businessOrders.filter(
                      (o) => o.status === "Pending" || o.status === "In Progress"
                    ).length
                  }{" "}
                  active
                </div>
              </div>
              <div className="glass-card rounded-xl p-3">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Notes
                </div>
                <div className="mt-1 text-lg font-bold text-white">
                  {businessNotes.length}
                </div>
                <div className="text-[10px] text-amber-300">
                  {businessNotes.filter((n) => n.status === "Open").length} open
                </div>
              </div>
            </div>

            <div className="glass-card rounded-xl p-3.5 space-y-3 text-xs">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  Full Address
                </div>
                <div className="text-slate-200 leading-relaxed">
                  {business.address}
                  <br />
                  {business.city}, {business.country}
                </div>
              </div>

              <div className="pt-2.5 border-t border-white/10">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                  GPS Coordinates
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-code text-[11px] text-cyan-300">
                    {formatCoordinates(business.latitude, business.longitude)}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyCoords}
                    className="px-2 py-1 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-[10px] text-slate-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    <span>{copied ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="text-[10px] font-mono-code text-slate-500 mt-0.5">
                  {business.latitude.toFixed(6)}, {business.longitude.toFixed(6)}
                </div>
              </div>

              <div className="pt-2.5 border-t border-white/10 grid grid-cols-1 gap-2.5">
                <div className="flex items-center gap-2 text-slate-200">
                  <User className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                  <span className="text-slate-400">Contact:</span>
                  <span className="font-medium truncate">
                    {business.contact_person || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-200">
                  <Phone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                  <span className="text-slate-400">Phone:</span>
                  <span className="font-medium truncate">
                    {business.phone || "—"}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-200">
                  <Tag className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                  <span className="text-slate-400">Category:</span>
                  <span className="font-medium">{business.category}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-200">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="text-slate-400">Created:</span>
                  <span>{formatDate(business.created_at)}</span>
                </div>
              </div>

              {business.description && (
                <div className="pt-2.5 border-t border-white/10">
                  <div className="text-[10px] uppercase tracking-wider text-slate-400 mb-1">
                    Description
                  </div>
                  <p className="text-slate-300 leading-relaxed whitespace-pre-line">
                    {business.description}
                  </p>
                </div>
              )}

              <div className="pt-2 border-t border-white/10 text-[10px] font-mono-code text-slate-500 truncate">
                ID: {business.id}
              </div>
            </div>
          </div>
        )}

        {activeTab === "orders" && (
          <BusinessOrdersTab
            orders={businessOrders}
            isAdmin={isAdmin}
            onAddOrder={() => onAddOrder(business.id)}
            onEditOrder={onEditOrder}
            onChangeStatus={onChangeOrderStatus}
            onDeleteOrder={onDeleteOrder}
          />
        )}

        {activeTab === "notes" && (
          <BusinessNotesTab
            notes={businessNotes}
            isAdmin={isAdmin}
            onAddNote={() => onAddNote(business.id)}
            onEditNote={onEditNote}
            onToggleStatus={onToggleNoteStatus}
            onDeleteNote={onDeleteNote}
          />
        )}

        {activeTab === "history" && (
          <div className="space-y-2.5">
            {businessLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No recorded activity history for this business yet.
              </div>
            ) : (
              businessLogs.map((log) => (
                <div
                  key={log.id}
                  className="glass-card rounded-xl p-3 border border-white/10 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/25">
                      {log.entity_type} · {log.action}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {formatDateTime(log.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {log.summary}
                  </p>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
