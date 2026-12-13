"use client";

import "mapbox-gl/dist/mapbox-gl.css";
import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import mapboxgl from "mapbox-gl";
import type * as GeoJSON from "geojson";
import { AlertTriangle, Crosshair, Globe2, KeyRound } from "lucide-react";
import {
  CATEGORY_COLORS,
  DEFAULT_GLOBE_CAMERA,
  MAP_STYLES,
  getCategoryColor,
} from "@/lib/constants";
import {
  createPulsingDot,
  getPulsingDotImageId,
} from "@/components/map/pulsingDot";
import type {
  Business,
  MapProjectionMode,
  MapStyleId,
} from "@/types/crm";

export interface GlobeMapHandle {
  flyTo: (lng: number, lat: number, zoom?: number) => void;
  resetCamera: () => void;
  zoomIn: () => void;
  zoomOut: () => void;
}

interface GlobeMapProps {
  businesses: Business[];
  selectedBusinessId: string | null;
  onSelectBusiness: (business: Business) => void;
  mapStyle: MapStyleId;
  projection: MapProjectionMode;
  show3dBuildings: boolean;
  showClusters: boolean;
  pickLocationMode?: boolean;
  onPickLocation?: (coords: { latitude: number; longitude: number }) => void;
}

const SOURCE_ID = "businesses-source";
const CLUSTER_HALO_LAYER_ID = "business-cluster-halo";
const CLUSTER_CIRCLE_LAYER_ID = "business-clusters";
const CLUSTER_COUNT_LAYER_ID = "business-cluster-count";
const UNCLUSTERED_LAYER_ID = "business-unclustered";
const BUILDINGS_LAYER_ID = "3d-buildings";

function buildBusinessesGeoJson(
  businesses: Business[]
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: businesses.map((b) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [b.longitude, b.latitude],
      },
      properties: {
        id: b.id,
        name: b.name,
        city: b.city,
        country: b.country,
        category: b.category,
        is_demo: b.is_demo,
        iconId: getPulsingDotImageId(getCategoryColor(b.category)),
      },
    })),
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const GlobeMap = forwardRef<GlobeMapHandle, GlobeMapProps>(
  function GlobeMap(
    {
      businesses,
      selectedBusinessId,
      onSelectBusiness,
      mapStyle,
      projection,
      show3dBuildings,
      showClusters,
      pickLocationMode = false,
      onPickLocation,
    },
    ref
  ) {
    const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;

    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<mapboxgl.Map | null>(null);
    const popupRef = useRef<mapboxgl.Popup | null>(null);
    const selectedMarkerRef = useRef<mapboxgl.Marker | null>(null);
    const [mapReady, setMapReady] = useState(false);
    const [mapError, setMapError] = useState<string | null>(null);

    // Keep latest callbacks/props accessible inside Mapbox event listeners
    const businessesRef = useRef(businesses);
    businessesRef.current = businesses;
    const onSelectRef = useRef(onSelectBusiness);
    onSelectRef.current = onSelectBusiness;
    const pickModeRef = useRef(pickLocationMode);
    pickModeRef.current = pickLocationMode;
    const onPickLocationRef = useRef(onPickLocation);
    onPickLocationRef.current = onPickLocation;
    const show3dRef = useRef(show3dBuildings);
    show3dRef.current = show3dBuildings;
    const showClustersRef = useRef(showClusters);
    showClustersRef.current = showClusters;
    const projectionRef = useRef(projection);
    projectionRef.current = projection;

    const selectedBusiness = useMemo(
      () => businesses.find((b) => b.id === selectedBusinessId) ?? null,
      [businesses, selectedBusinessId]
    );

    useImperativeHandle(ref, () => ({
      flyTo(lng: number, lat: number, zoom = 16.5) {
        const map = mapRef.current;
        if (!map) return;
        map.flyTo({
          center: [lng, lat],
          zoom,
          pitch: zoom >= 14 ? 60 : 25,
          bearing: zoom >= 14 ? -18 : 0,
          duration: 2100,
          essential: true,
        });
      },
      resetCamera() {
        const map = mapRef.current;
        if (!map) return;
        map.flyTo({
          center: DEFAULT_GLOBE_CAMERA.center,
          zoom: DEFAULT_GLOBE_CAMERA.zoom,
          pitch: DEFAULT_GLOBE_CAMERA.pitch,
          bearing: DEFAULT_GLOBE_CAMERA.bearing,
          duration: 1800,
          essential: true,
        });
      },
      zoomIn() {
        mapRef.current?.zoomIn({ duration: 450 });
      },
      zoomOut() {
        mapRef.current?.zoomOut({ duration: 450 });
      },
    }));

    function registerDotImages(map: mapboxgl.Map) {
      const colors = new Set<string>([
        ...Object.values(CATEGORY_COLORS),
        "#00D4FF",
      ]);
      colors.forEach((hex) => {
        const id = getPulsingDotImageId(hex);
        if (!map.hasImage(id)) {
          map.addImage(id, createPulsingDot(map, hex), { pixelRatio: 2 });
        }
      });
    }

    function applyAtmosphere(map: mapboxgl.Map) {
      try {
        map.setProjection(projectionRef.current);
        map.setFog({
          color: "rgb(14, 28, 54)",
          "high-color": "rgb(18, 58, 118)",
          "horizon-blend": 0.08,
          "space-color": "#070B14",
          "star-intensity": 0.75,
        });
      } catch {
        // Ignore if style does not yet support fog
      }
    }

    function sync3dBuildingsLayer(map: mapboxgl.Map) {
      if (!map.getSource("composite")) return;

      const existing = map.getLayer(BUILDINGS_LAYER_ID);
      if (show3dRef.current) {
        if (!existing) {
          const layers = map.getStyle()?.layers ?? [];
          const labelLayerId = layers.find(
            (layer) =>
              layer.type === "symbol" &&
              layer.layout &&
              "text-field" in layer.layout
          )?.id;

          map.addLayer(
            {
              id: BUILDINGS_LAYER_ID,
              source: "composite",
              "source-layer": "building",
              filter: ["==", "extrude", "true"],
              type: "fill-extrusion",
              minzoom: 13.5,
              paint: {
                "fill-extrusion-color": [
                  "interpolate",
                  ["linear"],
                  ["get", "height"],
                  0,
                  "#0f172a",
                  60,
                  "#1e3a5f",
                  180,
                  "#0284c7",
                ],
                "fill-extrusion-height": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  13.5,
                  0,
                  14.5,
                  ["get", "height"],
                ],
                "fill-extrusion-base": [
                  "interpolate",
                  ["linear"],
                  ["zoom"],
                  13.5,
                  0,
                  14.5,
                  ["get", "min_height"],
                ],
                "fill-extrusion-opacity": 0.78,
              },
            },
            labelLayerId
          );
        } else {
          map.setLayoutProperty(BUILDINGS_LAYER_ID, "visibility", "visible");
        }
      } else if (existing) {
        map.setLayoutProperty(BUILDINGS_LAYER_ID, "visibility", "none");
      }
    }

    function syncBusinessesLayers(map: mapboxgl.Map) {
      registerDotImages(map);
      const geojson = buildBusinessesGeoJson(businessesRef.current);

      const removeIfPresent = (id: string) => {
        if (map.getLayer(id)) map.removeLayer(id);
      };

      // Recreate source when cluster setting changes or after style reload
      const existingSource = map.getSource(SOURCE_ID) as
        | (mapboxgl.GeoJSONSource & { _options?: { cluster?: boolean } })
        | undefined;

      if (!existingSource) {
        map.addSource(SOURCE_ID, {
          type: "geojson",
          data: geojson,
          cluster: showClustersRef.current,
          clusterMaxZoom: 12,
          clusterRadius: 55,
        });
      } else {
        existingSource.setData(geojson);
      }

      if (!map.getLayer(CLUSTER_HALO_LAYER_ID)) {
        map.addLayer({
          id: CLUSTER_HALO_LAYER_ID,
          type: "circle",
          source: SOURCE_ID,
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "rgba(0, 212, 255, 0.22)",
            "circle-radius": [
              "step",
              ["get", "point_count"],
              24,
              10,
              30,
              30,
              36,
            ],
          },
        });
      }

      if (!map.getLayer(CLUSTER_CIRCLE_LAYER_ID)) {
        map.addLayer({
          id: CLUSTER_CIRCLE_LAYER_ID,
          type: "circle",
          source: SOURCE_ID,
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#0B162C",
            "circle-stroke-width": 2,
            "circle-stroke-color": "#00D4FF",
            "circle-radius": [
              "step",
              ["get", "point_count"],
              16,
              10,
              21,
              30,
              26,
            ],
          },
        });
      }

      if (!map.getLayer(CLUSTER_COUNT_LAYER_ID)) {
        map.addLayer({
          id: CLUSTER_COUNT_LAYER_ID,
          type: "symbol",
          source: SOURCE_ID,
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-size": 12,
            "text-font": ["DIN Offc Pro Bold", "Arial Unicode MS Bold"],
          },
          paint: {
            "text-color": "#FFFFFF",
          },
        });
      }

      if (!map.getLayer(UNCLUSTERED_LAYER_ID)) {
        map.addLayer({
          id: UNCLUSTERED_LAYER_ID,
          type: "symbol",
          source: SOURCE_ID,
          filter: ["!", ["has", "point_count"]],
          layout: {
            "icon-image": ["get", "iconId"],
            "icon-size": 0.56,
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
          },
        });
      }

      // Ensure helper avoids unused lint warning if needed
      void removeIfPresent;
    }

    // Initialize Mapbox GL JS once
    useEffect(() => {
      if (!mapboxToken || !containerRef.current || mapRef.current) return;

      mapboxgl.accessToken = mapboxToken;
      let map: mapboxgl.Map;

      try {
        map = new mapboxgl.Map({
          container: containerRef.current,
          style: MAP_STYLES[mapStyle].url,
          center: DEFAULT_GLOBE_CAMERA.center,
          zoom: DEFAULT_GLOBE_CAMERA.zoom,
          pitch: DEFAULT_GLOBE_CAMERA.pitch,
          bearing: DEFAULT_GLOBE_CAMERA.bearing,
          projection: projection,
          antialias: true,
        });
      } catch (err) {
        setMapError(
          err instanceof Error
            ? err.message
            : "Failed to initialize WebGL 3D Globe."
        );
        return;
      }

      mapRef.current = map;
      popupRef.current = new mapboxgl.Popup({
        closeButton: false,
        closeOnClick: false,
        offset: 16,
      });

      const handleStyleLoad = () => {
        applyAtmosphere(map);
        sync3dBuildingsLayer(map);
        syncBusinessesLayers(map);
        setMapReady(true);
      };

      map.on("style.load", handleStyleLoad);
      map.on("error", (ev) => {
        if (ev.error && /Unauthorized|401|access token/i.test(ev.error.message)) {
          setMapError("Mapbox access token was rejected. Check NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN.");
        }
      });

      // Cluster click -> smooth expansion zoom
      map.on("click", CLUSTER_CIRCLE_LAYER_ID, (e) => {
        if (pickModeRef.current) return;
        const feature = e.features?.[0] as unknown as
          | GeoJSON.Feature<GeoJSON.Point>
          | undefined;
        if (!feature) return;
        const clusterId = feature.properties?.cluster_id as number | undefined;
        if (clusterId === undefined) return;
        const source = map.getSource(SOURCE_ID) as
          | mapboxgl.GeoJSONSource
          | undefined;
        if (!source) return;
        source.getClusterExpansionZoom(clusterId, (err, zoom) => {
          if (err || zoom === null || zoom === undefined) return;
          const coords = feature.geometry.coordinates as [number, number];
          map.easeTo({ center: coords, zoom, duration: 850 });
        });
      });

      // Business marker click -> select & fly
      map.on("click", UNCLUSTERED_LAYER_ID, (e) => {
        if (pickModeRef.current) return;
        const feature = e.features?.[0] as unknown as
          | GeoJSON.Feature<GeoJSON.Point>
          | undefined;
        const id = feature?.properties?.id as string | undefined;
        if (!id) return;
        const found = businessesRef.current.find((b) => b.id === id);
        if (found) {
          onSelectRef.current(found);
        }
      });

      // Pick location mode click
      map.on("click", (e) => {
        if (!pickModeRef.current) return;
        onPickLocationRef.current?.({
          latitude: Number(e.lngLat.lat.toFixed(6)),
          longitude: Number(e.lngLat.lng.toFixed(6)),
        });
      });

      // Hover popup on business marker
      map.on("mouseenter", UNCLUSTERED_LAYER_ID, (e) => {
        if (pickModeRef.current) return;
        map.getCanvas().style.cursor = "pointer";
        const feature = e.features?.[0] as unknown as
          | GeoJSON.Feature<GeoJSON.Point>
          | undefined;
        if (!feature || !popupRef.current) return;
        const coords = feature.geometry.coordinates as [number, number];
        const name = escapeHtml(String(feature.properties?.name ?? ""));
        const category = escapeHtml(String(feature.properties?.category ?? ""));
        const city = escapeHtml(String(feature.properties?.city ?? ""));
        const isDemo = Boolean(feature.properties?.is_demo);

        popupRef.current
          .setLngLat(coords)
          .setHTML(
            `<div class="text-xs min-w-[140px]">
              <div class="font-semibold text-white flex items-center gap-1.5">
                <span>${name}</span>
                ${
                  isDemo
                    ? '<span style="background:rgba(245,158,11,0.2);color:#fcd34d;border:1px solid rgba(245,158,11,0.4);padding:0 4px;border-radius:4px;font-size:9px;">DEMO</span>'
                    : ""
                }
              </div>
              <div class="text-cyan-300 text-[11px] mt-0.5">${category} · ${city}</div>
            </div>`
          )
          .addTo(map);
      });

      map.on("mouseleave", UNCLUSTERED_LAYER_ID, () => {
        map.getCanvas().style.cursor = pickModeRef.current ? "crosshair" : "";
        popupRef.current?.remove();
      });

      map.on("mouseenter", CLUSTER_CIRCLE_LAYER_ID, () => {
        if (!pickModeRef.current) map.getCanvas().style.cursor = "pointer";
      });

      map.on("mouseleave", CLUSTER_CIRCLE_LAYER_ID, () => {
        map.getCanvas().style.cursor = pickModeRef.current ? "crosshair" : "";
      });

      return () => {
        popupRef.current?.remove();
        selectedMarkerRef.current?.remove();
        map.remove();
        mapRef.current = null;
        setMapReady(false);
      };
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [mapboxToken]);

    // Sync Map Style
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;
      map.setStyle(MAP_STYLES[mapStyle].url);
    }, [mapStyle, mapReady]);

    // Sync Projection
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;
      try {
        map.setProjection(projection);
      } catch {
        // Ignore projection switch error before style is ready
      }
    }, [projection, mapReady]);

    // Sync 3D Buildings
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;
      sync3dBuildingsLayer(map);
    }, [show3dBuildings, mapReady]);

    // Rebuild GeoJSON source when clustering toggle changes
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;

      [
        UNCLUSTERED_LAYER_ID,
        CLUSTER_COUNT_LAYER_ID,
        CLUSTER_CIRCLE_LAYER_ID,
        CLUSTER_HALO_LAYER_ID,
      ].forEach((layerId) => {
        if (map.getLayer(layerId)) map.removeLayer(layerId);
      });
      if (map.getSource(SOURCE_ID)) map.removeSource(SOURCE_ID);

      syncBusinessesLayers(map);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showClusters, mapReady]);

    // Update GeoJSON data whenever businesses list changes
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;
      const source = map.getSource(SOURCE_ID) as
        | mapboxgl.GeoJSONSource
        | undefined;
      if (source) {
        source.setData(buildBusinessesGeoJson(businesses));
      } else {
        syncBusinessesLayers(map);
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [businesses, mapReady]);

    // Highlight selected business with animated beacon + fly smoothly
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;

      selectedMarkerRef.current?.remove();
      selectedMarkerRef.current = null;

      if (!selectedBusiness) return;

      const el = document.createElement("div");
      el.className = "globe-beacon-wrapper";
      el.innerHTML = `
        <div class="globe-beacon-ring"></div>
        <div class="globe-beacon-ring-delay"></div>
        <div class="globe-beacon-core"></div>
      `;

      selectedMarkerRef.current = new mapboxgl.Marker({
        element: el,
        anchor: "center",
      })
        .setLngLat([selectedBusiness.longitude, selectedBusiness.latitude])
        .addTo(map);

      map.flyTo({
        center: [selectedBusiness.longitude, selectedBusiness.latitude],
        zoom: 16.5,
        pitch: 60,
        bearing: -20,
        duration: 2200,
        essential: true,
      });
    }, [selectedBusiness, mapReady]);

    // Update cursor in pickLocationMode
    useEffect(() => {
      const map = mapRef.current;
      if (!map || !mapReady) return;
      map.getCanvas().style.cursor = pickLocationMode ? "crosshair" : "";
    }, [pickLocationMode, mapReady]);

    // Fallback Orbital Preview when NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN is not set
    if (!mapboxToken || mapError) {
      return (
        <div className="relative w-full h-full bg-[#070B14] overflow-hidden flex items-center justify-center">
          {/* Starfield & orbital grid */}
          <div
            className="absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "radial-gradient(rgba(56,189,248,0.35) 1px, transparent 1px)",
              backgroundSize: "34px 34px",
            }}
          />
          <div className="absolute h-[540px] w-[540px] rounded-full bg-gradient-to-br from-blue-600/20 via-cyan-500/10 to-transparent border border-cyan-400/20 shadow-[0_0_120px_rgba(0,212,255,0.18)]" />

          {/* Plotted interactive nodes in equirectangular projection inside the orbital preview */}
          <div className="relative w-full max-w-4xl aspect-[2/1] mx-6 rounded-3xl border border-cyan-400/20 bg-slate-950/60 backdrop-blur-md overflow-hidden">
            <svg
              viewBox="-180 -90 360 180"
              className="w-full h-full opacity-30"
              preserveAspectRatio="none"
            >
              <g stroke="rgba(56,189,248,0.22)" strokeWidth="0.4" fill="none">
                {[-60, -30, 0, 30, 60].map((lat) => (
                  <line key={lat} x1="-180" y1={lat} x2="180" y2={lat} />
                ))}
                {[-120, -60, 0, 60, 120].map((lng) => (
                  <line key={lng} x1={lng} y1="-90" x2={lng} y2="90" />
                ))}
              </g>
            </svg>

            {businesses.map((b) => {
              const leftPct = ((b.longitude + 180) / 360) * 100;
              const topPct = ((90 - b.latitude) / 180) * 100;
              const isSelected = b.id === selectedBusinessId;
              const color = getCategoryColor(b.category);

              return (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onSelectBusiness(b)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className="group absolute -translate-x-1/2 -translate-y-1/2 z-10 cursor-pointer"
                  title={`${b.name} (${b.city})`}
                >
                  <span
                    className={`block rounded-full border-2 border-white transition-transform ${
                      isSelected ? "w-4 h-4 scale-125" : "w-3 h-3 group-hover:scale-125"
                    }`}
                    style={{
                      backgroundColor: color,
                      boxShadow: `0 0 14px ${color}`,
                    }}
                  />
                  <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-1/2 -translate-x-1/2 bottom-full mb-2 whitespace-nowrap px-2 py-1 rounded-lg bg-slate-950/95 border border-cyan-400/40 text-[11px] text-white shadow-lg">
                    {b.name} · {b.city}
                  </span>
                </button>
              );
            })}

            {/* Token setup notice */}
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-xl glass-panel rounded-xl px-4 py-3 border border-amber-400/35 flex items-start gap-3">
              {mapError ? (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <KeyRound className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
              )}
              <div className="text-xs text-slate-200 leading-relaxed">
                <div className="font-semibold text-white flex items-center gap-2">
                  <Globe2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {mapError
                      ? "Mapbox WebGL Error"
                      : "Mapbox 3D Satellite Token Required"}
                  </span>
                </div>
                <p className="mt-0.5 text-slate-300">
                  {mapError
                    ? mapError
                    : "Add NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN to .env.local to unlock the full Mapbox GL 3D Earth, satellite imagery, and extruded 3D city buildings. Plotted markers remain clickable in this orbital preview."}
                </p>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="relative w-full h-full">
        <div ref={containerRef} className="w-full h-full" />

        {pickLocationMode && (
          <div className="pointer-events-none absolute top-20 left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-full glass-panel border border-cyan-400/50 text-cyan-200 text-xs font-medium flex items-center gap-2 shadow-lg">
            <Crosshair className="w-4 h-4 text-cyan-400 animate-pulse" />
            <span>Click anywhere on the globe to capture GPS coordinates</span>
          </div>
        )}
      </div>
    );
  }
);
