'use client';
import { useEffect,useState } from 'react';
import { useParams } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
type Q={id:string;text:string;type:'single'|'multiple';options:{value:string;label:string}[]};
type PublicForm={id:string;title:string;display_name:string;questions:Q[];share_token:string};
const db=()=>getSupabase();
export default function PublicQuestionnairePage(){
 const params=useParams<{token:string}>(),token=params.token;
 const [form,setForm]=useState<PublicForm|null>(null),[name,setName]=useState(''),[answers,setAnswers]=useState<Record<string,string|string[]>>({});
 const [loading,setLoading]=useState(true),[sending,setSending]=useState(false),[sent,setSent]=useState(false),[error,setError]=useState('');
 useEffect(()=>{let alive=true;(async()=>{try{const {data,error:e}=await db().from('questionnaires').select('id,title,display_name,questions,share_token').eq('share_token',token).eq('allow_link',true).is('archived_at',null).single();if(e)throw e;if(alive)setForm(data as PublicForm);}catch{if(alive)setError('Este cuestionario no está disponible o el enlace dejó de estar activo.');}finally{if(alive)setLoading(false);}})();return()=>{alive=false;};},[token]);
 const submit=async()=>{if(!form)return;setSending(true);setError('');try{const {error:e}=await db().rpc('submit_questionnaire_response',{p_share_token:form.share_token,p_respondent_name:name.trim(),p_answers:answers});if(e)throw e;setSent(true);}catch(e){setError(e instanceof Error?e.message:'No se pudo enviar la respuesta.');}finally{setSending(false);}};
 if(loading)return <main className="public-questionnaire-shell"><section className="public-questionnaire-card"><p>Cargando cuestionario…</p></section></main>;
 if(!form)return <main className="public-questionnaire-shell"><section className="public-questionnaire-card"><h1>Cuestionario no disponible</h1><p>{error}</p></section></main>;
 if(sent)return <main className="public-questionnaire-shell"><section className="public-questionnaire-card public-questionnaire-success"><div className="public-questionnaire-mark">M</div><p className="eyebrow">MANGO INTELLIGENCE</p><h1>¡Gracias por responder!</h1><p>Tu respuesta fue enviada correctamente a {form.display_name}.</p></section></main>;
 return <main className="public-questionnaire-shell"><section className="public-questionnaire-card"><div className="public-questionnaire-mark">M</div><p className="eyebrow">MANGO INTELLIGENCE</p><h1>{form.title}</h1><p className="public-questionnaire-byline">Creado por {form.display_name}</p>{error&&<p className="alert error">{error}</p>}
  <label className="questionnaire-respondent">Tu nombre<input value={name} maxLength={120} onChange={e=>setName(e.target.value)} placeholder="Nombre y apellido"/></label>
  {form.questions.map((q,i)=><div className="questionnaire-answer-item" key={q.id}><strong>{i+1}. {q.text}</strong>{q.type==='multiple'?q.options.map(o=>{const v=Array.isArray(answers[q.id])?answers[q.id] as string[]:[];return <label className="questionnaire-choice" key={o.value}><input type="checkbox" checked={v.includes(o.value)} onChange={e=>setAnswers({...answers,[q.id]:e.target.checked?[...v,o.value]:v.filter(x=>x!==o.value)})}/>{o.label}</label>;}):q.options.map(o=><label className="questionnaire-choice" key={o.value}><input type="radio" name={q.id} checked={answers[q.id]===o.value} onChange={()=>setAnswers({...answers,[q.id]:o.value})}/>{o.label}</label>)}</div>)}
  <button className="primary public-questionnaire-submit" disabled={sending} onClick={()=>void submit()}>{sending?'Enviando…':'Enviar respuestas'}</button><p className="public-questionnaire-footer">Tus respuestas se envían únicamente a la persona que creó este cuestionario.</p>
 </section></main>;
}
