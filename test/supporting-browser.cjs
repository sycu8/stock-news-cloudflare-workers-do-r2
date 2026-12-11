async page => {
 const checks=[];
 for(const route of ['/','/desk','/intel','/stocks/FPT','/notify','/status','/privacy','/terms','/releases','/admin/login','/admin','/admin/sources','/docs/api']){
  await page.goto('http://127.0.0.1:8788'+route);
  await page.evaluate(()=>document.fonts.ready);
  for(const theme of ['light','dark']){
   if(await page.locator('html').getAttribute('data-theme')!==theme)await page.getByRole('button',{name:theme==='dark'?'Chuyển sang chế độ tối':'Chuyển sang chế độ sáng',exact:true}).click();
   for(const width of [360,390,768,1024,1440]){
    await page.setViewportSize({width,height:width<701?844:1050});
    const r=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,font:getComputedStyle(document.body).fontFamily,theme:document.documentElement.dataset.theme,main:document.querySelectorAll('main').length,h1:document.querySelectorAll('h1').length}));
    checks.push({route,...r});
    if(r.scroll>width||!r.font.includes('Be Vietnam Pro')||r.main!==1||r.h1!==1)throw new Error(JSON.stringify({route,...r,overflow:await page.locator('body *').evaluateAll(es=>es.filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>e.tagName+'.'+e.className))}));
    if(width===390||width===1440){
     if(route==='/')await page.locator('#lich-su-ban-tin').evaluate(el=>el.scrollIntoView({block:'start'}));
     await page.screenshot({path:'../../outputs/rebuild-'+(route==='/'?'history':route.slice(1).replaceAll('/','-'))+'-'+width+'-'+theme+'.png'});
    }
   }
  }
 }
 await page.goto('http://127.0.0.1:8788/');
 await page.getByText('Xem 2 phiên bản trước đó',{exact:true}).click();
 if(await page.locator('.historyMore').getAttribute('open')===null)throw new Error('History expand failed');
 await page.goto('http://127.0.0.1:8788/admin/login');
 await page.getByLabel('Token quản trị').fill('local-preview-only');
 await page.getByRole('button',{name:'Chuyển sang chế độ sáng',exact:true}).click();
 if(await page.getByLabel('Token quản trị').inputValue()!=='local-preview-only')throw new Error('Theme discarded input');
 return {viewportChecks:checks.length,checks};
}
