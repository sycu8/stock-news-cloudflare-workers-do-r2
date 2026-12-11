import assert from 'node:assert/strict';
const account='4c15704ef706b9c8954cd6f9feb678d8';
assert.equal(process.env.CLOUDFLARE_ACCOUNT_ID,account,'Unexpected Cloudflare account');
async function api(path,body){
 const r=await fetch('https://api.cloudflare.com/client/v4'+path,{method:body?'POST':'GET',headers:{Authorization:`Bearer ${process.env.CLOUDFLARE_API_TOKEN}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
 const data=await r.json();if(!r.ok||!data.success)throw new Error(`${r.status} ${path}: ${JSON.stringify(data.errors)}`);return data.result;
}
const base=`/accounts/${account}`;
const settings=await api(base+'/workers/scripts/vn-market-daily-worker/settings');
assert.equal(settings.bindings.find(b=>b.name==='DB')?.id || settings.bindings.find(b=>b.name==='DB')?.database_id,'85a1925f-0f6c-40ab-9a98-3dd015e41ae2');
const db=base+'/d1/database/85a1925f-0f6c-40ab-9a98-3dd015e41ae2';
const schema=await api(db+'/query',{sql:'PRAGMA table_info(articles); PRAGMA table_info(media_items); SELECT COUNT(*) AS count FROM articles; SELECT COUNT(*) AS count FROM media_items; SELECT * FROM d1_migrations;'});
console.log(JSON.stringify({account,worker:'vn-market-daily-worker',schema},null,2));
console.log('Recovery bookmark:',JSON.stringify(await api(db+'/time_travel/bookmark')));
