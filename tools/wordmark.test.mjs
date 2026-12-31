// The wordmark retyped in Khmer: whole letters only, held by a click, undone on leaving, and at once with reduced motion.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';

const {open,available}=createRequire(import.meta.url)('./browser.js');
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
// The right edge of what is left of the lettering, the signs of the Khmer, its width, and the caret.
const look=`(()=>{const q=s=>document.querySelector('#wordmark '+s),box=q('.ks-khmer').getBBox(),e=q('#ksEdge');
  return {edge:+e.getAttribute('width')+ +e.getAttribute('x'),signs:q('.ks-khmer').children.length,caret:q('.ks-caret').getAttribute('visibility'),
    khmer:Math.round(q('.ks-khmer').getBoundingClientRect().width*10)/10,word:Math.round(q('svg').getBoundingClientRect().width*10)/10,
    parts:[...document.querySelectorAll('#wordmark [opacity], #wordmark [mask]')].length,box:box.width}})()`;
let outcome='Wordmark check skipped: no Edge or Chrome found.';
if(available){
  const b=await open({width:1000,height:700});
  try {
    const rest=await b.run(look);
    assert.ok(rest.edge>780&&rest.signs===0&&rest.caret==='hidden',JSON.stringify(rest));
    assert.equal(await b.run(`document.querySelector('.wordmark [title], .wordmark title')`),null);
    // Every state seen on the way, frame by frame.
    await b.run(`window.seen=[];(function watch(){const s=JSON.stringify(${look});if(seen.at(-1)!==s)seen.push(s);if(!window.enough)requestAnimationFrame(watch)})();document.getElementById('wordmark').click()`);
    await pause(6900);
    const seen=(await b.run('enough=true,seen')).map(s=>JSON.parse(s)),end=await b.run(look);
    // Nine letters go, one at a time and in whole letters; then twelve keys are typed. Nothing is faded.
    const edges=[...new Set(seen.map(s=>s.edge))];
    assert.equal(edges.length,10,edges.join());
    assert.ok(edges.every((x,i)=>!i||x<edges[i-1]));
    assert.ok(seen.every(s=>s.parts===0&&(s.edge<10||!s.signs)),'the Latin is gone before the Khmer comes');
    assert.equal(new Set(seen.filter(s=>s.signs).map(s=>s.signs+' '+s.khmer)).size>=9,true);
    // The Khmer is as wide as the lettering, ink to ink, and at the end it stands alone.
    const ink=await b.run(`(()=>{const r=s=>document.querySelector('#wordmark '+s).getBoundingClientRect(),l=r('g[clip-path] path'),k=r('.ks-khmer');return [k.left-l.left,k.right-l.right]})()`);
    assert.ok(ink.every(v=>Math.abs(v)<0.3),ink.join());
    assert.equal(end.caret,'hidden');
    assert.equal(await b.run(`document.getElementById('wordmark').getAttribute('aria-pressed')`),'true');
    await b.run(`document.getElementById('wordmark').click()`);
    await pause(3000);
    assert.deepEqual(await b.run(look),rest);
    // Hovering plays it and leaving undoes it, a click keeps it, and at rest nothing is drawn.
    const spot=await b.run(`(()=>{const r=document.getElementById('wordmark').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()`);
    const mouse=(type,y=spot.y)=>b.send('Input.dispatchMouseEvent',{type,x:spot.x,y,button:type==='mouseMoved'?'none':'left',clickCount:type==='mouseMoved'?0:1});
    await b.run(`window.frames_=0;window.raf_=requestAnimationFrame;window.requestAnimationFrame=f=>{frames_++;return raf_.call(window,f)}`);
    await mouse('mouseMoved');await pause(1500);
    assert.ok((await b.run(look)).edge<700,'hovering plays it');
    await mouse('mouseMoved',500);await pause(1500);
    assert.deepEqual(await b.run(look),rest,'leaving undoes it');
    const drawn=await b.run('frames_');await pause(300);
    assert.equal(await b.run('frames_'),drawn,'nothing is drawn at rest');
    await mouse('mouseMoved');await mouse('mousePressed');await mouse('mouseReleased');await mouse('mouseMoved',500);await pause(1500);
    assert.ok((await b.run(look)).edge<700,'a click keeps it');
    await b.run(`document.getElementById('wordmark').click()`);await pause(1500);
    // Reduced motion, asked for during a run, ends it at once; from then on the word changes at once.
    await b.run(`document.getElementById('wordmark').click()`);
    await pause(400);
    await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    await pause(150);
    assert.deepEqual(await b.run(look),end);
    await b.run(`document.getElementById('wordmark').click()`);
    assert.deepEqual(await b.run(look),rest);
    await b.run(`document.getElementById('wordmark').click()`);
    assert.deepEqual(await b.run(look),end);
    assert.deepEqual(b.errors,[]);
    outcome='Wordmark checks passed.';
  } finally {await b.close()}
}
console.log(outcome);
export default outcome;
