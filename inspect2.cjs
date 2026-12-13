const { chromium } = require('playwright');
(async()=>{
 const browser = await chromium.launch({args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4173',{waitUntil:'networkidle'});
 await page.waitForTimeout(12000);
 await page.screenshot({path:'.shots/01b-hero.png', animations:'disabled'});
 const info=await page.evaluate(()=>({
  words:[...document.querySelectorAll('.hero-word')].map(w=>getComputedStyle(w).transform),
  fades:[...document.querySelectorAll('.hero-fade')].map(f=>getComputedStyle(f).opacity),
 }));
 console.log(JSON.stringify(info));
 await browser.close();
})();
