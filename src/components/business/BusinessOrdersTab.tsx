"use client";

import { useState } from "react";
import {
  Calendar,
  ClipboardList,
  Edit3,
  Plus,
  Trash2,
} from "lucide-react";
import {
  ORDER_STATUSES,
  ORDER_STATUS_STYLES,
  PRIORITY_STYLES,
} from "@/lib/constants";
import { formatCurrency, formatDate } from "@/lib/format";
import type { Order, OrderStatus } from "@/types/crm";

interface BusinessOrdersTabProps {
  orders: Order[];
  isAdmin: boolean;
  onAddOrder: () => void;
  onEditOrder: (order: Order) => void;
  onChangeStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder: (order: Order) => void;
}

export function BusinessOrdersTab({
  orders,
  isAdmin,
  onAddOrder,
  onEditOrder,
  onChangeStatus,
  onDeleteOrder,
}: BusinessOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<string>("All");

  const filtered = orders.filter(
    (o) => statusFilter === "All" || o.status === statusFilter
  );

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-cyan-400/50"
        >
          <option value="All">All Statuses ({orders.length})</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        {isAdmin && (
          <button
            type="button"
            onClick={onAddOrder}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Order</span>
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="py-10 text-center space-y-2 glass-card rounded-xl p-4">
          <ClipboardList className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-xs font-medium text-white">No orders found</div>
          <p className="text-[11px] text-slate-400">
            Create an order linked to this business to track fulfillment and
            delivery dates.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((order) => (
            <div
              key={order.id}
              className="glass-card rounded-xl p-3.5 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {order.title}
                  </div>
                  <div className="text-[11px] text-cyan-300 truncate mt-0.5">
                    {order.quantity}× {order.product_name}
                    {order.price !== null
                      ? ` · ${formatCurrency(order.price)}`
                      : ""}
                  </div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                    PRIORITY_STYLES[order.priority]
                  }`}
                >
                  {order.priority}
                </span>
              </div>

              {order.description && (
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {order.description}
                </p>
              )}

              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  Ordered {formatDate(order.order_date)}
                </span>
                <span>
                  Delivery:{" "}
                  <strong className="text-slate-200">
                    {formatDate(order.delivery_date)}
                  </strong>
                </span>
              </div>

              <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
                {isAdmin ? (
                  <select
                    value={order.status}
                    onChange={(e) =>
                      onChangeStatus(order.id, e.target.value as OrderStatus)
                    }
                    className={`px-2 py-1 rounded-lg text-[11px] font-medium border bg-slate-950/90 focus:outline-none cursor-pointer ${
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

                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEditOrder(order)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                      title="Edit order"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteOrder(order)}
                      className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                      title="Delete order"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
