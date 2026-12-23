// foto de parrilla y personajes en varios celulares
const { chromium } = require('playwright'), path = require('path'), [,, html, out] = process.argv
;(async () => { const b = await chromium.launch({ channel: 'msedge', headless: true })
  await Promise.all([[667,375],[844,390],[932,430],[740,320],[1280,720],[1024,768]].map(async ([width,height]) => {
    const p = await (await b.newContext({ viewport:{width,height}, hasTouch:true, isMobile:width<1000, deviceScaleFactor:1 })).newPage(), err=[]
    p.on('pageerror', e=>err.push(e.message)); p.on('request', r=>/^http/.test(r.url())&&err.push('red '+r.url()))
    await p.goto('file:///'+path.resolve(html).replace(/\\/g,'/')); await p.waitForTimeout(400); await p.screenshot({path:`${out}/${width}-inicio.png`})
    await p.click('#jugar'); for (const k of 'qweq') { await p.keyboard.press(k); await p.waitForTimeout(80) }
    await p.waitForTimeout(700); await p.screenshot({path:`${out}/${width}.png`}); console.log(width,height,'W',await p.evaluate(()=>Math.round(__p.W)),err)
  })); await b.close() })()
