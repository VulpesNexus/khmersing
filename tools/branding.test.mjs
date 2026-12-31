import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url));
const html=read('index.html').toString();
const css=read('css/style.css').toString();
const heading=html.match(/<h1 class="wordmark">([\s\S]*?)<\/h1>/)[1];
const tagline=html.match(/<span class="tagline">([^<]+)<\/span>/)[1];
assert.equal(tagline,'the Sing Khmer reader');
assert.ok(html.includes('<title>Khmersing: '+tagline+'</title>'));
assert.match(heading,/<span class="sr-only">Khmersing<\/span>/);
assert.match(heading,/<svg aria-hidden="true"[^>]+fill="currentColor"/);
assert.equal(heading.match(/M/g).length,9);

// Match the cap and baseline of the K in both 1,560-unit companion marks.
// The g extends below this box.
const [,top,,height]=heading.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
const position=y=>(y-top)/height;
assert.ok(Math.abs(position(2.056)-20/1560)<0.00001);
assert.ok(Math.abs(position(151.835)-1520/1560)<0.00001);
assert.ok(position(191.241)>1);
const logo=css.match(/\.wordmark svg\s*\{([^}]+)\}/)[1];
assert.match(logo,/height:\s*34px/);
assert.match(logo,/margin-bottom:\s*-1px/);
assert.match(logo,/overflow:\s*visible/);

for(const name of ['icon.svg','favicon.ico','icon-192.png','apple-touch-icon.png']){
  assert.ok(html.includes('href="'+name+'"'));
}
const svg=read('icon.svg').toString();
assert.match(svg,/viewBox="0 0 567 567"/);
assert.doesNotMatch(svg,/<metadata|<image|<script/i);
function checkPNG(data,size){
  assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');
  assert.equal(data.readUInt32BE(16),size);
  assert.equal(data.readUInt32BE(20),size);
}
checkPNG(read('icon-192.png'),192);
checkPNG(read('apple-touch-icon.png'),180);
const ico=read('favicon.ico');
assert.equal(ico.readUInt16LE(2),1);
assert.equal(ico.readUInt16LE(4),3);
for(const [i,size] of [16,32,48].entries()){
  const entry=6+i*16;
  assert.equal(ico[entry],size);
  assert.equal(ico[entry+1],size);
  checkPNG(ico.subarray(ico.readUInt32LE(entry+12)),size);
}
export default 'Wordmark, tagline and icon checks passed.';
