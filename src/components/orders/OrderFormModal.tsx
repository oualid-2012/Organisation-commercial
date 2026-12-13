"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { ORDER_PRIORITIES, ORDER_STATUSES } from "@/lib/constants";
import { todayIsoDate } from "@/lib/format";
import { orderSchema } from "@/lib/validators";
import type {
  Business,
  Order,
  OrderInput,
  OrderPriority,
  OrderStatus,
} from "@/types/crm";

interface OrderFormModalProps {
  open: boolean;
  businesses: Business[];
  defaultBusinessId?: string | null;
  editingOrder: Order | null;
  onClose: () => void;
  onSubmit: (input: OrderInput, editingId: string | null) => Promise<void>;
}

export function OrderFormModal({
  open,
  businesses,
  defaultBusinessId,
  editingOrder,
  onClose,
  onSubmit,
}: OrderFormModalProps) {
  const [businessId, setBusinessId] = useState(
    () => editingOrder?.business_id ?? defaultBusinessId ?? businesses[0]?.id ?? ""
  );
  const [title, setTitle] = useState(() => editingOrder?.title ?? "");
  const [productName, setProductName] = useState(
    () => editingOrder?.product_name ?? ""
  );
  const [quantity, setQuantity] = useState(() =>
    editingOrder ? String(editingOrder.quantity) : "1"
  );
  const [price, setPrice] = useState(() =>
    editingOrder && editingOrder.price !== null ? String(editingOrder.price) : ""
  );
  const [orderDate, setOrderDate] = useState(
    () => editingOrder?.order_date ?? todayIsoDate()
  );
  const [deliveryDate, setDeliveryDate] = useState(
    () => editingOrder?.delivery_date ?? ""
  );
  const [priority, setPriority] = useState<OrderPriority>(
    () => editingOrder?.priority ?? "Medium"
  );
  const [status, setStatus] = useState<OrderStatus>(
    () => editingOrder?.status ?? "Pending"
  );
  const [description, setDescription] = useState(
    () => editingOrder?.description ?? ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = orderSchema.safeParse({
      business_id: businessId,
      title,
      product_name: productName,
      quantity: Number(quantity),
      price: price.trim() === "" ? null : Number(price),
      order_date: orderDate,
      delivery_date: deliveryDate.trim() === "" ? null : deliveryDate,
      description,
      priority,
      status,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid order fields");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data, editingOrder?.id ?? null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
      <div className="w-full max-w-lg glass-panel rounded-2xl border border-cyan-400/25 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h2 className="font-display text-base font-bold text-white">
            {editingOrder ? "Edit Order" : "Create Commercial Order"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Business *
            </label>
            <select
              required
              value={businessId}
              onChange={(e) => setBusinessId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
            >
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Order Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Q4 Sensor Deployment"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Telemetry Node X4"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                min={1}
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Price (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min={0}
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="Optional"
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Priority *
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as OrderPriority)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              >
                {ORDER_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Status *
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Order Date *
              </label>
              <input
                type="date"
                required
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Delivery Date
              </label>
              <input
                type="date"
                value={deliveryDate}
                onChange={(e) => setDeliveryDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Fulfillment notes, shipping instructions..."
              className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 border border-white/10 text-xs font-medium text-slate-200 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{editingOrder ? "Save Order" : "Create Order"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
