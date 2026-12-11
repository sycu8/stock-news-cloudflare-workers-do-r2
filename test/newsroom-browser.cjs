async (page) => {
  await page.goto('http://127.0.0.1:8787');
  const checks=[];
  for (const width of [360,390,700,768,1024,1440,1920]) {
    await page.setViewportSize({width,height:1000});
    const result=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,font:getComputedStyle(document.querySelector('.summary')).fontSize,searchHeight:document.querySelector('.search').getBoundingClientRect().height,nav:getComputedStyle(document.querySelector('.mobile-nav')).display}));
    if(result.scroll>width) throw new Error('Horizontal overflow: '+JSON.stringify(result));
    if(result.font!=='16px') throw new Error('Body typography changed');
    checks.push(result);
  }
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:'../../outputs/VietStock-mobile-390.png'});
  await page.screenshot({path:'../../outputs/VietStock-mobile-full.png',fullPage:true});
  await page.getByText('Lọc bản tin',{exact:true}).click();
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)) throw new Error('Filter overflow');
  await page.getByText('Lọc bản tin',{exact:true}).click();
  await page.getByRole('textbox',{name:'Tìm mã hoặc sự kiện'}).fill('zz-no-result');
  await page.getByRole('button',{name:'Tìm kiếm',exact:true}).click();
  await page.getByRole('heading',{name:'Chưa có tin phù hợp'}).waitFor();
  await page.goto('http://127.0.0.1:8787');
  await page.keyboard.press('Tab');
  if(await page.evaluate(()=>document.activeElement.textContent)!=='Bỏ qua đến nội dung chính') throw new Error('Skip link missing');
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('h1').click();
  await page.screenshot({path:'../../outputs/VietStock-desktop-1440.png'});
  return JSON.stringify({checks,searchEmptyState:'passed',filterOverflow:'passed',keyboardSkip:'passed'},null,2);
}
