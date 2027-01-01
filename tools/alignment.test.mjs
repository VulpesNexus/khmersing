// The parts that Khmersing shares with Khmeroman and Khmercode, measured on the three pages: where each stands and how it
// is drawn. Needs the two sister projects beside this one, and Edge or Chrome. Nothing is shown on the screen.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';

const at=path=>fileURLToPath(new URL('../../'+path,import.meta.url));
const skipped=!existsSync(at('Khmercode/index.html'))||!existsSync(at('Khmeroman/index.html'));
const {open,available}=createRequire(import.meta.url)('./browser.js');

const BOX=['display','boxSizing','paddingTop','paddingRight','paddingBottom','paddingLeft','borderTopWidth','borderBottomWidth',
  'borderTopColor','borderBottomColor','borderTopLeftRadius','backgroundColor','boxShadow','opacity','cursor'];
const TYPE=['fontFamily','fontSize','fontWeight','fontStyle','lineHeight','color','letterSpacing','textTransform','textAlign'];
const but=(list,...out)=>list.filter(k=>!out.includes(k));
const SVG=['width','height','color','strokeWidth','strokeLinecap','strokeLinejoin'];
// Name, selector, styles, and the edges to compare: t, b, l, r on the page, w and h for the size, and i for the drawing.
const PARTS=[
  ['page','body',['backgroundColor',...TYPE],''],
  ['header','.site-header',BOX,'tblr'],
  ['wordmark','.wordmark',[],'tbl'],
  ['lettering','.wordmark svg',['height','overflow'],'tbl'],
  ['tagline','.tagline',TYPE,'tb'],
  ['network label','.offline-pill',[...TYPE,'columnGap','display'],'tblr'],
  ['network icon','.offline-pill svg',SVG,'tblri'],
  ['theme button','.theme-toggle',[...BOX,...TYPE,'columnGap'],'tblr'],
  ['theme icon','.theme-toggle svg',SVG,'tblri'],
  ['theme label','#themeLabel',TYPE,'tblr'],
  ['top rule','.ledger-rule',['backgroundColor'],'tblr'],
  ['text card','.input-card',BOX,'tlr'],
  ['text card header','.input-card .card-header',BOX,'tblr'],
  ['text card title','.input-card .card-label',TYPE,'tbl'],
  ['Clear','#clearBtn',BOX,'tblr'],
  ['Clear icon','#clearBtn svg',SVG,'tblri'],
  ['text box','.input-card textarea',['fontSize','lineHeight','color','resize','caretColor',...but(BOX,'cursor')],'tlr'],
  ['resize frame','.input-resize',['resize','overflow',...BOX],'tlr'],
  ['hint','.input-hint',TYPE,'tlr'],
  ['Khmer hint','.input-hint [lang=km]',TYPE,'tl'],
  // The space under what ends a panel depends on what that is.
  ['panel','.results-panel',but(BOX,'paddingBottom'),'lr'],
  ['panel header','.results-panel .card-header',BOX,'lrh'],
  ['panel title','.results-panel .card-label',TYPE,'lh'],
  ['frame','.results-box',BOX,'lr'],
  ['empty frame','.results-empty',[...BOX,...TYPE],'lr'],
  ['example','.examples .btn, .example-row .btn',[...BOX,...but(TYPE,'fontFamily')],'h'],
  ['tick','.sys-check',[...TYPE,'columnGap','userSelect'],''],
  ['tick box','.check-box',BOX,'wh'],
  ['tick mark','.check-box svg',SVG,''],
  ['folded sections','.folded-stack',['borderTopWidth','borderTopColor'],'lr'],
  ['folded section','.folded-section',['borderBottomWidth','borderBottomColor'],'lr'],
  ['folded title','.folded-section summary',[...BOX,...TYPE],'lrh'],
  ['arrow','.summary-chevron',SVG,'lrwh'],
  ['count','.summary-count',TYPE,'h'],
  ['footer','.site-footer',[...BOX,...TYPE],'lr'],
  ['footer line','.site-footer p',[...BOX,...TYPE],'lr'],
  ['footer link','.site-footer a',[...TYPE,'textUnderlineOffset'],'h'],
  ['address','.site-footer .project-address',[...TYPE,'userSelect'],'h']];
// With a text in the box and the sections open.
const USED=[
  ['Copy','.btn-copy',[...BOX,...TYPE],'rwh'],
  ['Copy icon','.btn-copy svg',SVG,'whi'],
  ['last reading row','.result-row:last-child',BOX,'lr'],
  ['breakdown','.section-block',BOX,'lr'],
  ['breakdown header','.section-head',[...BOX,'marginBottom'],'l'],
  ['breakdown title','.section-head .section-title',TYPE,'lh'],
  ['legend','.legend-note',TYPE,''],
  ['cards','.lemma-grid',['columnGap','rowGap'],'lr'],
  ['card','.lemma-card',[...but(BOX,'cursor'),'rowGap'],'l'],
  ['card word','.lemma-khmer',['fontSize','fontWeight','lineHeight','color',...but(BOX,'cursor')],'h'],
  ['card line','.lemma-reading-line',['fontFamily','fontSize','lineHeight'],'h'],
  ['editor','.lemma-editor',BOX,'lr'],
  ['editor header','.editor-top',[...BOX,'marginBottom'],'lr'],
  ['editor word','.editor-khmer-title',['fontSize','lineHeight','color'],'l'],
  ['editor badge','.editor-badge',[...but(BOX,'display'),...TYPE],'h'],
  ['Close','.editor-actions-top .icon-btn:last-child',BOX,'rwh'],
  ['Close icon','.editor-actions-top .icon-btn:last-child svg',SVG,'whi'],
  ['field label','form .field-label',TYPE,'lh'],
  // Khmeroman's field makes room for its keyboard button, and each page centers the letters of its own typeface.
  ['field','.field-input',['fontSize','color',...but(BOX,'paddingRight','paddingTop','paddingBottom')],'lh'],
  ['help text','.field-help',['fontFamily','fontSize','lineHeight','color'],''],
  ['list','#savedDetails, #correctionsDetails',[],'lrh'],
  ['list header','.list-head',[...BOX,'marginBottom'],'lrh'],
  ['list note','.list-head .folded-note',TYPE,'l'],
  ['Export','#exportBtn',BOX,'lrwh'],
  ['Export icon','#exportBtn svg',SVG,'lrwhi'],
  ['Import','#importBtn',BOX,'lrwh'],
  ['Import icon','#importBtn svg',SVG,'lrwhi'],
  ['row','.correction-row',BOX,'lr'],
  ['last row','.correction-row:last-child',['borderTopWidth','borderBottomWidth'],'lr'],
  ['Delete','.correction-row .corr-remove:last-child',BOX,'lrwh'],
  ['Delete icon','.correction-row .corr-remove:last-child svg',SVG,'whi'],
  ['message','.corrections-message',TYPE,'l'],
  ['open section','#aboutDetails .folded-body',BOX,'lr'],
  ['columns','#aboutDetails .how-grid',[...TYPE,'columnGap','rowGap','gridTemplateColumns'],'lr'],
  ['heading','#aboutDetails h3',[...TYPE,'marginBottom'],'lh'],
  ['prose','#aboutDetails .how-block p',[...TYPE,'marginBottom'],'l'],
  ['sources','#sources',['display','columnGap','rowGap','gridTemplateColumns'],'lr'],
  ['source','#sources a',[...TYPE,'textDecorationLine','textUnderlineOffset'],''],
  ['source note','#sources .source-note',TYPE,'']];
const MENU=[['menu','.legacy-select',['height','backgroundColor','color','borderTopWidth','borderTopColor','borderTopLeftRadius',
  'fontFamily','fontSize'],'h']];

const measure=parts=>`(()=>{const out={};
  const round=v=>Math.round(v*100)/100,shown=e=>e&&e.getClientRects().length;
  for(const [name,selector,styles,edges] of ${JSON.stringify(parts)}){
    const e=[...document.querySelectorAll(selector)].find(shown);
    if(!e)continue;
    const g=getComputedStyle(e),r=e.getBoundingClientRect(),o=out[name]={};
    for(const k of styles)o[k]=g[k];
    const y=scrollY,all={t:r.top+y,b:r.bottom+y,l:r.left,r:r.right,w:r.width,h:r.height};
    // The note across from this page's heading goes under it where the window is narrow.
    const note=name==='panel header'&&e.querySelector('.legend-note');
    if(note&&note.getBoundingClientRect().top>=e.firstElementChild.getBoundingClientRect().bottom)o.wrapped=true;
    for(const k of edges)o[k]=k==='i'?e.innerHTML.replace(/\\s+/g,' ').trim():round(all[k]);
  }
  // The gaps between the frames and around the separators.
  const q=s=>document.querySelector(s).getBoundingClientRect(),panels=[...document.querySelectorAll('.workspace>*,.section-block')].filter(e=>shown(e)&&e.offsetHeight>5).map(e=>e.getBoundingClientRect());
  out.gaps={top:round(panels[0].top-q('.ledger-rule').bottom),between:round(panels[1].top-panels[0].bottom),
    below:round(q('.folded-stack').top-panels.at(-1).bottom),footer:round(q('.site-footer').top-q('.folded-stack').bottom)};
  // The row under a frame: the systems in Khmeroman, and what filters the breakdown here.
  const row=[...document.querySelectorAll('.systems-bar, .review-bar')].find(shown);
  if(row){const r=row.getBoundingClientRect(),above=row.classList.contains('review-bar')?q('#words'):q('.results-box'),panel=row.closest('.results-panel').getBoundingClientRect();
    out.row={above:round(r.top-above.bottom),below:round(panel.bottom-r.bottom),left:round(row.querySelector('.systems-label, .check-box').getBoundingClientRect().left),height:innerWidth>720?round(row.querySelector('.sys-check').offsetHeight):0}}
  return out;
})()`;
let compared=0;
const differences=new Map();
function same(mine,theirs,where){
  const names=Object.keys(theirs).filter(name=>mine[name]);
  for(const name of names)for(const [k,v] of Object.entries(theirs[name])){
    const m=mine[name][k];
    if(k==='h'&&mine[name].wrapped)continue;
    compared++;
    // A layout may round a position a hair otherwise.
    if(typeof v==='number'?Math.abs(m-v)<0.5:m===v)continue;
    const what=`${name}, ${k}: ${m} against ${v}`;
    differences.set(what,[...differences.get(what)??[],where]);
  }
  return names;
}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
const VIEWS=[[1280,false],[1281,true],[980,true],[721,false],[720,true],[390,false],[320,true]];
const type=(selector,text)=>`(async()=>{const i=document.querySelector(${JSON.stringify(selector)});i.value=${JSON.stringify(text)};
  i.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,500))})()`;
const load=body=>`(async()=>{const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(JSON.stringify(body))}],'c.json'));
  importFile.files=dt.files;importFile.dispatchEvent(new Event('change'));await new Promise(r=>setTimeout(r,400))})()`;
const SITES={
  // With a word to check, so that the row under the cards is there, and two lines, so that an open word names its own.
  sing:{file:'Khmersing/index.html',text:type('textarea','nh jol jit khmer sab\nb'),
    list:load({format:'khmersing-readings',version:1,readings:[{word:'zzabc',text:'ជិត'},{word:'zzabd',text:'ជិត'}]}),
    card:`document.querySelector('.lemma-card').click()`},
  roman:{file:'Khmeroman/index.html',text:type('textarea','ខ្ញុំស្រឡាញ់ខ្មែរ'),
    list:load({words:{'ស្រុក':'ស្រុង','ភូមិ':'ភូម'},splits:{}}),card:`document.querySelector('.lemma-open').click()`},
  code:{file:'Khmercode/index.html',text:type('textarea','GkSrbBa©Úl ¬lIm:Un¦ ´cg;eTApSar')}};
// A frame inside another has a smaller corner than that one.
const corners=`(()=>{const px=v=>parseFloat(v)||0,clear=c=>/rgba\\(.*, 0\\)|transparent/.test(c),button=e=>e.matches('button,.btn,select,input'),out=new Set();
  const framed=e=>{const s=getComputedStyle(e),r=px(s.borderTopLeftRadius);return e.getClientRects().length&&e.offsetWidth>=14&&e.offsetHeight>=14&&r>0&&r<40&&(px(s.borderTopWidth)||!clear(s.backgroundColor)||button(e))};
  for(const e of document.querySelectorAll('main *')){if(e.closest('svg')||!framed(e))continue;let p=e.parentElement;while(p&&p!==document.body&&(!framed(p)||button(p)))p=p.parentElement;if(!p||p===document.body)continue;
    const [inner,outer]=[e,p].map(x=>px(getComputedStyle(x).borderTopLeftRadius));if(inner>=outer)out.add((e.id||e.className)+' ('+inner+' px) in '+(p.id||p.className)+' ('+outer+' px)')}
  return [...out]})()`;
async function visit(key){
  const site=SITES[key],b=await open({width:1280,height:900,file:at(site.file)});
  const seen={};
  try {
    const views=async(stage,parts)=>{
      for(const [width,dark] of VIEWS){
        await b.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:dark?'dark':'light'},{name:'prefers-reduced-motion',value:'reduce'}]});
        await b.send('Emulation.setDeviceMetricsOverride',{width,height:900,deviceScaleFactor:1,mobile:width<500});
        // A page at work, such as Khmercode converting, takes the new size and theme late.
        for(let i=0;i<100&&!await b.run(`innerWidth===${width}&&matchMedia('(prefers-color-scheme: ${dark?'dark':'light'})').matches&&document.documentElement.dataset.theme==='${dark?'dark':'light'}'`);i++)await pause(100);
        await pause(300);
        seen[`${stage}, ${width} px, ${dark?'dark':'light'}`]=await b.run(measure(parts));
      }
    };
    // The first box of each page ticked, so that the ticks compare.
    const tick="{const i=document.querySelector('.sys-check input');if(i)i.checked=true}";
    await b.run(tick);
    await pause(700);
    await views('empty',PARTS);
    assert.deepEqual(await b.run(corners),[],site.file);
    await b.run(site.text);
    if(site.list)await b.run(`document.querySelector('.folded-section').open=true;${site.list}`);
    await b.run(`document.getElementById('aboutDetails').open=true;${tick}`);
    if(site.card)await b.run(site.card);
    await pause(400);
    await b.run('document.activeElement.blur()');
    await views('in use',[...PARTS,...USED,...MENU]);
    assert.deepEqual(await b.run(corners),[],site.file);
    assert.deepEqual(b.errors,[]);
  } finally {await b.close()}
  return seen;
}

let outcome='Alignment check skipped: it needs Khmeroman, Khmercode, and a browser.';
if(!skipped&&available){
  const [sing,roman,code]=await Promise.all(['sing','roman','code'].map(visit));
  const met=new Set();
  for(const view of Object.keys(sing)){
    // The heights that follow the content of a page are its own.
    for(const [key,theirs] of [['Khmeroman',roman],['Khmercode',code]])
      for(const name of same(sing[view],theirs[view],`${view}, against ${key}`))met.add(name);
  }
  assert.equal(differences.size,0,[...differences].map(([what,where])=>`${what} (${where.join('; ')})`).join('\n'));
  // A selector that no longer finds its part would pass unseen.
  assert.deepEqual([...PARTS,...USED,...MENU].map(p=>p[0]).filter(name=>!met.has(name)),[]);
  outcome=`Alignment: ${compared} measures of ${met.size} shared parts agree with Khmeroman and Khmercode.`;
}
console.log(outcome);
export default outcome;
