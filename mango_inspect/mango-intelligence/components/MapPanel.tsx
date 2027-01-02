'use client';

import { useEffect, useRef, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

type Business = {
  id: string; name: string; categories: string[]; address: string | null;
  representative_name: string | null; contact_phone: string | null; description: string | null;
};
type UserLocation={user_id:string;latitude:number;longitude:number;accuracy_meters:number|null;updated_at:string};
type UserProfile={id:string;display_name:string|null;email:string};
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

function popupContent(business: Business, language: 'es'|'en') {
  const english=language==='en';
  const tr=(es:string,en:string)=>english?en:es;
  const root = document.createElement('div');
  root.style.cssText = 'min-width:210px;max-width:270px;color:#20251f;font:13px Arial,sans-serif';
  const title = document.createElement('strong');
  title.textContent = business.name;
  title.style.cssText = 'display:block;font-size:15px;margin-bottom:7px';
  root.appendChild(title);
  const rows = [
    [tr("Rubro", "Category"), ((business.categories || []).map(category=>tr(category, ({'Educación':'Education','Gastronomía':'Food & dining','Indumentaria':'Clothing','Salud':'Health','Cosméticos':'Cosmetics','Deporte':'Sports','Otros':'Other'} as Record<string,string>)[category])).join(' · ') || tr("No informado", "Not provided")],
    [tr("Dirección", "Address"), business.address || tr("No informada", "Not provided")],
    [tr("Representante", "Representative"), business.representative_name || tr("No informado", "Not provided")],
    [tr("Teléfono", "Phone"), business.contact_phone || tr("No informado", "Not provided")],
    [tr("Observaciones", "Notes"), business.description || tr("Sin observaciones", "No notes")],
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

export default function MapPanel({ businesses, onRefresh, userId, isGM, language }: { businesses: Business[]; onRefresh: () => Promise<void>; userId:string; isGM:boolean; language:'es'|'en' }) {
  const english=language==='en';
  const words:Record<string,string>={"Rubro":"Category","Dirección":"Address","Representante":"Representative","Teléfono":"Phone","Observaciones":"Notes","No informado":"Not provided","No informada":"Not provided","Sin observaciones":"No notes","No se pudo cargar Leaflet. Revisá tu conexión a internet.":"Could not load Leaflet. Check your internet connection.","No se pudo iniciar el mapa.":"Could not start the map.","No se pudieron cargar las ubicaciones compartidas.":"Could not load shared locations.","No se pudo actualizar tu ubicación.":"Could not update your location.","No se pudo actualizar la ubicación.":"Could not update your location.","El servicio de búsqueda de direcciones no está disponible temporalmente.":"The address search service is temporarily unavailable.","No se pudo buscar una dirección.":"Could not search for an address.","Usuario activo":"Active user","Mapa OpenStreetMap de comercios interesados":"OpenStreetMap map of interested businesses","No se pudo buscar una dirección.":"Could not search for an address.","No se pudo actualizar la ubicación.":"Could not update the location.","Tu ubicación está compartida mientras usás el mapa.":"Your location is shared while you use the map.","Este dispositivo no permite compartir ubicación.":"This device does not support location sharing.","Solicitando permiso de ubicación…":"Requesting location permission…","Permiso de ubicación denegado. Podés habilitarlo desde los ajustes del dispositivo.":"Location permission denied. You can enable it in your device settings.","No se pudo obtener tu ubicación. Intentá nuevamente.":"Could not get your location. Please try again.","Dejaste de compartir tu ubicación.":"You stopped sharing your location.","Filtrar comercios por categoría":"Filter businesses by category","Dejar de compartir ubicación":"Stop sharing location","Compartir mi ubicación":"Share my location","usuario(s) activos en el mapa":"active user(s) on the map","Ubicación activa":"Location active","Tu ubicación no está compartida":"Your location is not shared","Ubicando comercios…":"Locating businesses…","Todavía no hay comercios interesados.":"There are no interested businesses yet.","comercios interesados":"interested businesses","comercio(s) sin dirección cargada.":"business(es) without an address."};
  const tr=(es:string,en?:string)=>english?(en||words[es]||es):es;
  const mapElement = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LeafletMap>(null);
  const markerLayerRef = useRef<LeafletMap>(null);
  const userLayerRef = useRef<LeafletMap>(null);
  const watchRef = useRef<number|null>(null);
  const intervalRef = useRef<number|null>(null);
  const lastPositionRef = useRef<{latitude:number;longitude:number;accuracy_meters:number|null}|null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');
  const [geocoding, setGeocoding] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [userLocations,setUserLocations]=useState<UserLocation[]>([]);
  const [userProfiles,setUserProfiles]=useState<UserProfile[]>([]);
  const [locationSharing,setLocationSharing]=useState(false);
  const [locationStatus,setLocationStatus]=useState('');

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
      userLayerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);
      window.setTimeout(() => map.invalidateSize(), 100);
    }).catch(error => {
      if (!cancelled) setMapError(error instanceof Error ? error.message : tr("No se pudo iniciar el mapa.", "Could not start the map."));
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
    const filteredBusinesses = selectedCategories.length
      ? businesses.filter(b => (b.categories || []).some(category => selectedCategories.includes(category)))
      : businesses;
    const withAddress = filteredBusinesses.filter(b => b.address?.trim());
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
            marker.bindPopup(popupContent(business, language));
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
  }, [businesses, mapReady, selectedCategories, language]);

  useEffect(()=>{if(!mapReady)return;let alive=true;const loadUserLocations=async()=>{const cutoff=new Date(Date.now()-10*60*1000).toISOString();const {data,error}=await getSupabase().from('user_locations').select('user_id,latitude,longitude,accuracy_meters,updated_at').gte('updated_at',cutoff);if(!alive)return;if(error){setLocationStatus(tr("No se pudieron cargar las ubicaciones compartidas.", "Could not load shared locations."));return;}const rows=(data||[]) as UserLocation[];setUserLocations(rows);if(rows.length){const {data:profiles}=await getSupabase().from('profiles').select('id,display_name,email').in('id',rows.map(x=>x.user_id));if(alive)setUserProfiles((profiles||[]) as UserProfile[]);}else setUserProfiles([]);};void loadUserLocations();const channel=getSupabase().channel('mango-map-user-locations').on('postgres_changes',{event:'*',schema:'public',table:'user_locations'},()=>{void loadUserLocations();}).subscribe();return()=>{alive=false;void getSupabase().removeChannel(channel);};},[mapReady,isGM,userId]);

  useEffect(()=>{if(!mapReady||!mapRef.current||!userLayerRef.current)return;const L=(window as any).L;const layer=userLayerRef.current;layer.clearLayers();const points:[number,number][]=[];userLocations.forEach(loc=>{const profile=userProfiles.find(p=>p.id===loc.user_id);const label=profile?.display_name||profile?.email||tr('Usuario activo','Active user');const marker=L.circleMarker([loc.latitude,loc.longitude],{radius:9,color:'#ffffff',weight:2,fillColor:'#45b985',fillOpacity:1}).addTo(layer);marker.bindTooltip('● '+label);const popup=document.createElement('div');popup.style.cssText='font:13px Arial,sans-serif;color:#20251f';const strong=document.createElement('strong');strong.textContent=label;const detail=document.createElement('p');detail.textContent=tr('Ubicación compartida · ','Shared location · ')+new Date(loc.updated_at).toLocaleTimeString(english?'en-US':'es-AR');popup.append(strong,detail);marker.bindPopup(popup);points.push([loc.latitude,loc.longitude]);});if(points.length===1)mapRef.current.setView(points[0],14);else if(points.length>1)mapRef.current.fitBounds(L.latLngBounds(points),{padding:[32,32],maxZoom:14});},[mapReady,userLocations,userProfiles,language]);

  const saveCurrentLocation=(position:GeolocationPosition)=>{const value={latitude:position.coords.latitude,longitude:position.coords.longitude,accuracy_meters:position.coords.accuracy||null};lastPositionRef.current=value;void getSupabase().from('user_locations').upsert({user_id:userId,...value,updated_at:new Date().toISOString()},{onConflict:'user_id'}).then(({error})=>{if(error)setLocationStatus(tr("No se pudo actualizar tu ubicación.", "Could not update your location."));else setLocationStatus(tr("Tu ubicación está compartida mientras usás el mapa.", "Your location is shared while you use the map."));});};
  const startLocationSharing=()=>{if(!navigator.geolocation){setLocationStatus(tr("Este dispositivo no permite compartir ubicación.", "This device does not support location sharing."));return;}setLocationStatus(tr("Solicitando permiso de ubicación…", "Requesting location permission…"));navigator.geolocation.getCurrentPosition(position=>{saveCurrentLocation(position);setLocationSharing(true);if(watchRef.current!==null)navigator.geolocation.clearWatch(watchRef.current);watchRef.current=navigator.geolocation.watchPosition(saveCurrentLocation,error=>setLocationStatus(tr('No se pudo actualizar la ubicación.','Could not update your location.')),{enableHighAccuracy:true,maximumAge:15000,timeout:20000});if(intervalRef.current!==null)window.clearInterval(intervalRef.current);intervalRef.current=window.setInterval(()=>{if(lastPositionRef.current)void getSupabase().from('user_locations').upsert({user_id:userId,...lastPositionRef.current,updated_at:new Date().toISOString()},{onConflict:'user_id'});},60000);},error=>setLocationStatus(error.code===1?tr("Permiso de ubicación denegado. Podés habilitarlo desde los ajustes del dispositivo.", "Location permission denied. You can enable it in your device settings."):tr("No se pudo obtener tu ubicación. Intentá nuevamente.", "Could not get your location. Please try again.")),{enableHighAccuracy:true,maximumAge:10000,timeout:20000});};
  const stopLocationSharing=()=>{if(watchRef.current!==null&&navigator.geolocation)navigator.geolocation.clearWatch(watchRef.current);watchRef.current=null;if(intervalRef.current!==null)window.clearInterval(intervalRef.current);intervalRef.current=null;lastPositionRef.current=null;setLocationSharing(false);setLocationStatus(tr("Dejaste de compartir tu ubicación.", "You stopped sharing your location."));void getSupabase().from('user_locations').delete().eq('user_id',userId);};
  useEffect(()=>()=>{if(watchRef.current!==null&&navigator.geolocation)navigator.geolocation.clearWatch(watchRef.current);if(intervalRef.current!==null)window.clearInterval(intervalRef.current);void getSupabase().from('user_locations').delete().eq('user_id',userId);},[userId]);

  useEffect(() => {
    const channel = getSupabase().channel('mango-map-businesses')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'businesses' }, () => { void onRefresh(); })
      .subscribe();
    return () => { void getSupabase().removeChannel(channel); };
  }, [onRefresh]);

  useEffect(() => () => { if (mapRef.current) mapRef.current.remove(); }, []);

  const withoutAddress = businesses.filter(b => !b.address?.trim() && (!selectedCategories.length || (b.categories || []).some(category => selectedCategories.includes(category)))).length;
  const toggleCategory = (category: string) => setSelectedCategories(current =>
    current.includes(category) ? current.filter(item => item !== category) : [...current, category]
  );
  return (
    <section className="mango-map-screen">
      {mapError && <p className="alert error map-floating-error">{tr(mapError)}</p>}
      <div className="map-floating-categories" aria-label={tr("Filtrar comercios por categoría","Filter businesses by category")}>
        {Object.entries(CATEGORY_STYLE).map(([category, style]) => {
          const selected = selectedCategories.includes(category);
          return <button
            type="button"
            key={category}
            className={`map-category-chip ${selected ? 'selected' : ''}`}
            style={{ '--category-color': style.color } as React.CSSProperties}
            aria-pressed={selected}
            onClick={() => toggleCategory(category)}
          ><i>{style.emoji}</i><span>{tr(category, ({'Educación':'Education','Gastronomía':'Food & dining','Indumentaria':'Clothing','Salud':'Health','Cosméticos':'Cosmetics','Deporte':'Sports','Otros':'Other'} as Record<string,string>)[category])}</span></button>;
        })}
      </div>
      <div ref={mapElement} className="osm-map-canvas" role="application" aria-label={tr("Mapa OpenStreetMap de comercios interesados","OpenStreetMap map of interested businesses")} />
      <div className="map-location-controls"><button type="button" className="map-location-button" onClick={locationSharing?stopLocationSharing:startLocationSharing}>{locationSharing?tr("Dejar de compartir ubicación", "Stop sharing location"):tr("Compartir mi ubicación", "Share my location")}</button><span>{isGM?`${userLocations.length} ${english?'active user(s) on the map':'usuario(s) activos en el mapa'}`:locationSharing?tr("Ubicación activa", "Location active"):tr("Tu ubicación no está compartida", "Your location is not shared")}</span></div>
      {locationStatus&&<div className="map-location-status" aria-live="polite">{tr(locationStatus)}</div>}
      <div className="map-floating-status" aria-live="polite">
        {geocoding ? tr("Ubicando comercios…", "Locating businesses…") : businesses.length === 0 ? tr("Todavía no hay comercios interesados.", "There are no interested businesses yet.") : selectedCategories.length ? `${english?'Filter:':'Filtro:'} ${selectedCategories.map(category=>tr(category, ({'Educación':'Education','Gastronomía':'Food & dining','Indumentaria':'Clothing','Salud':'Health','Cosméticos':'Cosmetics','Deporte':'Sports','Otros':'Other'} as Record<string,string>)[category])).join(' · ')}` : `${businesses.length} ${english?'interested businesses':'comercios interesados'}`}
      </div>
      {withoutAddress > 0 && <div className="map-floating-note">{withoutAddress} {english?'business(es) without an address.':'comercio(s) sin dirección cargada.'}</div>}
      <div className="map-attribution-note">© OpenStreetMap contributors</div>
    </section>
  );
}
