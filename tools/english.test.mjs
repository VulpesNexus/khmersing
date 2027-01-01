// English among Khmer: what is recognized, what is not, and what the editor offers.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {createReader,render,reviewMessages} from './reader.mjs';
import {joinDictionaries} from './dictionaries.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const context=createContext({});
for(const name of ['order','wiktionary','google','chuon-nath','spellings','english'])runInContext(read('data/lookup/'+name+'.js'),context);
const parts=context.KhmersingParts,index=joinDictionaries(parts),source=read('data/reader.txt');
const reader=createReader(source,index),plain=createReader(source,joinDictionaries({...parts,english:undefined}));
const look=(text,api=reader)=>{
  const read=api.read(text),rows=reviewMessages(read),words=rows.flatMap(r=>r.words);
  const dots=words.filter(w=>rows.some(r=>r.flags.has(w))).map(w=>w.raw).join(' ');
  return {text:render(read),dots,words,rows,khmer:raw=>{
    const word=words.find(w=>w.raw===raw);
    return api.translations(rows.find(r=>r.words.includes(word)),word).map(c=>c.text);
  }};
};
// A common English word stays as typed without dots, alone among Khmer, too.
for(const text of ['nh jol jit voice b nas','tov place nis','she has a beautiful voice','I love this place','he sat down with me'])
  assert.equal(look(text).dots.split(' ').some(w=>['voice','hotel','beautiful','place','sat','down'].includes(w)),false,text);
// What looks like Khmer keeps its dots, unless sure English words surround it.
for(const [text,word] of [['nh sat nas','sat'],['ok tan sat ton','tan'],['ok tan sat ton','sat'],['love dare','dare'],['ok chop','chop'],
    ['ok touch','touch'],['bong rain khmer','rain'],['tos rain','rain'],['nh moan nas','moan']])
  assert.ok(look(text).dots.split(' ').includes(word),text+': '+word);
// A word drawn out is the word itself, Khmer or English. One extra letter on a short word is not enough for a name,
// initials, an English word, or a common word of the dictionaries.
for(const [text,expected] of [['nh mkkkkkk','ខ្ញុំមក'],['nhhhh mk hzzz','ខ្ញុំមកហើយ'],['mg loyy nas','ម៉ងឡូយណាស់'],['mg klang nas hasss','ហាស'],['nh jg mess','ម៉េះ']])
  assert.ok(look(text).text.includes(expected),text);
for(const text of ['nh loveee b','b cooool nas','bosss mk']){
  assert.match(look(text).text,/loveee|cooool|bosss/,text);
  assert.doesNotMatch(look(text).dots,/loveee|cooool|bosss/,text);
}
assert.equal(look('nh loveee b').khmer('loveee')[0],'ស្រឡាញ់');
for(const [text,word] of [['nh nirk Jess','Jess'],['nh mk KGG','KGG'],['nh nham egg','egg'],['phum srok tii','tii'],['we made a mess','mess']])
  assert.ok(look(text).text.includes(word),text);
assert.ok(look('nh mean bann').text.includes('ប័ណ្ណ'));
// Four spellings that are Khmer among Khmer words, and English among English ones.
for(const [text,expected] of [['mg klang nas has','ហាស'],['nh nham by hz','បាយ'],['c by mk','បាយ']])assert.ok(look(text).text.includes(expected),text);
for(const text of ['as you can see by now','I SEE BY NOW','we can see by the price','she has a car','do it now','he already has it'])
  assert.equal(look(text).text,text);
assert.ok(look('ke tvea teas nh').dots.includes('teas'));
// Spellings that proved right have no dots, except where they often mean something else.
for(const text of ['b nv na','klang nas','tov pi phnom penh','nh jong tov','tos tov'])assert.equal(look(text).dots,'',text);
for(const [text,word] of [['jong chhnam nis','jong'],['mean kon pi','pi'],['jam pi nati','pi'],['tov tos b','tos']])
  assert.ok(look(text).dots.split(' ').includes(word),text);
for(const text of ['som tos b','sum tos b','soum tos b'])assert.ok(look(text).text.includes('ទោស'),text);
// The list only takes dots away. No reading changes by it, and no word beside it.
const samples=['nh jol jit voice b nas','bong nv place nis jit teas','oun som picture nas','ke sl song nis klang mean luy','I love you so much bong',
  'jg tov coffee ot','B: hello / A: nh busy nas','amm drop song tmey hz','rean english jea muy mit pheak'];
for(const text of samples){
  const a=look(text),b=look(text,plain);
  assert.equal(a.text,b.text,text);
  assert.deepEqual(a.words.map(w=>w.choices.map(c=>c.text)),b.words.map(w=>w.choices.map(c=>c.text)),text);
  const before=b.dots.split(' ');
  assert.ok(a.dots.split(' ').every(w=>!w||before.includes(w)),text);
}
// Translations: of the word or of the one it is a form of, never of another one.
for(const [word,expected] of [['voice','សំឡេង'],['went','ទៅ'],['loves','ស្រឡាញ់'],['band','ក្រុមតន្ត្រី'],['staring','សម្លឹង'],['teeth','ធ្មេញ']])
  assert.equal(look('nh '+word+' nas').khmer(word)[0],expected,word);
for(const word of ['fired','tend','ford'])assert.deepEqual(look('nh '+word+' nas').khmer(word),[],word);
assert.ok(look('nh mean luy').khmer('mean').length&&look('nh mean luy').text.includes('មាន'));
assert.deepEqual(reader.read('nh voice',{khmer:true}).filter(p=>p.choices?.[0].common),[]);
for(const [word,entry] of Object.entries(index.english)){
  assert.match(word,/^[a-z]{2,}$/);
  if(entry.of)assert.ok(index.english[entry.of]?.khmer,word+' of '+entry.of);
  for(const [text,sense] of entry.khmer??[]){
    assert.match(text,/^[ក-៓ៗ]+$/u,word);
    assert.ok(reader.romanize(text),word+' '+text);
    assert.equal(Boolean(sense)&&entry.khmer.length<2,false,word);
  }
  // Among Khmer words, it is not taken for a rare Khmer word that sounds alike: “house” is no ហូសេ.
  if(entry.free){
    const reading=reader.read('nh '+word+' nas').find(p=>p.raw===word)?.choices[0].text,base=entry.of?index.english[entry.of]:entry;
    if(reading!==undefined&&reading!==word)assert.ok(base.khmer?.some(([text])=>text===reading),word+' '+reading);
  }
}
console.log('English: '+Object.keys(index.english).length+' words, the neighbors, and the translations');
