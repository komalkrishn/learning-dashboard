/// <reference types="vite/client" />
import {createClient} from '@supabase/supabase-js';
import type {Session} from '@supabase/supabase-js';

const url=import.meta.env.VITE_SUPABASE_URL;
const key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
export const notesClient=url&&key?createClient(url,key):null;

export interface CloudNote {lesson_id:string;text:string;saved_at:string;revision:number}

export async function readCloudNote(session:Session,lessonId:string):Promise<CloudNote|null>{
 if(!notesClient)throw new Error('Cloud notes are not configured.');
 const {data,error}=await notesClient.from('explanations').select('lesson_id,text,saved_at,revision').eq('user_id',session.user.id).eq('lesson_id',lessonId).maybeSingle();
 if(error)throw error;
 return data;
}

export async function writeCloudNote(session:Session,lessonId:string,text:string,previous:CloudNote|null):Promise<CloudNote>{
 if(!notesClient)throw new Error('Cloud notes are not configured.');
 const savedAt=new Date().toISOString();
 if(previous){
  const {data,error}=await notesClient.from('explanations').update({text,saved_at:savedAt,revision:previous.revision+1}).eq('user_id',session.user.id).eq('lesson_id',lessonId).eq('revision',previous.revision).select('lesson_id,text,saved_at,revision').maybeSingle();
  if(error)throw error;
  if(!data)throw new Error('This explanation changed on another device. Reload it before saving; your draft remains on this device.');
  return data;
 }
 const {data,error}=await notesClient.from('explanations').insert({user_id:session.user.id,lesson_id:lessonId,text,saved_at:savedAt}).select('lesson_id,text,saved_at,revision').single();
 if(error){if(error.code==='23505')throw new Error('This explanation was created on another device. Reload it before saving; your draft remains on this device.');throw error;}
 return data;
}
