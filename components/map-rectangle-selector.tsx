"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Rectangle,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Undo, Redo, Trash2, Crosshair } from "lucide-react";

const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

interface MapRect {
  id: string;
  bounds: [
    [number, number],
    [number, number],
  ];
  label: string;
  color: string;
}

export interface MapRectangleSelectorProps {
  onSelectionChange: (rects: MapRect[]) => void;
  initialRects?: MapRect[];
  className?: string;
}

const COLORS = [
  "#3e7834", // moss
  "#3b82f6",
  "#b25636", // terracotta
  "#ec4899",
  "#6366f1",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
];

/** Live drawing overlay: disables map drag, listens to raw mouse events. */
function DrawController({
  enabled,
  onStart,
  onMove,
  onEnd,
}: {
  enabled: boolean;
  onStart: (lat: number, lng: number) => void;
  onMove: (lat: number, lng: number) => void;
  onEnd: (lat: number, lng: number) => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!enabled) {
      map.dragging.enable();
      map.getContainer().style.cursor = "";
      return;
    }
    map.dragging.disable();
    map.getContainer().style.cursor = "crosshair";

    const toLatLng = (e: MouseEvent) => {
      const container = map.getContainer();
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      return map.containerPointToLatLng([x, y]);
    };

    const handleDown = (e: MouseEvent) => {
      const ll = toLatLng(e);
      onStart(ll.lat, ll.lng);
    };
    const handleMove = (e: MouseEvent) => {
      const ll = toLatLng(e);
      onMove(ll.lat, ll.lng);
    };
    const handleUp = (e: MouseEvent) => {
      const ll = toLatLng(e);
      onEnd(ll.lat, ll.lng);
    };

    const container = map.getContainer();
    container.addEventListener("mousedown", handleDown);
    container.addEventListener("mousemove", handleMove);
    container.addEventListener("mouseup", handleUp);

    return () => {
      map.dragging.enable();
      container.style.cursor = "";
      container.removeEventListener("mousedown", handleDown);
      container.removeEventListener("mousemove", handleMove);
      container.removeEventListener("mouseup", handleUp);
    };
  }, [enabled, map, onStart, onMove, onEnd]);

  return null;
}

export default function MapRectangleSelector({
  onSelectionChange,
  initialRects = [],
  className,
}: MapRectangleSelectorProps) {
  const [rects, setRects] = useState<MapRect[]>(initialRects);
  const [history, setHistory] = useState<MapRect[][]>([initialRects]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<[number, number] | null>(null);
  const [tempBounds, setTempBounds] = useState<
    [[number, number], [number, number]] | null
  >(null);
  const [mounted, setMounted] = useState(false);
  const nextColorRef = useRef(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const recordHistory = useCallback(
    (newState: MapRect[]) => {
      setHistory((prev) => {
        const next = prev.slice(0, historyIndex + 1);
        next.push(newState);
        return next;
      });
      setHistoryIndex((prev) => prev + 1);
    },
    [historyIndex],
  );

  const addRect = useCallback(
    (
      bounds: [[number, number], [number, number]],
      label?: string,
    ) => {
      const id = `rect-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const color = COLORS[nextColorRef.current % COLORS.length];
      nextColorRef.current += 1;
      const newRect: MapRect = {
        id,
        bounds,
        label: label || `Zone ${rects.length + 1}`,
        color,
      };
      const next = [...rects, newRect];
      setRects(next);
      recordHistory(next);
      onSelectionChange(next);
    },
    [rects, onSelectionChange, recordHistory],
  );

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const prev = historyIndex - 1;
      setHistoryIndex(prev);
      setRects(history[prev]);
      onSelectionChange(history[prev]);
    }
  }, [history, historyIndex, onSelectionChange]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const next = historyIndex + 1;
      setHistoryIndex(next);
      setRects(history[next]);
      onSelectionChange(history[next]);
    }
  }, [history, historyIndex, onSelectionChange]);

  const deleteRect = useCallback(
    (id: string) => {
      const next = rects.filter((r) => r.id !== id);
      setRects(next);
      recordHistory(next);
      onSelectionChange(next);
    },
    [rects, onSelectionChange, recordHistory],
  );

  const clearAll = useCallback(() => {
    setRects([]);
    recordHistory([]);
    onSelectionChange([]);
  }, [onSelectionChange, recordHistory]);

  // Sync initial rects once
  useEffect(() => {
    if (initialRects.length > 0 && rects.length === 0) {
      setRects(initialRects);
      setHistory([initialRects]);
      setHistoryIndex(0);
      onSelectionChange(initialRects);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRects]);

  const mapCenter = (rects.length > 0
    ? [
        (rects[0].bounds[0][0] + rects[0].bounds[1][0]) / 2,
        (rects[0].bounds[0][1] + rects[0].bounds[1][1]) / 2,
      ]
    : [34.85, 5.73]) as [number, number];

  // --- drag-to-draw handlers ---
  const handleDrawStart = useCallback(
    (lat: number, lng: number) => {
      setDrawStart([lat, lng]);
      setTempBounds(null);
    },
    [],
  );

  const handleDrawMove = useCallback(
    (lat: number, lng: number) => {
      if (!drawStart) return;
      setTempBounds([
        [Math.min(drawStart[0], lat), Math.min(drawStart[1], lng)],
        [Math.max(drawStart[0], lat), Math.max(drawStart[1], lng)],
      ]);
    },
    [drawStart],
  );

  const handleDrawEnd = useCallback(
    (lat: number, lng: number) => {
      if (!drawStart) return;
      const bounds: [[number, number], [number, number]] = [
        [Math.min(drawStart[0], lat), Math.min(drawStart[1], lng)],
        [Math.max(drawStart[0], lat), Math.max(drawStart[1], lng)],
      ];
      // Ignore tiny accidental clicks (less than ~10 m)
      const size = Math.abs(bounds[1][0] - bounds[0][0]) + Math.abs(bounds[1][1] - bounds[0][1]);
      if (size > 0.0001) {
        addRect(bounds);
      }
      setDrawStart(null);
      setTempBounds(null);
      setIsDrawing(false);
    },
    [drawStart, addRect],
  );

  const fmt = (n: number) => n.toFixed(4);

  return (
    <div className={className}>
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2 mb-3 p-3 clay-card rounded-clay border border-border">
        <button
          onClick={() => setIsDrawing(!isDrawing)}
          className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
            isDrawing
              ? "bg-primary text-primary-foreground clay-pressed"
              : "bg-secondary/50 text-muted-foreground hover:bg-secondary/100"
          }`}
        >
          <Crosshair className="w-4 h-4 mr-2 inline" />
          {isDrawing ? "Drawing — drag on map" : "Draw rectangle"}
        </button>
        <button
          onClick={undo}
          className="clay-btn p-2 w-9 h-9"
          title="Undo"
          disabled={historyIndex === 0}
        >
          <Undo className="w-4 h-4" />
        </button>
        <button
          onClick={redo}
          className="clay-btn p-2 w-9 h-9"
          title="Redo"
          disabled={historyIndex >= history.length - 1}
        >
          <Redo className="w-4 h-4" />
        </button>
        <button
          onClick={clearAll}
          className="clay-btn p-2 w-9 h-9 text-destructive"
          title="Clear all"
          disabled={rects.length === 0}
        >
          <Trash2 className="w-4 h-4" />
        </button>
        <span className="text-xs text-muted-foreground ml-auto">
          {rects.length} zone{rects.length !== 1 ? "s" : ""} selected
        </span>
      </div>

      {/* Map */}
      {mounted ? (
        <div className="relative h-[500px] w-full rounded-clay-lg overflow-hidden border border-border shadow-lg">
          <MapContainer
            center={mapCenter}
            zoom={14}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <DrawController
              enabled={isDrawing}
              onStart={handleDrawStart}
              onMove={handleDrawMove}
              onEnd={handleDrawEnd}
            />
            <TileLayer
              attribution="&copy; OpenStreetMap contributors"
              url={TILE_URL}
            />

            {/* Committed rectangles */}
            {rects.map((rect) => (
              <Rectangle
                key={rect.id}
                bounds={rect.bounds}
                color={rect.color}
                weight={2}
                fillOpacity={0.15}
              >
                <Popup>
                  <div style={{ padding: "0.25rem 0" }}>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>
                      {rect.label}
                    </div>
                    <div
                      style={{
                        fontSize: "0.75rem",
                        color: "#666",
                        marginTop: "0.25rem",
                        fontFamily: "monospace",
                      }}
                    >
                      NW: {fmt(rect.bounds[0][0])}, {fmt(rect.bounds[0][1])}
                      <br />
                      SE: {fmt(rect.bounds[1][0])}, {fmt(rect.bounds[1][1])}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRect(rect.id);
                      }}
                      style={{
                        marginTop: "0.5rem",
                        fontSize: "0.75rem",
                        color: "#b7312c",
                        textDecoration: "underline",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      Remove zone
                    </button>
                  </div>
                </Popup>
              </Rectangle>
            ))}

            {/* Live preview rectangle while dragging */}
            {isDrawing && tempBounds && (
              <Rectangle
                bounds={tempBounds}
                color="#94a3b8"
                weight={2}
                fillOpacity={0.08}
                dashArray="6, 8"
              />
            )}

            {/* Center markers */}
            {rects.map((rect) => (
              <Marker
                key={`marker-${rect.id}`}
                position={
                  [
                    (rect.bounds[0][0] + rect.bounds[1][0]) / 2,
                    (rect.bounds[0][1] + rect.bounds[1][1]) / 2,
                  ] as [number, number]
                }
              >
                <Popup>{rect.label}</Popup>
              </Marker>
            ))}
          </MapContainer>

          {/* Floating undo/redo on map */}
          <div className="absolute bottom-4 right-4 z-10 flex flex-col gap-2">
            <button
              onClick={undo}
              className="clay-btn p-2.5 w-10 h-10 flex items-center justify-center shadow-md"
              title="Undo"
              disabled={historyIndex === 0}
            >
              <Undo className="w-5 h-5" />
            </button>
            <button
              onClick={redo}
              className="clay-btn p-2.5 w-10 h-10 flex items-center justify-center shadow-md"
              title="Redo"
              disabled={historyIndex >= history.length - 1}
            >
              <Redo className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        <div className="relative h-[500px] w-full rounded-clay-lg overflow-hidden border border-border shadow-lg bg-secondary/20">
          <div className="flex h-full items-center justify-center text-muted-foreground text-sm">
            Loading map…
          </div>
        </div>
      )}

      {/* Zone list */}
      {rects.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold mb-3">Selected zones</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {rects.map((rect) => (
              <div
                key={rect.id}
                className="clay-card p-3 flex items-center gap-3 cursor-pointer"
                style={{ borderLeft: `3px solid ${rect.color}` }}
              >
                <div
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: rect.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{rect.label}</div>
                  <div className="text-xs text-muted-foreground" style={{ fontFamily: "monospace" }}>
                    {fmt(rect.bounds[0][0])}, {fmt(rect.bounds[0][1])} →{" "}
                    {fmt(rect.bounds[1][0])}, {fmt(rect.bounds[1][1])}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteRect(rect.id);
                  }}
                  className="text-xs text-destructive hover:underline shrink-0"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
