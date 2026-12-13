"use client";

import {
  CheckCircle2,
  Circle,
  Edit3,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { NOTE_STATUS_STYLES, PRIORITY_STYLES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { Note, NoteStatus } from "@/types/crm";

interface BusinessNotesTabProps {
  notes: Note[];
  isAdmin: boolean;
  onAddNote: () => void;
  onEditNote: (note: Note) => void;
  onToggleStatus: (noteId: string, nextStatus: NoteStatus) => void;
  onDeleteNote: (note: Note) => void;
}

export function BusinessNotesTab({
  notes,
  isAdmin,
  onAddNote,
  onEditNote,
  onToggleStatus,
  onDeleteNote,
}: BusinessNotesTabProps) {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400">
          {notes.filter((n) => n.status === "Open").length} open ·{" "}
          {notes.filter((n) => n.status === "Completed").length} completed
        </span>

        {isAdmin && (
          <button
            type="button"
            onClick={onAddNote}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Note</span>
          </button>
        )}
      </div>

      {notes.length === 0 ? (
        <div className="py-10 text-center space-y-2 glass-card rounded-xl p-4">
          <StickyNote className="w-6 h-6 text-slate-400 mx-auto" />
          <div className="text-xs font-medium text-white">No notes yet</div>
          <p className="text-[11px] text-slate-400">
            Track follow-ups, site tasks, or account reminders for this
            business.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {notes.map((note) => {
            const isCompleted = note.status === "Completed";
            return (
              <div
                key={note.id}
                className={`glass-card rounded-xl p-3.5 space-y-2 transition ${
                  isCompleted ? "opacity-70" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <button
                      type="button"
                      disabled={!isAdmin}
                      onClick={() =>
                        onToggleStatus(
                          note.id,
                          isCompleted ? "Open" : "Completed"
                        )
                      }
                      className="mt-0.5 text-cyan-400 hover:text-cyan-300 disabled:opacity-50 cursor-pointer shrink-0"
                      title={
                        isCompleted ? "Reopen note" : "Mark note completed"
                      }
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <Circle className="w-4 h-4" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-semibold ${
                          isCompleted
                            ? "line-through text-slate-400"
                            : "text-white"
                        }`}
                      >
                        {note.title}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {formatDate(note.created_at)}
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

                {note.description && (
                  <p className="text-[11px] text-slate-300 leading-relaxed pl-6">
                    {note.description}
                  </p>
                )}

                <div className="pt-2 border-t border-white/10 flex items-center justify-between pl-6">
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-medium border ${
                      NOTE_STATUS_STYLES[note.status]
                    }`}
                  >
                    {note.status}
                  </span>

                  {isAdmin && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEditNote(note)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer"
                        title="Edit note"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note)}
                        className="p-1.5 rounded-lg hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 transition cursor-pointer"
                        title="Delete note"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
