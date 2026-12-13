import React, { useCallback, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { MapPin, Navigation } from 'lucide-react';

interface SalonMapProps {
  brandName: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  openingHours: string;
}

function SalonMarker({
  position,
  brandName,
  address,
  openingHours,
}: {
  position: { lat: number; lng: number };
  brandName: string;
  address: string;
  openingHours: string;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [infoOpen, setInfoOpen] = useState(true);

  const handleClose = useCallback(() => setInfoOpen(false), []);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={position}
        title={brandName}
        onClick={() => setInfoOpen((prev) => !prev)}
      >
        <Pin background="#C27D84" borderColor="#8E4E55" glyphColor="#FFFFFF" />
      </AdvancedMarker>
      {infoOpen && marker && (
        <InfoWindow anchor={marker} onCloseClick={handleClose} maxWidth={260}>
          <div className="p-1 text-[#1E1916]">
            <p className="font-semibold text-sm mb-1">{brandName}</p>
            <p className="text-xs text-[#6B5E57] leading-snug mb-1.5">{address}</p>
            <p className="text-[11px] text-[#8E4E55]">{openingHours}</p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export function SalonMap({
  brandName,
  address,
  city,
  latitude,
  longitude,
  openingHours,
}: SalonMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const position = {
    lat: Number.isFinite(latitude) ? latitude : 38.7204,
    lng: Number.isFinite(longitude) ? longitude : -9.1462,
  };

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
    `${position.lat},${position.lng}`,
  )}`;

  if (!apiKey) {
    return (
      <div className="w-full h-[380px] rounded-2xl border border-[#E6DDD6] bg-[#F3EDE8] flex flex-col items-center justify-center p-8 text-center">
        <MapPin className="w-8 h-8 text-[#C27D84] mb-3" />
        <h3 className="font-display text-2xl text-[#1E1916] mb-1">{brandName}</h3>
        <p className="text-sm text-[#6B5E57] max-w-md mb-5">
          {address} · {city}
        </p>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1E1916] text-white text-sm font-medium hover:bg-[#332B27] transition-colors"
        >
          <Navigation className="w-4 h-4" />
          Abrir direções no Google Maps
        </a>
      </div>
    );
  }

  return (
    <div className="w-full overflow-hidden rounded-2xl border border-[#E6DDD6] bg-[#F3EDE8]">
      <div className="w-full h-[380px]">
        <APIProvider apiKey={apiKey} language="pt" region="PT">
          <GoogleMap
            defaultCenter={position}
            defaultZoom={15}
            mapId="DEMO_MAP_ID"
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            <SalonMarker
              position={position}
              brandName={brandName}
              address={address}
              openingHours={openingHours}
            />
          </GoogleMap>
        </APIProvider>
      </div>
      <div className="px-5 py-3.5 bg-white border-t border-[#E6DDD6] flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-[#6B5E57]">
          {address} · {city}
        </span>
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#A8646B] hover:text-[#1E1916] transition-colors whitespace-nowrap"
        >
          <Navigation className="w-3.5 h-3.5" />
          Traçar rota
        </a>
      </div>
    </div>
  );
}
