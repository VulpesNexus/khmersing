// What Khmer words mean: every one complete, short enough for its place, and shown where it belongs.
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createContext,runInContext} from 'node:vm';
import {fits} from './fits.mjs';

const at=name=>new URL('../'+name,import.meta.url),read=name=>readFileSync(at(name),'utf8');
const context=createContext({});
runInContext(read('data/lookup/meanings.js'),context);
const meanings=new Map(context.KhmersingParts.meanings.lines.split('\n').map(line=>line.split('\t')));
for(const [word,meaning] of meanings)assert.ok(/^[\u1780-\u17ff ]+$/.test(word)&&meaning===meaning?.trim()&&!/…|\.\.\.|not sure/.test(meaning)&&fits(meaning),word+': '+meaning);
// The words of the page's own list have one, but for a few that wait for somebody who reads Khmer.
const open=new Set(read('data/meanings.txt').split('\n').filter(line=>line.includes('|(not sure)')).map(line=>line.split('|')[0]));
const list=new Set(read('data/reader.txt').split('\n').filter(line=>line&&!line.startsWith('#')).flatMap(line=>line.split('|')[1].split(' ')));
const without=[...list].filter(word=>!meanings.has(word.replace(/ៗ$/,''))&&!meanings.has(word)&&!open.has(word));
assert.deepEqual(without,[]);
// The file is the one that its sources give. They are read from Khmeroman, which refreshes its own every month.
if(existsSync(at('../khmeroman/data/meanings.js')))console.log(execFileSync(process.execPath,[fileURLToPath(at('tools/build-meanings.mjs')),'--check','--report'],{encoding:'utf8'}).trim());

const {open:start,available}=createRequire(import.meta.url)('./browser.js');
if(!available)console.log('Meanings on the page skipped: no Edge or Chrome found.');
else {
  const page=await start({width:1000,height:1000});
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const word=async(text,index)=>{await page.type(text);await page.run(`document.querySelectorAll('.lemma-card')[${index}].click()`);await wait(50)};
  const look=()=>page.run(`(()=>{const $=id=>document.getElementById(id),box=e=>e.getBoundingClientRect(),shown=e=>Boolean(e.getClientRects().length);
    const line=$('surround'),why=$('clue');
    return {badge:shown($('messageInfo'))?$('messageInfo').textContent:'',why:shown(why)?why.textContent:'',
      beside:shown(why)&&box(why).left>=box(line).right&&Math.abs(box(why).bottom-box(line).bottom)<6,under:shown(why)&&box(why).top>=box(line).bottom-1&&Math.abs(box(why).left-box(line).left)<1,
      options:[...document.querySelectorAll('#options .btn')].map(b=>[b.querySelector('.option-heading>span')?.textContent,b.querySelector('.option-meaning')?.textContent??'',b.querySelector('small')?.textContent??'',b.title]),
      tops:new Set([...document.querySelectorAll('#options .btn .option-heading')].map(h=>Math.round(box(h).top-box(h.closest('.btn')).top))).size}})()`);
  try {
    await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    for(let i=0;i<100&&!await page.run("document.documentElement.dataset.dictionaries==='in use'");i++)await wait(100);
    // The same measure as in fits.mjs, by the browser: two lines at most in the narrowest reading.
    await word('nh jol jit khmer',0);
    assert.deepEqual(await page.run(`(()=>{const box=document.createElement('div');box.style.cssText='position:absolute;width:204px';document.getElementById('options').parentElement.append(box);
      const list=KhmersingParts.meanings.lines.split('\\n').map(line=>{const span=document.createElement('span');span.className='option-meaning';span.style.display='block';span.textContent=line.split('\\t')[1];box.append(span);return span});
      const wrong=list.filter(s=>s.offsetHeight>43||s.scrollWidth>204).map(s=>s.textContent);box.remove();return wrong})()`),[]);
    // One line has no name. The reason stands across from the sentence, and under it on a small screen.
    await word('nh jol jit khmer',1);
    let seen=await look();
    assert.equal(seen.badge,'');
    assert.match(seen.why,/^ចូល · ./);
    assert.ok(seen.beside&&!seen.under);
    assert.deepEqual(seen.options.slice(0,2).map(o=>o.slice(0,3)),[['ចូល','to enter, go in, join',''],['ចោល','to throw away; to leave behind','']]);
    await page.send('Emulation.setDeviceMetricsOverride',{width:390,height:900,deviceScaleFactor:1,mobile:true});
    seen=await look();
    assert.ok(seen.under&&!seen.beside);
    await page.send('Emulation.setDeviceMetricsOverride',{width:1000,height:1000,deviceScaleFactor:1,mobile:false});
    await word('nh jol jit khmer\nb nv na',1);
    assert.equal((await look()).badge,'Line 1');
    await word('😀\nnh jol jit khmer',0);
    assert.equal((await look()).badge,'','a line without words is none');
    // An English word that the page can put into Khmer is English, and its Khmer says what it means, once.
    await word('Hello! Nh jol jit khmer',0);
    seen=await look();
    assert.deepEqual(seen.options.map(o=>o.slice(0,3)),[['Hello','','English'],['សួស្តី','hello, hi','']]);
    assert.match(seen.options[1][3],/^Khmer for “hello”/);
    // Choosing a reading leaves the row as it is. Notes are in italics, but for the Khmer in them, and meanings are not.
    for(const [text,index] of [['Hello! Nh jol jit khmer',0],['nh jol jit khmer',1],['nh love b',1],['teas nis thom',0]]){
      await word(text,index);
      assert.deepEqual(await page.run(`(async()=>{const box=document.getElementById('options'),tall=()=>box.offsetHeight,was=tall(),out=[];
        for(const use of [...box.querySelectorAll('.btn[data-use]')].map(b=>b.dataset.use)){[...box.querySelectorAll('.btn')].find(b=>b.dataset.use===use).click();await new Promise(r=>setTimeout(r,20));if(tall()!==was)out.push(use+': '+was+' to '+tall())}return out})()`),[],text);
      assert.deepEqual(await page.run(`[...document.querySelectorAll('#options small, #options .option-meaning, #options small [lang=km]')].filter(e=>(getComputedStyle(e).fontStyle==='italic')!==(e.tagName==='SMALL')).map(e=>e.textContent)`),[]);
    }
    // However long what they mean, the words of a row stand on one line.
    for(const [text,index] of [['nh jng o',2],['b jg tv na',1],['nh sl b nas',1]]){await word(text,index);assert.equal((await look()).tops,1,text)}
    assert.deepEqual(page.errors,[]);
  } finally {await page.close()}
}
console.log('Meanings: '+meanings.size+' words');
