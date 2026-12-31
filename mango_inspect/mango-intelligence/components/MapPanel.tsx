'use client';

import { useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

type Business = {
  id: string; name: string; categories: string[]; address: string | null;
  representative_name: string | null; contact_phone: string | null; description: string | null;
};

const CATEGORY_STYLE: Record<string, { color: string; emoji: string }> = {
  'Educación': { color: '#3987e8', emoji: '🎓' },
  'Gastronomía': { color: '#ef8732', emoji: '🍴' },
  'Indumentaria': { color: '#e66b9a', emoji: '👕' },
  'Salud': { color: '#36a66a', emoji: '✚' },
  'Cosméticos': { color: '#9b70d6', emoji: '✦' },
  'Deporte': { color: '#d5a52e', emoji: '🏋' },
  'Otros': { color: '#89918a', emoji: '▣' },
};

function markerSvg(primary: string, secondary?: string) {
  const second = secondary ? '<circle cx="37" cy="13" r="7" fill="' + secondary + '" stroke="white" stroke-width="2"/>' : '';
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="58" viewBox="0 0 48 58"><path d="M24 55S5 34 5 22a19 19 0 1 1 38 0C43 34 24 55 24 55Z" fill="' + primary + '" stroke="white" stroke-width="2.5"/><circle cx="24" cy="22" r="10" fill="white" fill-opacity=".96"/>' + second + '</svg>';
  return 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(svg);
}

function infoContent(business: Business) {
  const root = document.createElement('div');
  root.style.cssText = 'min-width:210px;max-width:270px;padding:4px 2px;color:#20251f;font:13px Arial,sans-serif';
  const title = document.createElement('strong');
  title.textContent = business.name;
  title.style.cssText = 'display:block;font-size:15px;margin-bottom:7px';
  root.appendChild(title);
  const rows = [
    ['Rubro', (business.categories || []).join(' · ') || 'No informado'],
    ['Dirección', business.address || 'No informada'],
    ['Representante', business.representative_name || 'No informado'],
    ['Teléfono', business.contact_phone || 'No informado'],
    ['Observaciones', business.description || 'Sin observaciones'],
  ];
  rows.forEach(([label, value]) => {
    const line = document.createElement('div');
    line.style.cssText = 'margin:4px 0;line-height:1.4';
    const strong = document.createElement('b');
    strong.textContent = label + ': ';
    line.append(strong, document.createTextNode(value));
    root.appendChild(line);
  });
  return root;
}

export default function MapPanel({ businesses, onRefresh }: { businesses: Business[]; onRefresh: () => Promise<void> }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const geocodingRef = useRef<Set<string>>(new Set());
  const infoWindowRef = useRef<any>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey || !mapElement.current) return;
    let cancelled = false;
    const loadGoogleMaps = async () => {
      try {
        const w = window as any;
        if (!w.google?.maps) {
          if (!w.__mangoMapsPromise) {
            w.__mangoMapsPromise = new Promise<void>((resolve, reject) => {
              const script = document.createElement('script');
              script.id = 'mango-google-maps';
              script.src = 'https://maps.googleapis.com/maps/api/js?key=' + encodeURIComponent(apiKey) + '&v=weekly';
              script.async = true;
              script.defer = true;
              script.onload = () => resolve();
              script.onerror = () => reject(new Error('No se pudo cargar Google Maps. Revisá la clave y las APIs habilitadas.'));
              document.head.appendChild(script);
            });
          }
          await w.__mangoMapsPromise;
        }
        if (cancelled || !mapElement.current) return;
        mapRef.current = new w.google.maps.Map(mapElement.current, {
          center: { lat: -31.4167, lng: -64.1833 }, zoom: 12,
          mapTypeControl: false, streetViewControl: false, fullscreenControl: true,
          clickableIcons: false, gestureHandling: 'greedy',
        });
        geocoderRef.current = new w.google.maps.Geocoder();
        infoWindowRef.current = new w.google.maps.InfoWindow();
        setMapReady(true);
      } catch (error) {
        if (!cancelled) setMapError(error instanceof Error ? error.message : 'No se pudo iniciar Google Maps.');
      }
    };
    void loadGoogleMaps();
    return () => { cancelled = true; };
  }, [apiKey]);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !geocoderRef.current) return;
    const currentIds = new Set(businesses.map(b => b.id));
    markersRef.current.forEach((marker, id) => {
      if (!currentIds.has(id)) { marker.setMap(null); markersRef.current.delete(id); }
    });
    businesses.forEach((business) => {
      if (!business.address?.trim() || markersRef.current.has(business.id) || geocodingRef.current.has(business.id)) return;
      geocodingRef.current.add(business.id);
      geocoderRef.current.geocode({ address: business.address }, (results: any, status: string) => {
        geocodingRef.current.delete(business.id);
        if (status !== 'OK' || !results?.[0] || !mapRef.current) return;
        const categories = business.categories || [];
        const primary = CATEGORY_STYLE[categories[0]] || CATEGORY_STYLE['Otros'];
        const secondary = categories[1] ? (CATEGORY_STYLE[categories[1]] || CATEGORY_STYLE['Otros']).color : undefined;
        const marker = new (window as any).google.maps.Marker({
          map: mapRef.current, position: results[0].geometry.location, title: business.name,
          icon: { url: markerSvg(primary.color, secondary), scaledSize: new (window as any).google.maps.Size(42, 51), anchor: new (window as any).google.maps.Point(21, 50) },
          label: { text: primary.emoji, fontSize: '14px' },
        });
        marker.addListener('click', () => {
          infoWindowRef.current.setContent(infoContent(business));
          infoWindowRef.current.open({ anchor: marker, map: mapRef.current });
        });
        markersRef.current.set(business.id, marker);
        if (markersRef.current.size === 1) { mapRef.current.setCenter(results[0].geometry.location); mapRef.current.setZoom(13); }
      });
    });
  }, [businesses, mapReady]);

  useEffect(() => {
    const channel = getSupabase().channel('mango-map-businesses')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'businesses' }, () => { void onRefresh(); })
      .subscribe();
    return () => { void getSupabase().removeChannel(channel); };
  }, [onRefresh]);

  const withoutAddress = businesses.filter(b => !b.address?.trim()).length;
  return (
    <section className="panel mango-map-panel">
      <div className="panel-heading">
        <div><p className="eyebrow">RED COMERCIAL MANGO</p><h2>Mapa de comercios interesados</h2></div>
        <span className="count">{businesses.length} interesados</span>
      </div>
      <p className="muted map-intro">Se muestran únicamente los comercios interesados y no eliminados. Tocá un marcador para consultar su ficha.</p>
      {!apiKey ? (
        <div className="map-setup-notice">
          <strong>Falta conectar Google Maps</strong>
          <p>La pantalla ya está preparada. Para activar el mapa, hay que agregar <code>NEXT_PUBLIC_GOOGLE_MAPS_API_KEY</code> en las variables de entorno de Vercel y habilitar Maps JavaScript API y Geocoding API en Google Cloud.</p>
        </div>
      ) : (
        <>
          {mapError && <p className="alert error">{mapError}</p>}
          <div ref={mapElement} className="google-map-canvas" role="application" aria-label="Mapa interactivo de comercios interesados" />
          <div className="map-legend">
            {Object.entries(CATEGORY_STYLE).map(([category, style]) => (
              <span key={category}><i style={{ background: style.color }} />{style.emoji} {category}</span>
            ))}
          </div>
          {withoutAddress > 0 && <p className="map-address-note">{withoutAddress} comercio(s) interesado(s) no aparecen todavía porque no tienen una dirección cargada.</p>}
        </>
      )}
    </section>
  );
}
