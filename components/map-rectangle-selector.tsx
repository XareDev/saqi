"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Rectangle,
  useMap,
  useMapEvent,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { Plus, Undo, Redo, Trash2, Crosshair } from "lucide-react";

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
  "#22c55e",
  "#3b82f6",
  "#f59e0b",
  "#ec4899",
  "#6366f1",
  "#10b981",
  "#f97316",
  "#8b5cf6",
];

function MapEventHandlers({
  onClick,
  onDragEnd,
}: {
  onClick: (lat: number, lng: number) => void;
  onDragEnd: (lat: number, lng: number) => void;
}) {
  const map = useMap();
  useMapEvent("click", (e: any) => {
    const { lat, lng } = e.latlng;
    onClick(lat, lng);
  });
  useMapEvent("dragend", (e: any) => {
    const { lat, lng } = e.latlng;
    onDragEnd(lat, lng);
  });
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
  const [tempRect, setTempRect] = useState<MapRect | null>(null);
  const [mounted, setMounted] = useState(false);
  const mapRef = useRef<any>(null);
  const nextColorRef = useRef(0);

  useEffect(() => {
    setMounted(true);
  }, []);

  const addRect = useCallback(
    (bounds: [[number, number], [number, number]], label?: string) => {
      const id = `rect-${Date.now()}`;
      const color = COLORS[nextColorRef.current % COLORS.length];
      nextColorRef.current += 1;
      const newRect: MapRect = {
        id,
        bounds,
        label: label || `Zone ${rects.length + 1}`,
        color,
      };
      setRects((prev) => [...prev, newRect]);
      recordHistory([...rects, newRect]);
      onSelectionChange([...rects, newRect]);
    },
    [rects, onSelectionChange]
  );

  const recordHistory = useCallback((newState: MapRect[]) => {
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1);
      next.push(newState);
      return next;
    });
    setHistoryIndex((prev) => prev + 1);
  }, [historyIndex]);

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

  const deleteRect = useCallback((id: string) => {
    const next = rects.filter((r) => r.id !== id);
    setRects(next);
    recordHistory(next);
    onSelectionChange(next);
  }, [rects, onSelectionChange]);

  const clearAll = useCallback(() => {
    setRects([]);
    recordHistory([]);
    onSelectionChange([]);
  }, [onSelectionChange]);

  // Sync initial rects
  useEffect(() => {
    if (initialRects.length > 0 && rects.length === 0) {
      setRects(initialRects);
      setHistory([initialRects]);
      setHistoryIndex(0);
      onSelectionChange(initialRects);
    }
  }, [initialRects, rects.length, onSelectionChange]);

  const mapCenter = (rects.length > 0
    ? [
        (rects[0].bounds[0][0] + rects[0].bounds[1][0]) / 2,
        (rects[0].bounds[0][1] + rects[0].bounds[1][1]) / 2,
      ]
    : [34.85, 5.73]) as [number, number];

  const handleMapClick = useCallback(
    (e: any) => {
      if (!isDrawing) {
        // Start drawing a rectangle from click point
        setDrawStart([e.latlng.lat, e.latlng.lng]);
        setIsDrawing(true);
      }
    },
    [isDrawing]
  );

  const handleMapDragEnd = useCallback(
    (e: any) => {
      if (isDrawing && drawStart) {
        const end = [e.latlng.lat, e.latlng.lng];
        const bounds = [
          [Math.min(drawStart[0], end[0]), Math.min(drawStart[1], end[1])],
          [Math.max(drawStart[0], end[0]), Math.max(drawStart[1], end[1])],
        ];
        setIsDrawing(false);
        setDrawStart(null);
        addRect(bounds as [[number, number], [number, number]]);
      }
    },
    [isDrawing, drawStart, addRect]
  );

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
          <Crosshair className="w-4 h-4 mr-2" />
          {isDrawing ? "Drawing mode ON — click to start rectangle" : "Draw rectangle"}
        </button>
        <button onClick={undo} className="clay-btn p-2 w-9 h-9" title="Undo" disabled={historyIndex === 0}>
          <Undo className="w-4 h-4" />
        </button>
        <button onClick={redo} className="clay-btn p-2 w-9 h-9" title="Redo" disabled={historyIndex >= history.length - 1}>
          <Redo className="w-4 h-4" />
        </button>
        <button onClick={clearAll} className="clay-btn p-2 w-9 h-9 text-destructive" title="Clear all">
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
            ref={mapRef}
            style={{ height: "100%", width: "100%" }}
            scrollWheelZoom={true}
          >
            <MapEventHandlers onClick={handleMapClick} onDragEnd={handleMapDragEnd} />
            <TileLayer
              attribution='&copy; OpenStreetMap contributors'
              url={TILE_URL}
            />
            {rects.map((rect) => (
              <Rectangle
                key={rect.id}
                bounds={rect.bounds}
                color={rect.color}
                weight={2}
                fillOpacity={0.15}
                dashArray={isDrawing ? "5, 10" : undefined}
              >
                <Popup>
                  <div className="p-2">
                    <div className="font-semibold text-sm">{rect.label}</div>
                    <div className="text-xs text-muted-foreground mt-1">
                      {rect.bounds[0][0].toFixed(4)}, {rect.bounds[0][1].toFixed(4)}
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteRect(rect.id);
                      }}
                      className="mt-2 text-xs text-destructive underline"
                    >
                      Remove zone
                    </button>
                  </div>
                </Popup>
              </Rectangle>
            ))}
            {isDrawing && drawStart && tempRect && (
              <Rectangle
                bounds={tempRect.bounds}
                color="#94a3b8"
                weight={2}
                fillOpacity={0.05}
                dashArray="5, 10"
              />
            )}
            {rects.map((rect) => (
              <Marker
                key={`marker-${rect.id}`}
                position={[
                  (rect.bounds[0][0] + rect.bounds[1][0]) / 2,
                  (rect.bounds[0][1] + rect.bounds[1][1]) / 2,
                ] as [number, number]}
              >
                <Popup>{rect.label}</Popup>
              </Marker>
            ))}
          </MapContainer>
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
                className={`clay-card p-3 flex items-center gap-3 cursor-pointer border-l-2 border-l-${rect.color === "#22c55e" ? "primary" : rect.color === "#3b82f6" ? "secondary" : "accent"}`}
              >
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: rect.color }} />
                <div className="flex-1">
                  <div className="text-sm font-medium truncate">{rect.label}</div>
                  <div className="text-xs text-muted-foreground">
                    {rect.bounds[0][0].toFixed(4)}, {rect.bounds[0][1].toFixed(4)}
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteRect(rect.id);
                  }}
                  className="text-xs text-destructive hover:underline"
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
