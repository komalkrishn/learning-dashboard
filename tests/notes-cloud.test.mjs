import {test} from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';

const result=await build({
 entryPoints:['lib/notes-cloud.ts'],bundle:true,format:'esm',platform:'node',write:false,
 define:{'import.meta.env.VITE_SUPABASE_URL':'"https://example.supabase.co"','import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY':'"test-public-key"'}
});
const source=result.outputFiles[0].text;
const {readCloudNote,writeCloudNote}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const session={user:{id:'user-1'}};
const row={lesson_id:'closures',text:'Cloud text',saved_at:'2026-01-01T00:00:00.000Z',revision:4};

test('reads only the signed-in user and selected lesson',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async (url,options)=>{
  const parsed=new URL(url);
  assert.equal(parsed.searchParams.get('user_id'),'eq.user-1');
  assert.equal(parsed.searchParams.get('lesson_id'),'eq.closures');
  assert.equal(options.method,'GET');
  return new Response(JSON.stringify(row),{headers:{'Content-Type':'application/json'}});
 };
 try{assert.deepEqual(await readCloudNote(session,'closures'),row);}
 finally{globalThis.fetch=previous;}
});

test('updates with the expected revision and rejects a conflicting save',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async (url,options)=>{
  const parsed=new URL(url);
  assert.equal(parsed.searchParams.get('user_id'),'eq.user-1');
  assert.equal(parsed.searchParams.get('revision'),'eq.4');
  assert.equal(JSON.parse(options.body).revision,5);
  return new Response('[]',{headers:{'Content-Type':'application/json'}});
 };
 try{await assert.rejects(writeCloudNote(session,'closures','New text',row),/changed on another device/);}
 finally{globalThis.fetch=previous;}
});

test('rejects a conflicting first save without overwriting the cloud copy',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async (_url,options)=>{
  assert.equal(options.method,'POST');
  assert.equal(JSON.parse(options.body).user_id,'user-1');
  return new Response(JSON.stringify({code:'23505',message:'duplicate'}),{status:409,headers:{'Content-Type':'application/json'}});
 };
 try{await assert.rejects(writeCloudNote(session,'closures','New text',null),/created on another device/);}
 finally{globalThis.fetch=previous;}
});
