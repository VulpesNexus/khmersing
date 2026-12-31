import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReader,render,reviewMessages} from './reader.mjs';

const source=readFileSync(new URL('../data/reader.txt',import.meta.url),'utf8');
const index={words:['ដល់','ទំនេរ'],keys:{dal:[0],tumner:[1]},common:0,
  roman:{ទំនេរ:['tumnei'],ទៅ:['tɨw','toh']}};
const lite=createReader(source),full=createReader(source,index);

function inspect(api,text,opts={}){
  const parts=api.read(text,opts),rows=reviewMessages(parts);
  const snapshot=()=>JSON.stringify([parts,render(parts),render(parts,true),
    rows.map(r=>[r.level,r.unresolved,[...r.flags],[...r.hints]])]);
  const menus=()=>{
    const before=snapshot();
    const result=rows.flatMap(r=>r.words.map(w=>({
      w,english:api.englishOptions(r,w),extra:api.reviewOptions(rows,r,w),
      labels:w.choices.map(c=>api.romanize(c.text))
    })));
    assert.equal(snapshot(),before);
    return result;
  };
  return {rows,menus,words:rows.flatMap(r=>r.words)};
}

const catalogue=new Set(source.split(/\r?\n/).filter(line=>line&&!line.startsWith('#'))
  .flatMap(line=>line.split('|')[1].split(' ')));
for(const api of [lite,full]){
  for(const word of catalogue)assert.ok(api.romanize(word),word);
  assert.equal(api.romanize('ចា'),'caa');
  assert.equal(api.romanize('សង្សា'),'sɑngsaa');
  assert.equal(api.romanize('បុព្វ'),'boppĕəʼ–');
  assert.equal(api.romanize('ម៉ង'),'mɑɑng');
  assert.equal(api.romanize('តាប៉ែ'),'taapae');
  assert.equal(api.romanize('ត្រប៉ែ'),'trɑpae');
  assert.equal(api.romanize('ប៉ុណ្ណ'),'≈ pon');
  assert.equal(api.romanize('ប៉ុណ្ណឹង'),'ponnəng');
  assert.equal(api.romanize('ក្មើត'),'≈ kmaət');
  assert.equal(api.romanize('ប៉ុណ្ណ ហ្នឹង'),'≈ pon (nɨng / nəng)');
  assert.equal(api.romanize('ប៉ិន ណា'),'pən naa');
  assert.equal(api.romanize('ប៉ុន ណា'),'pon naa');
  for(const near of ['ក្មឺត','ខ្មើត','ហ៏','ហ៎ៈ','ហ៎ា៎','ហ៎ាា','មិនតែប៉ុណ្ណ','រជ្ជប្បរវណី','ញ៉ៃ','ញ៉េញ៉ៃ','អធិបញ្ញា','រាជប្បវេណី'])
    assert.equal(api.romanize(near),'',near);
  assert.equal(api.romanize('ខ្មឺត'),'khməɨt');
  assert.equal(api.romanize('សុគតិ'),'sokĕəʼteʼ');
  assert.equal(api.romanize('សីលព្វ័ត'),api.romanize('សីលព្វត'));
  assert.equal(api.romanize('អស្សាសប្បស្សាសៈ'),api.romanize('អស្សាសប្បស្សាស'));
  assert.equal(api.romanize('រជ្ជសម័យ'),'raccĕəʼsaʼmay');
  assert.equal(api.romanize('រជ្ជសីមា'),'raccĕəʼsəymaa');
  assert.equal(api.romanize('សាមគ្គីភេទ'),'saamakkiipheit');
  for(const [word,label] of [
    ['សពេ៌ជ្ញ','saarəpəc / saʼraʼpəc'],
    ['សព៌េជ្ញ','saarəpəc / saʼraʼpəc'],
    ['ឧបច្ឆេទ','ʼupaccheet / ʼupacchaet'],
    ['ហេ៎','hee'],['ហ៎','≈ hɑɑ'],['ញ៉ែញ៉ៃ','≈ ñae ñay'],
    ['បួល','buəl'],['តួច','tuəc'],['ញ៉េះញ៉ោះ','ñehñɑh'],['ញ៉ោះ','ñɑh'],
    ['ក្ដួយ','kduəy'],['ក្តួយ','kduəy'],
    ['កណ្ដួយ','kɑnduəy'],['កណ្តួយ','kɑnduəy'],
    ['ក្ដួយម៉ែ','kduəy mae'],['ក្ដួយម៉ែវា','kduəy mae viə'],
    ['ក្រុម','krom'],['ហ៊ុន','hun'],['ក្រុមហ៊ុន','krom hun / krommaʼ hun'],
    ['ក្តួយម៉ែ','kduəy mae'],['ក្តួយម៉ែវា','kduəy mae viə'],
    ['ចុយម្រាយ','≈ coy mraay'],['ចោកាចុយ','≈ cao kaa coy'],['កូនមីចោកាចុយ','≈ koun mii cao kaa coy'],
    ['ក្តួយម៉ែវា កូនមីចោកាចុយ','kduəy mae viə ≈ koun mii cao kaa coy'],
    ['សោវណ្ណ','saovan'],
    ['រជ្ជប្បវេណី','≈ raccŏəppaʼveinii'],
    ['រេប័ស','reipah'],
    ['អក្ខរប្បភេទ','ʼakkhaʼrappaʼpheit'],
    ['អធិប្បញ្ញា','ʼaʼthɨppaññaa'],
    ['ប៉ិន','pən'],['ប៉ិនណា','pənnaa'],['ប៉ុនណា','ponnaa'],
    ['ប៉ុនគ្នា','ponkniə'],['តែប៉ុណ្ណោះ','taeponnɑh'],['ក្មិត','kmət'],
    ['ហ៎ា','haa'],['មិនតែប៉ុណ្ណោះ','mɨn taeponnɑh'],
    ['ហា៎','haa'],['អ្ហ៎','ʼhɑɑ'],['អ្ហ៎ះ','ʼhah'],['អេះ','ʼeh'],
    ['ញ៉ែស្រី','ñae srəy'],['រញ៉ែ','rɔñae'],['រញ៉ែរញ៉ូវ','rɔñaerɔñəw'],
    ['រជ្ជកាល','raccĕəʼkaal'],['បវេណី','paʼveinii'],['រដ្ឋប្បវេណី','rŏətthappaʼveenii'],
    ['ហ្ន៎','nɑɑ'],['ហៈ','haʼ'],['ហ៎ះ','hah / ʼəh'],['ហ្ន៎ះ','nah'],
    ['រញ៉េរញ៉ៃ','rɔñeerɔñay'],['រញ៉ីរញ៉ៃ','rɔñəyrɔñay'],
    ['អធិប្បញ្ញាសិក្ខា','ʼaʼthɨppaññaasəkkhaa'],
    ['ល័ព្ធ','lap'],
    ['សមជ្ជា','saʼmacciə'],
    ['អយស្កុម្ភ','ʼaʼyahskom / ʼaʼyahskomphĕəʼ'],
    ['ឧបសម្បន្នា','ʼupaʼsampannaa'],
    ['សំសយត្ថវាចក','sangsaʼyatthaʼviəcaʼkaʼ / sangsaʼyatthaʼviəcɑk'],
    ['មលក្កា','mĕəʼlakkaa'],
    ['សម្មជ្ជនី','sammaccĕəʼnii'],
    ['លិង្គវិបល្លាស','lɨngkĕəʼvipallaah']
  ]){
    assert.equal(api.romanize(word),label,word);
    assert.equal(api.romanize(word+'ៗ'),'',word);
  }
  for(const word of ['ក្រុមហ៊ុនៗ','ក្រុមហ៊ុន2','ម្រាយ','ចុយម្រាយៗ','ចុយម្រាយ2','ចោ','ចោកា','ចោគេចុយ','ចោកាចុយ2','កូនមីចោកាចុយ១','សុគតិៗ','ម៉ងៗ','តាប៉ែៗ','មុ័ច','សោវណ្ណ2','សុគតិ បង2','សុគតិបង',
      'ឧបច្ឆេទ១','សពេ៌ជ្ញ abc','សពេ៌ជ្ញឧបច្ឆេទ','ក្ដួយវា','ក្ដួយម៉ែវា2','ក្ដួយម៉ែម៉ែ','ក្តួយវា','ក្តួយម៉ែ2','ឧបសម្បន្នា១','ឧបច្ឆេទ\u202e'])
    assert.equal(api.romanize(word),'',word);
  assert.equal(api.romanize('សុគតិ សោវណ្ណ'),'sokĕəʼteʼ saovan');
  assert.equal(api.romanize('សពេ៌ជ្ញ\u200bឧបច្ឆេទ'),'(saarəpəc / saʼraʼpəc) (ʼupaccheet / ʼupacchaet)');
  assert.equal(api.romanize('សួស្ដីបង'),'suəsdəy bɑɑng');
  assert.equal(api.romanize('សួស្តី បង'),'suəsdəy bɑɑng');
  assert.equal(api.romanize('សួស្តី\u200bបង'),'suəsdəy bɑɑng');
  assert.equal(api.romanize('បងៗ'),'bɑɑng bɑɑng');
  assert.equal(api.romanize('ទៅៗ'),'tɨw tɨw / toh toh');
  assert.equal(api.romanize('ទៅ បង'),'(tɨw / toh) bɑɑng');
  assert.equal(api.romanize('អាស៊ី'),'ʼaazii');
  for(const s of ['បង២','បង2','បងៗៗ','បង\u202e','បង\nបង','បង +','បង <b>','បង កកកកកកក',
                  'បងសៀវភៅ','សួស្តី!','បង English','បង '.repeat(54)+'បង'])
    assert.equal(api.romanize(s),'',s);
  assert.equal(api.romanize('ជិត'),'cɨt');
  assert.equal(api.romanize('ចិត្ត'),'cət');
  assert.equal(api.romanize('ទៅ'),'tɨw / toh');
  assert.equal(api.romanize('ស្រលាញ់'),'srɑlañ');
  assert.equal(api.romanize('អូ'),'ʼou');
  // A default can stand for a word on its own, listed or not, and not where the sentence or English has settled it.
  for(const s of ['sl','bong','zzabc','kdmv','o'])assert.equal(api.openToDefault(api.read(s)[0]),true,s);
  assert.equal(api.openToDefault(api.read('jol jit').at(-1)),false);
  // Never over a reading that the sentence gave, whatever its kind, nor over a word among English ones.
  for(const [s,raw] of [['ke tver jg hx','jg'],['b jit chhkuot','jit'],['nh rean dol jab','jab'],['the key is lost','key'],
      ['he sat down','sat'],['I met sokha','sokha'],['call sokha now please','sokha']])
    assert.equal(api.openToDefault(api.read(s).find(w=>w.raw===raw)),false,s);
  for(const [s,raw] of [['sokha nv na','sokha'],['hello sokha','sokha'],['Hello! sokha','sokha'],['key tv na','key']])
    assert.equal(api.openToDefault(api.read(s).find(w=>w.raw===raw)),true,s);
  for(const s of ['teas','cmt','@sl','sl.txt','file.sl','sl_2','sl/sl','sl-x','sl:','my job','movie'])
    for(const word of api.read(s))assert.equal(api.openToDefault(word),false,s+' '+word.raw);
  assert.equal(api.openToDefault(api.read('sl',{khmer:true})[0]),false);
  assert.ok(api.catalogued('bf','boyfriend')&&api.catalogued('bf','សង្សារប្រុស'));
  assert.equal(api.romanize('unknown'),'');
  assert.equal(api.romanize('toString'),'');
  const options=(s,opts)=>inspect(api,s,opts).menus().flatMap(m=>m.english.map(e=>e.text));
  for(const [s,list] of [['IDK!',["I don't know"]],['brb',['be right back']],
    ['my BF',['boyfriend','best friend']],['lol',['laughing out loud','lots of love']],
    ['pm me',['private message','prime minister','post meridiem']],['I miss u',['you']],
    ['cf hz',['confession','confess']],['jam rp',['reply']],['rp chat',['reply','role-play']],
    ['send pics',['pictures']],['post vid',['video']],['my acc',['account']],['my gf',['girlfriend']],
    ['see u tmr',['you','tomorrow']],['on fb',['Facebook']],['luv u',['love','you']],
    ['please dm me',['direct message']],['btw',['by the way']]]){
    assert.deepEqual(options(s),list,s);
    for(const opts of [{suggestions:false},{khmer:true}])assert.deepEqual(options(s,opts),[]);
  }
  for(const s of ['idk.tld','@idk','#idk','idk1','IDK១','Idk','bF','a: idk','idk\tok',
      'u','nh brb','kg','cf','rp','acc','fb','ur','KDMV','ng','jit','hello@example.org','idk, tomorrow','https://example.org/idk'])
    assert.deepEqual(options(s),[],s);
  const listed=inspect(api,'cf hz\nhello');
  assert.deepEqual(api.englishOptions(listed.rows[1],listed.words[0]),[]);
  const swapped=inspect(api,'I miss x\nu');
  swapped.rows[0].words[2]=swapped.words[3];
  assert.deepEqual(api.englishOptions(swapped.rows[0],swapped.words[3]),[]);
  const pair=inspect(api,'IDK IDK!');
  pair.words[0].changed=true;
  assert.equal(pair.menus()[1].english[0].text,"I don't know");
  const a=inspect(api,'idk why'),b=inspect(api,'idk why');
  assert.deepEqual(api.englishOptions(a.rows[0],b.words[0]),[]);
  a.words[0].changed=true;
  assert.deepEqual(a.menus()[0].english,[]);
}

// The display fallback cannot invent a spelling, a repetition or a search key.
for(const [word,label] of [
  ['ឡូវ','ləw'],['ឥលូវ','ʼəyləw'],['មើ','məə'],['មើល៍','məə'],
  ['ង៉ៃ','ngay'],['ម្នឹស','mnɨh'],['ញ៉ុម','ñom'],['អ្ហែង','ʼhaeng'],
  ['ម្ង៉ៃ','mngay'],['ម្យប់','myup'],['ម្ខែ','mkhae'],['ម្យាម','myiəm'],
  ['ម្យ៉ាង','myaang'],['អញ្ចឹង','ʼɑñcəng'],['អីចឹង','ʼəycəng'],
  ['ម៉ិច','məc'],['យ៉ាងម៉េច','yaangməc']
]){
  for(const api of [lite,full]){
    assert.equal(api.romanize(word),label,word);
    for(const suffix of ['ៗ','១','2','abc','\u202e'])assert.equal(api.romanize(word+suffix),'',word);
  }
  assert.equal(createReader(source,{...index,roman:{[word]:['new']}}).romanize(word),'new');
}
assert.equal(lite.romanize('មើ មើល'),'məə məəl');
assert.equal(lite.romanize('ង៉ៃ ថ្ងៃ'),'ngay thngay');
assert.equal(lite.romanize('ម៉ិច មិច'),'məc mɨc');
assert.equal(lite.romanize('ញ៉ុម ញុំ'),'ñom ñum');
for(const word of ['ញ៉ុំ','ងៃ','មើរ','មេច','ឥញ្ចឹង'])assert.equal(lite.romanize(word),'',word);

// A new dictionary pronunciation always outranks a reviewed display label.
const variantReader=createReader(source,{...index,display:{ក្តាម:'kdaam',ក្មើត:'unused',ទៅ:'unused'}});
assert.equal(variantReader.romanize('ក្តាម'),'kdaam');
assert.equal(variantReader.romanize('ក្តាមៗ'),'');
assert.equal(variantReader.romanize('ក្មើត'),'≈ kmaət');
assert.equal(variantReader.romanize('ទៅ'),'tɨw / toh');
const newer=createReader(source,{...index,roman:{ឧបច្ឆេទ:['first','second']}});
assert.equal(newer.romanize('ឧបច្ឆេទ'),'first / second');

for(const word of ['ក្រុម','ហ៊ុន','ក្រុមហ៊ុន','ប៉ុនគ្នា','ក្មិត','ញ៉ែស្រី','រញ៉ែ','ហា៎','ហ៎ា','មិនតែប៉ុណ្ណោះ','អ្ហ៎','រដ្ឋប្បវេណី',
    'អធិប្បញ្ញា','អធិប្បញ្ញាសិក្ខា','ប៉ិនណា','ហ៎ះ','រញ៉ីរញ៉ៃ',
    'ហេ៎','ឧបច្ឆេទ','លិង្គវិបល្លាស','អក្ខរប្បភេទ','អយស្កុម្ភ']){
  assert.equal(createReader(source,{...index,roman:{[word]:['new']}}).romanize(word),'new');
  for(const suffix of ['2','១','\u202e','abc'])assert.equal(lite.romanize(word+suffix),'');
}

for(const punctuationAware of [false,true]){
  const open=(s,opts={},api=full)=>inspect(api,s,{punctuationAware,...opts});
  const choices=s=>s.menus().flatMap(m=>m.extra.filter(c=>c.kind==='contextChoice'));
  for(const [line,reading] of [['yub nis tne ot','ទំនេរ'],['Yub nih tne te?','ទំនេរ'],
      ['yub ng tne','ទំនេរ'],['dl jeat kroy','ដល់'],['song nis pirus dl jeat kroy','ដល់']]){
    const original=open(line);
    assert.deepEqual(choices(original).map(c=>[c.text,c.lookupOnly]),[[reading,true]],line);
    for(const api of [lite,createReader(source,{words:[],keys:{},common:0})])
      assert.deepEqual(choices(open(line,{},api)),[]);
    for(const opts of [{suggestions:false},{phonetic:false}])assert.deepEqual(choices(open(line,opts)),[]);
    for(const bad of ['A: '+line,'@'+line,'my '+line,line+' ២',line+'.txt',line+' today',line.toUpperCase(),
        ...[',',' / ','-','\t','\n'].map(c=>line.replace(' ',c))])
      assert.deepEqual(choices(open(bad)),[],bad);
    for(const w of original.words){
      w.changed=true;
      assert.deepEqual(choices(original),[]);
      w.changed=false;
    }
    const cross=open(line);
    cross.rows[0].words[0]=original.words[0];
    assert.deepEqual(choices(cross),[]);
  }
  for(const bad of ['dl','dl cheat kroy','dl jeat','dl pel','yub tne','tne','today tne','yub nis TNE','yub nis tne call'])
    assert.deepEqual(choices(open(bad)),[],bad);
}
