import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
const account='4c15704ef706b9c8954cd6f9feb678d8';
assert.equal(process.env.CLOUDFLARE_ACCOUNT_ID,account,'Unexpected Cloudflare account');
const applying=process.env.APPLY_MIGRATION==='1';
if(applying)assert.equal(process.env.GITHUB_REF,'refs/heads/main','Migration only on reviewed main release');
async function api(path,body,allow404=false){
 const r=await fetch('https://api.cloudflare.com/client/v4'+path,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(60000),...(body?{body:JSON.stringify(body)}:{})});
 if(r.status===404&&allow404)return null;
 const data=await r.json();if(!r.ok||!data.success)throw new Error(`${r.status} ${path}: ${JSON.stringify(data.errors)}`);return data.result;
}
const base=`/accounts/${account}`;
const settings=await api(base+'/workers/scripts/vn-market-daily-worker/settings');
assert.equal(settings.bindings.find(b=>b.name==='DB')?.id || settings.bindings.find(b=>b.name==='DB')?.database_id,'85a1925f-0f6c-40ab-9a98-3dd015e41ae2');
const deployments=await api(base+'/workers/scripts/vn-market-daily-worker/deployments');
console.log('Rollback Worker version:',JSON.stringify(deployments.deployments[0].versions));
const db=base+'/d1/database/85a1925f-0f6c-40ab-9a98-3dd015e41ae2';
const schema=await api(db+'/query',{sql:'PRAGMA table_info(articles); PRAGMA table_info(media_items); SELECT COUNT(*) AS count FROM articles; SELECT COUNT(*) AS count FROM media_items; SELECT name FROM d1_migrations;'});
const fields=['publisher_id','source_published_at','observed_at','timestamp_status','raw_published_at'];
const columns=schema.slice(0,2).map(r=>r.results.map(c=>c.name));
const present=columns.flatMap(c=>fields.filter(f=>c.includes(f))).length;
assert.ok(present===0||present===10,'Partial migration requires manual investigation');
const applied=schema[4].results.some(m=>m.name==='0006_article_provenance.sql');
assert.equal(applied,present===10,'Schema/migration ledger mismatch');
console.log(JSON.stringify({account,worker:'vn-market-daily-worker',article_count:schema[2].results[0].count,media_count:schema[3].results[0].count,migration006:applied}));
console.log('Recovery bookmark:',JSON.stringify(await api(db+'/time_travel/bookmark')));
for(const zone of ['33d970084c25998d2c4a919b891b68c9','8b2d9a7c97013a739dcb2d2ce28b084d']){
 const rules=await api(`/zones/${zone}/rulesets/phases/http_request_cache_settings/entrypoint`,undefined,true);
 const overrides=rules?.rules?.filter(r=>r.enabled!==false&&r.action_parameters?.cache===true)||[];
 console.log('Cache eligibility overrides:',JSON.stringify({zone,rules:overrides.map(r=>({expression:r.expression,action_parameters:r.action_parameters}))}));
 const unsafe=overrides.filter(r=>r.action_parameters.edge_ttl?.mode!=='respect_origin' || r.action_parameters.strip_set_cookie===true);
 assert.equal(unsafe.length,0,'Review rules overriding origin cache control before release');
 if(rules && applying){
  const host=zone==='33d970084c25998d2c4a919b891b68c9'?'vietstock.info':'stocknews.orangecloud.vn';
  const paths=['/portfolio','/briefing','/api/watchlist','/api/live/poll','/admin','/oauth','/api/notify/status'];
  const expression='(http.host eq '+JSON.stringify(host)+' and ('+paths.map(p=>'(http.request.uri.path eq '+JSON.stringify(p)+' or starts_with(http.request.uri.path, '+JSON.stringify(p+'/')+'))').join(' or ')+'))';
  const ref='vietstock_private_response_bypass';
  const existing=rules.rules?.find(r=>r.ref===ref);
  if(existing){assert.equal(existing.expression,expression);assert.equal(existing.action_parameters?.cache,false);}
  else {
   await api(`/zones/${zone}/rulesets/${rules.id}/rules`,{action:'set_cache_settings',action_parameters:{cache:false},expression,description:'VietStock private responses: bypass shared edge cache',enabled:true,ref,position:{after:''}});
   console.log('Private response cache bypass installed for',host);
  }
 }
}
if(!applied){
 const dir=mkdtempSync(join(tmpdir(),'vietstock-release-'));
 try{
  let result=await api(db+'/export',{output_format:'polling'});
  for(let i=0;result.status!=='complete'&&i<120;i++){
   assert.ok(result.status!=='error','Database export failed');
   await new Promise(r=>setTimeout(r,1000));
   result=await api(db+'/export',{output_format:'polling',current_bookmark:result.at_bookmark});
  }
  assert.equal(result.status,'complete','Export did not complete');
  const download=await fetch(result.result.signed_url,{signal:AbortSignal.timeout(120000)});
  assert.ok(download.ok,'Backup download failed');
  const sqlfile=join(dir,'backup.sql');writeFileSync(sqlfile,Buffer.from(await download.arrayBuffer()));
  const restore=spawnSync('python3',['scripts/verify-release-backup.py',sqlfile,'migrations/0006_article_provenance.sql',join(dir,'restored.db')],{encoding:'utf8',timeout:300000});
  if(restore.status!==0)throw new Error('Local backup restore/migration rehearsal failed: '+JSON.stringify({status:restore.status,signal:restore.signal,error:restore.error?.code,stderr:restore.stderr.slice(0,500)}));
  console.log('Backup rehearsal:',restore.stdout.trim());
  if(applying){
   const migration=readFileSync('migrations/0006_article_provenance.sql','utf8');
   await api(db+'/query',{sql:migration+"\nINSERT INTO d1_migrations (name) VALUES ('0006_article_provenance.sql');"});
   const after=await api(db+'/query',{sql:'PRAGMA table_info(articles); PRAGMA table_info(media_items); SELECT COUNT(*) AS count FROM articles; SELECT COUNT(*) AS count FROM media_items;'});
   for(const r of after.slice(0,2))for(const field of fields)assert.ok(r.results.some(c=>c.name===field));
   assert.ok(after[2].results[0].count>=schema[2].results[0].count);
   assert.ok(after[3].results[0].count>=schema[3].results[0].count);
   console.log('Migration 0006 applied; existing record counts preserved.');
  }else console.log('Backup restored and migration rehearsed locally. Production schema unchanged.');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
