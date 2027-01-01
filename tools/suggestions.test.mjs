import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {createReader,selected,retainChoices,render} from './reader.mjs';

const dictionary=readFileSync(new URL('../data/reader.txt',import.meta.url),'utf8');
const words=['បន្តិច','ប្អូន','ពណ៌','ភ្លៀង','ស្អែក','ដក','ភ្លែត','ផ្សារ',
  'ឃើញ','ផ្ញើ','ឆ្លើយ','តម្លៃ','ព្រឹក','ខែ','លឿន','ខ្ចី'];
const spellings=['bontich',"b'oun",'por','pleang','saek','dok','plet','psa',
  'khoenh','phnhae','chlery','tomlai','preuk','khae','leun','kchei'];
const index={words,keys:{}};
const {read}=createReader(dictionary,index);
const last=s=>read(s).at(-1);
for(const [i,key] of spellings.entries()){
  const s='phum srok '+key;
  const parts=read(s),prior=read(s,{suggestions:false}),word=parts.at(-1);
  // Read by itself since 0.6, with or without the suggestions.
  if(key==='dok'){assert.equal(selected(word).text,words[i]);continue}
  assert.equal(render(parts),render(prior));
  assert.deepEqual(selected(word),selected(prior.at(-1)));
  assert.equal(selected(word).kind,'unknown');
  assert.equal(word.choices[1].text,words[i]);
  assert.equal(word.choices[1].kind,'review');
  assert.deepEqual(parts.map(p=>[p.start,p.end]),prior.map(p=>[p.start,p.end]));
}
for(const s of ['bontich','srok Bontich','srok BONtich','srok por','srok het',
    'srok the bontich','srok bontich hello','srok bontich phnhae','srok,phum,por',
    ...[',',', ','. ','! ','\n','\t','។ ',' @tag ',' https://example.org/ ',' 42 '].map(g=>'phum srok'+g+'bontich')]){
  assert.deepEqual(last(s).choices,read(s,{suggestions:false}).at(-1).choices);
}
assert.deepEqual(read('srok bontich hello'),read('srok bontich hello',{suggestions:false}));
assert.equal(last('phum b’oun').choices[1].text,'ប្អូន');
assert.equal(read('bontich phum')[0].choices[1].text,'បន្តិច');
assert.equal(read('phum por srok')[2].choices[1].text,'ពណ៌');
for(const reader of [createReader(dictionary),createReader(dictionary,{words:[],keys:{}})])
  assert.deepEqual(reader.read('srok bontich'),reader.read('srok bontich',{suggestions:false}));
const prior=read('srok bontich'),next=read('srok bontich\nphum');
Object.assign(prior.at(-1),{selected:1,changed:true});
retainChoices(prior,next);
assert.equal(selected(next[2]).text,'បន្តិច');
assert(next[2].changed);
const existing=createReader(dictionary,{words:[...words,'ពរ'],keys:{por:[16,2]}});
const p=existing.read('phum srok por').at(-1);
assert.deepEqual(p.choices.map(c=>c.text),['por','ពណ៌','ពរ']);
