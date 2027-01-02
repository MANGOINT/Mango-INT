'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getSupabase } from '@/lib/supabase';

type Opt={value:string;label:string};
type Q={id:string;text:string;type:'single'|'multiple';options:Opt[]};
type Form={id:string;owner_id:string;title:string;display_name:string;questions:Q[];allow_self:boolean;allow_link:boolean;notify_email:boolean;share_token:string;created_at:string;updated_at:string;archived_at:string|null};
type Answer={id:string;questionnaire_id:string;owner_id:string;respondent_name:string;answers:Record<string,string|string[]>;question_snapshot:Q[];questionnaire_title:string;questionnaire_display_name:string;completed_at:string};
const db=()=>getSupabase();
const uid=()=> 'q_'+(globalThis.crypto?.randomUUID?.() || (Date.now()+'_'+Math.random().toString(36).slice(2)));
const blankQuestion=():Q=>({id:uid(),text:'',type:'single',options:[{value:uid(),label:''},{value:uid(),label:''}]});

export default function QuestionnairesPanel({userId,displayName,isGM}:{userId:string;displayName:string;isGM:boolean}){
 const [forms,setForms]=useState<Form[]>([]),[responses,setResponses]=useState<Answer[]>([]),[names,setNames]=useState<{id:string;display_name:string|null;email:string}[]>([]);
 const [draft,setDraft]=useState<Form|null>(null),[answering,setAnswering]=useState<Form|null>(null),[selected,setSelected]=useState<Answer|null>(null);
 const [name,setName]=useState(displayName||''),[answers,setAnswers]=useState<Record<string,string|string[]>>({});
 const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try{
   let fq=db().from('questionnaires').select('*').is('archived_at',null).order('created_at',{ascending:false});
   if(!isGM)fq=fq.eq('owner_id',userId);
   const {data:f,error:fe}=await fq;if(fe)throw fe;setForms((f||[]) as Form[]);
   let rq=db().from('questionnaire_responses').select('*').order('completed_at',{ascending:false}).limit(1000);
   if(!isGM)rq=rq.eq('owner_id',userId);
   const {data:r,error:re}=await rq;if(re)throw re;setResponses((r||[]) as Answer[]);
   if(isGM){const {data:p,error:pe}=await db().from('profiles').select('id,display_name,email');if(pe)throw pe;setNames(p||[]);}
  }catch(e){setError(e instanceof Error?e.message:'No se pudieron cargar los cuestionarios.');}
  finally{setLoading(false);}
 },[userId,isGM]);
 useEffect(()=>{void load();},[load]);
 useEffect(()=>{const filter=isGM?undefined:`owner_id=eq.${userId}`;const channel=db().channel('mango-questionnaire-responses-'+userId).on('postgres_changes',{event:'INSERT',schema:'public',table:'questionnaire_responses',...(filter?{filter}:{})},()=>{void load();}).subscribe();return()=>{void db().removeChannel(channel);};},[load,userId,isGM]);
 useEffect(()=>{const refreshOnReturn=()=>{if(document.visibilityState==='visible')void load();};window.addEventListener('focus',refreshOnReturn);document.addEventListener('visibilitychange',refreshOnReturn);return()=>{window.removeEventListener('focus',refreshOnReturn);document.removeEventListener('visibilitychange',refreshOnReturn);};},[load]);
 const active=useMemo(()=>forms.filter(f=>!f.archived_at&&f.owner_id===userId),[forms,userId]);
 const myResponses=useMemo(()=>responses.filter(r=>r.owner_id===userId),[responses,userId]);
 const newDraft=()=>{setError('');setNotice('');setDraft({id:'',owner_id:userId,title:'',display_name:displayName||'',questions:[blankQuestion()],allow_self:true,allow_link:true,notify_email:false,share_token:'',created_at:'',updated_at:'',archived_at:null});};
 const updateQ=(id:string,patch:Partial<Q>)=>setDraft(d=>d?({...d,questions:d.questions.map(q=>q.id===id?{...q,...patch}:q)}):d);
 const updateOpt=(qid:string,oid:string,label:string)=>setDraft(d=>d?({...d,questions:d.questions.map(q=>q.id===qid?({...q,options:q.options.map(o=>o.value===oid?({...o,label}):o)}):q)}):d);
 const save=async()=>{
  if(!draft)return;
  const questions=draft.questions.map(q=>({...q,text:q.text.trim(),options:q.options.map(o=>({...o,label:o.label.trim()}))}));
  if(!draft.title.trim()||!draft.display_name.trim()){setError('Completá el título y el nombre.');return;}
  if(!questions.length||questions.some(q=>!q.text||q.options.length<2||q.options.some(o=>!o.label))){setError('Cada pregunta necesita texto y al menos dos opciones completas.');return;}
  if(!draft.allow_self&&!draft.allow_link){setError('Habilitá al menos una modalidad.');return;}
  setBusy(true);setError('');
  try{
   const payload={owner_id:userId,title:draft.title.trim(),display_name:draft.display_name.trim(),questions,allow_self:draft.allow_self,allow_link:draft.allow_link,notify_email:!!draft.notify_email};
   const result=draft.id?await db().from('questionnaires').update(payload).eq('id',draft.id).eq('owner_id',userId):await db().from('questionnaires').insert(payload);
   if(result.error)throw result.error;setDraft(null);setNotice('Cuestionario guardado.');await load();
  }catch(e){setError(e instanceof Error?e.message:'No se pudo guardar.');}finally{setBusy(false);}
 };
 const archive=async(f:Form)=>{
  if(!window.confirm('¿Eliminar “'+f.title+'”? Las respuestas históricas se conservarán.'))return;
  setBusy(true);setError('');
  try{const {error:e}=await db().from('questionnaires').update({archived_at:new Date().toISOString()}).eq('id',f.id).eq('owner_id',userId);if(e)throw e;setNotice('Cuestionario eliminado. Se conservó su historial.');await load();}
  catch(e){setError(e instanceof Error?e.message:'No se pudo eliminar.');}finally{setBusy(false);}
 };
 const startAnswer=(f:Form)=>{setAnswering(f);setName(displayName||'');setAnswers({});setSelected(null);setError('');setNotice('');};
 const submit=async()=>{
  if(!answering)return;setBusy(true);setError('');
  try{const {error:e}=await db().rpc('submit_questionnaire_response',{p_share_token:answering.share_token,p_respondent_name:name.trim(),p_answers:answers});if(e)throw e;setAnswering(null);setNotice('Respuesta registrada correctamente.');await load();}
  catch(e){setError(e instanceof Error?e.message:'No se pudo enviar la respuesta.');}finally{setBusy(false);}
 };
 const copy=async(f:Form)=>{const url=window.location.origin+'/q/'+f.share_token;try{await navigator.clipboard.writeText(url);setNotice('Enlace copiado. Ya podés compartirlo.');}catch{setNotice(url);}};
 const share=async(f:Form)=>{const url=window.location.origin+'/q/'+f.share_token;const text='Te comparto este formulario: '+f.title;if(navigator.share){try{await navigator.share({title:f.title,text,url});}catch(e){if(e instanceof Error&&e.name!=='AbortError')setError('No se pudo abrir el menú para compartir.');}}else await copy(f);};
 const responseCount=(id:string)=>responses.filter(r=>r.questionnaire_id===id).length;
 if(loading)return <section className="panel"><p className="muted">Cargando cuestionarios…</p></section>;
 return <section className="questionnaire-panel">
  {isGM&&<><div className="stats-grid"><div className="stat-card"><span>Cuestionarios activos</span><strong>{forms.filter(f=>!f.archived_at).length}</strong><small>En toda la plataforma</small></div><div className="stat-card"><span>Respuestas recibidas</span><strong>{responses.length}</strong><small>Historial global</small></div><div className="stat-card"><span>Usuarios creadores</span><strong>{new Set(forms.filter(f=>!f.archived_at).map(f=>f.owner_id)).size}</strong><small>Con cuestionarios activos</small></div></div><section className="panel"><div className="panel-heading"><div><p className="eyebrow">SUPERVISIÓN GLOBAL</p><h2>Actividad de cuestionarios</h2></div><span className="count">{forms.filter(f=>!f.archived_at).length}</span></div>{forms.filter(f=>!f.archived_at).length===0?<p className="muted">Todavía no hay cuestionarios creados.</p>:<div className="business-list">{forms.filter(f=>!f.archived_at).map(f=>{const owner=names.find(n=>n.id===f.owner_id);return <article className="business-row" key={f.id}><div className="business-icon">Q</div><div className="business-info"><strong>{f.title}</strong><p>{f.display_name} · {owner?.display_name||owner?.email||'Usuario'}</p><small>{f.questions.length} preguntas · {responseCount(f.id)} respuestas</small></div><span className="count">{responseCount(f.id)}</span></article>;})}</div>}</section></>}

  <div className="stats-grid"><div className="stat-card"><span>Mis cuestionarios</span><strong>{active.length} / 2</strong><small>Perfiles independientes</small></div><div className="stat-card"><span>Respuestas recibidas</span><strong>{myResponses.length}</strong><small>De tus cuestionarios</small></div><div className="stat-card"><span>Modalidades</span><strong>2</strong><small>Completar o compartir</small></div></div>
  {error&&<p className="alert error">{error}</p>}{notice&&<p className="alert success">{notice}</p>}
  {draft?<section className="panel questionnaire-editor">
   <div className="panel-heading"><div><p className="eyebrow">PERSONALIZACIÓN</p><h2>{draft.id?'Editar formulario':'Nuevo formulario'}</h2></div><button className="secondary small" onClick={()=>setDraft(null)}>Cerrar</button></div>
   <div className="questionnaire-fields"><label>Título del cuestionario<input value={draft.title} maxLength={120} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="Ej. Perfil de cliente"/></label><label>Tu nombre<input value={draft.display_name} maxLength={120} onChange={e=>setDraft({...draft,display_name:e.target.value})} placeholder="Nombre que verán quienes respondan"/></label></div>
   <div className="questionnaire-permissions"><label><input type="checkbox" checked={draft.allow_self} onChange={e=>setDraft({...draft,allow_self:e.target.checked})}/> Permitir completar desde mi cuenta</label><label><input type="checkbox" checked={draft.allow_link} onChange={e=>setDraft({...draft,allow_link:e.target.checked})}/> Permitir compartir mediante enlace</label></div><div className="questionnaire-delivery-options"><span>Recibir respuestas en</span><div className="delivery-choice"><span className="delivery-check">✓</span><span><strong>Historial de formularios</strong><small>Siempre guardamos las respuestas dentro de Mango.</small></span></div><label className="delivery-choice"><input type="checkbox" checked={!!draft.notify_email} onChange={e=>setDraft({...draft,notify_email:e.target.checked})}/><span><strong>También en mi correo registrado</strong><small>Te enviaremos una copia cuando alguien responda.</small></span></label></div>
   <div className="panel-heading"><div><p className="eyebrow">CONTENIDO</p><h2>Preguntas y opciones</h2></div><span className="count">{draft.questions.length} / 40</span></div>
   {draft.questions.map((q,i)=><article className="questionnaire-question" key={q.id}><div className="questionnaire-question-top"><strong>Pregunta {i+1}</strong><button className="text-action" disabled={draft.questions.length<=1} onClick={()=>setDraft({...draft,questions:draft.questions.filter(x=>x.id!==q.id)})}>Eliminar</button></div>
    <input value={q.text} maxLength={240} onChange={e=>updateQ(q.id,{text:e.target.value})} placeholder="Escribí tu pregunta"/>
    <label className="questionnaire-type">Tipo de respuesta<select value={q.type} onChange={e=>updateQ(q.id,{type:e.target.value as Q['type']})}><option value="single">Una opción</option><option value="multiple">Varias opciones</option></select></label>
    <div className="questionnaire-options">{q.options.map((o,j)=><div className="questionnaire-option" key={o.value}><span>{j+1}</span><input value={o.label} maxLength={100} onChange={e=>updateOpt(q.id,o.value,e.target.value)} placeholder={'Opción '+(j+1)}/><button className="text-action" disabled={q.options.length<=2} onClick={()=>updateQ(q.id,{options:q.options.filter(x=>x.value!==o.value)})}>×</button></div>)}</div>
    <button className="secondary small" disabled={q.options.length>=12} onClick={()=>updateQ(q.id,{options:[...q.options,{value:uid(),label:''}]})}>＋ Agregar opción</button>
   </article>)}
   <button className="secondary" disabled={draft.questions.length>=40} onClick={()=>setDraft({...draft,questions:[...draft.questions,blankQuestion()]})}>＋ Agregar pregunta</button>
   <div className="questionnaire-save-row"><button className="secondary" onClick={()=>setDraft(null)}>Cancelar</button><button className="primary" onClick={()=>void save()} disabled={busy}>{busy?'Guardando…':'Guardar cuestionario'}</button></div>
  </section>:answering?<section className="panel">
   <div className="panel-heading"><div><p className="eyebrow">COMPLETAR CUESTIONARIO</p><h2>{answering.title}</h2><small>Creado por {answering.display_name}</small></div><button className="secondary small" onClick={()=>setAnswering(null)}>Cerrar</button></div>
   <label className="questionnaire-respondent">Tu nombre<input value={name} maxLength={120} onChange={e=>setName(e.target.value)} placeholder="Nombre y apellido"/></label>
   {answering.questions.map((q,i)=><div className="questionnaire-answer-item" key={q.id}><strong>{i+1}. {q.text}</strong>{q.type==='multiple'?q.options.map(o=>{const v=Array.isArray(answers[q.id])?answers[q.id] as string[]:[];return <label className="questionnaire-choice" key={o.value}><input type="checkbox" checked={v.includes(o.value)} onChange={e=>setAnswers({...answers,[q.id]:e.target.checked?[...v,o.value]:v.filter(x=>x!==o.value)})}/>{o.label}</label>;}):q.options.map(o=><label className="questionnaire-choice" key={o.value}><input type="radio" name={q.id} checked={answers[q.id]===o.value} onChange={()=>setAnswers({...answers,[q.id]:o.value})}/>{o.label}</label>)}</div>)}
   <div className="questionnaire-save-row"><button className="secondary" onClick={()=>setAnswering(null)}>Cancelar</button><button className="primary" disabled={busy} onClick={()=>void submit()}>{busy?'Enviando…':'Enviar respuestas'}</button></div>
  </section>:<>
   <div className="questionnaire-section-heading"><div><p className="eyebrow">TU ESPACIO</p><h2>Mis cuestionarios</h2></div><button className="primary" onClick={newDraft} disabled={active.length>=2}>＋ Crear formulario</button></div>
   {active.length===0?<section className="panel empty"><strong>Tu espacio está listo</strong><p>Creá tu primer cuestionario y adaptalo a lo que necesitás.</p></section>:<div className="questionnaire-list">{active.map(f=>{const rows=myResponses.filter(r=>r.questionnaire_id===f.id);return <article className="panel questionnaire-card" key={f.id}>
    <div className="questionnaire-card-head"><div><p className="eyebrow">CUESTIONARIO PERSONAL</p><h3>{f.title}</h3><small>De {f.display_name} · {f.questions.length} preguntas</small></div><span className="count">{rows.length} respuestas</span></div>
    <div className="questionnaire-card-actions">{f.allow_self&&<button className="secondary small" onClick={()=>startAnswer(f)}>Completar</button>}{f.allow_link&&<><button className="secondary small" onClick={()=>void share(f)}>Compartir</button><button className="secondary small" onClick={()=>void copy(f)}>Copiar enlace</button></>}<button className="secondary small" onClick={()=>setDraft(f)}>Editar</button><button className="text-action" disabled={busy} onClick={()=>void archive(f)}>Eliminar</button></div>
    {rows.length>0&&<div className="questionnaire-stat-breakdown"><strong>Estadísticas de este cuestionario</strong>{Array.from(new Set(rows.flatMap(r=>r.question_snapshot.map(q=>q.id)))).map(questionId=>{const versions=new Map<string,{question:Q;rows:Answer[]}>();rows.forEach(r=>{const old=r.question_snapshot.find(q=>q.id===questionId);if(old){const key=JSON.stringify({text:old.text,type:old.type,options:old.options});const current=versions.get(key)||{question:old,rows:[]};current.rows.push(r);versions.set(key,current);}});return Array.from(versions.values()).map((version,index)=><div className="questionnaire-stat-question" key={questionId+'_'+index}><span>{version.question.text}{versions.size>1?' · versión '+(index+1):''}</span>{version.question.options.map(o=>{const n=version.rows.filter(r=>{const v=r.answers[questionId];return Array.isArray(v)?v.includes(o.value):v===o.value;}).length;return <div className="questionnaire-stat-option" key={o.value}><span>{o.label}</span><strong>{n} · {Math.round(n/version.rows.length*100)}%</strong></div>;})}</div>);})}</div>}
   </article>;})}</div>}
   <section className="panel questionnaire-responses"><div className="panel-heading"><div><p className="eyebrow">BANDEJA DE ENTRADA</p><h2>Historial de formularios</h2></div><span className="count">{myResponses.length}</span></div>
    {myResponses.length===0?<p className="muted">Cuando alguien complete uno de tus cuestionarios, vas a encontrarlo acá.</p>:<div className="questionnaire-response-list">{myResponses.map(r=>{const f=forms.find(x=>x.id===r.questionnaire_id);return <button className={'questionnaire-response-row '+(selected?.id===r.id?'selected':'')} key={r.id} onClick={()=>setSelected(selected?.id===r.id?null:r)}><span className="questionnaire-response-icon">✓</span><span className="questionnaire-response-meta"><strong>{r.questionnaire_title||f?.title||'Cuestionario'}</strong><small>{r.respondent_name}</small></span><time>{new Date(r.completed_at).toLocaleString('es-AR')}</time><span>›</span></button>;})}</div>}
    {selected&&<div className="questionnaire-response-detail"><div className="panel-heading"><div><p className="eyebrow">RESPUESTA COMPLETA</p><h3>{selected.questionnaire_title||forms.find(f=>f.id===selected.questionnaire_id)?.title||'Cuestionario'}</h3><small>{selected.respondent_name} · {new Date(selected.completed_at).toLocaleString('es-AR')}</small></div><button className="secondary small" onClick={()=>setSelected(null)}>Cerrar</button></div>
     {selected.question_snapshot.map((q,i)=>{const v=selected.answers[q.id];const labels=q.options.filter(o=>Array.isArray(v)?v.includes(o.value):v===o.value).map(o=>o.label);return <div className="questionnaire-response-answer" key={q.id}><strong>{i+1}. {q.text}</strong><span>{labels.join(' · ')||'Sin respuesta'}</span></div>;})}
    </div>}
   </section>
  </>}
 </section>;
}
