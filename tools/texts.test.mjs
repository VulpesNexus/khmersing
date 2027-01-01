// Every text of the page can be translated: with a made-up language that puts «…» around each, nothing stays outside.
// Needs Edge or Chrome, without a window. node tools/texts.test.mjs
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {open,available}=createRequire(import.meta.url)('./browser.js');
export const LANGUAGE="KhmerTexts.add('xx',s=>{(globalThis.asked??=new Set()).add(s);return '«'+s+'»'})";
// Words that are the same in every language, what the visitor typed, and Khmer are left out.
export const outside=`(()=>{const out=new Set(),same=/^(Khmeroman|Khmercode|Khmersing|Google Translate|MIT|English|Wiktionary|[\\W\\d_]*)$/;
  const walk=n=>{if(n.nodeType===3){texts.push(n);return}if(n.nodeType!==1||n.matches('svg,script,style,noscript,textarea,template,select option,[translate=no],[lang=km],[lang=en],[lang|=km-Latn],.lemma-card .lemma-khmer,.result-text,#surround,.option-detail,.option-heading>span:first-child,.saved-word,.project-address,[hidden] *'))return;if(n.matches('.examples,#editTitle'))return;for(const c of n.childNodes)walk(c)};
  let texts=[];for(const b of document.querySelectorAll('body>*')){texts=[];walk(b);let deep=0;for(const t of texts){let run='';for(const c of t.data){if(c==='«')deep++;else if(c==='»')deep--;else if(!deep)run+=c}run=run.trim();if(/[A-Za-z]{2}/.test(run)&&!same.test(run)&&!t.parentElement.closest('.lemma-reading-line:not(.is-note)'))out.add(t.parentElement.tagName+(t.parentElement.id?'#'+t.parentElement.id:'')+': '+run)}}
  for(const e of document.querySelectorAll('[title],[aria-label]'))for(const a of ['title','aria-label']){const v=e.getAttribute(a);if(v&&!e.closest('[translate=no],select')&&/[A-Za-z]{2}/.test(v)&&!v.includes('«'))out.add('@'+a+' '+(e.id||e.className)+': '+v)}
  return JSON.stringify([...out])})()`;
let outcome='Texts check skipped: no browser.';
if(available){
  const b=await open({width:1100,height:900}),asked=new Set();
  const step=async(name,code)=>{
    if(code)await b.run(`(async()=>{${code}})()`);
    await new Promise(r=>setTimeout(r,250));
    const left=JSON.parse(await b.run(outside));
    assert.deepEqual(left,[],name);
    for(const k of JSON.parse(await b.run('JSON.stringify([...asked])')))asked.add(k);
  };
  try {
    for(let i=0;i<80&&!await b.run("document.documentElement.dataset.dictionaries==='in use'");i++)await new Promise(r=>setTimeout(r,100));
    const before=await b.run('document.body.innerText');
    await b.run(LANGUAGE);
    await step('the page as it opens',"document.querySelectorAll('details').forEach(d=>d.open=true);await KhmerTexts.use('xx')");
    const set=t=>`source.value=${JSON.stringify(t)};source.dispatchEvent(new Event('input',{bubbles:true}))`;
    await step('a conversation',set('- Hello! Nh jol jit khmer.\n- B nv jit o ot? sl zzabc\n\nA: jg tv na\nB: teas house'));
    await step('the same, in lines',set('nh jol jit khmer idk\nzzabc ABA house mean luy'));
    const card=w=>`[...document.querySelectorAll('.lemma-card')].find(c=>c.textContent.endsWith(${JSON.stringify(w)}))?.click()`;
    for(const w of ['jit','jg','zzabc','idk','house','mean']){
      await b.run(set('nh jol jit khmer idk\nzzabc ABA jg house mean luy'));
      await step('the open word '+w,card(w)+";[...document.querySelectorAll('#options>button')].find(x=>!x.dataset.use)?.click()");
    }
    await step('a reading of one\'s own',card('zzabc')+";replacement.value='ជិត';replacement.dispatchEvent(new Event('input'));saveReading.click();document.querySelectorAll('.default-toggle')[0]?.click()");
    await step('a star cleared and a deletion',"savedDetails.open=true;document.querySelector('#savedList .default-toggle')?.click();document.querySelector('.delete-reading')?.click()");
    await step('a file that is none',"const d=new DataTransfer();d.items.add(new File(['x'],'c.json'));importFile.files=d.files;importFile.dispatchEvent(new Event('change'))");
    await step('nothing to read',set('ខ្ញុំ'));
    // And back: the page is again what it was.
    await b.run("source.value='';source.dispatchEvent(new Event('input',{bubbles:true}));localStorage.clear();KhmerTexts.use('en')");
    await new Promise(r=>setTimeout(r,300));
    await b.run("document.querySelectorAll('details').forEach(d=>d.open=false)");
    assert.equal(await b.run('document.body.innerText'),before);
    assert.deepEqual(b.errors,[]);
  } finally {await b.close()}
  outcome='Texts: nothing outside the translation in '+asked.size+' texts.';
  if(process.env.KEYS)(await import('node:fs')).writeFileSync(process.env.KEYS,JSON.stringify([...asked],null,1));
}
console.log(outcome);
export default outcome;
