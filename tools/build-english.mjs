// Writes data/lookup/english.js: common English words, which of them no Khmer word is spelled like, and their Khmer.
// Usage: node tools/build-english.mjs path/to/sources [--check]. The sources are described in docs/DATA.md:
//   en_50k.txt                               the counts of FrequencyWords, from film subtitles
//   scowl/final/                             SCOWL, to tell English words from names and noise
//   NGSL_12_lemmatized_for_research.csv      the forms of the words of the New General Service List
//   translations.json                        what fetch-english.mjs found in Wiktionary
// and, in this project, data/english.txt, the words of chats and the translations that were chosen by hand.
import {readFileSync,writeFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {pathToFileURL} from 'node:url';
import {joinDictionaries,joinEnglish} from './dictionaries.mjs';

const COMMON=5000;
const args=process.argv.slice(2),check=args.includes('--check');
const root=new URL('../',import.meta.url),from=pathToFileURL(args.find(a=>!a.startsWith('--'))+'/');
const read=url=>readFileSync(url,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
const source=name=>read(new URL(name,from));

// The real words among the most frequent ones.
const real=new Set();
for(const size of [10,20,35,40,50,55,60])for(const kind of ['english-words','american-words'])
  for(const word of readFileSync(new URL(`scowl/final/${kind}.${size}`,from),'latin1').split(/\r?\n/))if(/^[a-z]+$/.test(word))real.add(word);
const ranked=source('en_50k.txt').split('\n').map(line=>line.split(' ')[0]).filter(word=>word.length>1&&real.has(word));
const common=new Set(ranked.slice(0,COMMON));

// Which Khmer words they could be taken for: the page's own list, learned spellings, and the sounds of frequent words.
const context=createContext({});
for(const name of ['order','spellings','wiktionary','chuon-nath','google'])
  runInContext(read(new URL('data/lookup/'+name+'.js',root)),context);
context.KhmersingParts.english={lines:''};
const index=joinDictionaries(context.KhmersingParts);
const own=new Set(read(new URL('data/reader.txt',root)).split('\n').filter(line=>line&&!line.startsWith('#')).flatMap(line=>line.split('|')[0].split(' ')));
const soundsKhmer=word=>Object.hasOwn(index.listed,word)||(index.keys[word]??[]).some(id=>id<4000);

// By hand: + a word to add, - one that is Khmer more often than not, = its Khmer.
const added=new Set(),removed=new Set(),named=new Set(),chosen=new Map();
for(const line of read(new URL('data/english.txt',root)).split('\n')){
  if(!line||line.startsWith('#'))continue;
  const [head,khmer]=line.split('=').map(s=>s.trim()),word=head.replace(/^[+@-]/,'');
  if(head.startsWith('+'))added.add(word);
  if(head.startsWith('-'))removed.add(word);
  if(head.startsWith('@')){added.add(word);named.add(word)}
  if(khmer!==undefined)chosen.set(word,khmer?khmer.split('|').map(s=>s.trim()):[]);
}
for(const word of added)common.add(word);
const loans=new Set('dollar vitamin email camera series police machine computer internet electronic digital'.split(' '));
const free=word=>!own.has(word)&&!removed.has(word)&&(added.has(word)||word.length>4&&(loans.has(word)||!soundsKhmer(word))||word.length===4&&!soundsKhmer(word));

// Two translations at most, from the first senses. The sense is told where the word has several. Wiktionary often gives a
// rare or literary word: only those among the frequent words of the dictionaries are taken, and the most frequent first.
const order=new Map(index.words.map((word,i)=>[word,i])),FREQUENT=12000;
const place=word=>order.get(word)??order.get(word.replace(/្ត/g,'្ដ'))??order.get(word.replace(/្ដ/g,'្ត'))??Infinity;
const pages=JSON.parse(source('translations.json')),found=new Map();
const khmer=/^[ក-៓ៗ ]{1,40}$/u;
for(const [title,rows] of Object.entries(pages)){
  const word=title.replace(/\/translations$/,''),list=found.get(word)??found.set(word,[]).get(word);
  for(const [part,sense,...words] of rows){
    const first=words.map(w=>w.replace(/\u200b/g,'').normalize('NFC').trim()).filter(w=>khmer.test(w)&&place(w)<FREQUENT)
      .sort((a,b)=>place(a)-place(b))[0];
    if(first&&sense!=='?'&&part!=='Proper noun')list.push([first,sense]);
  }
}
const short=sense=>{
  const text=sense.replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g,'$1').replace(/'{2,}/g,'').replace(/[|\t]/g,' ').split(/[;,:(]| – | — /)[0].trim();
  return text.length>34?text.slice(0,34).replace(/\s+\S*$/,'')+'…':text;
};
const senses=new Map([...found].map(([word,list])=>{
  const kept=[];
  for(const [text,sense] of list)if(kept.length<2&&!kept.some(k=>k[0]===text))kept.push([text,short(sense)]);
  // With one translation left, its sense is of no use.
  if(kept.length===1)kept[0][1]='';
  return [word,kept];
}));
const khmerOf=word=>chosen.has(word)?chosen.get(word).map(s=>{const [,text,sense='']=s.match(/^(.*?)(?: \((.*)\))?$/);return [text,sense]}):senses.get(word)?.length?senses.get(word):undefined;

// Khmer does not inflect: a form shows what its word means.
const lemma=new Map();
for(const line of source('NGSL_12_lemmatized_for_research.csv').split('\n')){
  if(line.startsWith('##'))continue;
  const [head,...forms]=line.toLowerCase().split(',').map(s=>s.trim()).filter(s=>/^[a-z]+$/.test(s));
  for(const form of forms)if(!lemma.has(form))lemma.set(form,head);
}
// A single consonant after a single vowel would have been doubled: staring is of stare, not of star.
const endings=[[/ies$/,'y'],[/es$/,''],[/s$/,''],[/(.)\1ing$/,'$1'],[/(?<![aeiou])([aeiou][bcdfgklmnprstvz])ing$/,'$1e'],[/ing$/,''],[/ing$/,'e'],
  [/(.)\1ed$/,'$1'],[/ied$/,'y'],[/ed$/,'e'],[/ed$/,'']];
function baseOf(word){
  const tries=endings.filter(([end])=>end.test(word)).map(([end,to])=>word.replace(end,to)).filter(base=>base.length>2&&real.has(base));
  return [lemma.get(word),...tries].find(base=>base&&base!==word&&khmerOf(base)?.length);
}
const list=new Map();
function put(word){
  if(list.has(word))return;
  const own=khmerOf(word),base=own?undefined:baseOf(word);
  list.set(word,(named.has(word)?'@':free(word)?'+':removed.has(word)?'-':'')+word+(own?own.map(([text,sense])=>'\t'+text+(sense?'|'+sense:'')).join(''):base?'\t='+base:''));
  if(base)put(base);
}
for(const word of common)put(word);
const lines=[...list].sort(([a],[b])=>a<b?-1:1).map(([,line])=>line).join('\n');
const text='// Common English words, by the counts of FrequencyWords (https://github.com/hermitdave/FrequencyWords), CC BY-SA 4.0, and the forms of the New General Service List 1.2 (Browne, Culligan, and Phillips), CC BY-SA 4.0, real words by SCOWL, copyright 2000-2018 Kevin Atkinson (docs/licenses/SCOWL.txt), with their Khmer '+
  'from the English Wiktionary, by its contributors, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Changed: chosen, shortened, and completed by hand. '+
  'Written by tools/build-english.mjs.\n(globalThis.KhmersingParts??={})["english"]='+JSON.stringify({lines})+';\n';
const out=new URL('data/lookup/english.js',root);
if(check){if(read(out)!==text)throw Error('Rebuild english.js')}
else writeFileSync(out,text);
const made=Object.values(joinEnglish({lines}));
console.log(made.length,'words,',made.filter(e=>e.free).length,'recognized anywhere,',made.filter(e=>e.khmer||e.of).length,'with Khmer,',Math.round(text.length/1000),'KB');
