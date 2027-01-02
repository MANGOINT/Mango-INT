'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

const categories = ['Gastronomía', 'Indumentaria', 'Cosméticos', 'Deporte', 'Salud', 'Educación', 'Otros'];

export default function NewBusinessPage() {
  const router = useRouter();
  const [language,setLanguage] = useState<'es'|'en'>('es');
  const english=language==='en';
  useEffect(()=>{document.documentElement.lang=language;},[language]);
  const words:Record<string,string>={"Cargando formulario…":"Loading form…","← Volver al panel":"← Back to dashboard","GESTIÓN COMERCIAL":"BUSINESS MANAGEMENT","Editar comercio":"Edit business","Agregar negocio":"Add business","Completá la información del establecimiento. Podés elegir hasta dos rubros.":"Complete the business information. You can choose up to two categories.","Nombre del local":"Business name","Ej. Mango Market":"e.g. Mango Market","Nombre del representante":"Representative's name","Nombre y apellido":"Full name","Teléfono de contacto":"Contact phone","Código de área + número":"Area code + number","Categoría":"Category","(elegí hasta 2 opciones)":"(choose up to 2 options)","categorías seleccionadas":"categories selected","Dirección del establecimiento":"Business address","Calle, número, localidad":"Street, number, city","¿Le interesa utilizar la aplicación?":"Are they interested in using the app?","Sí":"Yes","No":"No","Observaciones (opcional)":"Notes (optional)","Notas sobre el comercio…":"Notes about the business…","Guardando…":"Saving…","Guardar cambios":"Save changes","Agregar comercio":"Add business","Cancelar":"Cancel","Seleccioná al menos una categoría.":"Select at least one category.","Indicá si le interesa utilizar la aplicación.":"Indicate whether they are interested in using the app.","No se pudieron cargar los datos.":"Could not load data.","No se pudo guardar el comercio.":"Could not save the business."};
  const tr=(es:string,en?:string)=>english?(en||words[es]||es):es;
  useEffect(()=>{try{const saved=window.localStorage.getItem('mango.language');if(saved==='es'||saved==='en')setLanguage(saved);}catch{}},[]);
  const [userId, setUserId] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [representative, setRepresentative] = useState('');
  const [phone, setPhone] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [address, setAddress] = useState('');
  const [interested, setInterested] = useState<boolean | null>(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const client = getSupabase();
        const { data: { user }, error: authError } = await client.auth.getUser();
        if (authError || !user) { router.replace('/'); return; }
        if (!active) return;
        setUserId(user.id);
        const id = new URLSearchParams(window.location.search).get('id');
        if (id) {
          const { data, error: fetchError } = await client.from('businesses').select('*').eq('id', id).single();
          if (fetchError) throw fetchError;
          if (!active) return;
          setEditingId(id);
          setName(data.name ?? '');
          setRepresentative(data.representative_name ?? '');
          setPhone(data.contact_phone ?? '');
          setSelected(data.categories ?? []);
          setAddress(data.address ?? '');
          setInterested(data.interested_in_app ?? null);
          setNotes(data.description ?? '');
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : tr("No se pudieron cargar los datos.", "Could not load data."));
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => { active = false; };
  }, [router]);

  function toggleCategory(category: string) {
    setSelected(current => current.includes(category)
      ? current.filter(item => item !== category)
      : current.length < 2 ? [...current, category] : current);
  }

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!userId) return;
    if (!selected.length) { setError(tr("Seleccioná al menos una categoría.", "Select at least one category.")); return; }
    if (interested === null) { setError(tr("Indicá si le interesa utilizar la aplicación.", "Indicate whether they are interested in using the app.")); return; }
    setBusy(true); setError('');
    try {
      const payload = {
        name: name.trim(),
        representative_name: representative.trim() || null,
        contact_phone: phone.trim() || null,
        categories: selected,
        address: address.trim() || null,
        interested_in_app: interested,
        description: notes.trim() || null,
      };
      const result = editingId
        ? await getSupabase().from('businesses').update(payload).eq('id', editingId)
        : await getSupabase().from('businesses').insert({ ...payload, owner_id: userId });
      if (result.error) throw result.error;
      router.push('/');
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("No se pudo guardar el comercio.", "Could not save the business."));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="center"><div className="loader"/><p>{tr("Cargando formulario…","Loading form…")}</p></main>;

  return <main className="business-page">
    <header className="business-page-header">
      <button type="button" className="secondary back-button" onClick={() => router.push('/')}>{tr("← Volver al panel","← Back to dashboard")}</button>
      <div className="business-page-brand"><span className="brand-mark">G</span><span><strong>MANGO</strong><small>INTELLIGENCE</small></span></div>
    </header>
    <section className="business-form-card">
      <p className="eyebrow">{tr("GESTIÓN COMERCIAL","BUSINESS MANAGEMENT")}</p>
      <h1>{editingId ? tr("Editar comercio", "Edit business") : tr("Agregar negocio", "Add business")}</h1>
      <p className="muted">{tr("Completá la información del establecimiento. Podés elegir hasta dos rubros.","Complete the business information. You can choose up to two categories.")}</p>
      <form onSubmit={save} className="stack business-form">
        <label>{tr("Nombre del local","Business name")}<input value={name} onChange={e=>setName(e.target.value)} placeholder={tr("Ej. Mango Market", "e.g. Mango Market")} required maxLength={120}/></label>
        <label>{tr("Nombre del representante","Representative's name")}<input value={representative} onChange={e=>setRepresentative(e.target.value)} placeholder={tr("Nombre y apellido", "Full name")} maxLength={120}/></label>
        <label>{tr("Teléfono de contacto","Contact phone")}<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder={tr("Código de área + número", "Area code + number")} maxLength={40}/></label>
        <fieldset className="category-fieldset"><legend>{tr("Categoría","Category")}<span>{tr("(elegí hasta 2 opciones)","(choose up to 2 options)")}</span></legend><div className="category-options">{categories.map(category=><label className={selected.includes(category) ? 'category-option selected' : 'category-option'} key={category}><input type="checkbox" checked={selected.includes(category)} disabled={!selected.includes(category) && selected.length >= 2} onChange={()=>toggleCategory(category)}/><span>{tr(category, ({'Gastronomía':'Food & dining','Indumentaria':'Clothing','Cosméticos':'Cosmetics','Deporte':'Sports','Salud':'Health','Educación':'Education','Otros':'Other'} as Record<string,string>)[category])}</span></label>)}</div><small>{selected.length}/2 {tr('categorías seleccionadas','categories selected')}</small></fieldset>
        <label>{tr("Dirección del establecimiento","Business address")}<input value={address} onChange={e=>setAddress(e.target.value)} placeholder={tr("Calle, número, localidad", "Street, number, city")} maxLength={240}/></label>
        <fieldset className="interest-fieldset"><legend>{tr("¿Le interesa utilizar la aplicación?","Are they interested in using the app?")}</legend><div className="interest-options"><label><input type="radio" name="interest" checked={interested === true} onChange={()=>setInterested(true)} required/>{tr("Sí","Yes")}</label><label><input type="radio" name="interest" checked={interested === false} onChange={()=>setInterested(false)} required/>{tr("No","No")}</label></div></fieldset>
        <label>{tr("Observaciones (opcional)","Notes (optional)")}<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder={tr("Notas sobre el comercio…", "Notes about the business…")} rows={3} maxLength={1000}/></label>
        {error && <p className="alert error">{tr(error)}</p>}
        <div className="form-actions"><button className="primary" disabled={busy}>{busy ? tr("Guardando…", "Saving…") : editingId ? tr("Guardar cambios", "Save changes") : tr("Agregar comercio", "Add business")}</button><button type="button" className="secondary" onClick={()=>router.push('/')}>{tr("Cancelar","Cancel")}</button></div>
      </form>
    </section>
  </main>;
}
