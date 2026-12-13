"use client";

import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  Building2,
  CalendarClock,
  CheckCircle2,
  Circle,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Flame,
  LayoutDashboard,
  MapPin,
  StickyNote,
  X,
} from "lucide-react";
import {
  ORDER_STATUS_STYLES,
  PRIORITY_STYLES,
} from "@/lib/constants";
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
} from "@/lib/format";
import type {
  ActivityLog,
  Business,
  Note,
  NoteStatus,
  Order,
} from "@/types/crm";

interface DashboardViewProps {
  businesses: Business[];
  orders: Order[];
  notes: Note[];
  activityLogs: ActivityLog[];
  isAdmin: boolean;
  onClose: () => void;
  onSelectCityOnGlobe: (city: string) => void;
  onSelectBusiness: (business: Business, tab?: "overview" | "orders" | "notes") => void;
  onToggleNoteStatus: (noteId: string, nextStatus: NoteStatus) => void;
}

const STATUS_CHART_COLORS: Record<string, string> = {
  Pending: "#F59E0B",
  "In Progress": "#00D4FF",
  Completed: "#10B981",
  Cancelled: "#FB7185",
};

export function DashboardView({
  businesses,
  orders,
  notes,
  activityLogs,
  isAdmin,
  onClose,
  onSelectCityOnGlobe,
  onSelectBusiness,
  onToggleNoteStatus,
}: DashboardViewProps) {
  const businessMap = useMemo(
    () => new Map(businesses.map((b) => [b.id, b])),
    [businesses]
  );

  const stats = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === "Pending").length;
    const completedOrders = orders.filter(
      (o) => o.status === "Completed"
    ).length;
    const openNotes = notes.filter((n) => n.status === "Open").length;
    const highPriorityNotes = notes.filter(
      (n) => n.status === "Open" && n.priority === "High"
    ).length;
    const highPriorityOrders = orders.filter(
      (o) =>
        (o.status === "Pending" || o.status === "In Progress") &&
        (o.priority === "High" || o.priority === "Urgent")
    ).length;

    return {
      totalBusinesses: businesses.length,
      totalOrders: orders.length,
      pendingOrders,
      completedOrders,
      openNotes,
      highPriorityTasks: highPriorityNotes + highPriorityOrders,
    };
  }, [businesses, orders, notes]);

  const orderStatusChartData = useMemo(() => {
    const statuses = ["Pending", "In Progress", "Completed", "Cancelled"] as const;
    return statuses.map((status) => ({
      status,
      count: orders.filter((o) => o.status === status).length,
      fill: STATUS_CHART_COLORS[status],
    }));
  }, [orders]);

  const cityDistributionData = useMemo(() => {
    const counts = new Map<string, number>();
    businesses.forEach((b) => {
      counts.set(b.city, (counts.get(b.city) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([city, count]) => ({ city, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [businesses]);

  const latestOrders = useMemo(() => orders.slice(0, 6), [orders]);

  const upcomingDeliveries = useMemo(() => {
    return orders
      .filter(
        (o) =>
          Boolean(o.delivery_date) &&
          o.status !== "Completed" &&
          o.status !== "Cancelled"
      )
      .sort((a, b) =>
        (a.delivery_date ?? "").localeCompare(b.delivery_date ?? "")
      )
      .slice(0, 6);
  }, [orders]);

  const latestNotes = useMemo(() => notes.slice(0, 6), [notes]);
  const recentActivities = useMemo(
    () => activityLogs.slice(0, 8),
    [activityLogs]
  );

  const kpis = [
    {
      label: "Total Businesses",
      value: stats.totalBusinesses,
      icon: Building2,
      accent: "text-cyan-400 bg-cyan-500/15 border-cyan-400/30",
    },
    {
      label: "Total Orders",
      value: stats.totalOrders,
      icon: ClipboardList,
      accent: "text-blue-400 bg-blue-500/15 border-blue-400/30",
    },
    {
      label: "Pending Orders",
      value: stats.pendingOrders,
      icon: Clock,
      accent: "text-amber-400 bg-amber-500/15 border-amber-400/30",
    },
    {
      label: "Completed Orders",
      value: stats.completedOrders,
      icon: ClipboardCheck,
      accent: "text-emerald-400 bg-emerald-500/15 border-emerald-400/30",
    },
    {
      label: "Open Notes",
      value: stats.openNotes,
      icon: StickyNote,
      accent: "text-indigo-400 bg-indigo-500/15 border-indigo-400/30",
    },
    {
      label: "High Priority Tasks",
      value: stats.highPriorityTasks,
      icon: Flame,
      accent: "text-rose-400 bg-rose-500/15 border-rose-400/30",
    },
  ];

  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="absolute inset-0 z-20 p-4 sm:p-6 overflow-y-auto bg-[#070B14]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto space-y-6 pb-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <LayoutDashboard className="w-6 h-6 text-cyan-400" />
              <span>Executive CRM Dashboard</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Live operational telemetry across all commercial locations, orders,
              deliveries, and notes.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-xs font-medium text-slate-200 flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            <span>Back to 3D Globe</span>
          </button>
        </div>

        {/* 6 KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3.5">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="glass-panel rounded-2xl p-4 border border-white/10 flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-400">
                    {kpi.label}
                  </span>
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center ${kpi.accent}`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div className="font-display text-2xl font-bold text-white">
                  {kpi.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Orders Overview Chart */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Orders Overview
                </h2>
                <p className="text-[11px] text-slate-400">
                  Distribution across fulfillment lifecycle statuses
                </p>
              </div>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={orderStatusChartData}
                  margin={{ top: 8, right: 12, left: -16, bottom: 4 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.12)"
                  />
                  <XAxis
                    dataKey="status"
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    stroke="#94A3B8"
                    fontSize={11}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(56,189,248,0.08)" }}
                    contentStyle={{
                      backgroundColor: "#0B1220",
                      borderColor: "rgba(0,212,255,0.35)",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#F8FAFC",
                    }}
                  />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {orderStatusChartData.map((entry) => (
                      <Cell key={entry.status} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Business Distribution by City */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-sm font-semibold text-white">
                  Business Distribution by City
                </h2>
                <p className="text-[11px] text-slate-400">
                  Click any city pill below to fly and filter on the 3D globe
                </p>
              </div>
            </div>

            {cityDistributionData.length === 0 ? (
              <div className="h-60 flex items-center justify-center text-xs text-slate-400">
                Add businesses to visualize geographic city distribution.
              </div>
            ) : (
              <>
                <div className="h-48 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={cityDistributionData}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(148,163,184,0.12)"
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        stroke="#94A3B8"
                        fontSize={11}
                      />
                      <YAxis
                        type="category"
                        dataKey="city"
                        width={95}
                        stroke="#CBD5E1"
                        fontSize={11}
                      />
                      <Tooltip
                        cursor={{ fill: "rgba(56,189,248,0.08)" }}
                        contentStyle={{
                          backgroundColor: "#0B1220",
                          borderColor: "rgba(0,212,255,0.35)",
                          borderRadius: "12px",
                          fontSize: "12px",
                          color: "#F8FAFC",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="#00D4FF"
                        radius={[0, 8, 8, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-2 flex flex-wrap gap-1.5">
                  {cityDistributionData.map((c) => (
                    <button
                      key={c.city}
                      type="button"
                      onClick={() => onSelectCityOnGlobe(c.city)}
                      className="px-2.5 py-1 rounded-full bg-slate-900/80 hover:bg-cyan-500/20 border border-white/10 hover:border-cyan-400/40 text-[11px] text-slate-200 flex items-center gap-1 transition cursor-pointer"
                    >
                      <MapPin className="w-3 h-3 text-cyan-400" />
                      <span>
                        {c.city} ({c.count})
                      </span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Operational Feeds: Latest Orders, Upcoming Deliveries, Latest Notes, Recent Activities */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Latest Orders */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-cyan-400" />
              <span>Latest Orders</span>
            </h2>
            {latestOrders.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No orders created yet.
              </p>
            ) : (
              <div className="space-y-2">
                {latestOrders.map((order) => {
                  const biz = businessMap.get(order.business_id);
                  return (
                    <div
                      key={order.id}
                      className="glass-card rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {order.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {biz ? (
                            <button
                              type="button"
                              onClick={() => onSelectBusiness(biz, "orders")}
                              className="text-cyan-300 hover:underline cursor-pointer"
                            >
                              {biz.name}
                            </button>
                          ) : (
                            "Unknown"
                          )}{" "}
                          · {order.quantity}× {order.product_name}{" "}
                          {order.price !== null
                            ? `(${formatCurrency(order.price)})`
                            : ""}
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                          ORDER_STATUS_STYLES[order.status]
                        }`}
                      >
                        {order.status}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Upcoming Deliveries */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-blue-400" />
              <span>Upcoming Deliveries</span>
            </h2>
            {upcomingDeliveries.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No scheduled upcoming deliveries.
              </p>
            ) : (
              <div className="space-y-2">
                {upcomingDeliveries.map((order) => {
                  const biz = businessMap.get(order.business_id);
                  const isOverdue =
                    Boolean(order.delivery_date) &&
                    (order.delivery_date ?? "") < todayIso;
                  return (
                    <div
                      key={order.id}
                      className="glass-card rounded-xl p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {order.title}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {biz?.name ?? "Unknown"} · {order.product_name}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-xs font-semibold ${
                            isOverdue ? "text-rose-300" : "text-cyan-300"
                          }`}
                        >
                          {formatDate(order.delivery_date)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {isOverdue ? "Overdue" : order.priority}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Latest Notes */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-amber-400" />
              <span>Latest Notes</span>
            </h2>
            {latestNotes.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No notes recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {latestNotes.map((note) => {
                  const biz = businessMap.get(note.business_id);
                  const isCompleted = note.status === "Completed";
                  return (
                    <div
                      key={note.id}
                      className="glass-card rounded-xl p-3 flex items-start justify-between gap-3"
                    >
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          disabled={!isAdmin}
                          onClick={() =>
                            onToggleNoteStatus(
                              note.id,
                              isCompleted ? "Open" : "Completed"
                            )
                          }
                          className="mt-0.5 text-cyan-400 hover:text-cyan-300 cursor-pointer disabled:cursor-default shrink-0"
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-semibold truncate ${
                              isCompleted
                                ? "line-through text-slate-400"
                                : "text-white"
                            }`}
                          >
                            {note.title}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {biz ? (
                              <button
                                type="button"
                                onClick={() => onSelectBusiness(biz, "notes")}
                                className="text-cyan-300 hover:underline cursor-pointer"
                              >
                                {biz.name}
                              </button>
                            ) : (
                              "Unknown"
                            )}{" "}
                            · {formatDate(note.created_at)}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                          PRIORITY_STYLES[note.priority]
                        }`}
                      >
                        {note.priority}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Activities */}
          <div className="glass-panel rounded-2xl p-5 border border-white/10 space-y-3">
            <h2 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span>Recent Activities</span>
            </h2>
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">
                No activity logs recorded yet.
              </p>
            ) : (
              <div className="space-y-2">
                {recentActivities.map((log) => (
                  <div
                    key={log.id}
                    className="glass-card rounded-xl p-3 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-slate-200 leading-snug">
                        {log.summary}
                      </p>
                      <span className="inline-block mt-1 text-[10px] uppercase tracking-wider text-cyan-300">
                        {log.entity_type} · {log.action}
                      </span>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {formatRelativeTime(log.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
