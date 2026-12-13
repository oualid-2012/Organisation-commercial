"use client";

import { useState, type FormEvent } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { NOTE_PRIORITIES, NOTE_STATUSES } from "@/lib/constants";
import { noteSchema } from "@/lib/validators";
import type {
  Business,
  Note,
  NoteInput,
  NotePriority,
  NoteStatus,
} from "@/types/crm";

interface NoteFormModalProps {
  open: boolean;
  businesses: Business[];
  defaultBusinessId?: string | null;
  editingNote: Note | null;
  onClose: () => void;
  onSubmit: (input: NoteInput, editingId: string | null) => Promise<void>;
}

export function NoteFormModal({
  open,
  businesses,
  defaultBusinessId,
  editingNote,
  onClose,
  onSubmit,
}: NoteFormModalProps) {
  const [businessId, setBusinessId] = useState(
    () => editingNote?.business_id ?? defaultBusinessId ?? businesses[0]?.id ?? ""
  );
  const [title, setTitle] = useState(() => editingNote?.title ?? "");
  const [description, setDescription] = useState(
    () => editingNote?.description ?? ""
  );
  const [priority, setPriority] = useState<NotePriority>(
    () => editingNote?.priority ?? "Medium"
  );
  const [status, setStatus] = useState<NoteStatus>(
    () => editingNote?.status ?? "Open"
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsed = noteSchema.safeParse({
      business_id: businessId,
      title,
      description,
      priority,
      status,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || "Invalid note fields");
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit(parsed.data, editingNote?.id ?? null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save note");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="w-full max-w-md glass-panel rounded-2xl border border-cyan-400/25 p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <h2 className="font-display text-base font-bold text-white">
            {editingNote ? "Edit Note" : "Add Business Note"}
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

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1">
              Note Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Follow up on annual renewal"
              className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as NotePriority)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              >
                {NOTE_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as NoteStatus)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/60"
              >
                {NOTE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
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
              placeholder="Action items, stakeholder notes..."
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
              <span>{editingNote ? "Save Note" : "Create Note"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
