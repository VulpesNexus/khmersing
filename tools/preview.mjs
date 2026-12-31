// Takes docs/preview.png again: the top of the page with a message in it, 1200 by 630, in a headless browser.
// Usage: node tools/preview.mjs
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const {open}=createRequire(import.meta.url)('./browser.js');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const page=await open({width:1080,height:567});
try {
  await page.send('Emulation.setDeviceMetricsOverride',{width:1080,height:567,deviceScaleFactor:1200/1080,mobile:false});
  await page.send('Emulation.setScrollbarsHidden',{hidden:true});
  await page.type('Hello! Nh jol jit khmer. B nv jit o ot?');
  await page.run('document.documentElement.style.setProperty("--frame","64px");document.activeElement.blur();scrollTo(0,0)');
  await pause(1500);
  await page.shot(fileURLToPath(new URL('../docs/preview.png',import.meta.url)));
} finally {await page.close()}
