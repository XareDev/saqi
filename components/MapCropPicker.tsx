"use client";

import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Rectangle,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { PinIcon, OrbitIcon } from "./ui";

const TILE_URL =
  "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

function MapClickHandler({ onMapClick }: { onMapClick: (lat: number, lon: number) => void }) {
  const map = useMap();
  useEffect(() => {
    const handler = (e: any) => {
      const { lat, lng } = e.latlng;
      onMapClick(lat, lng);
    };
    map.on("click", handler);
    return () => {
      void map.off("click", handler);
    };
  }, [onMapClick]);
  return null;
}

export interface MapCropPickerProps {
  lat: number;
  lon: number;
  onChange: (lat: number, lon: number) => void;
}

const AREA_DELTA = 0.006; // ~600m square around the point

export default function MapCropPicker({
  lat,
  lon,
  onChange,
}: MapCropPickerProps) {
  const [center, setCenter] = useState<[number, number]>([lat, lon]);
  const [markerLat, setMarkerLat] = useState(lat);
  const [markerLon, setMarkerLon] = useState(lon);

  useEffect(() => {
    setCenter([lat, lon]);
    setMarkerLat(lat);
    setMarkerLon(lon);
  }, [lat, lon]);

  const bounds = [
    [markerLat - AREA_DELTA, markerLon - AREA_DELTA],
    [markerLat + AREA_DELTA, markerLon + AREA_DELTA],
  ];

  return (
    <section className="card map-section">
      <div className="section-head">
        <div>
          <p className="eyebrow small">Plot location</p>
          <h2>Select your field area</h2>
        </div>
      </div>
      <div style={{ height: 340, width: "100%", position: "relative" }}>
        <MapContainer
          center={center}
          zoom={15}
          style={{ height: "100%", width: "100%", borderRadius: "16px", overflow: "hidden", border: "1px solid var(--line)" }}
          scrollWheelZoom={false}
        >
          <MapClickHandler onMapClick={(newLat, newLon) => {
            setCenter([newLat, newLon]);
            setMarkerLat(newLat);
            setMarkerLon(newLon);
            onChange(newLat, newLon);
          }} />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url={TILE_URL}
          />
          <Rectangle bounds={bounds as any} color="#f59e0b" weight={3} fillOpacity={0.12}>
            <Popup>Selected field area</Popup>
          </Rectangle>
          <Marker position={[markerLat, markerLon]}>
            <Popup>
              Plot center<br />
              {markerLat.toFixed(4)}, {markerLon.toFixed(4)}
            </Popup>
          </Marker>
        </MapContainer>
      </div>
      <div className="map-coords">
        <div className="map-coord">
          <PinIcon />
          <span>Lat</span>
          <code>{markerLat.toFixed(4)}</code>
        </div>
        <div className="map-coord">
          <OrbitIcon />
          <span>Lon</span>
          <code>{markerLon.toFixed(4)}</code>
        </div>
        <p className="map-hint">
          Click anywhere on the map to place your field. The orange rectangle
          marks your plot area; NASA POWER scores the center point.
        </p>
      </div>
    </section>
  );
}
