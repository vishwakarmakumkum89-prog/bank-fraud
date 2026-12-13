const { chromium } = require('playwright');
(async()=>{
 const browser = await chromium.launch({args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4173',{waitUntil:'networkidle'});
 await page.waitForTimeout(7000);
 for (const f of [0.03,0.28,0.52,0.72,0.94]) {
   const info = await page.evaluate(async (f)=>{
     const el=document.getElementById('pour');
     const y=el.offsetTop+(el.offsetHeight-innerHeight)*f;
     window.scrollTo(0,y);
     await new Promise(r=>setTimeout(r,2200));
     const rect=el.getBoundingClientRect();
     const numbers=[...document.querySelectorAll('.font-display.tabular-nums')].map(e=>e.textContent);
     return {f,y,scrollY:window.scrollY,rectTop:rect.top,h:el.offsetHeight,inner:innerHeight,numbers,stage:document.querySelector('.stage-enter h3')?.textContent, rail:document.querySelector('.rail-fill')?.style.getPropertyValue('--p')};
   }, f);
   console.log(JSON.stringify(info));
 }
 await browser.close();
})();
