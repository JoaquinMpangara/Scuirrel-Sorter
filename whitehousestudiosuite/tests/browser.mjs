import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { load } from '../studio.mjs';
const {assets,headers} = await load();
const files=new Map(Object.entries(assets).map(([k,a])=>[k,{mime:a.mime,data:Buffer.from(a.base64,'base64')}]));
async function download(page, selector) {
  const [file] = await Promise.all([page.waitForEvent('download'),page.click(selector)]);
  return readFile(await file.path());
}

for (const width of [1440,390]) {
  test('Public example editing and offline downloads at ' + width + ' px', async t => {
    const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)});
    t.after(() => browser.close());
    const page = await browser.newPage({viewport:{width,height:930},acceptDownloads:true});
    page.setDefaultTimeout(7500);
    const errors = [];
    // In-memory requests only. No listener or external site needed.
    const origin = 'http://127.0.0.1:8771';
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      const entry = url.origin === origin && files.get(url.pathname);
      if (!entry) {
        errors.push('Unexpected request ' + url.pathname);
        return route.abort();
      }
      return route.fulfill({status:200, headers, contentType:entry.mime, body:entry.data});
    });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', e => { if (e.type()==='error') errors.push(e.text().slice(0,200)); });
    t.after(() => assert.deepEqual(errors,[]));
    const fit = async () => {
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      assert.ok(await page.isHidden('#studio-boot'));
    };
    await page.goto(origin+'/studio/');
    await fit();
    await page.click('nav a:first-child');
    const frame = page.frameLocator('#preview');
    await frame.locator('.hero-bottom').filter({hasText:'Sonnenwende'}).waitFor();
    await frame.locator('.photo-frame img').waitFor();
    await fit();
    await page.fill('#headline','Am Wasser');
    await frame.locator('.hero-bottom').filter({hasText:'Am Wasser'}).waitFor();
    await page.fill('#brief','Nur im Projekt behalten');
    const saved = await download(page,'#save');
    assert.equal(JSON.parse(saved).brief,'Nur im Projekt behalten');
    await page.click('#demo');
    await page.locator('#status').filter({hasText:'Website mit Bild'}).waitFor();
    await page.click('#export');
    const zip = await download(page,'#zip');
    assert.equal(zip.subarray(0,2).toString(),'PK');
    assert.match(zip.toString(),/website\/index.html/);
    assert.doesNotMatch(zip.toString(),/Nur im Projekt behalten|project\.json|<script/);
    await page.click('#close');
    const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#import')]);
    await chooser.setFiles({ name:'Sonne.json', mimeType:'application/json',buffer:saved });
    await page.locator('#state').filter({hasText:'Projekt geöffnet'}).waitFor();
    assert.equal(await page.inputValue('#headline'),'Am Wasser');
    const earlier=JSON.parse(saved);
    earlier.project.layout='blowup';
    earlier.project.headline='Projekt aus Version 1';
    await page.setInputFiles('#import-file',{name:'old.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(earlier))});
    await frame.locator('.hero-bottom').filter({hasText:'Projekt aus Version 1'}).waitFor();
    assert.equal(await page.isDisabled('#generate'),true);
    for(const layout of ['split','poster','minimal','sonnenwende']){
      await page.selectOption('#layout',layout);
      await frame.getByText('Projekt aus Version 1',{exact:true}).first().waitFor();
      assert.equal(JSON.parse(await download(page,'#save')).project.layout,layout);
    }
    await page.click('[data-view="motion"]');
    await page.selectOption('#motion-target','headline');
    await page.selectOption('#motion-type','up');
    assert.ok((await page.getAttribute('#motion-preview','srcdoc')).includes('frame_headline{from{transform:translateY(50px);opacity:0}'));
    await page.selectOption('#motion-type','fade');
    assert.ok((await page.getAttribute('#motion-preview','srcdoc')).includes('frame_headline{from{transform:translateY(0);opacity:0}'));
    await page.click('[data-view="website"]');
    await page.setInputFiles('#photos',{name:'probe.png',mimeType:'image/png',buffer:files.get('/studio/editor/demo.png').data});
    await page.waitForFunction(()=>document.querySelectorAll('#refs .ref').length===2);
    await page.click('[data-primary="1"]');
    await page.click('[data-remove="1"]');
    assert.equal((await page.locator('#refs .ref').count()),1);
    await page.click('.brand');
    await page.click('nav a[href$="#logo-editor"]');
    await page.waitForSelector('#logo-editor.active');
    await page.click('#le-example');
    await page.waitForSelector('#le-apply:enabled');
    assert.match((await download(page,'#le-svg')).toString(),/<path/);
    await page.click('#le-apply');
    await fit();
    await page.click('.flyer-link');
    await page.waitForFunction(()=>document.querySelector('#layer-count').textContent==='12');
    await fit();
    for (const [preset,title] of [['week','Am Steg'],['event','Blaue Stunde'],['weekend','Sonnenwende']]) {
      await page.click('[data-preset="'+preset+'"]');
      assert.equal(await page.inputValue('#document-name'),title);
    }
    await page.click('#from-logo');
    await page.click('#add-text');
    await page.fill('#prop-text','Am Wasser');
    await page.click('#undo');
    await page.click('#redo');
    const flyer = JSON.parse(await download(page,'#save'));
    assert.equal(flyer.layers.length,14);
    await page.reload();
    await page.waitForFunction(()=>document.querySelector('#layer-count').textContent==='14');
    await page.click('#add-text');
    await page.setInputFiles('#project-file',{name:'Flyer.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(flyer))});
    await page.waitForFunction(()=>document.querySelector('#layer-count').textContent==='14');
    await page.click('#export');
    assert.match((await download(page,'#svg')).toString(),/Am Wasser/);
    await page.selectOption('#png-scale','1');
    assert.equal((await download(page,'#png')).subarray(1,4).toString(),'PNG');
  });
}
