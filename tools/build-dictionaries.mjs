// Writes data/lookup/ from the data of Khmeroman, which must stand beside this project, and from the word list of
// khmer-english-transliteration, whose path can be given: node tools/build-dictionaries.mjs path/to/eng_khm_data.txt
// With --check, it says whether the files are those that Khmeroman's data give now.
import {learnSpellings} from './learn-spellings.mjs';
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {commonReadings,reviewedLabels} from './pronunciations.mjs';
import {readingKey} from './lookup.mjs';
import {joinDictionaries} from './dictionaries.mjs';

const root=new URL('../',import.meta.url);
const out=new URL('data/lookup/',root);
const read=url=>readFileSync(url,'utf8');
const ctx=createContext({});
for(const f of ['js/phonetic','js/spelling','js/signs','js/engine',
    'data/chuon-nath','data/frequencies','data/google','data/wiktionary','data/reviewed']){
  runInContext(read(new URL('../Khmeroman/'+f+'.js',root)),ctx,{filename:f+'.js'});
}
const engine=ctx.KhmerRomanizer;
const keys=Object.create(null),words=[],roman=Object.create(null);
const systems=['geographic','ungegn','alalc','wiktionary'];
let readings=0;
const entries=[...engine.words].filter(([w,e])=>e.r&&/[ក-ឳ]/u.test(w)&&!/[^\u1780-\u17ff\u200b -]/u.test(w));
entries.sort((a,b)=>(b[1].n||0)-(a[1].n||0));
const display=Object.create(null);
function transcription({wiktionary:label}){
  return label&&/^[\p{Script=Latin}\p{M}ʼʻ’' .-]+$/u.test(label)?label:'';
}
for(const [word,entry] of entries){
  const forms=new Set(),transcriptions=new Set();
  let hadLabel=false;
  // Historical search results depend on the stored notes, including partial ones.
  for(const r of engine.readingsOf(word,{stored:true})||[]){
    readings++;
    const output=engine.readWord(word,r);
    if(transcription(output))hadLabel=true;
    for(const s of systems){
      const key=readingKey(output[s]||'');
      if(/^[a-z]{3,64}$/.test(key))forms.add(key);
    }
  }
  for(const r of engine.readingsOf(word)||[]){
    const label=transcription(engine.readWord(word,r));
    if(label)transcriptions.add(label);
  }
  if(transcriptions.size){
    // Newly readable notes already covered by a reviewed fallback must not
    // start generating repetitions. A later dictionary entry still wins.
    if(!hadLabel&&entry.src==='chuon-nath'&&reviewedLabels.has(word)){
      // Two repairs give just one of the reviewed endings. Check the stored
      // note, generated reading and complete ordered pair together.
      const label=[...transcriptions].join(' / ');
      const reviewed=reviewedLabels.get(word);
      let agrees=label===reviewed;
      if(word==='អយស្កុម្ភ'&&entry.r==='អៈយុ័ស-ស្កុម')
        agrees=label==='ʼaʼyahskom'&&reviewed==='ʼaʼyahskom / ʼaʼyahskomphĕəʼ';
      if(word==='ឧបច្ឆេទ'&&entry.r==='អ៊ុបុ័ច-ឆេទៈ')
        agrees=label==='ʼupacchaet'&&reviewed==='ʼupaccheet / ʼupacchaet';
      if(!agrees)
        throw Error('Recheck the Chuon Nath label for '+word);
    }else roman[word]=[...transcriptions];
  }
  // Ask Khmeroman to resolve each initial variant. Do not create search keys
  // or infer new spellings in the running reader.
  if(/^[ក-អ]្ដ[ក-៓]*$/u.test(word)&&['=','*'].includes(entry.r)&&transcriptions.size===1){
    const variant=word.replace('្ដ','្ត');
    if(engine.initialHeadword(variant)===word&&!commonReadings.has(variant)&&!reviewedLabels.has(variant)){
      const borrowed=engine.readingsOf(variant);
      if(borrowed?.length===1&&transcriptions.has(transcription(engine.readWord(variant,borrowed[0]))))
        display[variant]=[...transcriptions][0];
    }
  }
  if(!forms.size)continue;
  const id=words.push(word)-1;
  for(const k of forms){
    const ids=keys[k]??=[];
    if(ids.length<3)ids.push(id);
  }
}
if(!words.length)throw Error('No Khmeroman readings found');
// Frequency-ranked prefix for automatic choices with competing readings.
const common=words.filter(w=>engine.words.get(w).n>=25).length;
const list=globalThis.process?.argv?.slice(2).find(a=>a.endsWith('.txt'));
const dictionaryFile=list??new URL('work/harvest-01/chhunneng/eng_khm_data.txt',root);
const supplement=existsSync(dictionaryFile)?learnSpellings({words,keys},read(dictionaryFile)):{};
const index={words,keys,common,...supplement};
if(!supplement.listed)throw Error('Give the path of eng_khm_data.txt, the word list of khmer-english-transliteration');

// Every word belongs to the one dictionary that gives its reading.
const ids={wiktionary:'w',google:'g','chuon-nath':'c'};
const forms=words.map(()=>[]);
for(const [key,list] of Object.entries(keys))for(const id of list)forms[id].push(key);
const files={w:[],g:[],c:[]},variants={w:[],g:[],c:[]};
const line=(word,list)=>[word,list.join(' '),(roman[word]||[]).join('|')].join('\t').replace(/\t+$/,'');
let order='';
for(const [i,word] of words.entries()){
  const id=ids[engine.words.get(word).src];
  order+=id;
  files[id].push(line(word,forms[i]));
}
const counts=Object.fromEntries(Object.entries(files).map(([id,list])=>[id,list.length]));
const known=new Set(words);
for(const word of Object.keys(roman))if(!known.has(word))files[ids[engine.words.get(word).src]].push(line(word,[]));
for(const [word,label] of Object.entries(display))variants[ids[engine.words.get(word.replace('្ត','្ដ')).src]].push(word+'\t'+label);
const part=(id,note,value)=>'// '+note+'\n(globalThis.KhmersingParts??={})['+JSON.stringify(id)+']='+JSON.stringify(value)+';\n';
const made='Written by tools/build-dictionaries.mjs.';
const dictionary=(id,name,terms)=>part(name,terms+' By way of Khmeroman. '+made,{words:counts[id],lines:files[id].join('\n'),variants:variants[id].join('\n')});
const output={
  'wiktionary.js':dictionary('w','wiktionary','From the English Wiktionary, by its contributors. CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Changed: its pronunciations are romanized.'),
  'google.js':dictionary('g','google','From the Google Khmer lexicon, copyright 2018 Google Inc. CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Changed: its pronunciations are romanized.'),
  'chuon-nath.js':dictionary('c','chuon-nath','Pronunciations of the Chuon Nath dictionary. LGPL 2.1.'),
  'order.js':part('order','The order of the words, by the counts of khmerlbdict, copyright (c) 2015 SIL NRSI, MIT, and of the Chuon Nath dictionary, LGPL 2.1. '+made,
    {files:order.replace(/(.)\1*/g,(run,id)=>(run.length>1?run.length:'')+id),common}),
  'spellings.js':part('spellings','Latin spellings of khmer-english-transliteration, copyright (c) 2025 Chrea Chanchhunneng. MIT. '+made,
    {words:words.length,lines:Object.entries(index.listed).map(([key,id])=>key+' '+id).join('\n'),rules:index.rules})
};
// The parts must give back the whole.
const context=createContext({});
for(const text of Object.values(output))runInContext(text,context);
const plain=value=>JSON.stringify(value),sorted=value=>plain(Object.entries(value).sort(([a],[b])=>a<b?-1:1));
const joined=joinDictionaries(context.KhmersingParts);
if(plain(joined.words)!==plain(words)||joined.common!==common||plain(joined.rules)!==plain(index.rules)||
   [[joined.keys,keys],[joined.roman,roman],[joined.display,display],[joined.listed,index.listed]].some(([a,b])=>sorted(a)!==sorted(b)))
  throw Error('The dictionaries do not join to the whole');
const args=globalThis.process?.argv??[];
mkdirSync(out,{recursive:true});
for(const [name,text] of Object.entries(output)){
  const url=new URL(name,out);
  if(args.includes('--check')){if(read(url)!==text)throw Error('Rebuild '+name)}
  else writeFileSync(url,text);
}
// One file for the research tools, which stay local.
if(args.includes('--research')&&!args.includes('--check')){
  const work=new URL('work/khmeroman/',root);
  mkdirSync(work,{recursive:true});
  writeFileSync(new URL('readings.js',work),'globalThis.KhmersingReadings='+plain(index)+';\n');
  writeFileSync(new URL('roman.js',work),'globalThis.KhmersingReadings.roman='+plain(roman)+';\nglobalThis.KhmersingReadings.display='+plain(display)+';\n');
}
const stats={words:words.length,...Object.fromEntries(Object.entries(ids).map(([name,id])=>[name,counts[id]])),common,keys:Object.keys(keys).length,
  spellings:Object.values(index.listed).filter(id=>id>=0).length,rules:index.rules.length,pronunciations:Object.keys(roman).length,variants:Object.keys(display).length};
console.log(stats);
export default stats;
