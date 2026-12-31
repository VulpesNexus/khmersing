import {commonReadings,reviewedLabels} from './pronunciations.mjs';

// These are spell-outs, never inputs to Khmer lookup, scoring or inference.
const chatExpansions=new Map([
  ['idk',[["I don't know",'ខ្ញុំមិនដឹងទេ']]],
  ['brb',[['be right back','ខ្ញុំនឹងត្រឡប់មកវិញភ្លាម']]],
  ['btw',[['by the way','និយាយអ៊ីចឹង']]],
  ['tbh',[['to be honest','និយាយតាមត្រង់']]],
  ['fyi',[['for your information','សម្រាប់ជាព័ត៌មាន']]],
  ['asap',[['as soon as possible','ឱ្យបានឆាប់តាមដែលអាចធ្វើបាន']]],
  ['omg',[['oh my God','ឱព្រះអើយ']]],
  ['pls',[['please','សូម']]],['plz',[['please','សូម']]],
  ['thx',[['thanks','អរគុណ']]],['ty',[['thank you','អរគុណ']]],
  ['ily',[['I love you','ខ្ញុំស្រឡាញ់អ្នក']]],
  ['bff',[['best friend forever','មិត្តជិតស្និទ្ធរហូត']]],
  ['irl',[['in real life','ក្នុងជីវិតពិត']]],
  ['nvm',[['never mind','មិនអីទេ']]],
  ['msg',[['message','សារ']]],['cmt',[['comment','មតិយោបល់']]],
  ['pic',[['picture','រូបភាព']]],['pics',[['pictures','រូបភាពច្រើន']]],
  ['vid',[['video','វីដេអូ']]],['vids',[['videos','វីដេអូច្រើន']]],
  ['tmr',[['tomorrow','ថ្ងៃស្អែក']]],['luv',[['love','ស្រឡាញ់']]],
  ['gf',[['girlfriend','សង្សារស្រី']]],['fb',[['Facebook','ហ្វេសប៊ុក']]],
  ['acc',[['account','គណនី']]],
  ['rp',[['reply','ឆ្លើយតប'],['role-play','សម្ដែងតួ']]],
  ['ur',[['your','របស់អ្នក'],['you are','អ្នកជា']]],
  ['dm',[['direct message','សារផ្ទាល់']]],
  ['bf',[['boyfriend','សង្សារប្រុស'],['best friend','មិត្តជិតស្និទ្ធបំផុត']]],
  ['pm',[['private message','សារឯកជន'],['prime minister','នាយករដ្ឋមន្ត្រី'],['post meridiem','ក្រោយថ្ងៃត្រង់']]],
  ['lol',[['laughing out loud','សើចខ្លាំង'],['lots of love','ដោយក្តីស្រឡាញ់ខ្លាំង']]],
  ['u',[['you','អ្នក']]]
]);

// Labels stay separate from spelling search, segmentation and stored pairs.
function exactLabel(text,index){
  const forms=index?.roman?.[text];
  return Array.isArray(forms)&&forms.length?forms.join(' / '):commonReadings.get(text)||'';
}

function wordLabel(word,index){
  const direct=exactLabel(word,index)||reviewedLabels.get(word)||index?.display?.[word];
  if(direct)return direct;
  if(word.endsWith('ៗ')&&!word.slice(0,-1).includes('ៗ')){
    const base=exactLabel(word.slice(0,-1),index);
    if(base&&!base.startsWith('≈'))return base.split(' / ').map(s=>s+' '+s).join(' / ');
  }
  return '';
}

export function transcription(text,index){
  if(typeof text!=='string'||!text||text.length>160||/[^ក-៓ៗ \u200b]/u.test(text))return '';
  const words=text.split(/[ \u200b]+/u);
  if(words.length===1)return wordLabel(text,index);
  const labels=words.map(word=>wordLabel(word,index));
  if(labels.some(s=>!s))return '';
  return labels.map(s=>s.includes(' / ')?'('+s+')':s).join(' ');
}

// Label only options that the reader has already offered in context.
const existingGloss=new Map([['reply','ឆ្លើយតប'],['busy','រវល់'],['miss','នឹក'],
  ['confession','ការសារភាព'],['confess','សារភាព']]);
export function knownExpansion(key,text){
  return chatExpansions.get(key)?.some(pair=>pair.includes(text))||false;
}
export function listedExpansions(word){
  return word.choices.filter(c=>c.kind==='spelling'&&existingGloss.has(c.text))
    .map(c=>({text:c.text,gloss:existingGloss.get(c.text)}));
}

export function spellOut(row,word){
  const forms=chatExpansions.get(word.key);
  if(!forms||word.kind!=='latin'||word.phrase||word.phraseOnly||word.compound||
     word.raw.toLowerCase()!==word.key||!/^([a-z]+|[A-Z]+)$/.test(word.raw)||
     row.marked||row.speaker||word.choices[0].text!==word.raw||
     !['unknown','literal','english'].includes(word.choices[0].kind))return [];
  // No expansion inside labels, filenames, addresses, links or digit strings.
  const body=row.parts.map(p=>p.raw).join('');
  if(!/^ *[A-Za-z]+(?: +[A-Za-z]+)*[ .!?។…\p{Emoji_Presentation}\uFE0F]*$/u.test(body))return [];
  const rest=row.words.filter(w=>w!==word);
  const englishCue=w=>w.choices[0].kind==='english'&&w.choices[0].text===w.raw;
  const expanded=w=>chatExpansions.get(w.key)?.some(([text,gloss])=>[text,gloss].includes(w.choices[w.selected].text));
  if(rest.some(w=>(w.changed&&w.choices[w.selected].text!==w.raw&&!expanded(w))||(w.phrase&&!englishCue(w))||w.compound||w.phraseOnly))return [];
  const i=row.words.indexOf(word);
  const left=row.words[i-1]?.key,right=row.words[i+1]?.key;
  if(word.key==='acc'&&!['lock','suggestion','my','your','new','old','fake','fb','this'].includes(left)&&
     !['fb','name','fake'].includes(right))return [];
  if(word.key==='rp'&&left!=='chat'&&right!=='chat')return [];
  if(word.key==='fb'&&!['on','in','my','your','friend','friends','post'].includes(left)&&
     !['name','friend','friends','post','acc'].includes(right))return [];
  if(word.key==='ur'&&!rest.some(englishCue))return [];
  if(word.key==='u'&&!rest.some(w=>englishCue(w)&&['love','luv','miss','thank','see','are','do'].includes(w.key)))return [];
  // brb can also be ប្រាប់. Keep short initials away from Khmer cues.
  if(((word.key.length<=2&&!['rp','fb'].includes(word.key))||word.key==='brb')&&rest.some(w=>!englishCue(w)&&!chatExpansions.has(w.key)))return [];
  if(word.changed&&!expanded(word))return [];
  return forms.map(([text,gloss])=>({text,gloss,kind:'expansion',reason:'English abbreviation'}));
}
