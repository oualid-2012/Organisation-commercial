"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  ClipboardList,
  Edit3,
  History,
  MapPin,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  ORDER_PRIORITIES,
  ORDER_STATUSES,
  ORDER_STATUS_STYLES,
  PRIORITY_STYLES,
} from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Business, Order, OrderStatus } from "@/types/crm";

interface OrdersManagerViewProps {
  businesses: Business[];
  orders: Order[];
  isAdmin: boolean;
  onClose: () => void;
  onAddOrder: () => void;
  onEditOrder: (order: Order) => void;
  onChangeStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (order: Order) => void;
  onJumpToBusiness: (business: Business) => void;
}

export function OrdersManagerView({
  businesses,
  orders,
  isAdmin,
  onClose,
  onAddOrder,
  onEditOrder,
  onChangeStatus,
  onDeleteOrder,
  onJumpToBusiness,
}: OrdersManagerViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [businessFilter, setBusinessFilter] = useState("All");
  const [showHistoryOnly, setShowHistoryOnly] = useState(false);

  const businessMap = useMemo(
    () => new Map(businesses.map((b) => [b.id, b])),
    [businesses]
  );

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const biz = businessMap.get(o.business_id);
      if (showHistoryOnly) {
        if (o.status !== "Completed" && o.status !== "Cancelled") return false;
      } else if (statusFilter !== "All" && o.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "All" && o.priority !== priorityFilter) {
        return false;
      }
      if (businessFilter !== "All" && o.business_id !== businessFilter) {
        return false;
      }
      if (q) {
        const hay = `${o.title} ${o.product_name} ${biz?.name ?? ""} ${
          biz?.city ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    orders,
    businessMap,
    search,
    statusFilter,
    priorityFilter,
    businessFilter,
    showHistoryOnly,
  ]);

  return (
    <div className="absolute inset-0 z-20 p-4 sm:p-6 overflow-y-auto bg-[#070B14]/88 backdrop-blur-md">
      <div className="max-w-6xl mx-auto space-y-5 pb-8">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <ClipboardList className="w-6 h-6 text-cyan-400" />
              <span>Order Management</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Track commercial orders, fulfillment statuses, delivery timelines,
              and order history across all registered businesses.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHistoryOnly((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition cursor-pointer ${
                showHistoryOnly
                  ? "bg-blue-500/20 text-blue-200 border-blue-400/40"
                  : "bg-slate-900/80 text-slate-300 border-white/10 hover:text-white"
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{showHistoryOnly ? "Order History" : "View History"}</span>
            </button>

            {isAdmin && (
              <button
                type="button"
                onClick={onAddOrder}
                disabled={businesses.length === 0}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Order</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Globe</span>
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="glass-panel rounded-2xl p-4 border border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order, product, business..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/50"
            />
          </div>

          <select
            value={statusFilter}
            disabled={showHistoryOnly}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 disabled:opacity-50"
          >
            <option value="All">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200"
          >
            <option value="All">All Priorities</option>
            {ORDER_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={businessFilter}
            onChange={(e) => setBusinessFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200"
          >
            <option value="All">All Businesses ({businesses.length})</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Orders Table */}
        <div className="glass-panel rounded-2xl border border-white/10 overflow-hidden">
          {filteredOrders.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-white">
                No orders match your filters
              </div>
              <p className="text-xs text-slate-400">
                Try clearing filters or create a new order for a registered
                business.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-white/10 bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-4">Order / Product</th>
                    <th className="py-3 px-4">Business</th>
                    <th className="py-3 px-4">Qty / Price</th>
                    <th className="py-3 px-4">Dates</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Status</th>
                    {isAdmin && <th className="py-3 px-4 text-right">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredOrders.map((order) => {
                    const biz = businessMap.get(order.business_id);
                    return (
                      <tr
                        key={order.id}
                        className="hover:bg-white/[0.03] transition"
                      >
                        <td className="py-3 px-4">
                          <div className="font-semibold text-white">
                            {order.title}
                          </div>
                          <div className="text-[11px] text-cyan-300">
                            {order.product_name}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          {biz ? (
                            <button
                              type="button"
                              onClick={() => onJumpToBusiness(biz)}
                              className="inline-flex items-center gap-1.5 text-slate-200 hover:text-cyan-300 transition cursor-pointer"
                            >
                              <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                              <span className="font-medium">{biz.name}</span>
                            </button>
                          ) : (
                            <span className="text-slate-500">Unknown</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="text-white font-medium">
                            {order.quantity} units
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatCurrency(order.price)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-300">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            <span>Ord: {formatDate(order.order_date)}</span>
                          </div>
                          <div className="text-slate-400 mt-0.5">
                            Del: {formatDate(order.delivery_date)}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                              PRIORITY_STYLES[order.priority]
                            }`}
                          >
                            {order.priority}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          {isAdmin ? (
                            <select
                              value={order.status}
                              onChange={(e) =>
                                onChangeStatus(
                                  order.id,
                                  e.target.value as OrderStatus
                                )
                              }
                              className={`px-2 py-1 rounded-lg text-[11px] font-medium border bg-slate-950/90 cursor-pointer ${
                                ORDER_STATUS_STYLES[order.status]
                              }`}
                            >
                              {ORDER_STATUSES.map((s) => (
                                <option
                                  key={s}
                                  value={s}
                                  className="bg-slate-900 text-white"
                                >
                                  {s}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                                ORDER_STATUS_STYLES[order.status]
                              }`}
                            >
                              {order.status}
                            </span>
                          )}
                        </td>
                        {isAdmin && (
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onEditOrder(order)}
                                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                                title="Edit order"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteOrder(order)}
                                className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                                title="Delete order"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
