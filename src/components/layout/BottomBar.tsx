"use client";

import {
  Box,
  Building2,
  ClipboardList,
  Flame,
  Globe2,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Satellite,
  StickyNote,
} from "lucide-react";
import type { MapProjectionMode, MapStyleId } from "@/types/crm";

interface BottomBarProps {
  visibleBusinesses: number;
  totalBusinesses: number;
  pendingOrders: number;
  openNotes: number;
  highPriorityTasks: number;
  mapStyle: MapStyleId;
  onChangeMapStyle: (style: MapStyleId) => void;
  projection: MapProjectionMode;
  onToggleProjection: () => void;
  show3dBuildings: boolean;
  onToggle3dBuildings: () => void;
  showClusters: boolean;
  onToggleClusters: () => void;
  onResetCamera: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function BottomBar({
  visibleBusinesses,
  totalBusinesses,
  pendingOrders,
  openNotes,
  highPriorityTasks,
  mapStyle,
  onChangeMapStyle,
  projection,
  onToggleProjection,
  show3dBuildings,
  onToggle3dBuildings,
  showClusters,
  onToggleClusters,
  onResetCamera,
  onZoomIn,
  onZoomOut,
  isFullscreen,
  onToggleFullscreen,
}: BottomBarProps) {
  return (
    <footer className="relative z-30 h-12 px-3 sm:px-4 glass-panel border-t border-white/10 flex items-center justify-between gap-2 overflow-x-auto">
      {/* Left: Live Telemetry Stats */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0 text-[11px]">
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 border border-white/10">
          <Building2 className="w-3.5 h-3.5 text-cyan-400" />
          <span className="text-slate-400 hidden sm:inline">Businesses:</span>
          <span className="font-semibold text-white">
            {visibleBusinesses}
            {visibleBusinesses !== totalBusinesses ? `/${totalBusinesses}` : ""}
          </span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 border border-white/10">
          <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-slate-400 hidden md:inline">Pending Orders:</span>
          <span className="font-semibold text-white">{pendingOrders}</span>
        </div>

        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 border border-white/10">
          <StickyNote className="w-3.5 h-3.5 text-blue-400" />
          <span className="text-slate-400 hidden md:inline">Open Notes:</span>
          <span className="font-semibold text-white">{openNotes}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900/75 border border-white/10">
          <Flame className="w-3.5 h-3.5 text-rose-400" />
          <span className="text-slate-400 hidden lg:inline">High Priority:</span>
          <span className="font-semibold text-white">{highPriorityTasks}</span>
        </div>
      </div>

      {/* Right: Map Controls */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onToggleProjection}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 transition cursor-pointer ${
            projection === "globe"
              ? "bg-cyan-500/20 text-cyan-200 border-cyan-400/40"
              : "bg-slate-900/75 text-slate-300 border-white/10 hover:text-white"
          }`}
          title="Toggle 3D Globe vs 2D Map"
        >
          <Globe2 className="w-3.5 h-3.5" />
          <span>{projection === "globe" ? "3D Globe" : "2D Flat"}</span>
        </button>

        <button
          type="button"
          onClick={() =>
            onChangeMapStyle(
              mapStyle === "satellite-streets"
                ? "satellite"
                : mapStyle === "satellite"
                ? "dark"
                : "satellite-streets"
            )
          }
          className="px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-900/75 hover:bg-slate-800 border border-white/10 text-slate-200 flex items-center gap-1.5 transition cursor-pointer"
          title="Cycle Map Style (Satellite Streets / Pure Satellite / Dark)"
        >
          <Satellite className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden sm:inline">
            {mapStyle === "satellite-streets"
              ? "Satellite"
              : mapStyle === "satellite"
              ? "Pure Sat"
              : "Dark"}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggle3dBuildings}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 transition cursor-pointer ${
            show3dBuildings
              ? "bg-blue-500/20 text-blue-200 border-blue-400/40"
              : "bg-slate-900/75 text-slate-400 border-white/10 hover:text-white"
          }`}
          title="Toggle 3D City Buildings"
        >
          <Box className="w-3.5 h-3.5" />
          <span className="hidden md:inline">3D Buildings</span>
        </button>

        <button
          type="button"
          onClick={onToggleClusters}
          className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border flex items-center gap-1.5 transition cursor-pointer ${
            showClusters
              ? "bg-cyan-500/15 text-cyan-200 border-cyan-400/35"
              : "bg-slate-900/75 text-slate-400 border-white/10 hover:text-white"
          }`}
          title="Toggle Marker Clustering"
        >
          <Layers className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Clusters</span>
        </button>

        <div className="hidden sm:flex items-center rounded-lg bg-slate-900/75 border border-white/10 overflow-hidden">
          <button
            type="button"
            onClick={onZoomOut}
            className="px-2 py-1 text-slate-300 hover:text-white hover:bg-white/5 transition cursor-pointer"
            title="Zoom Out"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onZoomIn}
            className="px-2 py-1 text-slate-300 hover:text-white hover:bg-white/5 border-l border-white/10 transition cursor-pointer"
            title="Zoom In"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          onClick={onResetCamera}
          className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-cyan-300 transition cursor-pointer"
          title="Reset Globe Camera"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className="p-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-cyan-300 transition cursor-pointer"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? (
            <Minimize2 className="w-3.5 h-3.5" />
          ) : (
            <Maximize2 className="w-3.5 h-3.5" />
          )}
        </button>
      </div>
    </footer>
  );
}
