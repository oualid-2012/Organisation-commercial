"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Building2,
  ClipboardList,
  Download,
  Globe2,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Plus,
  Search,
  StickyNote,
  Sun,
  Upload,
  X,
} from "lucide-react";
import type { ActiveView, Business, Order, Profile } from "@/types/crm";

interface TopBarProps {
  activeView: ActiveView;
  onChangeView: (view: ActiveView) => void;
  businesses: Business[];
  orders: Order[];
  profile: Profile | null;
  isDemoMode: boolean;
  isAdmin: boolean;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  onSelectBusiness: (business: Business, initialTab?: "overview" | "orders") => void;
  onSelectCity: (city: string) => void;
  onAddBusiness: () => void;
  onOpenImport: () => void;
  onExportCSV: () => void;
  onExportXLSX: () => void;
  onSignOut: () => void;
  onToggleLeftSidebar: () => void;
}

export function TopBar({
  activeView,
  onChangeView,
  businesses,
  orders,
  isDemoMode,
  isAdmin,
  theme,
  onToggleTheme,
  onSelectBusiness,
  onSelectCity,
  onAddBusiness,
  onOpenImport,
  onExportCSV,
  onExportXLSX,
  onSignOut,
  onToggleLeftSidebar,
}: TopBarProps) {
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement | null>(null);
  const exportRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchFocused(false);
      }
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { businesses: [], cities: [], orders: [] };

    const matchingBusinesses = businesses
      .filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.city.toLowerCase().includes(q) ||
          b.country.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.contact_person.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const uniqueCities = Array.from(new Set(businesses.map((b) => b.city)))
      .filter((c) => c.toLowerCase().includes(q))
      .slice(0, 4);

    const businessMap = new Map(businesses.map((b) => [b.id, b]));
    const matchingOrders = orders
      .filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.product_name.toLowerCase().includes(q)
      )
      .slice(0, 4)
      .map((o) => ({ order: o, business: businessMap.get(o.business_id) ?? null }));

    return {
      businesses: matchingBusinesses,
      cities: uniqueCities,
      orders: matchingOrders,
    };
  }, [query, businesses, orders]);

  const hasResults =
    searchResults.businesses.length > 0 ||
    searchResults.cities.length > 0 ||
    searchResults.orders.length > 0;

  const navItems: Array<{ id: ActiveView; label: string; icon: typeof Globe2 }> = [
    { id: "globe", label: "3D Globe", icon: Globe2 },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "orders", label: "Orders", icon: ClipboardList },
    { id: "notes", label: "Notes", icon: StickyNote },
  ];

  return (
    <header className="relative z-30 h-14 px-3 sm:px-4 glass-panel border-b border-white/10 flex items-center justify-between gap-3">
      {/* Left: Brand + Sidebar Toggle (only on Globe view) */}
      <div className="flex items-center gap-2 shrink-0">
        {activeView === "globe" && (
          <button
            type="button"
            onClick={onToggleLeftSidebar}
            className="p-2 rounded-lg bg-slate-900/70 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
            title="Toggle Business List"
          >
            <Menu className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onChangeView("globe")}
          className="flex items-center gap-2 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/25">
            <Globe2 className="w-4 h-4 text-white" />
          </div>
          <span className="hidden sm:inline font-display text-sm font-bold tracking-tight text-white">
            Globe <span className="text-cyan-400">3D</span>
          </span>
        </button>
      </div>

      {/* Center: Global Search */}
      <div ref={searchRef} className="relative flex-1 max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setSearchFocused(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSearchFocused(true);
          }}
          placeholder="Search businesses, cities, or orders..."
          className="w-full pl-9 pr-8 py-1.5 rounded-xl bg-slate-900/75 border border-white/10 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60 focus:ring-1 focus:ring-cyan-400/30 transition"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}

        {searchFocused && query.trim() !== "" && (
          <div className="absolute left-0 right-0 mt-2 rounded-xl glass-panel border border-cyan-400/25 shadow-2xl overflow-hidden z-50 max-h-96 overflow-y-auto">
            {!hasResults ? (
              <div className="px-4 py-6 text-center text-xs text-slate-400">
                No matching businesses, cities, or orders for &ldquo;{query}&rdquo;
              </div>
            ) : (
              <div className="divide-y divide-white/5">
                {searchResults.businesses.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Businesses
                    </div>
                    {searchResults.businesses.map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => {
                          onSelectBusiness(b, "overview");
                          setSearchFocused(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg hover:bg-cyan-500/10 text-left flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Building2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                          <span className="text-xs font-medium text-white truncate">
                            {b.name}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">
                          {b.city}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.cities.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Cities
                    </div>
                    {searchResults.cities.map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => {
                          onSelectCity(city);
                          setSearchFocused(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-lg hover:bg-blue-500/10 text-left flex items-center gap-2 text-xs text-slate-200 transition cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-blue-400" />
                        <span>Filter &amp; fly to {city}</span>
                      </button>
                    ))}
                  </div>
                )}

                {searchResults.orders.length > 0 && (
                  <div className="p-2">
                    <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Orders
                    </div>
                    {searchResults.orders.map(({ order, business }) => (
                      <button
                        key={order.id}
                        type="button"
                        onClick={() => {
                          if (business) {
                            onSelectBusiness(business, "orders");
                          } else {
                            onChangeView("orders");
                          }
                          setSearchFocused(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg hover:bg-cyan-500/10 text-left flex items-center justify-between gap-2 transition cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium text-white truncate">
                            {order.title}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {order.product_name} · {business?.name ?? "Unknown"}
                          </div>
                        </div>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-white/10 shrink-0">
                          {order.status}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Right: View Switcher + Quick Actions + Theme + Sign Out */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <nav className="flex items-center gap-1 p-1 rounded-xl bg-slate-900/75 border border-white/10">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition cursor-pointer ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-cyan-500/20"
                    : "text-slate-300 hover:text-white hover:bg-white/5"
                }`}
                title={item.label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {isAdmin && (
          <>
            <button
              type="button"
              onClick={onAddBusiness}
              className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-cyan-500/20 transition cursor-pointer"
              title="Add Business"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add</span>
            </button>

            <button
              type="button"
              onClick={onOpenImport}
              className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
              title="Import CSV or XLSX"
            >
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span className="hidden xl:inline">Import</span>
            </button>
          </>
        )}

        <div ref={exportRef} className="relative">
          <button
            type="button"
            onClick={() => setExportOpen((v) => !v)}
            className="p-1.5 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-200 text-xs font-medium flex items-center gap-1.5 transition cursor-pointer"
            title="Export Businesses"
          >
            <Download className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden xl:inline">Export</span>
          </button>

          {exportOpen && (
            <div className="absolute right-0 mt-2 w-44 rounded-xl glass-panel border border-white/15 shadow-2xl p-1.5 z-50">
              <button
                type="button"
                onClick={() => {
                  onExportCSV();
                  setExportOpen(false);
                }}
                className="w-full px-3 py-2 rounded-lg text-left text-xs text-slate-200 hover:bg-cyan-500/15 hover:text-white transition cursor-pointer"
              >
                Export as CSV (.csv)
              </button>
              <button
                type="button"
                onClick={() => {
                  onExportXLSX();
                  setExportOpen(false);
                }}
                className="w-full px-3 py-2 rounded-lg text-left text-xs text-slate-200 hover:bg-cyan-500/15 hover:text-white transition cursor-pointer"
              >
                Export as Excel (.xlsx)
              </button>
            </div>
          )}
        </div>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={onToggleTheme}
          className="p-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-800 border border-white/10 text-slate-300 hover:text-cyan-400 transition cursor-pointer"
          title={theme === "dark" ? "Switch to White Mode" : "Switch to Black Mode"}
        >
          {theme === "dark" ? (
            <Sun className="w-4 h-4 text-amber-300" />
          ) : (
            <Moon className="w-4 h-4 text-slate-700" />
          )}
        </button>

        <button
          type="button"
          onClick={onSignOut}
          className="p-1.5 rounded-xl bg-slate-900/70 hover:bg-rose-500/20 border border-white/10 text-slate-400 hover:text-rose-400 transition cursor-pointer"
          title={isDemoMode ? "Exit" : "Sign Out"}
        >
          <LogOut className="w-3.5 h-3.5" />
        </button>
      </div>
    </header>
  );
}
