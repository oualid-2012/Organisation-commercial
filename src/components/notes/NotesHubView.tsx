"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Edit3,
  MapPin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from "lucide-react";
import {
  NOTE_PRIORITIES,
  NOTE_STATUSES,
  NOTE_STATUS_STYLES,
  PRIORITY_STYLES,
} from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { Business, Note, NoteStatus } from "@/types/crm";

interface NotesHubViewProps {
  businesses: Business[];
  notes: Note[];
  isAdmin: boolean;
  onClose: () => void;
  onAddNote: () => void;
  onEditNote: (note: Note) => void;
  onToggleStatus: (noteId: string, nextStatus: NoteStatus) => void;
  onDeleteNote: (note: Note) => void;
  onJumpToBusiness: (business: Business) => void;
}

export function NotesHubView({
  businesses,
  notes,
  isAdmin,
  onClose,
  onAddNote,
  onEditNote,
  onToggleStatus,
  onDeleteNote,
  onJumpToBusiness,
}: NotesHubViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [businessFilter, setBusinessFilter] = useState("All");

  const businessMap = useMemo(
    () => new Map(businesses.map((b) => [b.id, b])),
    [businesses]
  );

  const filteredNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notes.filter((n) => {
      const biz = businessMap.get(n.business_id);
      if (statusFilter !== "All" && n.status !== statusFilter) return false;
      if (priorityFilter !== "All" && n.priority !== priorityFilter)
        return false;
      if (businessFilter !== "All" && n.business_id !== businessFilter)
        return false;
      if (q) {
        const hay = `${n.title} ${n.description} ${biz?.name ?? ""} ${
          biz?.city ?? ""
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [notes, businessMap, search, statusFilter, priorityFilter, businessFilter]);

  return (
    <div className="absolute inset-0 z-20 p-4 sm:p-6 overflow-y-auto bg-[#070B14]/88 backdrop-blur-md">
      <div className="max-w-6xl mx-auto space-y-5 pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-white flex items-center gap-2.5">
              <StickyNote className="w-6 h-6 text-cyan-400" />
              <span>Notes &amp; Action Items</span>
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Manage operational reminders, priority tasks, and site follow-ups
              linked to each business.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <button
                type="button"
                onClick={onAddNote}
                disabled={businesses.length === 0}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Note</span>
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
              placeholder="Search notes or businesses..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400/50"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200"
          >
            <option value="All">All Statuses</option>
            {NOTE_STATUSES.map((s) => (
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
            {NOTE_PRIORITIES.map((p) => (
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
            <option value="All">All Businesses</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Notes Grid */}
        {filteredNotes.length === 0 ? (
          <div className="glass-panel rounded-2xl border border-white/10 py-16 text-center space-y-2">
            <StickyNote className="w-8 h-8 text-slate-500 mx-auto" />
            <div className="text-sm font-semibold text-white">
              No notes match your filters
            </div>
            <p className="text-xs text-slate-400">
              Add a note for any business or adjust your filter settings.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredNotes.map((note) => {
              const biz = businessMap.get(note.business_id);
              const isCompleted = note.status === "Completed";
              return (
                <div
                  key={note.id}
                  className={`glass-panel rounded-2xl p-4 border border-white/10 flex flex-col justify-between gap-3 ${
                    isCompleted ? "opacity-75" : ""
                  }`}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        disabled={!isAdmin}
                        onClick={() =>
                          onToggleStatus(
                            note.id,
                            isCompleted ? "Open" : "Completed"
                          )
                        }
                        className="flex items-start gap-2 text-left cursor-pointer disabled:cursor-default"
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Circle className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                        )}
                        <span
                          className={`text-sm font-semibold ${
                            isCompleted
                              ? "line-through text-slate-400"
                              : "text-white"
                          }`}
                        >
                          {note.title}
                        </span>
                      </button>

                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border shrink-0 ${
                          PRIORITY_STYLES[note.priority]
                        }`}
                      >
                        {note.priority}
                      </span>
                    </div>

                    {note.description && (
                      <p className="text-xs text-slate-300 leading-relaxed pl-6">
                        {note.description}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      {biz && (
                        <button
                          type="button"
                          onClick={() => onJumpToBusiness(biz)}
                          className="inline-flex items-center gap-1 text-[11px] text-cyan-300 hover:text-cyan-200 truncate max-w-[180px] cursor-pointer"
                        >
                          <MapPin className="w-3 h-3 shrink-0" />
                          <span className="truncate">{biz.name}</span>
                        </button>
                      )}
                      <div className="text-[10px] text-slate-500">
                        {formatDate(note.created_at)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                          NOTE_STATUS_STYLES[note.status]
                        }`}
                      >
                        {note.status}
                      </span>
                      {isAdmin && (
                        <>
                          <button
                            type="button"
                            onClick={() => onEditNote(note)}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteNote(note)}
                            className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
