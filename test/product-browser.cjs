async (page) => {
 const results=[];
 for(const route of ['article','portfolio','calendar']){
  await page.context().clearCookies();
  await page.goto('http://127.0.0.1:8788/'+route);
  await page.evaluate(()=>document.fonts.ready);
  for(const theme of ['light','dark']){
   if(theme==='dark')await page.getByRole('button',{name:'Chuyển sang chế độ tối'}).click();
   await page.evaluate(()=>document.fonts.ready);
   for(const width of [360,390,700,768,1024,1440,1920]){
    await page.setViewportSize({width,height:width<701?844:1100});
    const m=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,font:getComputedStyle(document.body).fontFamily,theme:document.documentElement.dataset.theme,loaded:document.fonts.check('16px "Be Vietnam Pro"','Tiếng Việt ắ ằ ẵ ặ ế ễ ệ ơ ư đ')}));
    if(m.width!==m.scroll||!m.loaded||m.theme!==theme)throw new Error(JSON.stringify({route,...m}));
    results.push({route,...m});
    if(width===390||width===1440)await page.screenshot({path:'../../outputs/VietStock-'+route+'-'+(width===390?'mobile':'desktop')+'-'+theme+'.png',fullPage:false});
   }
  }
  await page.reload();
  if(await page.locator('html').getAttribute('data-theme')!=='dark')throw new Error('Theme persistence');
 }
 await page.goto('http://127.0.0.1:8788/portfolio');
 await page.setViewportSize({width:390,height:844});
 await page.getByLabel('Nhập mã, cách nhau').fill('FPT, VNM');
 await page.getByRole('button',{name:'Chuyển sang chế độ sáng'}).click();
 if(await page.getByLabel('Nhập mã, cách nhau').inputValue()!=='FPT, VNM')throw new Error('Theme lost form input');
 for(const route of ['portfolio?empty','portfolio?onboarding','calendar?empty','']){
  await page.goto('http://127.0.0.1:8788/'+route);
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('State overflow '+route);
 }
 return {viewportChecks:results.length,fontsLoaded:true,themePersistence:true,formPreserved:true,emptyAndOnboarding:true,results};
}
