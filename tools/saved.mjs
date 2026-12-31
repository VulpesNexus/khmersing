import {isJoinedSpelling} from './reader.mjs';
import {tokenize} from './mixed.mjs';

// Personal readings are exact, case-sensitive pairs. They never enter the
// reader's lexicon, ranking, reuse evidence or correction history on import.
export const savedReadings=(()=>{
  const key='khmersing.readings.v1',limit=2000,maxBytes=2*1024*1024;
  function validate(word,text){
    if(typeof word!=='string'||!word||word.length>64||word!==word.trim()||/[\p{Cc}\p{Cf}\u2028\u2029]/u.test(word)||
       typeof text!=='string'||!text||text.length>160||text!==text.trim()||
       /[\p{Cc}\p{Cs}\p{Bidi_Control}\u2028\u2029]/u.test(text)||!/[^\s\p{Cf}]/u.test(text))
      throw Error('Use a word of up to 64 characters and a single reading of up to 160 characters.');
    const tokens=tokenize(word);
    if((tokens.length!==1||!['latin','mixedDigits'].includes(tokens[0].kind))&&!isJoinedSpelling(word))
      throw Error('Each entry needs one editable spelling, including any attached digits.');
    return {word,text};
  }
  function merge(current,extra){
    const pairs=new Map();
    const defaults=new Map();
    for(const {word,text,preferred,suggested} of [...current,...extra]){
      const entry=validate(word,text);
      const key=word+'\n'+text;
      if(preferred===true){
        if(defaults.has(word))pairs.delete(defaults.get(word));
        defaults.set(word,key);
        entry.preferred=true;
        // A suggestion of the page, and not a reading of one's own: it goes when its star is cleared.
        if(suggested===true)entry.suggested=true;
      }
      if(!pairs.has(key)||entry.preferred)pairs.set(key,entry);
    }
    if(pairs.size>limit)throw Error('You can save up to 2,000 readings. Export a copy before removing any.');
    return [...pairs.values()];
  }
  function encode(entries){
    return JSON.stringify({format:'khmersing-readings',version:1,readings:merge([],entries)},null,2);
  }
  function decode(raw){
    let data;
    try {data=JSON.parse(raw.replace(/^\uFEFF/,''))} catch {throw Error('Choose a valid JSON file exported by Khmersing.')}
    if(data?.format!=='khmersing-readings'||data.version!==1||!Array.isArray(data.readings))
      throw Error('Choose a Khmersing readings file. Khmeroman pronunciation files use a different format.');
    if(data.readings.length>limit)throw Error('Choose a file with at most 2,000 readings.');
    if(data.readings.some(r=>!r||typeof r!=='object'||Array.isArray(r)))throw Error('Invalid reading in this file.');
    return merge([],data.readings);
  }
  return {key,maxBytes,validate,merge,encode,decode};
})();
