(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.KhmerTexts) {
    $('status').textContent = 'The reader could not load. Keep the "js" folder beside "index.html" and reload.';
    return;
  }
  const {T} = window.KhmerTexts;
  let api = window.Khmersing;
  const source = $('source'), output = $('reading'), status = $('status');
  const privacy = status.textContent;
  // A directory link on disk opens a file listing. Open the neighboring page itself.
  if (location.protocol === 'file:') for (const a of document.querySelectorAll('.sister')) a.setAttribute('href', a.getAttribute('href') + 'index.html');
  const editor = $('editor'), words = $('words');
  const chunk = 70;
  const EXAMPLES = ['jg nham bay', 'nh jol jit khmer', 'Hello! Nh jol jit ខ្មែរ. B nv jit o ot?'];
  let parts = [], messages = [], editable = [], active, opener, shown = chunk, timer;
  let outdated = false;   // a word under "Review only" was settled while its editor was open
  // The icons of Khmeroman and Khmercode, at the same sizes and line widths.
  const icon = (size, width, shapes) => {
    const t = document.createElement('template');
    t.innerHTML = `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
    return t.content.firstChild;
  };
  const ICONS = {
    done: () => icon(16, 2.25, '<polyline points="20 6 9 17 4 12"/>'),
    copy: () => icon(16, 1.75, '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>'),
    trash: () => icon(16, 1.75, '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>'),
    star: (size = 18) => icon(size, 1.75, '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'),
    sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
    moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  };
  const root = document.documentElement;
  // The focus ring of a text field is for whoever moves with the Tab key: a click that puts the cursor there does not
  // draw it. Any key pressed outside a text field counts too, such as Enter on a card.
  addEventListener('keydown', e => { if (e.key === 'Tab' || !e.target.matches?.('input:not([type=checkbox]), textarea') && !['Shift', 'Control', 'Alt', 'Meta', 'AltGraph'].includes(e.key)) root.dataset.keys = '1'; }, true);
  addEventListener('pointerdown', () => { delete root.dataset.keys; }, true);
  function showTheme(t) {
    root.setAttribute('data-theme', t);
    $('themeLabel').textContent = T(t === 'dark' ? 'Light' : 'Dark');
    $('themeIcon').innerHTML = t === 'dark' ? ICONS.sun : ICONS.moon;
  }
  const chosenTheme = () => { try { return localStorage.getItem('khmersing.theme'); } catch { return null; } };
  showTheme(root.getAttribute('data-theme') || 'light');
  $('themeToggle').onclick = () => {
    const t = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('khmersing.theme', t); } catch {}
    showTheme(t);
  };
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => { if (!chosenTheme()) showTheme(e.matches ? 'dark' : 'light'); });
  if (!api) {
    status.textContent = T('The reader could not load. Keep the "js" folder beside "index.html" and reload.');
    return;
  }
  const element = (tag, text, cls='') => {
    const el = document.createElement(tag);
    el.textContent = text;
    el.className = cls;
    return el;
  };
  // A star makes a reading the default of its exact spelling. It affects what is shown and copied, and which words are left
  // to check. Never feed it back into inference, reuse evidence, or the history of manual corrections.
  let defaults=new Map();
  const defaultOf=t=>t.changed?undefined:starred(t);
  const starred=t=>defaults.has(t.raw)&&api.openToDefault(t)?defaults.get(t.raw):undefined;
  // A choice by hand that the star of the spelling gives anyway is no longer one: it has nothing to undo, and must not count
  // as one for the words around it. It is remembered, and comes back when the star is cleared.
  function settleChoices(){
    for(const t of editable){
      const star=starred(t);
      if(star!==undefined&&t.changed&&api.selected(t).text===star)follow(t,star);
      else if(star===undefined&&!t.changed&&t.before!==undefined){
        const i=t.choices.findIndex(c=>c.text===t.before);
        if(i>=0)Object.assign(t,{selected:i,changed:true});
        delete t.before;
      }
    }
  }
  function follow(t,before){
    t.selected=0;
    delete t.changed;
    if(before===undefined)delete t.before;
    else t.before=before;
  }
  function displayChoice(t){
    const text=defaultOf(t);
    if(text===undefined)return api.selected(t);
    return t.choices.find(c=>c.text===text)||{text,kind:'default',reason:'Your default'};
  }
  // The star settles the word, unless something in the sentence speaks for another reading.
  function settled(t){
    const text=defaultOf(t);
    if(text===undefined)return false;
    const row=messageFor.get(t),named=row.hints.get(t)?.match(/[ក-៿]+/gu);
    if(named&&!named.includes(text))return false;
    return ![api.reviewSuggestion(row.parts,t),api.reviewAdvice(row,t)?.choice,...api.reviewOptions(messages,row,t).filter(c=>!c.lookupOnly)]
      .some(c=>c&&c.text!==text);
  }
  function refreshDefaults(){
    const previous=defaults,before=active&&displayChoice(active).text;
    defaults=new Map(saved.filter(r=>r.preferred).map(r=>[r.word,r.text]));
    if(previous.size===defaults.size&&[...defaults].every(([w,v])=>previous.get(w)===v))return;
    settleChoices();
    if(active){
      if($('replacement').value.trim()===before)$('replacement').value=displayChoice(active).text;
      outdated=$('filter').checked;
    }
    if(editable.length){
      showOutput();
      if($('filter').checked&&!active)return showWords(visibleCards.get(document.activeElement)?.start);
      // A storage event can arrive while the user is typing in another tab.
      // Refresh labels in place to keep the draft, selection and focus.
      relabel();
      placeEditor();
    }
  }
  // Clearing a star leaves a reading that was saved for itself in the list, and takes any other out.
  function setDefault(word,text,mark){
    readSaved();
    const isDefault=saved.some(r=>r.preferred&&r.word===word&&r.text===text);
    const own=r=>!r.suggested&&!r.written&&r.text!==r.word&&!api.catalogued(r.word,r.text);
    const others=saved.flatMap(r=>!r.preferred||r.word!==word?[r]:own(r)?[{word:r.word,text:r.text}]:[]);
    const next=isDefault?others:files.merge(others,[{word,text,preferred:true,...mark}]);
    removed=null;
    const note=isDefault?T('Default cleared.'):T('Default set for “{word}”.',{word});
    storeSaved(next);
    $('actionLive').textContent=note;
    return note;
  }
  // Whether the visitor wrote it, and the page does not offer it for this word.
  const written=(t,text)=>text!==t.raw&&!api.catalogued(t.raw,text)&&!t.choices.some(c=>c.text===text&&(!isEdit(c)||c.suggested))&&
    ![...offer.extras,...offer.expansions].some(c=>c.text===text||c.gloss===text);
  function toggleDefault(t,text){
    try {
      const draft=$('replacement').value.trim()!==displayChoice(t).text&&$('replacement').value;
      const star=saved.find(r=>r.preferred&&r.word===t.raw),shownText=displayChoice(t).text;
      const note=setDefault(t.raw,text,written(t,text)?{written:true}:{suggested:true});
      // It stands here too, in place of an earlier choice for this word, which stays among the readings.
      if(starred(t)===text&&t.changed)follow(t,api.selected(t).text);
      // A reading that was written but never saved is again one for this word only, so that a slip cannot lose it.
      if(star?.written&&defaults.get(t.raw)!==star.text&&!editable.some(w=>w!==t&&w.raw===t.raw&&w.changed&&api.selected(w).text===star.text)){
        let i=t.choices.findIndex(c=>c.text===star.text);
        if(i<0)i=t.choices.push({text:star.text,kind:'custom',reason:'Your reading'})-1;
        if(!defaults.has(t.raw)&&!t.changed&&shownText===star.text)Object.assign(t,{selected:i,changed:true});
      }
      afterChoice(draft,note);
    } catch(error){$('saveError').textContent=T(error.message)}
  }
  const files=api.savedReadings;
  let saved=[],temporary=false,removed=null,lastStored;
  function sessionOnly(){
    temporary=true;
    $('storageNotice').textContent=T('Browser storage is unavailable or unreadable. Changes to saved readings only last in this tab. Export a copy before closing.');
  }
  function readSaved(){
    if(temporary)return;
    try {
      const data=localStorage.getItem(files.key);
      saved=data===null?[]:files.decode(data);
      lastStored=data;
    } catch {lastStored=undefined;sessionOnly()}
  }
  // A few English words for a Khmer one. Without the file, the lines stay as they were.
  let meanings;
  function meaningOf(text){
    if(!meanings){
      const lines=window.KhmersingParts?.meanings?.lines;
      if(!lines)return '';
      meanings=new Map(lines.split('\n').map(line=>line.split('\t')));
    }
    return meanings.get(text)||meanings.get(text.replace(/\s*ៗ$/,''))||'';
  }
  function appendMeaning(parent,text){
    const meaning=meaningOf(text);
    if(!meaning)return '';
    const line=element('span',meaning,'option-meaning');
    line.lang='en';
    parent.append(line);
    return meaning;
  }
  function appendPronunciation(parent,text){
    const label=api.romanize(text);
    if(!label)return;
    const span=element('span',label,'option-detail');
    span.lang='km-Latn';
    if(label.includes('≈'))span.title=T('Approximate pronunciation');
    parent.append(span);
  }
  function showSaved(){
    refreshDefaults();
    $('savedNote').hidden=temporary;
    if(!temporary)$('storageNotice').textContent='';
    if(active){
      renderOptions(active);
      placeEditor();
    }
    $('savedCount').textContent='('+saved.length+')';
    $('exportBtn').disabled=!saved.length;
    $('emptySaved').hidden=!!saved.length;
    $('undoDelete').hidden=!removed;
    const list=$('savedList');
    list.replaceChildren();
    if(!$('savedDetails').open)return;
    const fragment=document.createDocumentFragment();
    saved.forEach((entry,i)=>{
      const {word,text,preferred}=entry;
      const row=element('li','','correction-row');
      const reading=element('span','','corr-khmer option-heading');
      const spelling=element('span',text);
      if(/[ក-៿]/u.test(text))spelling.lang='km';
      reading.append(spelling);
      appendPronunciation(reading,text);
      if(preferred)reading.append(element('small',T('Default'),'editor-badge'));
      const star=element('button','','corr-remove default-toggle');
      star.append(ICONS.star(16));
      star.type='button';
      Object.assign(star.dataset,{word,text});
      star.title=preferred?T('Clear default'):T('Set as default');
      star.setAttribute('aria-label',star.title+' · '+word+' · '+text);
      star.setAttribute('aria-pressed',String(Boolean(preferred)));
      star.onclick=()=>{
        // A star that moves takes a reading out that was there for its star alone. It can be brought back.
        const lost=saved.find(r=>r.preferred&&r.word===word&&r.text!==text);
        try {setDefault(word,text)}
        catch(error){tell(T(error.message));return}
        if(lost&&!saved.some(r=>r.word===word&&r.text===lost.text)){
          removed={...lost};
          tell(T(DELETED));
          $('undoDelete').hidden=false;
        }
        // The list may have changed around it. A row that went can be brought back.
        const same=[...list.querySelectorAll('.default-toggle')].find(b=>b.dataset.word===word&&b.dataset.text===text);
        if(same)return same.focus();
        removed={...entry};
        tell(T(DELETED));
        $('undoDelete').hidden=false;
        $('undoDelete').focus();
      };
      const button=element('button','','corr-remove delete-reading');
      button.append(ICONS.trash());
      button.title=T('Delete reading');
      button.type='button';
      button.setAttribute('aria-label',button.title+' '+text+' for '+word);
      button.onclick=()=>{
        readSaved();
        const next=saved.filter(r=>r.word!==word||r.text!==text);
        if(next.length!==saved.length){
          removed={...entry};
          storeSaved(next,preferred?T(DELETED):T('Saved reading deleted. Applied edits are unchanged.'));
        }else showSaved();
        const buttons=list.querySelectorAll('.delete-reading');
        const fallback=$('undoDelete').hidden?$('importBtn'):$('undoDelete');
        (buttons[i]||buttons[i-1]||fallback).focus();
      };
      const actions=element('span','','corr-actions');
      actions.append(star,button);
      row.append(element('span',word,'saved-word'),reading,actions);
      fragment.append(row);
    });
    list.append(fragment);
  }
  // The line under the list says what was imported or deleted. It goes by itself. Where it offers to undo, or tells of a
  // problem, it goes with the next change of the list, or when the list is closed.
  const DELETED='Deleted. Words that used it by default are read again.';
  let leaving;
  function tell(text='',brief=false){
    clearTimeout(leaving);
    $('fileStatus').textContent=text;
    if(brief)leaving=setTimeout(tell,8000);
  }
  function forget(){
    removed=null;
    $('undoDelete').hidden=true;
    tell();
  }
  function storeSaved(next,message){
    try {
      // Retry a failed write only if the last readable copy hasn't changed.
      if(!temporary||(lastStored!==undefined&&localStorage.getItem(files.key)===lastStored)){
        const encoded=next.length?files.encode(next):null;
        if(encoded===null)localStorage.removeItem(files.key);
        else localStorage.setItem(files.key,encoded);
        lastStored=encoded;
        temporary=false;
      }
    } catch {sessionOnly()}
    saved=next;
    showSaved();
    tell(temporary?T('Changed in this tab only. The browser copy may return on reload.'):message);
  }
  function addSaved(entries,quiet=false){
    readSaved();
    // The stars of a file come along, but never replace one that is set here.
    const stars=()=>saved.filter(r=>r.preferred).length,before=stars();
    const next=files.merge(saved,entries.map(r=>r.preferred&&saved.some(s=>s.preferred&&s.word===r.word&&s.text!==r.text)?{word:r.word,text:r.text}:r));
    const n=next.length-saved.length;
    removed=null;
    storeSaved(next);
    const s=stars()-before;
    if(!temporary&&!quiet){
      const added=n===1?'{n} reading added':'{n} readings added',starred=s===1?'{m} star set':'{m} stars set',of={n,m:s};
      tell(n&&s?T.as('{n} readings added, {m} stars set.',added+', '+starred+'.',of):n?T.as('{n} readings added.',added+'.',of):
        s?T.as('No new readings to add, {m} stars set.','No new readings to add, '+starred+'.',of):T('No new readings to add.'),true);
    }
    return n;
  }
  $('undoDelete').onclick=()=>{
    if(!removed)return;
    try {addSaved([removed],true);$('actionLive').textContent=T('Reading restored.');$('importBtn').focus()}
    catch(error){tell(T(error.message))}
  };
  $('savedDetails').ontoggle=()=>{if($('savedDetails').open)showSaved();else forget()};
  $('exportBtn').onclick=()=>{
    const file=new Blob([files.encode(saved)],{type:'application/json'});
    const link=element('a','');
    link.href=URL.createObjectURL(file);
    link.download='khmersing-readings.json';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  };
  $('importBtn').onclick=()=>$('importFile').click();
  $('importFile').onchange=async e=>{
    const file=e.target.files[0];
    e.target.value='';
    if(!file)return;
    const restoreFocus=[$('importBtn'),$('importFile')].includes(document.activeElement);
    $('importBtn').disabled=true;
    try {
      if(file.size>files.maxBytes)throw Error('Choose a JSON file no larger than 2 MB.');
      const raw=await file.text().catch(()=>{throw Error('The file could not be read.')});
      addSaved(files.decode(raw));
    } catch(error){tell(T(error.message))}
    finally {
      $('importBtn').disabled=false;
      if(restoreFocus&&document.activeElement===document.body)$('importBtn').focus();
    }
  };
  window.addEventListener('storage',e=>{
    if(temporary||e.key!==null&&e.key!==files.key)return;
    readSaved();
    removed=null;
    showSaved();
    tell(T('Saved readings updated in another tab.'),true);
  });
  readSaved();
  showSaved();
  const messageFor = new Map(),visibleCards=new Map();
  const needsReview = t => messageFor.get(t).flags.has(t)&&!settled(t);
  const place = m => m.reference.replace(/^(Line|Turn|Message) (.+)$/,(all,kind,n)=>T(kind+' {n}',{n}));
  // Which line a word stands in is said only where several have words.
  let several=false;
  const identify = m => [m.speaker&&!m.inferred&&T('Speaker {letter}',{letter:m.speaker}),several&&place(m),
    m.inferred&&T('Assumed {letter}',{letter:m.speaker})].filter(Boolean).join(' · ');
  const summary = m => {
    const done=m.words.filter(t=>m.flags.has(t)&&settled(t));
    const unresolved=m.unresolved-done.filter(t=>m.flags.get(t)==='unresolved').length;
    const pending=m.flags.size-done.length-unresolved, labels=[];
    if(unresolved)labels.push(T('{n} unresolved',{n:unresolved}));
    if(pending)labels.push(T('{n} to check',{n:pending}));
    return labels.join(' · ')||T('No flags');
  };
  function showCopy(copied=false){
    clearTimeout(timer);
    $('copy').classList.toggle('copied',copied);
    $('copy').replaceChildren(copied?ICONS.done():ICONS.copy());
    $('copy').title=copied?T('Copied'):T('Copy');
    $('copyLive').textContent='';
    if(copied)timer=setTimeout(showCopy,1400);
  }
  // A text in which nothing is read is not given back as if it were a reading. What was chosen by hand or with a star counts
  // as read, even where it is the spelling itself.
  const hasKhmer=text=>/[\u1780-\u17b3]/.test(text);
  function nothingRead(text){
    if(!text.trim()||editable.some(t=>t.changed||defaultOf(t)!==undefined||displayChoice(t).text!==t.raw))return '';
    if(loading&&editable.length)return '';   // the dictionaries may still read it
    return hasKhmer(text)&&!/\p{L}/u.test(text.replace(/\p{Script=Khmer}+/gu,''))?T('This text is already in Khmer.'):
      T('No Sing Khmer could be identified in this text.');
  }
  // A word being typed is often unread until its last letter, so the message waits for a pause. While a phone's keyboard
  // still composes a word, there is none.
  const PAUSE=800;
  let rest=0,resting;
  function showNone(none){
    $('readingNone').hidden=!none;
    // Read aloud when it changes, and not again with every letter.
    if($('readingNone').textContent!==none)$('readingNone').textContent=none;
    $('readingRow').hidden=Boolean(none)||!output.textContent.trim();
  }
  function showOutput() {
    const displayed=defaults.size?parts.map(t=>t.choices&&defaultOf(t)!==undefined?{...t,choices:[displayChoice(t)],selected:0}:t):parts;
    const text = api.render(displayed, $('spacing').checked);
    output.textContent = text;
    $('readingEmpty').hidden = Boolean(text.trim());
    const none = nothingRead(text);
    clearTimeout(resting);
    const wait = rest-performance.now();
    if (none&&wait>0&&$('readingNone').hidden) {
      showNone('');
      if(wait<Infinity)resting = setTimeout(()=>hold(()=>showNone(none)),wait);
    } else showNone(none);
    $('translate').disabled = Boolean(none) || !hasKhmer(text) || text.length>5000;
    status.textContent = text.length>5000&&!none ? T('Use a shorter passage for Google Translate. You can still copy the full reading.') :
      loading&&text.trim()&&!none ? T('Loading the dictionaries… Some readings may still change.') :
      (missing ? T('The dictionaries did not load. Reload the page to try again.')+' ' : '')+T(privacy);
    showCopy();
  }
  // Why the page reads a word so, in hundreds of sentences. One without a translation gives way to a general one.
  const GENERAL={context:'From the words around it.',review:'Possible reading',exact:'Listed spelling'};
  const said=(text,kind)=>{
    const of=/^Khmer for “(.+)”$/.exec(text);
    return of?T('Khmer for “{word}”',{word:of[1]}):T.said(text,GENERAL[kind]||'Possible reading');
  };
  const isEnglish=choice=>choice.kind==='english'||Boolean(choice.common);
  // A reason that only says what the reading means, or that it is possible, is not worth a line beside its meaning.
  const PLAIN=/^(?:Listed (?:numeral )?spelling|Possible reading|Swear word|Vulgar [a-z ]+|A (?:place|name)|Possibly [^.]*|“[^”]*”|(?:[A-Z][a-z]+ ?)+)\.?$/;
  const covers=(meaning,base)=>(' '+meaning.toLowerCase().replace(/[^a-z]+/g,' ')+' ').includes(' '+base.toLowerCase().replace(/[^a-z]+/g,' ')+' ');
  function labelCard(card,t,row){
    const choice=displayChoice(t);
    card.classList.toggle('is-guessed',needsReview(t));
    card.classList.toggle('changed',Boolean(t.changed));
    card.title = said(row.hints.get(t)||choice.reason,choice.kind);
    const label = element('span',t.raw,'lemma-reading-line');
    const reading = element('span',choice.text,'lemma-khmer');
    if (/[\u1780-\u17ff]/.test(choice.text)) reading.lang='km';
    card.replaceChildren(reading,label);
    // In italics what the page says of the word, which is no spelling of the message.
    if (choice.text===t.raw) {
      label.textContent = choice.name?T('Name'):isEnglish(choice)?T('English'):choice.kind==='unknown'?T('Check'):T('As typed');
      label.classList.add('is-note');
    }
    card.setAttribute('aria-label',[identify(row),t.raw,choice.text,card.title].filter(Boolean).join(' · '));
  }
  // The tick is for picking the words to check out of several.
  const canFilter=()=>editable.length>1&&editable.some(needsReview);
  // What stands under the cards. While a word is open the tick stays, so that nothing moves.
  function showBar(){
    const label=$('filterLabel');
    if(editable.length&&!messageFor.has(editable[0]))return;   // a new text, not yet looked through
    label.hidden=!canFilter()&&!$('filter').checked&&!(active&&!label.hidden);
    $('reset').hidden=!editable.some(t=>t.changed);
    label.parentElement.hidden=label.hidden&&$('reset').hidden;
  }
  function showCounts(){
    showBar();
    $('count').textContent='('+editable.filter(needsReview).length+')';
    for(const line of words.querySelectorAll('.message-line'))line.textContent=identify(line.row)+' · '+summary(line.row);
  }
  function review(){
    messageFor.clear();
    messages=api.reviewMessages(parts);
    const rows=messages.filter(m=>m.words.length);
    for(const row of rows)for(const word of row.words)messageFor.set(word,row);
    several=rows.length>1;
    return rows;
  }
  // The word about to be opened is kept, whether it is still to check or not.
  function showWords(focusOffset,kept) {
    outdated=false;
    closeEditor(false);
    visibleCards.clear();
    const rows=review();
    $('count').textContent = '('+editable.filter(needsReview).length+')';
    $('breakdown').hidden = !editable.length;
    // With nothing left to review, all words come back.
    if($('filter').checked&&!canFilter()){
      $('filter').checked=false;
      if(!editable.some(needsReview))$('actionLive').textContent=T('Nothing left to review.');
    }
    showBar();
    const visible = $('filter').checked ? editable.filter(t=>t===kept||needsReview(t)) : editable;
    // The word that was open, or is about to be, is among those shown.
    const target=visible.findIndex(t=>t.start===(kept?.start??focusOffset));
    if(target>=shown)shown=chunk*Math.ceil((target+1)/chunk);
    const fragment = document.createDocumentFragment();
    let previousRow;
    for (const t of visible.slice(0,shown)) {
      const row=messageFor.get(t);
      if(row!==previousRow&&(rows.length>1||row.speaker)){
        const line=element('p',identify(row)+' · '+summary(row),'field-help message-line');
        line.row=row;
        fragment.append(line);
        previousRow=row;
      }
      const card = element('button','','lemma-card');
      card.setAttribute('aria-expanded','false');
      card.setAttribute('aria-controls','editor');
      card.dataset.offset = t.start;
      visibleCards.set(card,t);
      labelCard(card,t,row);
      card.onclick = () => openWord(t,card);
      fragment.append(card);
    }
    words.replaceChildren(fragment,editor);
    fitCards();
    $('more').hidden = visible.length<=shown;
    if (focusOffset!=null) {
      const buttons = [...words.querySelectorAll('.lemma-card')];
      (buttons.find(b=>+b.dataset.offset>=focusOffset)||buttons.at(-1))?.focus();
    }
  }
  // The open card stays where it is on the screen, whatever grows or shrinks around it.
  function hold(change){
    const open=!editor.hidden,top=editor.getBoundingClientRect().top;
    change();
    if(!open||editor.hidden)return;
    const moved=editor.getBoundingClientRect().top-top;
    if(Math.abs(moved)>=0.5)scrollBy({top:moved,behavior:'instant'});
  }
  // After an action in it, if its frame is partly out of sight, the page then moves just as far as it takes to show all of it.
  function inPlace(change){
    editor.classList.remove('is-entering');
    hold(change);
    if(editor.hidden)return;
    editor.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  }
  function relabel(){
    review();
    for(const [card,t] of visibleCards)labelCard(card,t,messageFor.get(t));
    for(const line of words.querySelectorAll('.message-line'))line.row=messageFor.get(line.row.words[0]);
    showCounts();
    fitCards();
  }
  // After a choice, the cards stay where they are and the editor stays open: only what they say is brought up to date. The
  // field shows the reading in use, or keeps what was being written when a star was set.
  function afterChoice(draft,note=''){
    $('actionLive').textContent=note;
    showOutput();
    relabel();
    $('replacement').value=draft||displayChoice(active).text;
    renderOptions(active);
    placeEditor();
    // A word that is settled leaves "Review only" once its editor closes.
    outdated=$('filter').checked;
  }
  // The cards stand in columns, and a full row ends where the frame does. A word a little too long for its column takes the
  // room from its neighbors, a longer one takes two columns, and a row that this leaves short is spread out.
  const GAP=10, GIVE=14;
  function fitCards(){
    const cards=[...visibleCards.keys()], width=Math.floor(words.getBoundingClientRect().width);
    if(!cards.length||!width)return;
    // The page keeps its height while the cards are measured, or it could scroll.
    words.style.minHeight=words.offsetHeight+'px';
    for(const card of cards)card.style.width='';
    const needs=new Map(cards.map(card=>[card,Math.min(width,Math.ceil(card.getBoundingClientRect().width))]));
    const end=width+GAP, columns=Math.max(1,Math.floor(end/((innerWidth>720?86:74)+GAP))), step=end/columns;
    let row=[], used=0;
    const place=last=>{
      if(!row.length)return;
      // Where each card would end in its columns, less the least that it and those before it need. Where that falls, one card is
      // too narrow: it and its neighbors share the difference.
      const unit=last?step:end/used, blocks=[];
      let ends=0, least=0;
      for(const item of row){
        ends+=item.span*unit;
        least+=item.size;
        item.least=least;
        let block={sum:ends-least,items:[item]};
        while(blocks.length&&blocks.at(-1).sum/blocks.at(-1).items.length>block.sum/block.items.length){
          const before=blocks.pop();
          block={sum:before.sum+block.sum,items:[...before.items,...block.items]};
        }
        blocks.push(block);
      }
      let from=0;
      for(const {sum,items} of blocks)for(const item of items){
        const to=item.least+Math.round(Math.max(0,Math.min(sum/items.length,end-least)));
        item.card.style.width=to-from-GAP+'px';
        from=to;
      }
      row=[];
      used=0;
    };
    for(const el of words.children){
      if(el===editor)continue;
      if(!needs.has(el)){place(true);continue}
      const need=needs.get(el)+GAP, span=Math.min(columns,Math.max(1,Math.ceil((need-2*GIVE)/step)));
      const size=span>1?need:Math.max(need,Math.ceil(step-GIVE));
      const free=columns-used, taken=row.reduce((n,item)=>n+item.size,0);
      if(!free||taken+size>end)place(false);
      const item={card:el,size,span:used?Math.min(span,free):span};
      row.push(item);
      used+=item.span;
    }
    place(used<columns);
    words.style.minHeight='';
  }
  // Measure the wrapped row without forcing a break at the editor's old position.
  function placeEditor() {
    if (!opener) return;
    // The page keeps its height meanwhile, or it could scroll.
    words.style.minHeight = words.offsetHeight + 'px';
    editor.style.position = 'absolute';
    let last = opener;
    for (let next = last.nextElementSibling; next; next = next.nextElementSibling) {
      if (next === editor) continue;
      if (!next.matches('.lemma-card') || next.offsetTop !== opener.offsetTop) break;
      last = next;
    }
    editor.style.position = '';
    if (last.nextElementSibling === editor) {
      words.style.minHeight = '';
      return;
    }
    const held = editor.contains(document.activeElement) && document.activeElement;
    const selection = held === $('replacement') && [held.selectionStart, held.selectionEnd, held.selectionDirection];
    last.after(editor);
    words.style.minHeight = '';
    if (held) held.focus({preventScroll:true});
    if (selection) held.setSelectionRange(...selection);
  }
  // The dictionaries arrive after the page has started, on a slow line long after. The text is then read again with them,
  // with the choices made meanwhile. An open editor is left alone until it closes.
  let loading=true,missing=false,arrived=null;
  function useDictionaries(){
    if(!arrived||active)return;
    const previous=parts,focused=visibleCards.get(document.activeElement);
    api=arrived;
    arrived=null;
    parts=api.read(source.value);
    api.retainChoices(previous,parts);
    editable=parts.filter(t=>t.choices);
    showOutput();
    showWords(focused?.start);
    showSaved();
  }
  function fetchDictionaries(){
    // They are asked for once the page is up, so that they do not hold it back.
    const scripts=['order','spellings','wiktionary','chuon-nath','google','english','meanings'].map(name=>new Promise(resolve=>{
      const script=document.createElement('script');
      // The version keeps a file of an older copy from being mixed with newer ones.
      script.src='data/lookup/'+name+'.js?v='+$('version').textContent;
      script.onload=script.onerror=resolve;
      document.head.append(script);
    }));
    Promise.all(scripts).then(()=>{
      // Without them (a copy of the page that lacks the files), it goes on with its own list.
      try {arrived=api.withDictionaries()} catch {arrived=null}
      loading=false;
      missing=!arrived;
      document.documentElement.dataset.dictionaries=arrived?'in use':'missing';
      if(arrived)useDictionaries();
      else hold(showOutput);
    });
  }
  function closeEditor(restore = true,next) {
    if (!opener) return;
    const previous = opener, start=active.start;
    opener = active = null;
    previous.classList.remove('is-selected');
    previous.setAttribute('aria-expanded','false');
    editor.hidden = true;
    $('surround').replaceChildren();
    $('options').replaceChildren();
    for (const id of ['editTitle','messageInfo','clue']) $(id).textContent = '';
    $('replacement').oninput=null;
    $('draftPronunciation').replaceChildren();
    $('replacement').value = '';
    $('saveError').textContent='';
    if(outdated){
      outdated=false;
      showWords(restore?start:undefined,next);
    }else{
      showBar();
      if(restore)previous.focus();
    }
    if(arrived)setTimeout(useDictionaries);
  }
  function openWord(t,card) {
    if (opener === card) return closeEditor();
    closeEditor(false,t);
    if(arrived){
      useDictionaries();
      t=editable.find(w=>w.start===t.start&&w.raw===t.raw);
    }
    card=[...visibleCards].find(([,w])=>w===t)?.[0];
    if(!card)return;
    active = t;
    opener = card;
    card.classList.add('is-selected');
    card.setAttribute('aria-expanded','true');
    $('editTitle').textContent=t.raw;
    const row=messageFor.get(t);
    const i=row.parts.indexOf(t);
    const snippet=row.parts.slice(Math.max(0,i-8),i+9);
    $('messageInfo').textContent=identify(row);
    $('messageInfo').hidden=!$('messageInfo').textContent;
    while(snippet[0]!==t&&!snippet[0].raw.trim())snippet.shift();
    const c=snippet.indexOf(t);
    $('surround').replaceChildren(...snippet.map((p,j)=>element(c===j?'strong':'span',p.raw)));
    $('replacement').value=displayChoice(t).text;
    // What only sounds like a common English word waits behind the button.
    const expansions=api.englishOptions(row,t),extras=api.reviewOptions(messages,row,t).map(o=>t.choices[0].common?{...o,lookupOnly:true}:o);
    // The Khmer of an English word. Where the word may be Khmer, its readings come first, and this waits behind the button.
    if(!expansions.length)for(const option of api.translations(row,t))
      if(!extras.some(c=>c.text===option.text))extras.push({...option,lookupOnly:!isEnglish(t.choices[0])});
    // Why the page reads the word so stands across from the sentence. Where no meaning is known, its button says it.
    const first=api.selected({...t,selected:0}),hint=row.hints.get(t)||'';
    const why=!hint&&meaningOf(first.text)&&!PLAIN.test(first.reason)?first.reason:'';
    const about=why||row.explained?.has(t)&&!hasKhmer(hint)&&!hint.startsWith('The readings')?first.text:'';
    offer={clue:hint||why,about:hasKhmer(about)?about:'',english:api.translations(row,t).length?t.choices.find(c=>c.kind==='english'&&c.reason==='Likely English'):null,suggestion:api.reviewSuggestion(row.parts,t),extras,
      advice:api.reviewAdvice(row,t),expansions,order:[],revealed:false};
    renderOptions(t);
    editor.classList.add('is-entering');
    editor.hidden = false;
    placeEditor();
    $('close').focus({preventScroll:true});
    editor.scrollIntoView({block:'nearest'});
  }
  // What the page offers for the open word is asked for once. The readings then stay, each in its place, whatever is chosen
  // while the editor is open.
  let offer;
  function renderOptions(t){
    const {suggestion,extras,advice,expansions}=offer;
    const held=$('options').contains(document.activeElement)&&document.activeElement.dataset.use;
    const notes=[offer.clue,offer.revealed&&advice?.lookupNote].filter(Boolean).map(s=>said(s,'context')).join(' ');
    $('clue').replaceChildren(...(notes&&offer.about?[Object.assign(element('span',offer.about),{lang:'km'}),' · ']:[]),notes);
    $('clue').hidden=!notes;
    $('resetWord').hidden=!t.changed;
    const items=[];
    const personal=saved.filter(r=>r.word===t.raw),kept=text=>personal.some(r=>r.text===text&&!r.suggested&&!r.written);
    const repeat=extras.find(option=>option.kind==='repeatChoice');
    const current=displayChoice(t);
    // A star is offered wherever a default can stand, on the word as typed too: a name may be meant to stay as it is.
    const canStar=api.openToDefault(t);
    $('starHint').hidden=!canStar;
    const known=new Set([t.raw,...t.choices.filter(c=>!isEdit(c)||c.suggested).map(c=>c.text),
      ...personal.map(r=>r.text).filter(kept),...expansions.flatMap(c=>[c.text,c.gloss]),...extras.map(c=>c.text)]);
    function updateSave(){
      const text=$('replacement').value.trim();
      const draft=$('draftPronunciation');
      draft.replaceChildren();
      if(text!==current.text){
        appendPronunciation(draft,text);
        appendMeaning(draft,text);
      }
      const exists=known.has(text)||api.catalogued(t.raw,text);
      $('applyReading').disabled=!text||text===current.text;
      $('saveReading').disabled=!text||exists;
      $('saveReading').title=exists?T('Already among the readings'):T('Use it here and save it');
      $('saveError').textContent='';
    }
    $('replacement').oninput=updateSave;
    updateSave();
    function optionButton(option,index) {
      const btn=element('button','','btn btn-ghost');
      btn.type='button';
      const reason=option.text===repeat?.text?repeat.reason:option===advice?.choice?advice.reason:option===suggestion?
        'Possible short form. Nearby Khmer words support checking this reading.':
        option.kind==='custom'&&!option.suggested?(kept(option.text)?'Saved reading':'Your reading'):option.reason;
      const expansion=expansions.find(c=>c.text===option.text);
      const value=expansion?.gloss||option.text;
      btn.dataset.use=value;
      const spelling=element('span',value);
      if(/[ក-៿]/u.test(value))spelling.lang='km';
      btn.setAttribute('aria-pressed',String(current.text===value));
      const heading=element('div','','option-heading');
      heading.append(spelling);
      btn.append(heading);
      appendPronunciation(heading,value);
      const english=expansion?.text||(option.text===t.raw&&expansions.map(c=>c.text).join(' / '));
      if(english){
        const line=element('span',english,'option-detail');
        line.lang='en';
        (expansion?btn:heading).append(line);
      }
      if(!expansion||option.kind==='spelling'){
        const why=option.text===t.raw&&expansions.length&&option.kind!=='review'?T('Keep the original spelling'):
          option===offer.english?T('English'):said(reason,option.kind);
        // What a reading means says more than why it is possible, which a pointer still finds. What was asked for, or is the
        // visitor's own, says so all the same.
        const meaning=appendMeaning(btn,value),base=/^Khmer for “(.+?)”/.exec(reason)?.[1];
        // A suggestion that is in use now is still the same suggestion, so that nothing grows when it is chosen.
        const from=extras.find(o=>o.text===option.text)??option;
        const asked=[repeat,advice?.choice,suggestion].some(o=>o?.text===option.text)||
          ['custom','saved'].includes(from.kind)||extras.includes(from)&&from.kind!=='translation';
        const told=meaning&&!asked&&(!base||covers(meaning,base));
        if(told)btn.title=why;
        else{
          const note=element('small');
          // Italics are for Latin letters only.
          note.append(...why.split(/([\u1780-\u17ff]+)/).filter(Boolean).map(s=>hasKhmer(s)?Object.assign(element('span',s),{lang:'km'}):s));
          btn.append(note);
        }
      }
      btn.onclick=()=>inPlace(()=>expansion||index===undefined?applyReading(value,expansion||option.kind==='saved'?undefined:reason):choose(index));
      let item=btn;
      if(expansion||canStar){
        item=element('div','','option-row');
        const action=element('button','','icon-btn');
        action.type='button';
        action.dataset.use=(expansion?'EN ':'star ')+option.text;
        if(expansion){
          action.textContent='EN';
          action.title=T('Use English “{word}”',{word:option.text});
          action.setAttribute('aria-label',action.title);
          action.setAttribute('aria-pressed',String(current.text===option.text));
          action.onclick=()=>inPlace(()=>applyReading(option.text));
        }else{
          const marked=defaults.get(t.raw)===option.text;
          action.append(ICONS.star());
          action.title=marked?T('Clear default')+' · '+option.text:option.text===t.raw?T('Always keep “{word}” as typed',{word:t.raw}):T('Always use this for “{word}”',{word:t.raw})+' · '+option.text;
          action.setAttribute('aria-label',action.title);
          action.classList.add('default-toggle');
          action.setAttribute('aria-pressed',String(marked));
          action.onclick=()=>inPlace(()=>toggleDefault(t,option.text));
        }
        item.append(btn,action);
      }
      item.reading=value;
      if(option===suggestion||(!repeat&&advice?.prefer&&option===advice.choice))items.unshift(item);
      else items.push(item);
      return btn;
    }
    // A dictionary word that only sounds like a common English one waits behind the button, too.
    const guess=option=>Boolean(t.choices[0].common&&option.dictionary&&option!==api.selected(t)&&!offer.revealed);
    // The selected expansion is retained as a custom edit. Its original
    // card already represents both languages, so do not create a duplicate.
    for(const [index,option] of t.choices.entries()){
      if(isEdit(option)&&expansions.some(c=>c.gloss===option.text)||guess(option))continue;
      optionButton(option,index);
    }
    const deferred=t.choices.filter(guess);
    for(const option of [...expansions,...extras]){
      if(t.choices.some(c=>c.text===option.text))continue;
      if(option.lookupOnly&&!offer.revealed)deferred.push(option);
      else optionButton(option);
    }
    // A saved duplicate must not reveal a deferred choice before lookup.
    const offered=new Set([...t.choices,...expansions,...extras].map(c=>c.text));
    for(const {text,suggested} of personal){
      if(!api.catalogued(t.raw,text)&&!expansions.some(c=>c.gloss===text)&&!offered.has(text))optionButton({text,kind:'saved',reason:suggested?'Your default':kept(text)?'Saved reading':'Your reading'});
    }
    const rank=item=>{const i=offer.order.indexOf(item.reading);return i<0?offer.order.length:i};
    items.sort((a,b)=>rank(a)-rank(b));
    offer.order=items.map(item=>item.reading);
    if(!offer.revealed&&(deferred.length||advice?.lookupNote)){
      const lookup=element('button',T('Show more readings'),'btn btn-ghost');
      lookup.type='button';
      lookup.onclick=()=>inPlace(()=>{
        offer.revealed=true;
        renderOptions(t);
        placeEditor();
        if(!deferred.length||!focusOption(deferred[0].text))$('replacement').focus({preventScroll:true});
      });
      items.push(lookup);
    }
    $('options').replaceChildren(...items);
    if(held&&!focusOption(held))$('close').focus({preventScroll:true});
  }
  function focusOption(use){
    const button=[...$('options').querySelectorAll('button')].find(b=>b.dataset.use===use);
    button?.focus({preventScroll:true});
    return Boolean(button);
  }
  function choose(index,note) {
    const t=active;
    if(t.choices[index].text===starred(t))follow(t);
    else {
      t.selected=index;
      t.changed=true;
      delete t.before;
    }
    afterChoice(undefined,note);
  }
  $('close').onclick=()=>closeEditor();
  // After a click on plain text, the key goes to the page.
  document.addEventListener('keydown',e=>{
    if (active && e.key==='Escape' && !e.isComposing && (words.contains(e.target) || e.target===document.body)) {
      e.preventDefault();
      closeEditor();
    }
  });
  // Releasing a selection outside the editor can click a common ancestor.
  // Remember only the originating press. Never cancel native text selection.
  let editorPress=null;
  document.addEventListener('pointerdown', e=>{
    editorPress=e.button===0&&editor.contains(e.target) ? e.pointerId : null;
  },true);
  document.addEventListener('pointercancel', e=>{
    if (editorPress===e.pointerId) editorPress=null;
  },true);
  document.addEventListener('click',e=>{
    const inside=editorPress!==null&&e.detail > 0&&(e.pointerId==null||e.pointerId===editorPress);
    editorPress=null;
    if (inside) return;
    if (active && !e.composedPath().some(n=>n===editor || n.matches?.('.lemma-card'))) closeEditor(false);
  });
  const refit=()=>{fitCards();placeEditor()};
  window.addEventListener('resize',refit);
  document.fonts?.addEventListener('loadingdone',refit);
  $('custom').onsubmit=e=>{
    e.preventDefault();
    if(active)inPlace(()=>enter(e));
  };
  function enter(e){
    const text=$('replacement').value.trim();
    if(!text){
      $('saveError').textContent=T('Enter a reading.');
      $('replacement').focus();
      return;
    }
    let note;
    if(e.submitter===$('saveReading')){
      $('replacement').oninput();
      if($('saveReading').disabled){
        $('saveError').textContent=T('This reading is already available.');
        return;
      }
      try {
        const already=saved.some(r=>r.word===active.raw&&r.text===text&&!r.suggested&&!r.written);
        addSaved([files.validate(active.raw,text)],true);
        note=!already?T('Reading saved in this browser.'):T('This reading is already saved.');
      } catch(error){
        $('saveError').textContent=T(error.message);
        $('replacement').focus();
        return;
      }
    }
    applyReading(text,undefined,note);
    // The button that was pressed has nothing left to do. The focus goes to the reading, and stays in a field where it was.
    if(document.activeElement!==$('replacement'))focusOption(text)||focusOption('EN '+text)||$('close').focus({preventScroll:true});
  }
  $('resetWord').onclick=()=>{
    if(!active)return;
    inPlace(()=>{
      clearEdits(active);
      afterChoice();
    });
    focusOption(displayChoice(active).text)||$('close').focus({preventScroll:true});
  };
  function clearEdits(t){
    t.choices=t.choices.filter(c=>!isEdit(c));
    follow(t);
  }
  function isEdit(c){return c.kind==='custom'||c.kind==='expansion'}
  // A suggestion of the page keeps its explanation when it is chosen. Only what the visitor wrote is called theirs.
  function applyReading(text,suggestion,note) {
    if (!active || !text) return;
    if(text===starred(active)){
      follow(active);
      return afterChoice(undefined,note);
    }
    let index=active.choices.findIndex(c=>c.text===text);
    if(index<0) {
      index=active.choices.length;
      const expansion=api.englishOptions(messageFor.get(active),active).some(c=>c.text===text||c.gloss===text);
      active.choices[index]=expansion?{text,kind:'expansion',reason:'English abbreviation'}
        :{text,kind:'custom',reason:suggestion||'Your reading',suggested:Boolean(suggestion)};
    }
    choose(index,note);
  }
  function update(reset=false) {
    const input=source.value;
    const next=api.read(input);
    if(!reset)api.retainChoices(parts,next);
    parts=next;
    $('actionLive').textContent='';
    editable=parts.filter(t=>t.choices);
    $('clearBtn').hidden=!input;
    if (!input || reset) $('filter').checked=false;
    shown=chunk;
    showOutput();
    showWords();
  }
  // Typing, as opposed to pasting, dropping, or a button of the page.
  const typed=()=>{rest=performance.now()+PAUSE;update()};
  source.addEventListener('input',e=>{
    if(e.isComposing)return;
    if(/^(insertText|insertLineBreak|insertParagraph|delete)/.test(e.inputType))typed();
    else {rest=0;update()}
  });
  source.addEventListener('compositionstart',()=>{clearTimeout(resting);rest=Infinity});
  source.addEventListener('compositionend',typed);
  // They stand under the cards, whose number they change. Where the whole breakdown fits the window, the page scrolls only if
  // part of it would be out of sight. Where it does not, the page scrolls along, so that they stay under the pointer.
  function keepInPlace(control,change){
    const bar=document.querySelector('.review-bar'),top=bar.getBoundingClientRect().top;
    change();
    if(bar.hidden)$('breakdown').scrollIntoView({block:'nearest',behavior:'instant'});
    else if($('breakdown').offsetHeight<=innerHeight)$('breakdown').scrollIntoView({block:'nearest',behavior:'instant'});
    else scrollBy({top:bar.getBoundingClientRect().top-top,behavior:'instant'});
    if(!control.getClientRects().length)control=[...words.querySelectorAll('.lemma-card')].at(-1);
    control?.focus({preventScroll:true});
  }
  $('filter').onchange=()=>keepInPlace($('filter'),()=>{shown=chunk;showWords()});
  $('more').onclick=()=>{const first=shown;shown+=chunk;showWords();words.querySelectorAll('.lemma-card')[first]?.focus()};
  $('reset').onclick=()=>keepInPlace($('filter'),()=>update(true));
  $('spacing').onchange=showOutput;
  for(const text of EXAMPLES){
    const button=element('button',text,'btn btn-sm btn-ghost');
    button.type='button';
    button.onclick=()=>{
      source.value=text;
      update();
      source.focus();
      source.setSelectionRange(text.length,text.length);
    };
    $('examples').append(button);
  }
  $('clearBtn').onclick=()=>{source.value='';update();source.focus()};
  $('copy').onclick=async()=>{
    const text=output.textContent;
    if(!text.trim())return;
    try {
      await navigator.clipboard.writeText(text);
      if(output.textContent!==text)return;
      showCopy(true);
      $('copyLive').textContent=T('Reading copied.');
    } catch {
      if(output.textContent!==text)return;
      const range=document.createRange();
      range.selectNodeContents(output);
      const selection=window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      status.textContent=T('Use the "Copy" command on your device to copy the selected reading.');
    }
  };
  $('translate').onclick=()=>{
    const url=api.translationURL(output.textContent,$('language').value);
    if(url)window.open(url,'_blank','noopener,noreferrer');
  };
  // Another language: what this script has drawn is drawn again. An open word stays open.
  window.KhmerTexts.onChange(()=>{
    showTheme(root.getAttribute('data-theme'));
    const open=active?.start;
    closeEditor(false);
    showSaved();
    showOutput();
    showWords();
    $('readingNone').textContent=nothingRead(output.textContent);
    const card=open!==undefined&&[...visibleCards].find(([,t])=>t.start===open);
    if(card)openWord(card[1],card[0]);
  });
  update();
  if(document.readyState==='complete')fetchDictionaries();
  else addEventListener('load',fetchDictionaries,{once:true});
})();
