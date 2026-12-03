"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

export interface BiblicalLocationItem {
  id: string;
  name: string;
  region: string;
  latitude: number;
  longitude: number;
  historical_summary: string;
  key_verses: string | null;
}

interface BiblicalMapProps {
  locations: BiblicalLocationItem[];
}

export function BiblicalMap({ locations }: BiblicalMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<import("leaflet").Map | null>(null);
  const [selected, setSelected] = useState<BiblicalLocationItem | null>(
    locations[0] ?? null
  );

  useEffect(() => {
    let active = true;

    async function initMap() {
      if (!mapContainerRef.current || mapInstanceRef.current) return;
      const L = (await import("leaflet")).default;
      if (!active || !mapContainerRef.current) return;

      const map = L.map(mapContainerRef.current, {
        center: [34.5, 28.5],
        zoom: 4,
        zoomControl: false,
      });

      L.control
        .zoom({
          position: "topleft",
          zoomInTitle: "Aumentar zoom",
          zoomOutTitle: "Diminuir zoom",
        })
        .addTo(map);

      // Tiles em Português do Brasil (hl=pt-BR) estilizados em dark mode
      L.tileLayer(
        "https://mt{s}.google.com/vt/lyrs=m&hl=pt-BR&x={x}&y={y}&z={z}",
        {
          subdomains: ["0", "1", "2", "3"],
          attribution: "Mapa em Português (pt-BR) · VÉRTICE Geografia Bíblica",
          maxZoom: 16,
        }
      ).addTo(map);

      locations.forEach((loc) => {
        const marker = L.circleMarker([loc.latitude, loc.longitude], {
          radius: 8,
          fillColor: "#d3b77f",
          color: "#087a4a",
          weight: 2.5,
          opacity: 1,
          fillOpacity: 0.9,
        }).addTo(map);

        marker.bindTooltip(loc.name, { direction: "top" });
        marker.on("click", () => {
          setSelected(loc);
          map.flyTo([loc.latitude, loc.longitude], 7, { duration: 0.8 });
        });
      });

      mapInstanceRef.current = map;
    }

    initMap();

    return () => {
      active = false;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [locations]);

  function focusLocation(loc: BiblicalLocationItem) {
    setSelected(loc);
    mapInstanceRef.current?.flyTo([loc.latitude, loc.longitude], 7, {
      duration: 0.8,
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-3">
        <div
          ref={mapContainerRef}
          className="vertice-leaflet-dark h-[380px] w-full overflow-hidden rounded-2xl border border-[#b5ceb5]/20 bg-[#080d0b]"
        />
        <div className="mt-3 flex flex-wrap gap-1.5">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => focusLocation(loc)}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-medium transition ${
                selected?.id === loc.id
                  ? "border border-[#be9d5f]/50 bg-[#087a4a]/30 text-[#d3b77f]"
                  : "border border-[#b5ceb5]/15 bg-white/[0.03] text-[#a9b3aa] hover:text-[#f4f5ef]"
              }`}
            >
              <MapPin className="h-3 w-3" />
              {loc.name}
            </button>
          ))}
        </div>
      </div>

      <div className="vertice-glass rounded-2xl p-5 lg:col-span-2">
        {selected ? (
          <div className="space-y-3">
            <span className="inline-block rounded-full border border-[#be9d5f]/35 px-2.5 py-0.5 text-[10px] font-medium text-[#d3b77f]">
              {selected.region}
            </span>
            <h3 className="font-serif text-2xl font-medium text-[#f4f5ef]">
              {selected.name}
            </h3>
            <p className="text-sm leading-relaxed text-[#c5d4c5]">
              {selected.historical_summary}
            </p>
            {selected.key_verses && (
              <div className="rounded-xl border border-[#527d5b]/30 bg-[#087a4a]/15 p-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#a9c9a9]">
                  Referências-chave
                </p>
                <p className="mt-1 text-xs font-medium text-[#f4f5ef]">
                  {selected.key_verses}
                </p>
              </div>
            )}
            <p className="text-[11px] text-[#829084]">
              Coordenadas: {selected.latitude.toFixed(4)}°,{" "}
              {selected.longitude.toFixed(4)}°
            </p>
          </div>
        ) : (
          <p className="text-xs text-[#829084]">
            Selecione um local no mapa para explorar seu contexto histórico e
            bíblico.
          </p>
        )}
      </div>
    </div>
  );
}
