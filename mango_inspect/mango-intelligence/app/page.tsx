'use client';
import { ChangeEvent, FormEvent, TouchEvent as ReactTouchEvent, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import MapPanel from '@/components/MapPanel';
import type { User } from '@supabase/supabase-js';

type Profile = { id: string; email: string; display_name: string | null; role: 'standard' | 'gm' };
type Business = { id: string; owner_id: string; name: string; description: string | null; representative_name: string | null; contact_phone: string | null; categories: string[]; address: string | null; interested_in_app: boolean | null; created_at: string; updated_at: string; deleted_at: string | null };
const BUSINESS_CATEGORIES = ['Gastronomía', 'Indumentaria', 'Cosméticos', 'Deporte', 'Salud', 'Educación', 'Otros'];
type Audit = { id: number; actor_id: string | null; business_id: string | null; action: string; entity_type: string; entity_id: string | null; details: Record<string, unknown>; created_at: string };
type StoredFile = { name: string; id: string; created_at?: string; metadata?: { size?: number; mimetype?: string } };
type PasswordChange = { id: number; user_id: string; source: 'account' | 'recovery'; changed_at: string };
const supabase = () => getSupabase();
function auditActionLabel(action: string) { return ({ create: 'Comercio creado', update: 'Comercio actualizado', delete: 'Comercio eliminado', password_change: 'Contraseña modificada', file_upload: 'Archivo cargado', file_delete: 'Archivo eliminado' } as Record<string,string>)[action] ?? action; }
function auditDescription(item: Audit) {
  const before = item.details?.before && typeof item.details.before === 'object' ? item.details.before as Record<string,unknown> : null;
  const after = item.details?.after && typeof item.details.after === 'object' ? item.details.after as Record<string,unknown> : null;
  if (item.action === 'create') return 'Se registró un nuevo comercio.';
  if (item.action === 'delete') return 'El comercio se marcó como eliminado y se conservó en el historial.';
  if (item.action === 'password_change') return item.details?.source === 'recovery' ? 'Contraseña cambiada mediante recuperación de cuenta.' : 'Contraseña cambiada desde Mi cuenta.';
  if (item.action === 'file_upload' || item.action === 'file_delete') return String(item.details?.file_name ?? 'Archivo');
  if (before && after) {
    const labels: Record<string,string> = { name:'Nombre', representative_name:'Representante', contact_phone:'Teléfono', categories:'Rubros', address:'Dirección', interested_in_app:'Interés en Mango', description:'Observaciones' };
    const changed = Object.keys(labels).filter(key => JSON.stringify(before[key] ?? null) !== JSON.stringify(after[key] ?? null));
    return changed.length ? 'Campos modificados: ' + changed.map(key => labels[key]).join(', ') + '.' : 'Se guardaron cambios en el comercio.';
  }
  return 'Se registró un cambio en la aplicación.';
}

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [audit, setAudit] = useState<Audit[]>([]);
  const [passwordHistory, setPasswordHistory] = useState<PasswordChange[]>([]);
  const [tab, setTab] = useState<'businesses' | 'users' | 'activity' | 'files' | 'account' | 'map'>('businesses');
  const [tabHistory, setTabHistory] = useState<Array<'businesses' | 'users' | 'activity' | 'files' | 'account' | 'map'>>(['businesses']);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [authMode, setAuthMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [businessDescription, setBusinessDescription] = useState('');
  const [representativeName, setRepresentativeName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [businessCategories, setBusinessCategories] = useState<string[]>([]);
  const [businessAddress, setBusinessAddress] = useState('');
  const [interestedInApp, setInterestedInApp] = useState<boolean | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [editingBusinessNameId, setEditingBusinessNameId] = useState<string | null>(null);
  const [businessNameDraft, setBusinessNameDraft] = useState('');
  const [confirmDeleteBusinessId, setConfirmDeleteBusinessId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBusinessId, setSelectedBusinessId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [files, setFiles] = useState<StoredFile[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordRepeat, setNewPasswordRepeat] = useState('');
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [fontScale, setFontScale] = useState(100);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sendingDatabase, setSendingDatabase] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const [swipeDragging, setSwipeDragging] = useState(false);

  useEffect(() => {
    try {
      const savedEmail = window.localStorage.getItem('mango.remembered-email');
      const shouldRemember = window.localStorage.getItem('mango.remember-session') !== 'false';
      setRememberMe(shouldRemember);
      if (shouldRemember && savedEmail) setEmail(savedEmail);
    } catch { /* El almacenamiento puede estar deshabilitado en algunos navegadores. */ }
  }, []);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('mango.theme');
      if (savedTheme === 'light' || savedTheme === 'dark') setTheme(savedTheme);
    } catch { /* Preferencia local no disponible. */ }
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem('mango.theme', theme); } catch { /* Preferencia no persistible. */ }
  }, [theme]);

  useEffect(() => {
    try {
      const savedScale = Number(window.localStorage.getItem('mango.font-scale'));
      const savedSound = window.localStorage.getItem('mango.sound-enabled');
      if (Number.isFinite(savedScale) && savedScale >= 85 && savedScale <= 130) setFontScale(savedScale);
      if (savedSound === 'true' || savedSound === 'false') setSoundEnabled(savedSound === 'true');
    } catch { /* Preferencias locales no disponibles. */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('mango.font-scale', String(fontScale));
      window.localStorage.setItem('mango.sound-enabled', String(soundEnabled));
    } catch { /* Preferencias no persistibles. */ }
  }, [fontScale, soundEnabled]);

  useEffect(() => {
    const scale = fontScale / 100;
    const selectors = '.main-panel h1, .main-panel h2, .main-panel h3, .main-panel p, .main-panel small, .main-panel label, .main-panel td, .main-panel th, .main-panel .muted, .main-panel .eyebrow, .main-panel .business-info strong, .main-panel .stat-card span, .main-panel .stat-card strong, .main-panel .category-count span, .main-panel .category-count strong, .main-panel .role-pill, .main-panel .audit-detail, .main-panel .footer';
    document.querySelectorAll<HTMLElement>(selectors).forEach(element => {
      if (!element.dataset.mangoBaseFontSize) {
        element.dataset.mangoBaseFontSize = getComputedStyle(element).fontSize;
      }
      const base = Number.parseFloat(element.dataset.mangoBaseFontSize);
      if (Number.isFinite(base)) element.style.fontSize = `${base * scale}px`;
    });
    return () => {
      document.querySelectorAll<HTMLElement>(selectors).forEach(element => {
        if (element.dataset.mangoBaseFontSize) element.style.fontSize = `${element.dataset.mangoBaseFontSize}`;
      });
    };
  }, [fontScale, tab, businesses.length, passwordHistory.length]);

  useEffect(() => {
    if (!soundEnabled) return;
    const playSoftClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const button = target?.closest('button,[role="button"]') as HTMLButtonElement | null;
      if (!button || button.disabled) return;
      try {
        const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextConstructor) return;
        const context = audioContextRef.current ?? new AudioContextConstructor();
        audioContextRef.current = context;
        if (context.state === 'suspended') void context.resume();
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(560, context.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(430, context.currentTime + 0.055);
        gain.gain.setValueAtTime(0.0001, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.012, context.currentTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.075);
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.08);
      } catch { /* Audio no disponible o bloqueado por el navegador. */ }
    };
    document.addEventListener('click', playSoftClick, true);
    return () => document.removeEventListener('click', playSoftClick, true);
  }, [soundEnabled]);

  useEffect(() => {
    let alive = true;
    const init = async () => {
      try {
        const { data: { user: current } } = await supabase().auth.getUser();
        if (!alive) return;
        setUser(current);
        if (current) await loadWorkspace(current.id);
      } catch (e) { if (alive) setError(errText(e)); }
      finally { if (alive) setLoading(false); }
    };
    void init();
    const { data: { subscription } } = supabase().auth.onAuthStateChange((event, session) => {
      if (!alive) return;
      if (event === 'PASSWORD_RECOVERY') { setRecoveryMode(true); setTab('account'); setError(''); setMessage('Elegí una contraseña nueva para tu cuenta.'); }
      setUser(session?.user ?? null);
      if (session?.user) setTimeout(() => { if (alive) void loadWorkspace(session.user.id); }, 0);
      else { setProfile(null); setBusinesses([]); setUsers([]); setAudit([]); }
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  async function loadWorkspace(uid: string) {
    const { data: p, error: pe } = await supabase().from('profiles').select('id,email,display_name,role').eq('id', uid).single();
    if (pe) throw pe;
    setProfile(p as Profile);
    const folder = (p as Profile).role === 'gm' ? `GM/${uid}/datos` : `USUARIO/${(p as Profile).email.toLowerCase()}/${uid}/datos`;
    const { data: stored, error: fileError } = await supabase().storage.from('mango-user-files').list(folder, { limit: 100, sortBy: { column: 'created_at', order: 'desc' } });
    if (fileError) throw fileError;
    setFiles((stored ?? []).filter((f: any) => f.name && !f.name.startsWith('.')).map((f: any) => ({ ...f, name: f.name })) as StoredFile[]);
    const { data: b, error: be } = await supabase().from('businesses').select('*').order('updated_at', { ascending: false });
    if (be) throw be;
    setBusinesses((b ?? []) as Business[]);
    const { data: passwordEvents, error: passwordEventsError } = await supabase().from('password_change_history').select('id,user_id,source,changed_at').eq('user_id', uid).order('changed_at', { ascending: false }).limit(30);
    if (passwordEventsError) throw passwordEventsError;
    setPasswordHistory((passwordEvents ?? []) as PasswordChange[]);
    if ((p as Profile).role === 'gm') {
      const [{ data: u, error: ue }, { data: a, error: ae }] = await Promise.all([
        supabase().from('profiles').select('id,email,display_name,role').order('created_at', { ascending: false }),
        supabase().from('audit_logs').select('*').order('created_at', { ascending: false }).limit(1000)
      ]);
      if (ue) throw ue; if (ae) throw ae;
      setUsers((u ?? []) as Profile[]); setAudit((a ?? []) as Audit[]);
    } else { setUsers([]); setAudit([]); }
  }

  function navigateTab(next: 'businesses' | 'users' | 'activity' | 'files' | 'account' | 'map') {
    if (next === tab) return;
    const nextHistory = [...tabHistory.slice(0, historyIndex + 1), next];
    setTabHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
    setTab(next);
  }
  function moveTabHistory(direction: -1 | 1) {
    const nextIndex = historyIndex + direction;
    if (nextIndex < 0 || nextIndex >= tabHistory.length) return;
    setHistoryIndex(nextIndex);
    setTab(tabHistory[nextIndex]);
  }
  const primarySwipeTabs = isGM ? ['businesses', 'files', 'map', 'account', 'users'] as const : ['businesses', 'files', 'map', 'account'] as const;
  function handleSectionTouchStart(event: ReactTouchEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    const touch = event.touches[0];
    const onMap = Boolean(target.closest('.mango-map-screen'));
    const mapEdgeSwipe = onMap && touch && (touch.clientX <= 28 || touch.clientX >= window.innerWidth - 28);
    if (target.closest('button,a,input,textarea,select,[contenteditable="true"],.map-floating-categories,.mobile-nav,.sidebar') || (onMap && !mapEdgeSwipe)) {
      swipeStart.current = null;
      return;
    }
    if (touch) {
      swipeStart.current = { x: touch.clientX, y: touch.clientY };
      setSwipeOffset(0);
      setSwipeDragging(false);
    }
  }
  function handleSectionTouchMove(event: ReactTouchEvent<HTMLElement>) {
    const start = swipeStart.current;
    const touch = event.touches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
    const currentIndex = primarySwipeTabs.indexOf(tab as typeof primarySwipeTabs[number]);
    if (currentIndex < 0) return;
    const atFirst = currentIndex === 0 && dx > 0;
    const atLast = currentIndex === primarySwipeTabs.length - 1 && dx < 0;
    // Elastic resistance at either end: the final "Mi cuenta" screen stays put
    // and gently returns instead of appearing to get stuck or advancing nowhere.
    setSwipeOffset(atFirst || atLast ? dx * 0.22 : dx);
    setSwipeDragging(true);
  }
  function resetSectionSwipe() {
    swipeStart.current = null;
    setSwipeDragging(false);
    setSwipeOffset(0);
  }
  function handleSectionTouchEnd(event: ReactTouchEvent<HTMLElement>) {
    const start = swipeStart.current;
    const touch = event.changedTouches[0];
    swipeStart.current = null;
    if (!start || !touch) { resetSectionSwipe(); return; }
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    const currentIndex = primarySwipeTabs.indexOf(tab as typeof primarySwipeTabs[number]);
    const nextIndex = currentIndex + (dx < 0 ? 1 : -1);
    if (currentIndex >= 0 && Math.abs(dx) >= 65 && Math.abs(dx) >= Math.abs(dy) * 1.2 &&
        nextIndex >= 0 && nextIndex < primarySwipeTabs.length) {
      // Keep the dragged position for the first frame of the next section,
      // then let the easing carry it smoothly into place.
      setSwipeDragging(false);
      navigateTab(primarySwipeTabs[nextIndex]);
      setSwipeOffset(0);
      return;
    }
    resetSectionSwipe();
  }

  async function handleAuth(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    const normalizedEmail = email.trim().toLowerCase();
    try {
      if (authMode === 'signup') {
        if (password.length < 8) throw new Error('La contraseña debe tener al menos 8 caracteres.');
        const { data, error: signUpError } = await supabase().auth.signUp({
          email: normalizedEmail,
          password,
          options: { data: { display_name: displayName.trim() } },
        });
        if (signUpError) {
          if (signUpError.message.toLowerCase().includes('already registered')) {
            setAuthMode('login');
            setError('Este correo ya tiene una cuenta. Iniciá sesión con la contraseña que elegiste anteriormente.');
            return;
          }
          throw signUpError;
        }
        if (!data.user) throw new Error('Supabase no devolvió los datos de la cuenta. Intentá nuevamente.');
        let activeUser = data.user;
        if (!data.session) {
          const { data: retryData, error: retryError } = await supabase().auth.signInWithPassword({ email: normalizedEmail, password });
          if (retryError || !retryData.session || !retryData.user) {
            throw new Error('La cuenta se creó, pero Supabase todavía exige confirmar el correo. Para que el acceso sea automático, el administrador debe desactivar Confirm email en Authentication → Sign In / Providers → Email.');
          }
          activeUser = retryData.user;
        }
        window.localStorage.setItem('mango.remember-session', 'true');
        setUser(activeUser);
        await loadWorkspace(activeUser.id);
        setPassword('');
        setMessage('¡Registro exitoso! Tu sesión ya está iniciada. Bienvenido a Mango Intelligence.');
      } else {
        window.localStorage.setItem('mango.remember-session', rememberMe ? 'true' : 'false');
        if (rememberMe) window.localStorage.setItem('mango.remembered-email', normalizedEmail);
        else window.localStorage.removeItem('mango.remembered-email');
        const { data, error: signInError } = await supabase().auth.signInWithPassword({ email: normalizedEmail, password });
        if (signInError) throw signInError;
        if (!data.user || !data.session) throw new Error('No se pudo iniciar la sesión. Revisá tus datos e intentá nuevamente.');
        setUser(data.user);
        await loadWorkspace(data.user.id);
        setPassword('');
        setMessage('Sesión iniciada correctamente.');
      }
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  }

  function resetBusinessForm() {
    setBusinessName(''); setBusinessDescription(''); setRepresentativeName(''); setContactPhone('');
    setBusinessCategories([]); setBusinessAddress(''); setInterestedInApp(null); setEditing(null);
  }
  function toggleBusinessCategory(category: string) {
    setBusinessCategories(current => current.includes(category)
      ? current.filter(item => item !== category)
      : current.length < 2 ? [...current, category] : current);
  }
  async function saveBusiness(e: FormEvent) {
    e.preventDefault();
    if (!user || !businessName.trim()) return;
    if (businessCategories.length < 1 || businessCategories.length > 2) { setError('Seleccioná al menos una categoría y como máximo dos.'); return; }
    if (interestedInApp === null) { setError('Indicá si al comercio le interesa utilizar la aplicación.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const payload = {
        name: businessName.trim(),
        description: businessDescription.trim() || null,
        representative_name: representativeName.trim() || null,
        contact_phone: contactPhone.trim() || null,
        categories: businessCategories,
        address: businessAddress.trim() || null,
        interested_in_app: interestedInApp
      };
      const result = editing
        ? await supabase().from('businesses').update(payload).eq('id', editing)
        : await supabase().from('businesses').insert({ ...payload, owner_id: user.id });
      if (result.error) throw result.error;
      const wasEditing = Boolean(editing);
      resetBusinessForm();
      await loadWorkspace(user.id); setMessage(wasEditing ? 'Negocio actualizado.' : 'Negocio agregado correctamente.');
    } catch (e) { setError(errText(e)); }
    finally { setBusy(false); }
  }

  function editBusiness(b: Business) {
    setEditing(b.id); setBusinessName(b.name); setBusinessDescription(b.description ?? '');
    setRepresentativeName(b.representative_name ?? ''); setContactPhone(b.contact_phone ?? '');
    setBusinessCategories(b.categories ?? []); setBusinessAddress(b.address ?? '');
    setInterestedInApp(b.interested_in_app); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function startBusinessNameEdit(b: Business) {
    setConfirmDeleteBusinessId(null);
    setEditingBusinessNameId(b.id);
    setBusinessNameDraft(b.name);
  }
  async function saveBusinessName(id: string) {
    if (!user || !businessNameDraft.trim()) { setError('El nombre del comercio no puede quedar vacío.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: updateError } = await supabase().from('businesses').update({ name: businessNameDraft.trim() }).eq('id', id);
      if (updateError) throw updateError;
      setEditingBusinessNameId(null); setBusinessNameDraft('');
      await loadWorkspace(user.id); setMessage('Nombre del comercio actualizado.');
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  async function deleteBusiness(id: string) {
    if (!user) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: deleteError } = await supabase().from('businesses').update({ deleted_at: new Date().toISOString() }).eq('id', id).is('deleted_at', null);
      if (deleteError) throw deleteError;
      setConfirmDeleteBusinessId(null); setEditingBusinessNameId(null);
      await loadWorkspace(user.id); setMessage('Comercio eliminado correctamente.');
    } catch (e) { setError(errText(e)); } finally { setBusy(false); }
  }
  async function signOut() { await supabase().auth.signOut(); setUser(null); setProfile(null); setBusinesses([]); setFiles([]); setPasswordHistory([]); }
  async function recordPasswordChange(uid: string, source: 'account' | 'recovery') { const { error: insertError } = await supabase().from('password_change_history').insert({ user_id: uid, source }); if (insertError) throw insertError; const { data, error: readError } = await supabase().from('password_change_history').select('id,user_id,source,changed_at').eq('user_id', uid).order('changed_at', { ascending: false }).limit(30); if (readError) throw readError; setPasswordHistory((data ?? []) as PasswordChange[]); }
  async function changePassword(e: FormEvent) { e.preventDefault(); if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; } if (newPassword !== newPasswordRepeat) { setError('Las contraseñas no coinciden.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: updateError } = await supabase().auth.updateUser({ password: newPassword }); if (updateError) throw updateError; setNewPassword(''); setNewPasswordRepeat(''); try { await recordPasswordChange(user!.id, 'account'); setMessage('Contraseña actualizada correctamente.'); } catch { setMessage('La contraseña se actualizó, pero no pudimos guardar el registro en el historial.'); } } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function requestPasswordRecovery(e: FormEvent) { e.preventDefault(); const normalizedEmail = email.trim().toLowerCase(); if (!normalizedEmail) { setError('Ingresá tu correo electrónico.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: recoveryError } = await supabase().auth.resetPasswordForEmail(normalizedEmail, { redirectTo: 'https://mango-intelligence.vercel.app/' }); if (recoveryError) throw recoveryError; setMessage('Si el correo está registrado, recibirás un enlace único de recuperación. Abrilo una sola vez desde este dispositivo; Mango te permitirá definir una contraseña nueva.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function saveRecoveredPassword(e: FormEvent) { e.preventDefault(); if (newPassword.length < 8) { setError('La contraseña debe tener al menos 8 caracteres.'); return; } if (newPassword !== newPasswordRepeat) { setError('Las contraseñas no coinciden.'); return; } setBusy(true); setError(''); setMessage(''); try { const { error: updateError } = await supabase().auth.updateUser({ password: newPassword }); if (updateError) throw updateError; const { data: { user: recoveredUser } } = await supabase().auth.getUser(); let historySaved = true; if (recoveredUser) { try { await recordPasswordChange(recoveredUser.id, 'recovery'); } catch { historySaved = false; } } setRecoveryMode(false); setNewPassword(''); setNewPasswordRepeat(''); setMessage(historySaved ? 'Contraseña actualizada. Ya podés ingresar a Mango Intelligence.' : 'La contraseña se actualizó, pero no pudimos guardar el registro en el historial.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); } }
  async function uploadFile(e: ChangeEvent<HTMLInputElement>) { const file = e.target.files?.[0]; if (!file || !user || !profile) return; setBusy(true); setError(''); setMessage(''); try { const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_'); const path = `${folder}/${Date.now()}-${safeName}`; const { error: upError } = await supabase().storage.from('mango-user-files').upload(path, file, { upsert: false }); if (upError) throw upError; const { error: auditError } = await supabase().from('audit_logs').insert({ actor_id: user.id, action: 'file_upload', entity_type: 'file', entity_id: path, details: { file_name: file.name } }); if (auditError) throw auditError; await loadWorkspace(user.id); setMessage('Archivo guardado en tu carpeta privada.'); } catch (e) { setError(errText(e)); } finally { setBusy(false); e.target.value = ''; } }
  async function downloadFile(name: string) { if (!user || !profile) return; const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const { data, error: e } = await supabase().storage.from('mango-user-files').createSignedUrl(`${folder}/${name}`, 60); if (e) { setError(errText(e)); return; } if (data?.signedUrl) window.open(data.signedUrl, '_blank', 'noopener,noreferrer'); }
  async function removeFile(name: string) { if (!user || !profile || !window.confirm('¿Eliminar este archivo?')) return; const folder = profile.role === 'gm' ? `GM/${user.id}/datos` : `USUARIO/${profile.email.toLowerCase()}/${user.id}/datos`; const { error: e } = await supabase().storage.from('mango-user-files').remove([`${folder}/${name}`]); if (e) { setError(errText(e)); return; } const { error: auditError } = await supabase().from('audit_logs').insert({ actor_id: user.id, action: 'file_delete', entity_type: 'file', entity_id: `${folder}/${name}`, details: { file_name: name } }); if (auditError) { setError(errText(auditError)); return; } await loadWorkspace(user.id); setMessage('Archivo eliminado.'); }
  async function refresh() { if (user) { setBusy(true); try { await loadWorkspace(user.id); } catch (e) { setError(errText(e)); } finally { setBusy(false); } } }

  async function sendBusinessDatabase() {
    if (!isGM || !user) return;
    setSendingDatabase(true); setError(''); setMessage('');
    try {
      const { data: sessionData, error: sessionError } = await supabase().auth.getSession();
      if (sessionError) throw sessionError;
      const accessToken = sessionData.session?.access_token;
      if (!accessToken) throw new Error('La sesión expiró. Volvé a ingresar.');
      const response = await fetch('/api/gm/send-business-database', {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || 'No se pudo enviar la base de datos.');
      setMessage(`Base de datos enviada correctamente a ${result.recipient}. Se incluyeron ${result.businessCount} comercios, organizados por rubro.`);
    } catch (e) { setError(errText(e)); }
    finally { setSendingDatabase(false); }
  }

  const filtered = useMemo(() => businesses.filter(b => `${b.name} ${b.representative_name ?? ''} ${b.contact_phone ?? ''} ${b.address ?? ''} ${(b.categories ?? []).join(' ')} ${b.description ?? ''}`.toLowerCase().includes(search.toLowerCase())), [businesses, search]);
  const activeBusinesses = businesses.filter(b => !b.deleted_at && b.interested_in_app === true);
  const categoryCounts = BUSINESS_CATEGORIES.map(category => ({ category, count: activeBusinesses.filter(b => (b.categories ?? []).includes(category)).length }));
  const interestedCount = activeBusinesses.length;
  const businessesInSelectedCategory = selectedCategory ? activeBusinesses.filter(b => (b.categories ?? []).includes(selectedCategory)) : [];
  const selectedBusiness = businesses.find(b => b.id === selectedBusinessId) ?? null;
  const isGM = profile?.role === 'gm';

  if (loading) return <main className="center"><div className="loader"/><p>Cargando Mango Intelligence…</p></main>;
  if (recoveryMode) return <main className="auth-shell"><section className="auth-card"><Brand/><p className="eyebrow">ACCOUNT RECOVERY</p><h1>Crear contraseña nueva</h1><p className="muted">Ingresá y confirmá tu nueva contraseña para recuperar el acceso.</p><form onSubmit={saveRecoveredPassword} className="stack"><label>Nueva contraseña<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder="Mínimo 8 caracteres" required/></label><label>Repetir contraseña<input type="password" value={newPasswordRepeat} onChange={e=>setNewPasswordRepeat(e.target.value)} minLength={8} autoComplete="new-password" required/></label><button className="primary" disabled={busy}>{busy?'Guardando…':'ACTUALIZAR CONTRASEÑA'}</button></form>{error&&<p className="alert error">{error}</p>}{message&&<p className="alert success">{message}</p>}</section></main>;

  if (!user) return <main className="auth-shell"><section className="auth-card"><Brand/><p className="eyebrow">INTELLIGENCE PLATFORM</p><h1>{authMode === 'login' ? 'Bienvenido de nuevo' : authMode === 'signup' ? 'Crear cuenta' : 'Recuperar contraseña'}</h1><p className="muted">{authMode === 'forgot' ? 'Te enviaremos un enlace de acceso único, válido una sola vez, para que puedas crear una contraseña definitiva.' : 'Tu centro de control para gestionar y analizar negocios.'}</p>
    {authMode === 'forgot' ? <form onSubmit={requestPasswordRecovery} className="stack"><label>Correo electrónico<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="nombre@empresa.com" required/></label><button className="primary" disabled={busy}>{busy?'Enviando…':'ENVIAR ENLACE ÚNICO'}</button></form> : <form onSubmit={handleAuth} className="stack">
      {authMode === 'signup' && <label>Nombre y apellido<input value={displayName} onChange={e=>setDisplayName(e.target.value)} autoComplete="name" placeholder="Cómo te llamás" required/></label>}
      <label>Correo electrónico<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="nombre@empresa.com" required/></label>
      <label>Contraseña<input type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete={authMode==='login'?'current-password':'new-password'} minLength={8} placeholder="Mínimo 8 caracteres" required/></label>
      {authMode === 'login' && <label className="remember-option"><input type="checkbox" checked={rememberMe} onChange={e=>setRememberMe(e.target.checked)}/> Recordar usuario</label>}
      <button className="primary" disabled={busy}>{busy?'Procesando…':authMode==='login'?'Ingresar':'Crear cuenta'}</button>
    </form>}
    {error && <p className="alert error">{error}</p>}{message && <p className="alert success">{message}</p>}
    <div className="auth-links">{authMode==='login'?<><button onClick={()=>{setAuthMode('signup');setError('');setMessage('')}}>Crear una cuenta</button><button onClick={()=>{setAuthMode('forgot');setError('');setMessage('')}}>Olvidé mi contraseña</button></>:<button onClick={()=>{setAuthMode('login');setError('');setMessage('')}}>Volver a ingresar</button>}</div>
    <p className="fine">Acceso protegido · Recuperación disponible por correo electrónico.</p>
  </section></main>;

  return <main className="app-shell"><aside className="sidebar"><Brand/><div className="workspace-label">WORKSPACE</div><nav className="mobile-nav" aria-label="Secciones de Mango Intelligence"><button className={`nav-item ${tab==='businesses'?'active':''}`} onClick={()=>navigateTab('businesses')}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="7" height="7" rx="1.7"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.7"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.7"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.7"/></svg></span> Negocios</button><button className={`nav-item ${tab==='files'?'active':''}`} onClick={()=>navigateTab('files')}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6.5 3.5h7l4 4v13h-11z"/><path d="M13.5 3.5v4h4M9 12h6M9 16h6"/></svg></span> Archivos</button><button className={`nav-item map-nav-item ${tab==='map'?'active':''}`} onClick={()=>navigateTab('map')} aria-label="Mapa de comercios" title="Mapa de comercios"><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m3.5 6 5.5-2.5 6 2.5L20.5 3v15l-5.5 2.5-6-2.5L3.5 21z"/><path d="M9 3.5v14M15 6v14"/></svg></span> Mapa</button><button className={`nav-item ${tab==='account'?'active':''}`} onClick={()=>navigateTab('account')}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.2"/><path d="m19.2 13.8 1.1 1.8-2 2-1.8-1.1a7.8 7.8 0 0 1-1.5.6l-.5 2.1h-2.9l-.5-2.1a7.8 7.8 0 0 1-1.5-.6l-1.8 1.1-2-2 1.1-1.8a7.8 7.8 0 0 1-.6-1.5l-2.1-.5V9l2.1-.5a7.8 7.8 0 0 1 .6-1.5L4.8 5.2l2-2 1.8 1.1a7.8 7.8 0 0 1 1.5-.6l.5-2.1h2.9l.5 2.1a7.8 7.8 0 0 1 1.5.6l1.8-1.1 2 2-1.1 1.8a7.8 7.8 0 0 1 .6 1.5l2.1.5v2.9l-2.1.5a7.8 7.8 0 0 1-.6 1.5z" transform="translate(0 1) scale(.92)"/></svg></span> Mi cuenta</button>{isGM&&<><button className={`nav-item ${tab==='users'?'active':''}`} onClick={()=>navigateTab('users')}><span className="nav-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19.5v-1.2a5.5 5.5 0 0 1 11 0v1.2zM16 5.2a3.2 3.2 0 0 1 0 6.2M17 14.2a4.5 4.5 0 0 1 3.5 4.4v.9"/></svg></span> Usuarios</button></>}</nav><div className="sidebar-bottom"><div className="avatar">{(profile?.display_name||user.email||'M').slice(0,1).toUpperCase()}</div><div className="account"><strong>{profile?.display_name||user.email}</strong><small>{isGM?'Administrador GM':'Usuario'}</small></div></div></aside>
    <section className={`main-panel ${tab==='map' ? 'map-main-panel' : ''} ${swipeDragging ? 'is-section-dragging' : ''}`} style={{ transform: `translate3d(${swipeOffset}px,0,0) scale(${1 - Math.min(Math.abs(swipeOffset) / 1800, 0.025)})`, filter: `blur(${Math.min(Math.abs(swipeOffset) / 95, 2.2)}px)`, transition: swipeDragging ? 'none' : 'transform 460ms cubic-bezier(.2,.78,.2,1), filter 460ms cubic-bezier(.2,.78,.2,1)' }} onTouchStart={handleSectionTouchStart} onTouchMove={handleSectionTouchMove} onTouchEnd={handleSectionTouchEnd} onTouchCancel={resetSectionSwipe}><header className="topbar"><div><p className="eyebrow">MANGO INTELLIGENCE / {tab==='businesses'?'GESTIÓN':tab==='users'?'ADMINISTRACIÓN':tab==='activity'?'CONTROL':tab==='files'?'ARCHIVOS':tab==='map'?'MAPA':'CUENTA'}</p><h1>{tab==='businesses'?'Panel de negocios':tab==='users'?'Administración de usuarios':tab==='activity'?'Registro de actividad':tab==='files'?'Archivos privados':tab==='map'?'Mapa de comercios':'Mi cuenta'}</h1></div><div className="top-actions"><div className="history-controls"><button className="secondary small" onClick={()=>moveTabHistory(-1)} disabled={historyIndex===0} aria-label="Volver a la pestaña anterior" title="Pestaña anterior">← Anterior</button><button className="secondary small" onClick={()=>moveTabHistory(1)} disabled={historyIndex>=tabHistory.length-1} aria-label="Ir a la pestaña siguiente" title="Pestaña siguiente">Siguiente →</button></div><span className={`role-pill ${isGM?'gm':''}`}>{isGM?'GM ACCESS':'STANDARD'}</span><button className="secondary small" onClick={refresh} disabled={busy}>↻ Actualizar</button></div></header>
      {error&&<p className="alert error">{error}</p>}{message&&<p className="alert success">{message}</p>}
      {tab==='map'&&<MapPanel businesses={activeBusinesses} onRefresh={refresh}/>}
       {tab==='businesses'&&<><div className="stats-grid"><div className="stat-card"><span>Comercios registrados</span><strong>{businesses.length}</strong><small>{isGM?'Base global':'Tus comercios'}</small></div><div className="stat-card"><span>Interesados en la app</span><strong>{interestedCount}</strong><small>Manifestaron interés</small></div><div className="stat-card"><span>Sin interés / pendiente</span><strong>{businesses.filter(b => !b.deleted_at && (b.interested_in_app === false || b.interested_in_app === null)).length}</strong><small>Seguimiento comercial</small></div></div><div className="category-stats"><div className="category-stats-heading"><p className="eyebrow">ESTADÍSTICAS POR RUBRO</p><span>Un comercio puede contar en hasta dos rubros</span></div><div className="category-count-grid">{categoryCounts.map(item=><button type="button" className={`category-count category-count-button ${selectedCategory===item.category?'selected':''}`} key={item.category} onClick={()=>{setSelectedCategory(current=>current===item.category?null:item.category);setSelectedBusinessId(null)}} aria-expanded={selectedCategory===item.category}><span>{item.category}</span><strong>{item.count}</strong><small>Ver comercios activos</small></button>)}</div></div>
        {selectedCategory&&<section className="panel active-category-panel"><div className="panel-heading"><div><p className="eyebrow">COMERCIOS ACTIVOS</p><h2>{selectedCategory}</h2></div><span className="count">{businessesInSelectedCategory.length}</span></div>{businessesInSelectedCategory.length===0?<p className="muted">Todavía no hay comercios interesados en usar Mango dentro de este rubro.</p>:<div className="active-business-list">{businessesInSelectedCategory.map(b=><button type="button" className={`active-business-item ${selectedBusinessId===b.id?'selected':''}`} key={b.id} onClick={()=>setSelectedBusinessId(b.id)}><span className="business-icon">{b.name.slice(0,1).toUpperCase()}</span><span><strong>{b.name}</strong><small>{(b.categories??[]).join(' · ')}</small></span><span className="active-label">Activo</span></button>)}</div>}{selectedBusiness&&businessesInSelectedCategory.some(b=>b.id===selectedBusiness.id)&&<div className="business-detail-card"><div className="panel-heading"><div><p className="eyebrow">FICHA TÉCNICA DEL COMERCIO</p><h2>{selectedBusiness.name}</h2></div><button className="secondary small" onClick={()=>setSelectedBusinessId(null)}>Cerrar</button></div><div className="business-detail-grid"><div><small>Representante</small><strong>{selectedBusiness.representative_name||'No informado'}</strong></div><div><small>Teléfono de contacto</small><strong>{selectedBusiness.contact_phone||'No informado'}</strong></div><div><small>Rubros</small><strong>{(selectedBusiness.categories??[]).join(' · ')||'No informado'}</strong></div><div><small>Dirección</small><strong>{selectedBusiness.address||'No informada'}</strong></div><div><small>Interés en usar Mango</small><strong className="active-label">Sí · Comercio activo</strong></div><div><small>Fecha de registro</small><strong>{new Date(selectedBusiness.created_at).toLocaleDateString('es-AR')}</strong></div><div><small>Última actualización</small><strong>{new Date(selectedBusiness.updated_at).toLocaleDateString('es-AR')}</strong></div><div><small>Observaciones</small><strong>{selectedBusiness.description||'Sin observaciones'}</strong></div></div></div>}</section>}
        <div className="business-create-card"><div><p className="eyebrow">GESTIÓN COMERCIAL</p><h2>Sumá un nuevo comercio</h2><p className="muted">Cargá los datos del local en un formulario independiente.</p></div><button className="primary create-business-button" onClick={()=>router.push('/businesses/new')}>＋ Agregar negocio</button></div><div className="content-grid"><section className="panel list-panel"><div className="panel-heading"><div><p className="eyebrow">HISTORIAL DE LOCALES</p><h2>Todos los comercios registrados</h2></div><span className="count">{filtered.length}</span></div><input className="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar negocio…"/>{filtered.length===0?<div className="empty"><span>◇</span><strong>{search?'Sin resultados':'Todavía no hay negocios'}</strong><p>{search?'Probá con otro término.':'Agregá el primer negocio para comenzar.'}</p></div>:<div className="business-list">{filtered.map(b=><article className="business-row" key={b.id}><div className="business-icon">{b.name.slice(0,1).toUpperCase()}</div><div className="business-info">{editingBusinessNameId===b.id?<div className="business-name-edit"><input aria-label="Nombre del comercio" value={businessNameDraft} onChange={e=>setBusinessNameDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')void saveBusinessName(b.id);if(e.key==='Escape'){setEditingBusinessNameId(null);setBusinessNameDraft('')}}}/><button className="save-name-button" onClick={()=>void saveBusinessName(b.id)} disabled={busy||!businessNameDraft.trim()}>Guardar</button><button className="cancel-name-button" onClick={()=>{setEditingBusinessNameId(null);setBusinessNameDraft('')}} disabled={busy}>Cancelar</button></div>:<strong>{b.name}</strong>}<p>{b.representative_name||'Representante sin cargar'}{b.contact_phone?' · '+b.contact_phone:''}</p><div className="business-tags">{(b.categories??[]).map(category=><span key={category}>{category}</span>)}<span className={b.interested_in_app===true?'interest-yes':b.interested_in_app===false?'interest-no':'interest-pending'}>{b.interested_in_app===true?'Interesado en la app':b.interested_in_app===false?'No interesado':'Interés pendiente'}</span></div><small>{b.address||'Dirección pendiente'} · {isGM?'Propietario: '+b.owner_id.slice(0,8):'Actualizado '+new Date(b.updated_at).toLocaleDateString('es-AR')}</small>{confirmDeleteBusinessId===b.id&&<div className="delete-confirm"><span>¿Desea confirmar la eliminación?</span><button onClick={()=>void deleteBusiness(b.id)} disabled={busy}>Sí</button><button onClick={()=>setConfirmDeleteBusinessId(null)} disabled={busy}>No</button></div>}</div><div className="row-actions">{b.deleted_at?<span className="deleted-business-label">Eliminado</span>:<><button onClick={()=>startBusinessNameEdit(b)} title="Editar nombre" aria-label="Editar nombre">✎</button><button className="delete-business-trigger" onClick={()=>{setEditingBusinessNameId(null);setConfirmDeleteBusinessId(current=>current===b.id?null:b.id)}} title="Eliminar comercio" aria-label="Eliminar comercio">×</button></>}</div></article>)}</div>}</section></div></>}
      {tab==='users'&&isGM&&<section className="panel"><div className="panel-heading"><div><p className="eyebrow">ACCESS CONTROL</p><h2>Usuarios registrados</h2></div><span className="count">{users.length}</span></div><p className="muted">Los roles se administran desde la base de datos; no se pueden elevar permisos desde esta pantalla.</p><div className="table-wrap"><table><thead><tr><th>Usuario</th><th>Correo</th><th>Rol</th><th>ID</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td>{u.display_name||'—'}</td><td>{u.email}</td><td><span className={`role-pill ${u.role==='gm'?'gm':''}`}>{u.role==='gm'?'GM':'STANDARD'}</span></td><td className="mono">{u.id.slice(0,8)}…</td></tr>)}</tbody></table></div></section>}
      {tab==='files'&&<section className="panel"><div className="panel-heading"><div><p className="eyebrow">PRIVATE STORAGE</p><h2>Mis archivos</h2></div><span className="count">{files.length}</span></div><p className="muted">Los archivos se guardan en una carpeta privada vinculada a tu usuario. Nadie más puede verlos; GM tiene permisos administrativos.</p><label className="upload-control">Subir archivo<input type="file" onChange={uploadFile} disabled={busy}/></label>{files.length===0?<div className="empty"><strong>Tu carpeta está vacía</strong><p>Los archivos que cargues aparecerán acá.</p></div>:<div className="business-list">{files.map(f=><article className="business-row" key={f.id}><div className="business-icon">↧</div><div className="business-info"><strong>{f.name}</strong><p>{f.metadata?.size ? `${(f.metadata.size/1024).toFixed(1)} KB` : 'Archivo guardado'}</p></div><div className="row-actions"><button onClick={()=>void downloadFile(f.name)} title="Descargar">↓</button><button onClick={()=>void removeFile(f.name)} title="Eliminar">⌫</button></div></article>)}</div>}<div className="password-history audit-in-files"><div className="panel-heading"><div><p className="eyebrow">CONTROL Y SEGURIDAD</p><h2>Auditoría · Historial de actividad</h2></div><span className="count">{audit.length}</span></div>{audit.length===0?<div className="empty"><strong>Sin actividad registrada</strong><p>Los cambios en negocios y archivos aparecerán aquí.</p></div>:<div className="table-wrap"><table><thead><tr><th>Fecha</th><th>Acción</th><th>Entidad</th><th>Actor</th></tr></thead><tbody>{audit.map(a=><tr key={a.id}><td>{new Date(a.created_at).toLocaleString('es-AR')}</td><td>{auditActionLabel(a.action)}</td><td><strong>{a.details?.name ? String(a.details.name) : a.entity_type==='account'?'Cuenta de usuario':a.entity_type}</strong><small className="audit-detail">{auditDescription(a)}</small></td><td>{users.find(u=>u.id===a.actor_id)?.display_name||users.find(u=>u.id===a.actor_id)?.email||'Sistema'}</td></tr>)}</tbody></table></div>}</div></section>}
       {tab==='account'&&<section className="panel"><div className="panel-heading"><div><p className="eyebrow">PREFERENCIAS DE APARIENCIA</p><h2>Configuración de interfaz</h2></div></div><p className="muted">Personalizá la lectura y las respuestas de Mango. Los botones principales de navegación mantienen su tamaño original.</p><div className="interface-setting"><div className="interface-setting-heading"><label htmlFor="mango-font-scale">Aumento de fuente</label><strong>{fontScale}%</strong></div><input id="mango-font-scale" className="interface-range" type="range" min="85" max="130" step="5" value={fontScale} onChange={e=>setFontScale(Number(e.target.value))}/><div className="interface-range-labels"><span>Más pequeño</span><span>Más grande</span></div><p className="muted">Ajusta títulos, textos y datos de lectura sin modificar los botones de Negocios, Archivos, Mapa o Mi cuenta.</p></div><div className="interface-setting sound-setting"><div><strong>Sonido de teclas</strong><p className="muted">Reproduce un tono muy suave y breve al tocar botones.</p></div><label className="sound-switch"><input type="checkbox" checked={soundEnabled} onChange={e=>setSoundEnabled(e.target.checked)}/><span>{soundEnabled?'ON':'OFF'}</span></label></div><div className="panel-heading account-security-heading"><div><p className="eyebrow">PREFERENCIAS DE APARIENCIA</p><h2>Tema de la aplicación</h2></div></div><p className="muted">Elegí el aspecto de Mango Intelligence. Los tonos naranjas de la marca se mantienen en ambos temas.</p><div className="theme-selector" role="group" aria-label="Tema de la aplicación"><button type="button" className={`theme-option ${theme==='dark'?'selected':''}`} onClick={()=>setTheme('dark')} aria-pressed={theme==='dark'}><span className="theme-preview dark-preview" aria-hidden="true">◐</span><span><strong>Oscuro</strong><small>Fondo oscuro</small></span></button><button type="button" className={`theme-option ${theme==='light'?'selected':''}`} onClick={()=>setTheme('light')} aria-pressed={theme==='light'}><span className="theme-preview light-preview" aria-hidden="true">☼</span><span><strong>Claro</strong><small>Fondo claro</small></span></div>{isGM&&<div className="gm-database-export"><div><p className="eyebrow">SOLO ADMINISTRADOR GM</p><h2>Enviar base de datos</h2><p className="muted">Envía la base completa de comercios al correo asociado a tu cuenta GM, organizada por rubro e incluyendo los datos de cada local.</p></div><button type="button" className="primary" onClick={sendBusinessDatabase} disabled={sendingDatabase}>{sendingDatabase?'Enviando base…':'ENVIAR BASE DE DATOS'}</button></div></div>}<div className="panel-heading account-security-heading"><div><h2>Cambiar contraseña</h2></div></div><p className="muted">Podés cambiar tu contraseña desde tu cuenta o recuperar el acceso mediante el enlace enviado a tu correo electrónico.</p><form onSubmit={changePassword} className="stack"><label>Nueva contraseña<input type="password" value={newPassword} onChange={e=>setNewPassword(e.target.value)} minLength={8} autoComplete="new-password" placeholder="Mínimo 8 caracteres" required/></label><label>Repetir nueva contraseña<input type="password" value={newPasswordRepeat} onChange={e=>setNewPasswordRepeat(e.target.value)} minLength={8} autoComplete="new-password" required/></label><button className="primary" disabled={busy}>{busy?'Guardando…':'ACTUALIZAR CONTRASEÑA'}</button></form><div className="password-history"><div className="panel-heading"><div><p className="eyebrow">SECURITY HISTORY</p><h2>Historial de cambios de contraseña</h2></div><span className="count">{passwordHistory.length}</span></div>{passwordHistory.length===0?<p className="muted">Todavía no hay cambios de contraseña registrados.</p>:<div className="table-wrap"><table><thead><tr><th>Fecha y hora</th><th>Motivo</th></tr></thead><tbody>{passwordHistory.map(item=><tr key={item.id}><td>{new Date(item.changed_at).toLocaleString('es-AR')}</td><td>{item.source==='recovery'?'Recuperación de cuenta':'Cambio desde Mi cuenta'}</td></tr>)}</tbody></table></div>}</div><div className="account-logout"><button type="button" className="secondary account-logout-button" onClick={signOut}>Cerrar sesión</button></div></section>}
      <footer className="footer"><span>© {new Date().getFullYear()} Mango Intelligence</span><span>Secure workspace · Supabase</span></footer>
    </section></main>;
}
function Brand(){return <div className="brand"><div className="brand-mark">G</div><div><strong>MANGO</strong><span>INTELLIGENCE</span></div></div>}
function errText(e: unknown) {
  const code = e && typeof e === 'object' && 'code' in e ? String((e as {code:unknown}).code) : '';
  const message = e && typeof e === 'object' && 'message' in e ? String((e as {message:unknown}).message) : '';
  if (code === 'over_email_send_rate_limit') return 'Por seguridad, Supabase permite un envío cada 60 segundos. Esperá un minuto antes de volver a solicitar el enlace.';
  if (code === 'invalid_credentials' || message.toLowerCase().includes('invalid login credentials')) return 'El correo o la contraseña no coinciden. Verificá que estés usando la contraseña elegida al crear la cuenta.';
  if (code === 'email_not_confirmed') return 'Esta cuenta todavía requiere confirmar el correo. Revisá la configuración Confirm email de Supabase.';
  if (code === 'user_already_exists' || message.toLowerCase().includes('already registered')) return 'Este correo ya está registrado. Volvé a Ingresar.';
  if (code === 'weak_password') return 'La contraseña es demasiado débil. Usá al menos 8 caracteres.';
  if (message) return message;
  return 'Ocurrió un error inesperado. Intentá nuevamente.';
}
