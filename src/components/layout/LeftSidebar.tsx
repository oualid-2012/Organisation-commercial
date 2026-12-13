"use client";

import {
  Building2,
  MapPin,
  Plus,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { getCategoryColor } from "@/lib/constants";
import type { Business, Note, Order } from "@/types/crm";

interface LeftSidebarProps {
  open: boolean;
  onClose: () => void;
  businesses: Business[];
  filteredBusinesses: Business[];
  orders: Order[];
  notes: Note[];
  selectedBusinessId: string | null;
  searchTerm: string;
  onSearchTermChange: (val: string) => void;
  selectedCity: string;
  onCityChange: (city: string) => void;
  selectedCategory: string;
  onCategoryChange: (cat: string) => void;
  loading: boolean;
  isAdmin: boolean;
  onSelectBusiness: (business: Business) => void;
  onAddBusiness: () => void;
  onLoadDemo: () => void;
}

export function LeftSidebar({
  open,
  onClose,
  businesses,
  filteredBusinesses,
  orders,
  notes,
  selectedBusinessId,
  searchTerm,
  onSearchTermChange,
  selectedCity,
  onCityChange,
  selectedCategory,
  onCategoryChange,
  loading,
  isAdmin,
  onSelectBusiness,
  onAddBusiness,
  onLoadDemo,
}: LeftSidebarProps) {
  if (!open) return null;

  const cities = Array.from(new Set(businesses.map((b) => b.city))).sort();
  const categories = Array.from(
    new Set(businesses.map((b) => b.category))
  ).sort();

  const orderCountByBiz = new Map<string, number>();
  orders.forEach((o) => {
    orderCountByBiz.set(o.business_id, (orderCountByBiz.get(o.business_id) ?? 0) + 1);
  });

  const openNoteCountByBiz = new Map<string, number>();
  notes.forEach((n) => {
    if (n.status === "Open") {
      openNoteCountByBiz.set(
        n.business_id,
        (openNoteCountByBiz.get(n.business_id) ?? 0) + 1
      );
    }
  });

  return (
    <aside className="absolute md:relative inset-y-0 left-0 z-20 w-72 max-w-[85vw] h-full glass-panel border-r border-white/10 flex flex-col shrink-0">
      {/* Filters */}
      <div className="p-3 space-y-2 border-b border-white/10">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Businesses ({filteredBusinesses.length}/{businesses.length})
          </span>
          <div className="flex items-center gap-2">
            {(selectedCity !== "All" ||
              selectedCategory !== "All" ||
              searchTerm.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  onSearchTermChange("");
                  onCityChange("All");
                  onCategoryChange("All");
                }}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 cursor-pointer"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-lg text-slate-400 hover:text-white cursor-pointer md:hidden"
              title="Close sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchTermChange(e.target.value)}
            placeholder="Filter businesses..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-slate-900/75 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/50"
          />
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <select
            value={selectedCity}
            onChange={(e) => onCityChange(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-cyan-400/50"
          >
            <option value="All">All Cities</option>
            {cities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>

          <select
            value={selectedCategory}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs text-slate-200 focus:outline-none focus:border-cyan-400/50"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Directory List */}
      <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
        {loading ? (
          <div className="space-y-2.5 p-1">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 rounded-xl bg-slate-800/40 border border-white/5 animate-pulse"
              />
            ))}
          </div>
        ) : filteredBusinesses.length === 0 ? (
          <div className="py-10 px-4 text-center space-y-3">
            <div className="w-11 h-11 rounded-2xl bg-slate-900/80 border border-white/10 flex items-center justify-center mx-auto">
              <Building2 className="w-5 h-5 text-slate-400" />
            </div>
            <div>
              <div className="text-xs font-semibold text-white">
                {businesses.length === 0
                  ? "No businesses registered yet"
                  : "No matching businesses"}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                {businesses.length === 0
                  ? "Add your first business, import a CSV/XLSX file, or load clearly labeled demo data."
                  : "Adjust your search or category/city filter."}
              </p>
            </div>
            {businesses.length === 0 && isAdmin && (
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={onAddBusiness}
                  className="px-3 py-2 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Business</span>
                </button>
                <button
                  type="button"
                  onClick={onLoadDemo}
                  className="px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-xs font-medium text-amber-200 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Load Demo Dataset (DEMO)</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          filteredBusinesses.map((business) => {
            const isSelected = business.id === selectedBusinessId;
            const color = getCategoryColor(business.category);
            const ordersCount = orderCountByBiz.get(business.id) ?? 0;
            const openNotesCount = openNoteCountByBiz.get(business.id) ?? 0;

            return (
              <button
                key={business.id}
                type="button"
                onClick={() => onSelectBusiness(business)}
                className={`w-full text-left p-3 rounded-xl border transition cursor-pointer group ${
                  isSelected
                    ? "bg-cyan-500/15 border-cyan-400/50 shadow-lg shadow-cyan-500/10"
                    : "glass-card hover:border-cyan-400/30 hover:bg-slate-800/70"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: color,
                          boxShadow: `0 0 8px ${color}`,
                        }}
                      />
                      <span className="text-xs font-semibold text-white truncate group-hover:text-cyan-200 transition">
                        {business.name}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-400 truncate">
                      <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">
                        {business.city}, {business.country}
                      </span>
                    </div>
                  </div>
                  {business.is_demo && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[9px] font-semibold shrink-0">
                      DEMO
                    </span>
                  )}
                </div>

                <div className="mt-2.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="px-2 py-0.5 rounded-full bg-slate-900/80 border border-white/10 text-slate-300">
                    {business.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <span>{ordersCount} orders</span>
                    <span>·</span>
                    <span
                      className={
                        openNotesCount > 0 ? "text-cyan-300" : "text-slate-500"
                      }
                    >
                      {openNotesCount} open
                    </span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
