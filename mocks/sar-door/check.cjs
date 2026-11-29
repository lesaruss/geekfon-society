// usage: node check.cjs <slug> ; screenshots both pages at 1440 and 390, reports sideways scroll and broken images
const { chromium } = require('playwright');
const path=require('path');
(async()=>{
  const slug=process.argv[2]; const b=await chromium.launch();
  for (const page of ['index','representation']) for (const w of [1440,390]) {
    const p=await b.newPage({viewport:{width:w,height:900}});
    const f='file://'+path.resolve(__dirname,slug,page+'.html');
    await p.goto(f,{waitUntil:'load'}); await p.waitForTimeout(400);
    const r=await p.evaluate(()=>({sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth,broken:[...document.images].filter(i=>!i.complete||i.naturalWidth===0).map(i=>i.src), em:(document.body.innerText.match(/—/g)||[]).length}));
    const shot=path.resolve(__dirname,slug,`shot-${page}-${w}.png`);
    await p.screenshot({path:shot,fullPage:true});
    console.log(page,w, r.sw>r.cw?'SIDEWAYS SCROLL '+r.sw:'ok', r.broken.length?'BROKEN '+r.broken.join(','):'', r.em?'EM-DASHES '+r.em:'', shot);
    await p.close();
  }
  await b.close();
})();
