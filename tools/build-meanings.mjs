// Writes data/lookup/meanings.js: a few English words for each Khmer one, for the readings in the editor.
// Usage: node tools/build-meanings.mjs [--check [--report]]. With --report, a file that is not current is no failure. It needs Khmeroman in a neighboring folder, for its copy of the English
// Wiktionary. What data/meanings.txt says comes first, then the English words that the page itself puts into Khmer, and then
// Wiktionary, shortened. A meaning is never cut: one that does not fit is refused, and has to be written by hand.
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {joinEnglish} from './dictionaries.mjs';
import {fits} from './fits.mjs';

const check=process.argv.includes('--check'),root=new URL('../',import.meta.url),sister=new URL('../khmeroman/',root);
const read=url=>readFileSync(url,'utf8').replace(/^\uFEFF/,'').replace(/\r\n/g,'\n');
if(!existsSync(sister)){console.error('Khmeroman is not in a neighboring folder.');process.exit(1)}

const own=new Map();
for(const line of read(new URL('data/meanings.txt',root)).split('\n')){
  if(!line||line.startsWith('#'))continue;
  const [word,meaning,mark='']=line.split('|');
  if(own.has(word)||!meaning||!['','?'].includes(mark))throw new Error('data/meanings.txt: '+line);
  // A mere guess waits for an answer, and the reading stays without a meaning.
  own.set(word,meaning.startsWith('(not sure)')?'':meaning);
}

// The Khmer of common English words, turned around.
const context=createContext({}),english=new Map();
// What chats shorten says nothing by itself, and names have a capital.
const chats=new Set(['tmr','pic','pics','acc','vdo','pls','plz','thx','btw','mins','hrs','bday',
  // Forms of other words.
  'am','are','has','him','could','might','men','clubs','diamonds','breathing','normally']);
const proper=/^(?:africa|america|asia|australia|bangkok|cambodia|canada|china|christmas|england|europe|france|germany|india|indonesia|italy|japan|korea|laos|london|malaysia|myanmar|paris|philippines|russia|singapore|thai|thailand|usa|vietnam)(?:n?s?|ese|i|ian)$|^(?:british|chinese|english|french|dutch|greek|jew|jewish|muslim|buddhist|buddha|catholic|christian|spanish|god|bible|jesus|satan)$/;
runInContext(read(new URL('data/lookup/english.js',root)),context);
for(const [word,{khmer}] of Object.entries(joinEnglish(context.KhmersingParts.english))){
  if(chats.has(word))continue;
  for(const [text] of khmer??[])english.set(text,[...(english.get(text)??[]),proper.test(word)?word.replace(/^./,c=>c.toUpperCase()):word]);
}

// Khmeroman's file: a word, its etymology, and its senses by part of speech.
const senses=new Map();
const sister_={addMeanings:text=>{for(const line of text.split('\n')){
  const [word,,list='']=line.split('\t');
  if(word&&list)senses.set(word,list.split('|').map(part=>{const [,kind,rest]=/^([^:]*):(.*)$/s.exec(part)??[];return [kind??'',(rest??'').split('\x01')]}));
}}};
runInContext(read(new URL('data/meanings.js',sister)),createContext({KhmerRomanizer:sister_}));

// One sense, without what stands in parentheses, and as many of its first synonyms as there is room for.
const plain=sense=>sense.replace(/\.{2,}|…/g,'').replace(/\s*\([^()]*\)/g,'').replace(/\s*\[[^\]]*\]/g,'').replace(/\s+/g,' ').split(/[;:]/)[0].trim().replace(/^[.,\s]+|[.,\s]+$/g,'');
function short(sense,kind){
  let text=plain(sense);
  // “To be hungry” is an adjective in Khmer, and “hungry” is enough.
  if(kind==='adjective'||kind==='adverb')text=text.replace(/^to be (?=\w)/,'');
  const list=text.split(/\s*,\s*/).filter(Boolean);
  let out=list[0];
  for(const next of list.slice(1,3)){
    if((out+', '+next).length>44)break;
    out+=', '+next;
  }
  return out;
}
const join=(a,b)=>!a?b:!b||a.toLowerCase().includes(b.toLowerCase())?a:(a+'; '+b).length<=46&&fits(a+'; '+b)?a+'; '+b:a;
function entry(word,seen=new Set()){
  if(own.has(word))return own.get(word);
  if(seen.has(word))return '';
  seen.add(word);
  const list=(senses.get(word)??[]).filter(([kind,l])=>!/letter|proper|name|suffix|prefix/i.test(kind)&&l[0]);
  let out='';
  for(const [kind,l] of list.slice(0,2)){
    const other=/(?:alternative (?:form|spelling)|misspelling|synonym|abstract noun|nominalization|nominal form|clipping|short for|obsolete form|alternative encoding|variant|abbreviation|contraction|apheretic form)(?: form)? of ([\u1780-\u17ff]+)/i.exec(l[0]);
    let text=other?entry(other[1],seen):short(l[0],kind);
    if(other&&/noun|nominal/i.test(other[0]))text=text.replace(/(^|[,;] )to /g,'$1').replace(/^/,text?'the act of: ':'');
    if(text)out=join(out,text);
  }
  return out;
}
const meaning=word=>{
  if(own.has(word))return own.get(word);
  const said=entry(word),bases=english.get(word);
  if(!bases)return said;
  // What the page itself says that it means stands there, too, in the same words as where the English is typed.
  const more=bases.filter(base=>!new RegExp('(^|[^a-z])'+base.replace(/[^a-z]/gi,'.')+'([^a-z]|$)','i').test(said));
  if(!said||said.startsWith('the act of')||more.length===bases.length)return join(more.slice(0,3).join(', '),said.startsWith('the act of')?'':said);
  return more.slice(0,2).reduce((out,base)=>{const next=out+(out.includes(';')?'; ':', ')+base;return next.length<=46&&fits(next)?next:out},said);
};

const words=[...new Set([...own.keys(),...english.keys(),...senses.keys()])].filter(word=>/^[\u1780-\u17ff\s]+$/.test(word));
const lines=words.map(word=>[word,meaning(word)]).filter(([,text])=>text);
const wrong=lines.filter(([,text])=>!fits(text)||/[\t…]/.test(text));
if(wrong.length){
  console.error(wrong.length+' meanings do not fit. Write them in data/meanings.txt:\n'+wrong.map(l=>l.join('|')).join('\n'));
  process.exit(process.argv.includes('--report')?0:1);
}
const body='// What Khmer words mean, from the English Wiktionary, by its contributors, by way of Khmeroman, and by hand. CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). Changed: its senses are chosen and shortened. Written by tools/build-meanings.mjs.\n'+
  '(globalThis.KhmersingParts??={})["meanings"]={"lines":'+JSON.stringify(lines.map(l=>l.join('\t')).join('\n'))+'};\n';
const file=new URL('data/lookup/meanings.js',root);
if(check){
  const current=existsSync(file)&&read(file)===body;
  console.log('data/lookup/meanings.js is '+(current?'current.':'not current.'));
  if(!current&&!process.argv.includes('--report'))process.exit(1);
}else writeFileSync(file,body);
console.log(lines.length+' words, '+own.size+' of them by hand.');
