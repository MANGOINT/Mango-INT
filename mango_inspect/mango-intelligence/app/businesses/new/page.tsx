'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';

const categories = ['Gastronomía', 'Indumentaria', 'Cosméticos', 'Deporte', 'Salud', 'Educación', 'Otros'];

export default function NewBusinessPage() {
  const router = useRouter();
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
        setError(e instanceof Error ? e.message : 'No se pudieron cargar los datos.');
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
    if (!selected.length) { setError('Seleccioná al menos una categoría.'); return; }
    if (interested === null) { setError('Indicá si le interesa utilizar la aplicación.'); return; }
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
      setError(e instanceof Error ? e.message : 'No se pudo guardar el comercio.');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <main className="center"><div className="loader"/><p>Cargando formulario…</p></main>;

  return <main className="business-page">
    <header className="business-page-header">
      <button type="button" className="secondary back-button" onClick={() => router.push('/')}>← Volver al panel</button>
      <div className="business-page-brand"><span className="brand-mark">G</span><span><strong>MANGO</strong><small>INTELLIGENCE</small></span></div>
    </header>
    <section className="business-form-card">
      <p className="eyebrow">GESTIÓN COMERCIAL</p>
      <h1>{editingId ? 'Editar comercio' : 'Agregar negocio'}</h1>
      <p className="muted">Completá la información del establecimiento. Podés elegir hasta dos rubros.</p>
      <form onSubmit={save} className="stack business-form">
        <label>Nombre del local<input value={name} onChange={e=>setName(e.target.value)} placeholder="Ej. Mango Market" required maxLength={120}/></label>
        <label>Nombre del representante<input value={representative} onChange={e=>setRepresentative(e.target.value)} placeholder="Nombre y apellido" maxLength={120}/></label>
        <label>Teléfono de contacto<input type="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Código de área + número" maxLength={40}/></label>
        <fieldset className="category-fieldset"><legend>Categoría <span>(elegí hasta 2 opciones)</span></legend><div className="category-options">{categories.map(category=><label className={selected.includes(category) ? 'category-option selected' : 'category-option'} key={category}><input type="checkbox" checked={selected.includes(category)} disabled={!selected.includes(category) && selected.length >= 2} onChange={()=>toggleCategory(category)}/><span>{category}</span></label>)}</div><small>{selected.length}/2 categorías seleccionadas</small></fieldset>
        <label>Dirección del establecimiento<input value={address} onChange={e=>setAddress(e.target.value)} placeholder="Calle, número, localidad" maxLength={240}/></label>
        <fieldset className="interest-fieldset"><legend>¿Le interesa utilizar la aplicación?</legend><div className="interest-options"><label><input type="radio" name="interest" checked={interested === true} onChange={()=>setInterested(true)} required/> Sí</label><label><input type="radio" name="interest" checked={interested === false} onChange={()=>setInterested(false)} required/> No</label></div></fieldset>
        <label>Observaciones (opcional)<textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Notas sobre el comercio…" rows={3} maxLength={1000}/></label>
        {error && <p className="alert error">{error}</p>}
        <div className="form-actions"><button className="primary" disabled={busy}>{busy ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Agregar comercio'}</button><button type="button" className="secondary" onClick={()=>router.push('/')}>Cancelar</button></div>
      </form>
    </section>
  </main>;
}
