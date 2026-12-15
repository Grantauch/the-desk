const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const { resolve } = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const url = 'https://grant-desk.com/hubs/ush9-l018-the-debt-didnt-move.html';
const output = resolve(process.env.ARTIFACT_DIR || 'browser-results/debt-artwork');
mkdirSync(output, { recursive: true });
(async () => {
  const browser = await chromium.launch();
  try {
    for (const config of [
      {name:'phone',width:320,height:740},
      {name:'touch',width:390,height:844,hasTouch:true,isMobile:true},
      {name:'chromebook',width:1366,height:768},
      {name:'board',width:1920,height:1080},
      {name:'reduced-motion',width:1366,height:768,reducedMotion:'reduce'},
    ]) {
      const context = await browser.newContext({viewport:{width:config.width,height:config.height},hasTouch:config.hasTouch,isMobile:config.isMobile,reducedMotion:config.reducedMotion});
      const page = await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      // Never contact account services. This suite exercises only lesson-owned UI.
      await context.route('**/*', async route => {
        const request=route.request(); const target=new URL(request.url());
        if(target.pathname==='/hubs/desk-save.js') return route.fulfill({contentType:'application/javascript',body:''});
        if(target.origin!=='https://grant-desk.com') return route.abort();
        if(process.env.LOCAL_HTML && target.pathname===new URL(url).pathname) return route.fulfill({contentType:'text/html',body:readFileSync(process.env.LOCAL_HTML,'utf8')});
        return route.continue();
      });
      await page.goto(url,{waitUntil:'networkidle'});
      const openers=page.locator('.zoom');
      assert.equal(await openers.count(),14);
      for(const index of [0,7,13]) {
        const opener=openers.nth(index);
        await opener.scrollIntoViewIfNeeded();
        await opener.focus();
        await page.keyboard.press('Enter');
        const close=page.locator('#closeLightbox');
        assert.equal(await close.evaluate(e=>document.activeElement===e),true,'Opening artwork focuses Close');
        assert.equal(await page.locator('#lightboxImg').getAttribute('alt'),await opener.evaluate(e=>e.parentElement.querySelector('img').alt));
        for(const key of ['Tab','Shift+Tab','Tab']) {
          await page.keyboard.press(key);
          assert.equal(await page.evaluate(()=>document.activeElement===document.body || document.querySelector('#lightbox').contains(document.activeElement)),true,'Tab stays out of the background');
        }
        await page.keyboard.press('Escape');
        assert.equal(await opener.evaluate(e=>document.activeElement===e),true,'Escape returns focus');
        assert.equal(await page.locator('#lightbox').isVisible(),false);
        if(config.hasTouch) await opener.tap(); else await page.keyboard.press('Space');
        await page.screenshot({path:resolve(output,`${config.name}-${index}.png`)});
        await close.click();
        assert.equal(await opener.evaluate(e=>document.activeElement===e),true,'Close returns focus');
      }
      assert.deepEqual(errors,[]);
      console.log(`PASS ${config.name}: three artworks, Enter/Space or touch, Tab/Shift+Tab, Escape/Close, alt, no runtime errors`);
      await context.close();
    }
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
