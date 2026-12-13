const { chromium } = require('playwright');
(async()=>{
 const browser = await chromium.launch({args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:4173',{waitUntil:'networkidle'});
 await page.waitForTimeout(6500);
 const info = await page.evaluate(()=>{
   const h1 = document.querySelector('h1');
   const words = [...document.querySelectorAll('.hero-word')];
   const fades = [...document.querySelectorAll('.hero-fade')];
   const loader = document.querySelector('.fixed.inset-0.z-\\[100\\]');
   return {
     bodyChildren: document.body.innerHTML.slice(0,300),
     h1: h1 ? {text:h1.innerText, opacity:getComputedStyle(h1).opacity, color:getComputedStyle(h1).color, rect:h1.getBoundingClientRect().toJSON()} : null,
     words: words.slice(0,5).map(w=>({text:w.textContent, transform:getComputedStyle(w).transform, opacity:getComputedStyle(w).opacity, rect:w.getBoundingClientRect().toJSON()})),
     fades: fades.map(f=>({cls:f.className.slice(0,40), opacity:getComputedStyle(f).opacity})),
     loaderPresent: !!loader,
     mainOpacity: getComputedStyle(document.querySelector('main')).opacity,
   };
 });
 console.log(JSON.stringify(info,null,2));
 await browser.close();
})();
