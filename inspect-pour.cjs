const { chromium } = require('playwright');
(async()=>{
 const browser = await chromium.launch({args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4173',{waitUntil:'networkidle'});
 await page.waitForTimeout(7000);
 const pos = await page.evaluate(()=>{const el=document.getElementById('pour');return {top:el.offsetTop,height:el.offsetHeight}});
 for (const f of [0.03,0.28,0.52,0.72,0.94]) {
   const y = pos.top + (pos.height - 900)*f;
   await page.evaluate(yy=>window.scrollTo(0,yy), y);
   await page.waitForTimeout(2000);
   const info = await page.evaluate(()=>({
     stage: document.querySelector('.stage-enter h3')?.textContent,
     pct: [...document.querySelectorAll('.tabular-nums')].map(e=>e.textContent).filter(t=>/^\d+$/.test(t)).slice(-1)[0],
     rail: document.querySelector('.rail-fill')?.style.getPropertyValue('--p'),
   }));
   console.log(f, JSON.stringify(info));
 }
 await browser.close();
})();
