import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import express from 'express';
import {chromium} from 'playwright';
const serverApp=express();serverApp.use(express.static('dist/qa/browser'));
const server=await new Promise(r=>{const s=serverApp.listen(0,'127.0.0.1',()=>r(s));});
const browser=await chromium.launch({headless:true});
try{
 const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>new URL(r.request().url()).hostname==='127.0.0.1'?r.continue():r.abort());
 await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await mkdir('test-results',{recursive:true});
 for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844],['small-mobile',320,740]]){
  await page.setViewportSize({width,height});
  await page.getByRole('navigation').getByRole('button',{name:/Discover/}).click();
  await page.locator('.discover-entry').first().waitFor();
  assert.equal(await page.locator('.discover-entry').count(),3);
  assert.equal(await page.locator('.staging-banner').count(),0);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await page.screenshot({path:`test-results/design-${name}.png`,fullPage:true});
  for(const [label,component] of [['Stories','warmly-social'],['Events','warmly-events'],['Marketplace','warmly-market']]){
   await page.locator('.discover-entry').filter({hasText:label}).click();await page.locator(component).waitFor();
   await page.getByRole('button',{name:'\u2190 Discover',exact:true}).click();await page.locator('.discover-entry').first().waitFor();
  }
  await page.getByRole('button',{name:/Explore Connections/}).click();await page.locator('warmly-discover').waitFor();
 }
 assert.deepEqual(errors,[]);console.log('PASS: desktop/mobile Discover, three destinations, Connections, no banner, no overflow or JS errors.');
}finally{await browser.close();await new Promise(r=>server.close(r));}
