'use client';
import {useEffect,useState} from 'react';
import {Save,FilePenLine} from 'lucide-react';
import type {Session} from '@supabase/supabase-js';
import {notesClient,readCloudNote,writeCloudNote} from '@/lib/notes-cloud';
import type {CloudNote} from '@/lib/notes-cloud';

interface SavedNote {text:string;savedAt:string}
function message(error:unknown){return error instanceof Error?error.message:String(error);}
function localNote(key:string):SavedNote|null{
 const raw=localStorage.getItem(key);
 if(!raw)return null;
 const value:unknown=JSON.parse(raw);
 if(!value||typeof value!=='object'||!('text' in value)||typeof value.text!=='string'||!('savedAt' in value)||typeof value.savedAt!=='string')throw new Error('A saved explanation has an invalid format.');
 return {text:value.text,savedAt:value.savedAt};
}

export default function TopicNotes({lessonId,title}:{lessonId:string;title:string}){
 const [text,setText]=useState(''),[saved,setSaved]=useState<SavedNote|null>(null),[status,setStatus]=useState(''),[ready,setReady]=useState(false),[busy,setBusy]=useState(false);
 const [session,setSession]=useState<Session|null|undefined>(notesClient?undefined:null),[email,setEmail]=useState(''),[cloud,setCloud]=useState<CloudNote|null>(null),[local,setLocal]=useState<SavedNote|null>(null),[refresh,setRefresh]=useState(0);
 const key='devroom:note:'+lessonId,draftKey='devroom:note-draft:'+lessonId;
 useEffect(()=>{
  if(!notesClient)return;
  const {data:{subscription}}=notesClient.auth.onAuthStateChange((_event,next)=>setSession(next));
  return()=>subscription.unsubscribe();
 },[]);
 useEffect(()=>{
  let active=true;
  setReady(false);
  if(session===undefined)return()=>{active=false;};
  async function load(){
   try{
    const note=localNote(key),draft=localStorage.getItem(draftKey);
    const remote=session?await readCloudNote(session,lessonId):null;
    if(!active)return;
    setLocal(note);setCloud(remote);
    const current=remote?{text:remote.text,savedAt:remote.saved_at}:session?null:note;
    setSaved(current);
    setText(draft??current?.text??note?.text??'');
    setStatus(draft!==null&&draft!==current?.text?'Your unsaved draft has been restored.':session&&!remote&&note?'This device has a local explanation. Save it to upload it, or use Upload local explanations.':'');
    setReady(true);
   }catch(error){if(active)setStatus('Could not load explanations: '+message(error)+'. Your local data has not been deleted.');}
  }
  void load();
  return()=>{active=false;};
 },[key,draftKey,lessonId,session?.user.id,session===undefined,refresh]);
 function edit(value:string){setText(value);try{localStorage.setItem(draftKey,value);setStatus('Draft kept on this device. Click Save explanation when ready.');}catch{setStatus('Draft could not be stored. Keep this page open and copy your text before leaving.');}}
 async function save(){
  setBusy(true);
  try{
   if(session){
    const result=await writeCloudNote(session,lessonId,text,cloud);
    setCloud(result);setSaved({text:result.text,savedAt:result.saved_at});
    setStatus('Explanation saved to your account and available on your other devices.');
    try{localStorage.setItem(key,JSON.stringify({text:result.text,savedAt:result.saved_at}));localStorage.removeItem(draftKey);setLocal({text:result.text,savedAt:result.saved_at});}catch{setStatus('Saved to your account, but this device could not update its local copy.');}
   }else{
    const note={text,savedAt:new Date().toISOString()};
    localStorage.setItem(key,JSON.stringify(note));setSaved(note);setLocal(note);
    try{localStorage.removeItem(draftKey);setStatus('Explanation saved on this device only. Sign in to sync it.');}catch{setStatus('Saved on this device, but the old draft could not be removed.');}
   }
  }catch(error){setStatus('Save failed: '+message(error)+'. Copy your text before leaving if the draft could not be stored.');}
  finally{setBusy(false);}
 }
 async function signIn(){
  if(!notesClient)return;
  setBusy(true);
  try{
   const {error}=await notesClient.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:new URL(import.meta.env.BASE_URL,window.location.href).href}});
   if(error)throw error;
   setStatus('Check your email for the sign-in link. Open it on this device.');
  }catch(error){setStatus('Sign-in failed: '+message(error));}
  finally{setBusy(false);}
 }
 async function signOut(){
  if(!notesClient)return;
  setBusy(true);
  try{const {error}=await notesClient.auth.signOut();if(error)throw error;setStatus('Signed out. Local notes remain on this device.');}
  catch(error){setStatus('Sign-out failed: '+message(error));}
  finally{setBusy(false);}
 }
 async function uploadLocal(){
  if(!notesClient||!session)return;
  setBusy(true);
  try{
   const rows:{user_id:string;lesson_id:string;text:string;saved_at:string}[]=[];
   for(let i=0;i<localStorage.length;i++){
    const name=localStorage.key(i);
    if(!name?.startsWith('devroom:note:'))continue;
    const note=localNote(name);
    if(note)rows.push({user_id:session.user.id,lesson_id:name.slice('devroom:note:'.length),text:note.text,saved_at:note.savedAt});
   }
   if(rows.length){const {error}=await notesClient.from('explanations').upsert(rows,{onConflict:'user_id,lesson_id',ignoreDuplicates:true});if(error)throw error;}
   setRefresh(value=>value+1);
   setStatus('Local saved explanations uploaded where no cloud copy exists. Existing cloud notes and unsaved drafts were not overwritten.');
  }catch(error){setStatus('Upload failed: '+message(error)+'. Local notes have not been deleted.');}
  finally{setBusy(false);}
 }
 return <section className="topic-notes"><div className="notes-heading"><FilePenLine size={22}/><div><h3>My explanation</h3><p>Write “{title}” in your own words.</p></div></div>
 {notesClient?<div className="notes-sync">{session?<><p>Signed in as {session.user.email}. Saved explanations sync across devices.</p><div className="notes-actions"><button className="small-button" disabled={busy||!ready} onClick={()=>void uploadLocal()}>Upload local explanations</button><button className="small-button" disabled={busy} onClick={()=>void signOut()}>Sign out</button></div><p>Upload local explanations on the original laptop. Existing cloud notes and unsaved drafts are not overwritten.</p></>:<><label htmlFor="notes-email">Sign in to sync explanations across devices</label><div className="notes-actions"><input id="notes-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Your email address"/><button className="small-button" disabled={busy||!email.trim()||session===undefined} onClick={()=>void signIn()}>Email sign-in link</button></div></>}</div>:<p className="notes-storage">Cloud sync is not configured. Explanations stay on this device.</p>}
 <label htmlFor={'note-'+lessonId}>Your notes, examples and interview answer</label><textarea id={'note-'+lessonId} disabled={!ready||busy} value={text} onChange={e=>edit(e.target.value)} placeholder="Explain the concept simply. Add an example, code, or points you want to remember…" rows={14}/>
 <div className="notes-actions"><button className="save-notes-button" disabled={!ready||busy} onClick={()=>void save()}><Save size={16}/>Save explanation</button><span>{saved?'Last saved '+new Date(saved.savedAt).toLocaleString():'Not saved yet'}{saved&&saved.text!==text?' · Unsaved changes':''}</span></div>
 {session&&local&&cloud&&local.text!==cloud.text&&<div className="notes-actions"><span>A different saved copy exists on this device.</span><button className="small-button" disabled={!ready||busy} onClick={()=>edit(local.text)}>Load local copy into draft</button></div>}
 {session&&ready&&<div className="notes-actions"><button className="small-button" disabled={busy} onClick={()=>setRefresh(value=>value+1)}>Reload cloud explanation</button><span>Unsaved drafts remain on this device.</span></div>}
 {!ready&&session!==undefined&&<button className="small-button" disabled={busy} onClick={()=>setRefresh(value=>value+1)}>Retry loading</button>}
 <p className="notes-status" role="status">{status}</p><p className="notes-storage">Unsaved drafts remain on this device. Clearing browser data removes local notes and drafts.</p></section>;
}
