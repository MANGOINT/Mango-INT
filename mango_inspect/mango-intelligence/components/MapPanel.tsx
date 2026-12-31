'use client';

import { useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

type Business = {
  id: string; name: string; categories: string[]; address: string | null;
  representative_name: string | null; contact_phone: string | null; description: string | null;
};
type LeafletMap = any;

const CATEGORY_STYLE: Record<string, { color: string; emoji: string }> = {
  'Educación': { color: '#3987e8', emoji: '🎓' },
  'Gastronomía': { color: '#ef8732', emoji: '🍴' },
  'Indumentaria': { color: '#e66b9a', emoji: '👕' },
  'Salud': { color: '#36a66a', emoji: '✚' },
  'Cosméticos': { color: '#9b70d6', emoji: '✦' },
  'Deporte': { color: '#d5a52e', emoji: '🏋' },
  'Otros': { color: '#89918a', emoji: '▣' },
};

function loadLeaflet(): Promise<void> {
  const w = window as any;
  if (w.L) return Promise.resolve();
  if (w.__mangoLeafletPromise) return w.__mangoLeafletPromise;
  w.__mangoLeafletPromise = new Promise<void>((resolve, reject) => {
    if (!document.querySelector('link[data-mango-leaflet]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
      link.dataset.mangoLeaflet = 'true';
      document.head.appendChild(link);
    }
    const script = document.createElement('script');
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => { delete w.__mangoLeafletPromise; reject(new Error('No se pudo cargar Leaflet. Revisá tu conexión a internet.')); };
    document.head.appendChild(script);
  });
  return w.__mangoLeafletPromise;
}

function popupContent(business: Business) {
  const root = document.createElement('div');
  root.style.cssText = 'min-width:210px;max-width:270px;color:#20251f;font:13px Arial,sans-serif';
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

async function geocodeAddress(address: string): Promise<[number, number] | null> {
  const cacheKey = 'mango.osm.geocode.' + address.trim().toLowerCase();
  try {
    const cached = window.localStorage.getItem(cacheKey);
    if (cached) return JSON.parse(cached) as [number, number];
  } catch { /* El caché local puede no estar disponible. */ }
  const params = new URLSearchParams({ format: 'jsonv2', q: address, limit: '1', countrycodes: 'ar' });
  const response = await fetch('https://nominatim.openstreetmap.org/search?' + params.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) throw new Error('El servicio de búsqueda de direcciones no está disponible temporalmente.');
  const results = await response.json();
  if (!results?.[0]) return null;
  const point: [number, number] = [Number(results[0].lat), Number(results[0].lon)];
  try { window.localStorage.setItem(cacheKey, JSON.stringify(point)); } catch { /* El caché local puede no estar disponible. */ }
  return point;
}

export default function MapPanel({ businesses, onRefresh }: { businesses: Business[]; onRefresh: () => Promise<void> }) {
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap>(null);
  const markerLayerRef = useRef<LeafletMap>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [geocoding, setGeocoding] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadLeaflet().then(() => {
      if (cancelled || !mapElement.current || mapRef.current) return;
      const L = (window as any).L;
      const map = L.map(mapElement.current, { scrollWheelZoom: true }).setView([-31.4167, -64.1833], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      }).addTo(map);
      markerLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
      window.setTimeout(() => map.invalidateSize(), 100);
    }).catch(error => {
      if (!cancelled) setMapError(error instanceof Error ? error.message : 'No se pudo iniciar el mapa.');
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !markerLayerRef.current) return;
    let cancelled = false;
    const L = (window as any).L;
    const layer = markerLayerRef.current;
    layer.clearLayers();
    const located: [number, number][] = [];
    const withAddress = businesses.filter(b => b.address?.trim());
    setGeocoding(withAddress.length > 0);
    const run = async () => {
      for (let index = 0; index < withAddress.length; index++) {
        if (cancelled) return;
        const business = withAddress[index];
        try {
          const point = await geocodeAddress(business.address!.trim());
          if (cancelled) return;
          if (point) {
            const categories = business.categories || [];
            const primary = CATEGORY_STYLE[categories[0]] || CATEGORY_STYLE['Otros'];
            const secondary = categories[1] ? (CATEGORY_STYLE[categories[1]] || CATEGORY_STYLE['Otros']).color : undefined;
            const marker = L.circleMarker(point, {
              radius: 10, color: '#ffffff', weight: 2, fillColor: primary.color, fillOpacity: 1,
            }).addTo(layer);
            if (secondary) {
              L.circleMarker(point, { radius: 4, color: '#ffffff', weight: 1, fillColor: secondary, fillOpacity: 1 }).addTo(layer);
            }
            marker.bindTooltip(primary.emoji + ' ' + business.name);
            marker.bindPopup(popupContent(business));
            located.push(point);
          }
        } catch (error) {
          if (!cancelled) setMapError(error instanceof Error ? error.message : 'No se pudo buscar una dirección.');
        }
        if (index < withAddress.length - 1) await new Promise(resolve => window.setTimeout(resolve, 1100));
      }
      if (!cancelled) {
        if (located.length === 1) mapRef.current.setView(located[0], 14);
        else if (located.length > 1) mapRef.current.fitBounds(L.latLngBounds(located), { padding: [28, 28], maxZoom: 14 });
        setGeocoding(false);
      }
    };
    void run();
    return () => { cancelled = true; };
  }, [businesses, mapReady]);

  useEffect(() => {
    const channel = getSupabase().channel('mango-map-businesses')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'businesses' }, () => { void onRefresh(); })
      .subscribe();
    return () => { void getSupabase().removeChannel(channel); };
  }, [onRefresh]);

  useEffect(() => () => { if (mapRef.current) mapRef.current.remove(); }, []);

  const withoutAddress = businesses.filter(b => !b.address?.trim()).length;
  return (
    <section className="panel mango-map-panel">
      <div className="panel-heading">
        <div><p className="eyebrow">RED COMERCIAL MANGO</p><h2>Mapa de comercios interesados</h2></div>
        <span className="count">{businesses.length} interesados</span>
      </div>
      <p className="muted map-intro">Se muestran únicamente los comercios interesados y no eliminados. Tocá un marcador para consultar su ficha.</p>
      {mapError && <p className="alert error">{mapError}</p>}
      <div ref={mapElement} className="osm-map-canvas" role="application" aria-label="Mapa OpenStreetMap de comercios interesados" />
      <div className="map-status" aria-live="polite">
        {geocoding ? 'Ubicando comercios en el mapa…' : businesses.length === 0 ? 'Todavía no hay comercios interesados para mostrar.' : 'Mapa actualizado.'}
      </div>
      <div className="map-legend">
        {Object.entries(CATEGORY_STYLE).map(([category, style]) => (
          <span key={category}><i style={{ background: style.color }} />{style.emoji} {category}</span>
        ))}
      </div>
      {withoutAddress > 0 && <p className="map-address-note">{withoutAddress} comercio(s) interesado(s) no aparecen todavía porque no tienen una dirección cargada.</p>}
      <p className="map-attribution-note">Mapa y datos cartográficos: OpenStreetMap. La búsqueda de direcciones utiliza Nominatim.</p>
    </section>
  );
}
