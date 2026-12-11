import pa11y from 'pa11y';
const results=[];
for(const route of ['article','portfolio','calendar'])for(const dark of [false,true])for(const width of [390,1440]){
 const r=await pa11y('http://127.0.0.1:8788/'+route,{viewport:{width,height:900},actions:dark?['click element .appearanceSwitchBtn']:[],standard:'WCAG2AA'});
 results.push({route,dark,width,issues:r.issues.map(x=>({code:x.code,message:x.message,selector:x.selector}))});
}
console.log(JSON.stringify(results,null,2));
if(results.some(r=>r.issues.length))process.exitCode=1;
