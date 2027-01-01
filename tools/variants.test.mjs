import assert from 'node:assert/strict';
import {createMatcher,fold,shortened,swaps} from './variants.mjs';

const evidence = [
  ['laor','ល្អ'], ['jah','ចាស'], ['jah','ចា'], ['jah','ចាស'],
  ['tt','ទៀត'], ['t','ត'], ['ss','សង្សារ'], ['s','ស'], ['ters','ទើស'],
  ['kvol','ខ្វល់'], ["s'ey",'ស្អី'], ['sok2','សុខៗ'], ['derm3','ដើម្បី'],
  ['mk','មក'], ['yok','យក'], ['heryyy','ហើយ'], ['hery','ហើយ'], ['ahh','អា'], ['ah','អា']
].map(([latin,khmer])=>({latin,khmer,source:'example'}));
const suggest = createMatcher(evidence);
const options = token => suggest(token).candidates;
const forms = token => options(token).map(c=>c.form);
assert.equal(fold('S’EY'),"s'ey");
assert.deepEqual(forms('s´ey'),["s'ey"]);
assert.deepEqual(forms('k’vol'),['kvol']);
assert.equal(options('k’vol')[0].rule,'apostrophe');
assert.deepEqual(forms('laro'),['laor']);
assert.equal(options('laro')[0].rule,'swap');
assert.deepEqual(forms('Jahhh'),['jah']);
assert.equal(suggest('Jahhh').raw,'Jahhh');
assert.equal(options('Jahhh')[0].rule,'stretch');
assert.deepEqual(options('Jahhh')[0].readings.map(r=>r.khmer),['ចាស','ចា']);
assert.deepEqual(options('Jahhh')[0].readings[0].sources,['example']);
assert.equal(options('terss')[0].rule,'possible-stretch');
assert.deepEqual(forms('heryyyyy'),['heryyy','hery']);
for (const token of ['tt','ss','sok2','derm3','heryyy','ahh']) {
  assert.deepEqual(forms(token),[token]);
  assert.equal(options(token)[0].rule,'exact');
}
for (const token of ['tss','lar','lao','@laor','day29jun','29','🙂','x'.repeat(1000),'larrro','a’b’c']) {
  assert.deepEqual(forms(token),[]);
}
// However long it is drawn out, and however short the word. One letter alone says too little.
for(const token of ['mkk','mkkk','MKKKKKKK','mk'+'k'.repeat(50)])assert.deepEqual(forms(token),['mk'],token);
assert.equal(options('mkk')[0].rule,'possible-stretch');
assert.equal(options('mkkk')[0].rule,'stretch');
assert.deepEqual(forms('yooookkkkk'),['yok']);
for(const token of ['ttt','ssssss'])assert.deepEqual(forms(token),[]);
assert.deepEqual(shortened('coooool'),['cool','col']);
assert.deepEqual(shortened('yoookkk'),['yookk','yokk','yook','yok']);
for(const word of ['cool','tttt','x'.repeat(1000)])assert.deepEqual(shortened(word),[]);
assert.deepEqual(swaps('tt'),[]);
assert.deepEqual(swaps('abbc'),['babc','abcb']);
const exact = createMatcher([...evidence,{latin:'laro',khmer:'ល្អ',source:'test'}]);
assert.deepEqual(exact('laro').candidates.map(c=>c.rule),['exact']);
assert.throws(()=>createMatcher([{latin:'empty'}]));
export default 'Passed lookup, ambiguity, collision, and abstention checks.';
