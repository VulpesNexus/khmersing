// The dictionaries behind the look-up, one file for each in data/lookup/, so that each keeps its own license. Every word
// stands in one of them only. Joined, they give the words from the most to the least frequent, the Latin spellings that
// lead to them, and their pronunciations. A copy of the page without these files still reads with its own list.
export function joinDictionaries(parts){
  const files={w:parts?.wiktionary,g:parts?.google,c:parts?.['chuon-nath']};
  if(!parts?.order||!parts.spellings||!files.w||!files.g||!files.c)return null;
  const words=[],keys=Object.create(null),roman=Object.create(null),display=Object.create(null),listed=Object.create(null);
  const lines={},at={w:0,g:0,c:0};
  for(const id in files)lines[id]=files[id].lines.split('\n');
  // A line holds a word, the spellings that lead to it, and its pronunciations.
  function take(line){
    const [word,spellings,labels]=line.split('\t');
    if(labels)roman[word]=labels.split('|');
    return [word,spellings];
  }
  // The order names the file of each word in turn: 3g is three words of the second one.
  for(const [,times,id] of parts.order.files.matchAll(/(\d*)([wgc])/g))
    for(let n=Number(times)||1;n;n--){
      if(at[id]>=files[id].words)return null;
      const [word,spellings]=take(lines[id][at[id]++]);
      const index=words.push(word)-1;
      if(spellings)for(const key of spellings.split(' '))(keys[key]??=[]).push(index);
    }
  // Files of different versions do not belong together, and would give wrong words.
  if(Object.keys(files).some(id=>at[id]!==files[id].words)||parts.spellings.words!==words.length)return null;
  for(const id in files){
    // What follows the words themselves has a pronunciation and no spelling.
    for(const line of lines[id].slice(files[id].words))take(line);
    for(const line of files[id].variants.split('\n')){
      const [word,label]=line.split('\t');
      if(label)display[word]=label;
    }
  }
  for(const line of parts.spellings.lines.split('\n')){
    const cut=line.indexOf(' ');
    listed[line.slice(0,cut)]=Number(line.slice(cut+1));
  }
  return {words,keys,common:parts.order.common,listed,rules:parts.spellings.rules,roman,display,english:parts.english&&joinEnglish(parts.english)};
}

// Common English words. A plus sign marks those that no Khmer word is spelled like, a minus sign those that are mostly
// Khmer, and an at sign the names of apps, companies, and countries. An equals sign names the word that a form belongs to. The others have up to two Khmer translations, each with a
// sense where there are two. Without this file, the page reads as before and offers no translation.
export function joinEnglish(part){
  const list=Object.create(null);
  for(const line of part.lines.split('\n')){
    const [word,...rest]=line.split('\t');
    const name=word.startsWith('@'),free=name||word.startsWith('+'),khmerOften=word.startsWith('-'),entry=list[free||khmerOften?word.slice(1):word]={free,khmerOften};
    if(name)entry.name=true;
    if(rest[0]?.startsWith('='))entry.of=rest[0].slice(1);
    else if(rest.length)entry.khmer=rest.map(s=>s.split('|'));
  }
  return list;
}
