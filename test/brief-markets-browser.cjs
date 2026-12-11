async (page) => {
 const checks=[];
 for(const route of ['briefing','markets']){
  await page.context().clearCookies();
  await page.goto('http://127.0.0.1:8788/'+route);
  await page.evaluate(()=>document.fonts.ready);
  for(const theme of ['light','dark']){
   if(theme==='dark')await page.getByRole('button',{name:'Chuyển sang chế độ tối'}).click();
   for(const width of [360,390,700,768,901,1024,1051,1440,1920]){
    await page.setViewportSize({width,height:width<=700?844:1100});
    const m=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,loaded:document.fonts.check('16px "Be Vietnam Pro"','Tiếng Việt ắ ệ ư đ'),theme:document.documentElement.dataset.theme}));
    if(m.width!==m.scroll||!m.loaded||m.theme!==theme)throw new Error(JSON.stringify({route,...m}));
    checks.push({route,...m});
    if(width===390||width===1440)await page.screenshot({path:'../../outputs/VietStock-'+route+'-'+(width===390?'mobile':'desktop')+'-'+theme+'.png'});
   }
  }
  await page.reload();
  if(await page.locator('html').getAttribute('data-theme')!=='dark')throw new Error('Theme not persisted');
  await page.setViewportSize({width:390,height:844});
  await page.goto('http://127.0.0.1:8788/'+route+'?empty');
  await page.getByText('Chưa đủ dữ liệu để hiển thị chỉ số tâm lý.').waitFor();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Empty overflow');
 }
 await page.goto('http://127.0.0.1:8788/markets');
 await page.getByText('Xem phương pháp tính',{exact:true}).click();
 if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('Disclosure overflow');
 await page.getByRole('navigation',{name:'Bản tin và dữ liệu'}).getByRole('link',{name:'Điểm tin sáng',exact:true}).click();
 await page.getByRole('heading',{name:'Điểm tin sáng',exact:true}).waitFor();
 return {checks:checks.length,font:true,themes:true,emptyStates:true,mobileNavigation:true,disclosure:true};
}
