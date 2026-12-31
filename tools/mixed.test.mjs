import assert from 'node:assert/strict';
import {tokenize,phraseHints,proposeBreaks} from './mixed.mjs';

for (const text of ['abខ្មែរCd', 'ko’na 🙂 2m3day 2027 2 ខ្មែរ', 'foo&#x20;bar', '\nមួយ\ufffcok', '', 'k’nea2']) {
  const parts = tokenize(text);
  assert.equal(parts.map(t=>t.raw).join(''),text);
  for (const t of parts) assert.equal(text.slice(t.start,t.end),t.raw);
}
assert.deepEqual(tokenize('abខ្មែរCd').map(t=>t.kind),['latin','khmer','latin']);
assert.deepEqual(tokenize('2m3day 2027 abc2').filter(t=>t.kind!=='space').map(t=>t.kind),['mixedDigits','number','mixedDigits']);
const hints = text => phraseHints(tokenize(text), ['we can','we can try','me']);
assert.deepEqual(hints('We  can try me'),[{start:0,end:11,form:'we can try'}]);
for (const gap of [' @name ', '។',' 🙂 ', ' ថា ', ' 1 ', '\n', ' https://example.org ', ' | ']) {
  assert.deepEqual(hints('we'+gap+'can'),[]);
}
const known = new Set(['abc','def','ghi','a','bc','abcde','fghi']);
const split = text => proposeBreaks(text,known);
assert.deepEqual(split('AbcccDef')[0].pieces,[{raw:'Abccc',form:'abc'},{raw:'Def',form:'def'}]);
assert.equal(split('abcdefghi').length,2);
assert.deepEqual(split('abccdef'),[]);
for (const s of ['abcdefghix','abcabc2','aabcdef','a'.repeat(100),'a'.repeat(2)]) {
  assert.deepEqual(split(s),[]);
}
assert.deepEqual(proposeBreaks('abcdef',new Set(['abc','def','abcdef'])),[]);
assert.deepEqual(proposeBreaks('abcdefff',new Set(['abc','def','abcdef'])),[]);
assert(proposeBreaks('a'.repeat(64),new Set(['aaa','aaaa','aaaaa'])).length<=5);
assert.equal(tokenize("'we can' k’nea").filter(t=>t.kind==='latin').length,3);
assert.deepEqual(hints('we\u2028can'),[]);
assert.deepEqual(hints('we\u2029can'),[]);
assert.deepEqual(tokenize('HTTPS://example.org WWW.example.org').map(t=>t.kind),['boundary','space','boundary']);
assert.deepEqual(proposeBreaks('abccccat',new Set(['abc','cat']))[0].pieces.map(t=>t.raw),['abccc','cat']);
export default 'Passed mixed text, phrase boundaries, and proposed splits.';
