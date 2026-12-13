const { chromium } = require('playwright');
(async()=>{
 const browser = await chromium.launch({args:['--no-sandbox']});
 const page = await browser.newPage({viewport:{width:1440,height:900}});
 page.on('pageerror',e=>console.log('ERR',e.message));
 await page.goto('http://127.0.0.1:4173',{waitUntil:'domcontentloaded'});
 await page.waitForTimeout(6000);
 console.log('title', await page.title());
 console.log('canvas', await page.locator('canvas').count());
 await page.screenshot({path:'/tmp/shots/quick.png', timeout:90000, animations:'disabled'});
 console.log('shot done');
 await browser.close();
})();
