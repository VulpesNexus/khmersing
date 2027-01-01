import {transcription,spellOut,listedExpansions,knownExpansion} from './guide.mjs';
import {addReadings,keepLatin} from './lookup.mjs';
import {fold,createMatcher,shortened} from './variants.mjs';
import {tokenize,phraseHints,proposeBreaks} from './mixed.mjs';

// Local cues, never a probability. Markers can be overridden one occurrence at a time.
const words = text => new Set(text.split(/\s+/));
const english = words("jam sin cup kit salt hot red car city bat mix roll pet bus van sea bee fan no way any number name sun big need small nice tea a an the this that is was are it be if on off for to from in of at but and do does did done by your you i me my mine he him her she we us them they our their his its with so when what how why who where here there all can could should would will not yes just really please very ten teas good great new happy birthday christmas year day also everyone have has had love luv luvv miss hope wish sorry alone forever like always much want give thanks thank hi hello helo top post free admin admine spp react page story comment cmt see chat help add public family friend friendship friends again meeting meet boy babe baby bbe gift buy real sad cry far now sis cute cool people shirt song skin team mean tv men man cold watch show last first next take let think say know eat rice read keep going tell right dont don't i'm it's you're today time life call brother person drink coffee milk music old club reply ok okay best bestie too english about play game make work home only computer screen warm money pm am move still turn kind understand date before after talk sleep means word language speaking phone link code email hoped pass water tonight look dog clock lot or black green blue said feeling been long send makes everything another get looking message tired dinner camera takes");
const collision = words('mean men tea team tv man min bat ban mix song love sin kit ah am b o a ha chat year boy for post you lov khmer his mom so see gift touch jam take top miss her king hi coffee day much sin he how no by tea lee say win to');
const englishPhrases = ['chao ni ma','red flag','water festival','straight looking','my short bio','banh mi','banh duk','speak up','first of all','to phnom penh','in phnom penh','from phnom penh','koh rong','tuk tuk','chit chat','jit compiler','jit compilation','watching tv','on the team','the ban','a ban','my kit','the bat','the jam','the mix','tea break','the man','in a minute','my jam','bread and jam','i like jam','love jam','i mean it','you are','what a','you know','i can see','phnom penh city','you mean it','i love you','love you','top fan','free post','for me','with me','thank you','happy new year','this year','new year','last year','next year','i mean','you mean','what does','what do','does that mean','that mean','that means','it mean','the mean','so mean','mean to','to me','let me','keep going','my boy','wish me','hey man','on tv','the tv','watch tv','tv show','green tea','milk tea','iced tea','hot tea','black tea','some tea','drink tea','coffee or tea','my team','our team','team work','tea time','tea and','of tea','i am','a man','a song','my song','this song','the song','the team','do you','i miss','miss you','merry christmas','time to','going to','top fans','add story','this post','him always','in dreams','hope we','help me','good night','so much','ban me','jam session','five min','in english','in khmer','in the','a min','ten min','hi there','i think','i know','i can','i have','b team','plan b','vitamin b','no thanks'];
const weak=words('b o c k y gg m s k u r j l p');
const hardEnglish=words('the a an that this these those what of is are i my our your their his and on on to with or drink watch some hello hey thanks');
const topic=words('tv team tea mean men min bat ban man mix kit song');
const broad=words('sok dong po ha na b o tea min ng ss ah eng lea mor pin ne bor sa kan kg pyul vhin pkhoch chmus tpea dgg menn ko tix sit je ta lov em tnom');
const kinds = {literal:'Original spelling', english:'Likely English', context:'From context', exact:'Listed spelling',
  review:'Possible reading', split:'Possible word breaks', stretch:'Repeated letters', swap:'Swapped letters',
  apostrophe:'Apostrophe variant', repeat:'Possible repetition', unknown:'Unrecognized', custom:'Your choice'};

// Some forms act as either words or particles. A long vowel or final
// consonant alone is not enough evidence to change an English word.
const commonEnglish = words('blackmail speak paycheck staff ring ticket tickets tiktok compiler feel feels lost knew idol video lyrics vlog album channel bro boss remix stream music spotify replay club finally wow omg cute fan legend amazing thanks comment support respect official favorite beautiful awesome super drop pink sweet team no yes cuz');
const sharedEnglish = words('banh bot due bit jet arch mit dos ma pa kg lung riel pu jo');
// These spellings can also be names, English words, or initials.
const possibleNames=words('tvr tvrr chb kbt dhg dle snpjit snbjit snpbesd snpbsd mdea mdel snya velea moang kleng lhut kner joub kmeang venh dombog chlat komdor sdach toch chir somleng kapea krop kdet mukh rouch klorng nguy pdom tlorb tenh ngeak klaj jrek pkae barom tim zei zeii smai phei phey tlai denh chgol pkan knr lngong chhop thouck jkea ppler ngub songsai khus ahnit arn jarek trung kdor kapit klean jrik jnus hov mex sorb ngit');
const crossLanguage = words('key pot torn bros ros rong peak em tuk chit bak mn b o ahh nah na ha');
const finalCue = words('ot ort te teh dea dae der men nas pong pg phg hx hz hy ដែរ ទេ អត់');
// Include dictionary forms so spelling variants share the same boundary.
const clauseEnd=words('hai hey na nah nha jas ja jah bat baat somtus somtos ដែរ ហើយ ផង ទេ អត់ ចាស បាទ សុំទោស');
const clauseStart=words('tae ber baeu pontae proh prus pros dochneh hay hz hx hy haey jeng jg kom min ot ort pel baat bat jah jas តែ បើ ប៉ុន្តែ ព្រោះ ហើយ ខ្ញុំ គេ គាត់ យើង អ្នក ឯង នាង លោក អូន បង');
const people = words('ke o oun b bong nh knh yg kort nek neak nak hg anh');
const together = words("knr knea kn k'nea knia knear គ្នា");
// A new sentence or a line break ends the scope. Do not skip into the next message.
const ending = /^[\r\n\u2028\u2029.!?…។៕]|^\p{Extended_Pictographic}/u;
// Check both sides of a construction before falling back to a count,
// an isolated word, or an English homograph.
const addressee=words('nek nak neak nk អ្នក');
const reflexive=words('eg eng ឯង');
const speaks=v=>/^(?:yy|yey|niyeay|brab|prab)$|(?:និយាយ|ប្រាប់)$/u.test(v);
const dispute=words('chlus chhlos ឈ្លោះ');
const demand=words('tea tear ទារ');
const money=words('luy លុយ');
const clockWord=words('mg mong maong moang ម៉ោង');
const howMany=words('man marn ponman ម៉ាន ប៉ុន្មាន');
const literalFirst=words('prom brb ov les perl kun tear sit');
function conversationCue(w,l,r,ll,rr,leftKhmer,priorText) {
  const key=w.key;
  const review=(text,reason)=>({text,kind:'review',reason});
  const about=(verb,person,after)=>addressee.has(person)&&
    (reflexive.has(after)||speaks(verb)||['krav','ក្រៅ'].includes(verb));
  if(key==='jes'&&r==='jos')return review('ចេះ','With jos, possibly an idiom meaning “this and that”.');
  if(key==='pi'&&about(l,r,rr))return review('ពី','About a person or from someone.');
  if(addressee.has(key)&&l==='pi'&&about(ll,key,r))
    return review('អ្នក','A person following a preposition.');
  if(['muy','moy','muoy'].includes(key)&&(people.has(r)||addressee.has(r))&&
      (dispute.has(l)||speaks(l)||(together.has(l)&&speaks(ll))||(addressee.has(r)&&reflexive.has(rr))))
    return review('ជាមួយ','May shorten “with” before a participant.');
  if(addressee.has(key)&&priorText==='ជាមួយ')
    return review('អ្នក','A participant in a conversation.');
  if(key==='ng'&&['hort','ហត់'].includes(l)&&dispute.has(r))
    return review('នឹង','Introduces what someone is tired of.');

  if(key==='banh'&&['oy','aoy','ឱ្យ'].includes(r))
    return review('បាញ់','Can mean sending money in a payment conversation.');
  if(['b','o'].includes(key)&&r==='mean'&&rr==='sit'&&!hardEnglish.has(l))
    return review(key==='b'?'បង':'អូន','A possible pronoun before a question about rights.');
  if(key==='tv'&&w.raw!=='TV'&&r==='team'&&rr==='tear'&&(!l||leftKhmer))
    return review('ទៅ','Possible movement before a demand.');
  if(key==='team'&&demand.has(r)&&
     ((leftKhmer&&['jes','ot','ort','min','bn','ban','tv','tov','ចេះ','អត់','បាន','ទៅ'].includes(l))||
      (!l&&r==='tear'&&(!rr||['oy','te','ot','luy','ឱ្យ'].includes(rr)))))
    return review('ទាម','First part of ទាមទារ (demand).');
  if(demand.has(key)&&l==='team'&&leftKhmer)
    return review('ទារ','Second part of ទាមទារ (demand).');
  if(key==='tear'&&money.has(r)&&!hardEnglish.has(l))
    return review('ទារ','May mean asking for money back.');
  if(key==='song'&&((money.has(r)&&!['nas','mes','klg','klang'].includes(rr)&&!hardEnglish.has(l))||(l==='tha'&&['kjey','ខ្ចី'].includes(ll))))
    return review('សង','A loan or money nearby may indicate repayment.');
  if(key==='mean'&&r==='sit'&&['ey','avey','tver','អី','អ្វី'].includes(rr))
    return review('មាន','A question about having the right to act.');
  if(key==='sit'&&leftKhmer&&['mean','mien','មាន'].includes(l)&&['ey','avey','tver','អី','អ្វី'].includes(r))
    return review('សិទ្ធិ','A question about a right or entitlement.');
  if(key==='smak'&&['jit','chet','ចិត្ត'].includes(r))return review('ស្ម័គ្រ','Part of ស្ម័គ្រចិត្ត (voluntarily).');
  if(key==='kun'&&['jpeak','jpek','jompeak','ជំពាក់'].includes(l))
    return review('គុណ','Part of ជំពាក់គុណ (owe gratitude).');
  if(key==='ov'&&people.has(r)&&leftKhmer)return review('ឪ','Possible informal reference to a father.');
  if(key==='min'&&r==='prom'&&!/^\d+$/.test(l)&&!hardEnglish.has(l)&&!['video','night','dress'].includes(rr))
    return review('មិន','Possible negative before an expression of consent.');
  if(key==='prom'&&leftKhmer&&['min','mn','ort','ot','khom','មិន','អត់'].includes(l))
    return review('ព្រម','Willingness to do something.');
  if(key==='tdel'&&leftKhmer&&['min','ot','ort','mn','មិន','អត់'].includes(l))
    return review('ដែល','A negative before this word may mean “never”.');
  if(key==='tbung'&&l==='pi')return review('ដំបូង','Part of ពីដំបូង (from the start).');
  if(key==='roll'&&['tgaii','tngai','ngai','thngai','ថ្ងៃ'].includes(r))
    return review('រាល់','Before a day, this may mean “every”.');
  if(key==='brb'&&(people.has(r)||['pleam','tic','tix','phg','ផង','ភ្លាម'].includes(r))&&
     (leftKhmer||['b','o','kom'].includes(l)))
    return review('ប្រាប់','Possible shorthand for telling someone.');
  if(['na','nah'].includes(key)&&l==='perl'&&priorText==='ពេល')return review('ណា','A question about when.');
  if(key==='perl'&&['na','nah','ណា'].includes(r))return review('ពេល','A question about when.');
  if(key==='moa'&&speaks(l))return review('មក','A possible direction or invitation to speak.');
  if(key==='les'&&['khernh','kernh','khern','ឃើញ'].includes(l))
    return review('លេស','Possibly a noun for an excuse.');
  if(key==='ter'&&r==='ka'&&['job','hx','hz','nv','te','ហើយ','ចប់'].includes(rr))
    return review('ធ្វើ','Part of ធ្វើការ (work).');
  if(key==='mg'&&howMany.has(r)&&/^\d+(?:jnam|khae)$/.test(rr)&&leftKhmer)
    return review('ម៉ង','May emphasize the previous phrase before a duration.');
  if(key==='man'&&l==='mg'&&priorText==='ម៉ង'&&/^\d+(?:jnam|khae)$/.test(r))
    return review(w.raw,'Uncertain word before a duration.');
  if(key==='mg'&&howMany.has(r)&&!/^\d+$/.test(l)&&!hardEnglish.has(l))
    return review('ម៉ោង','May ask what time.');
  if(key==='man'&&clockWord.has(l)&&leftKhmer)
    return review('ម៉ាន','A question about the hour.');
  if(['job','chob'].includes(key)&&clockWord.has(r)&&howMany.has(rr)&&!hardEnglish.has(l))
    return review('ចប់','A time question can refer to finishing.');
  if(key==='mg'&&/^\d+$/.test(l))return {text:w.raw,kind:'literal',reason:'Possible unit after a number.'};
  if(key==='jam'&&leftKhmer&&['min','ot','ort'].includes(l)&&!hardEnglish.has(r))
    return review('ចាំ','Possible verb “remember” after a negative.');
  if(key==='tv'&&['bn','ban'].includes(l)&&['min','ot','ort'].includes(ll)&&r&&w.raw!=='TV'&&!hardEnglish.has(r)&&!['series','screen','news','shows','channel'].includes(r))
    return review('ទៅ','A movement or action following a negated verb.');
}

// Keep ambiguous initials out of fuzzy matching. A location marker supports
// the place reading. English prose and isolated initials retain their spelling.
const placeNames=new Map([
  ['sr',['សៀមរាប','Siem Reap']],['pp',['ភ្នំពេញ','Phnom Penh']],['shv',['ក្រុងព្រះសីហនុ','Sihanoukville']],
  ['ttp',['ទួលទំពូង','Tuol Tumpung']],['bkk',['បឹងកេងកង','Boeng Keng Kang']],['kps',['កំពង់សោម','Kampong Som']],
  ['bmc',['បន្ទាយមានជ័យ','Banteay Meanchey']],['kpc',['កំពង់ចាម','Kampong Cham']],['kpt',['កំពត','Kampot']],['omc',['ឧត្តរមានជ័យ','Oddar Meanchey']],
  ['pvh',['ព្រះវិហារ','Preah Vihear']],['svr',['ស្វាយរៀង','Svay Rieng']],['rtk',['រតនគិរី','Ratanakiri']],['mdk',['មណ្ឌលគិរី','Mondulkiri']]
]);
// These mean something else, or nothing, unless a word before them leads to a place.
const onlyAfterMarker=words('sr kps bmc kpc kpt omc pvh svr rtk mdk');
const placeMarkers=words("tv tov nv nov mk mok mor pi dol kbea kbae k'bea khet srok krong kron នៅ ទៅ មក ពី ដល់ ក្បែរ");
const flightWords=words('air airport flight flights flying fly arrive depart departing transit bangkok thai thailand boarding ticket tickets');
const wifeHint='Wife or “wifey”. This can be affectionate and does not establish marital status.';
// Validate saved spellings against the same joined units the editor can show.
// Context still determines whether a phrase is actually joined in a message.
export function isJoinedSpelling(raw){
  const key=fold(raw.replace(/ +/g,' '));
  return key==='chip-mong'||!!district(key)||key==='som rok'||/^ko +hk$/.test(raw)||compounds.has(key);
}
function district(key){
  const m=/^(bkk|ttp)[ -]?([123១២៣])$/.exec(key);
  if(!m)return;
  const n='123១២៣'.indexOf(m[2])%3+1;
  if(m[1]==='ttp'&&n>2)return;
  return [m[1],n];
}
function quantityAfter(input,end){
  return /^(?:[.,:][0-9០-៩]|[$%៛]|[០-៩]|[ \t]+(?:days?|nights?|hours?|tickets?|people|rooms?|usd|dollars?|km|minutes?)\b)/iu.test(input.slice(end,end+24));
}
function placeOptions(w,l,r,ll,rr,previous,prior,input,add){
  const area=district(w.key);
  if(area&&quantityAfter(input,w.end)){
    add(w.raw,'literal','Possible quantity after an abbreviation.');
    return;
  }
  const code=area?area[0]:w.key;
  if(code==='btb'){
    const near=placeMarkers.has(l)&&previous?.raw!=='TV'&&/[\u1780-\u17ff]/u.test(selected(previous).text)||/(?:ទៅ|នៅ|មក|ក្បែរ|ដល់)$/u.test(l);
    if(!near)add(w.raw,'review','Could be Battambang, Boeung Trabek or initials. Check the location.');
    add('បាត់ដំបង','review','Battambang. Could also be Boeung Trabek.');
    add('បឹងត្របែក','review','Boeung Trabek.');
    add(w.raw,'literal');
    return;
  }
  const place=placeNames.get(code);
  if(!place)return;
  const name=place[0]+(area?'ទី'+'១២៣'[area[1]-1]:'');
  const label=place[1]+(area?' '+area[1]:'');
  const hint=label+(code==='bkk'&&!area?'. Check for Bangkok in travel contexts.':'.');
  const travel=[ll,l,r,rr].some(t=>flightWords.has(t));
  const local=(placeMarkers.has(l)&&previous?.raw!=='TV'&&previous?.raw!=='NOV')||
    /(?:ទៅ|នៅ|មក|ក្បែរ|ដល់)$/u.test(l);
  if(onlyAfterMarker.has(code)&&(!local||!['khet','srok','krong','kron'].includes(l)&&!/[\u1780-\u17ff]/u.test(selected(previous).text)))return;
  const route=['and','or','to'].includes(l)&&district(ll)&&selected(prior).kind==='review';
  const english=(hardEnglish.has(l)&&!route)||['in','at','near','visit','from','into'].includes(l);
  const family=code==='pp'&&!local&&!travel&&!english&&(
    (['mean','mien','មាន'].includes(l)&&['nv','nov','hz','hx','នៅ','ហើយ'].includes(r))||
    ['pd','bdey','ប្តី','sl','slanh','sml','nik','nirk','nerk','ស្រឡាញ់','នឹក'].includes(l)||
    ['rbos','robos','bos','របស់'].includes(r)||
    (w.raw==='pp'&&['b','bong','nh','knh','oun'].includes(r)));
  if(family)add('ប្រពន្ធ','review',wifeHint);
  else if(travel||english)add(w.raw,'english','Keep the place or travel abbreviation as written.');
  else if(local||area)add(name,'review',hint);
  else add(w.raw,'unknown','An abbreviation needs context. Check the alternatives.');
  add(name,'review',hint);
  if(code==='pp')add('ប្រពន្ធ','review',wifeHint);
  add(w.raw,'literal');
}

function busyOptions(w,l,r,rr,add){
  const busy='In chat, bc often means “busy”.';
  const because='Can introduce a reason (“because”).';
  const context=people.has(l)||['ot','ort','min','pel','kom','ឯង','បង','អូន','ខ្ញុំ'].includes(l)||
    ['pek','nas','klang','klg','ot','ort','te','teh','hx','hz','ពេក','ណាស់','អត់'].includes(r);
  if(/^\d+$/.test(l)||/^\d+$/.test(r)||hardEnglish.has(l)||hardEnglish.has(r)||l==='in'||r==='of')
    add(w.raw,'literal','Possible English abbreviation or date.');
  else if(context||(r==='ey'&&rr==='ke'&&w.raw!=='BC'))add('រវល់','review',busy);
  else if(people.has(r)&&['ot','min','ort','mean','tver','jg','sl'].includes(rr))
    add('ពីព្រោះ','review',because);
  else if(w.raw!=='BC'&&(!l&&!r||people.has(r)||l==='today'||r==='today'))add('រវល់','review',busy);
  else add(w.raw,'literal','Possible initials or English shorthand.');
  add('រវល់','review',busy);
  add('busy','spelling','English expansion.');
  add('ពីព្រោះ','review',because);
  add(w.raw,'literal');
}

// Only the full name protects mong. The same spelling also expresses time.
// A form of address also occurs as a name and as English “point of view”.
function addressOptions(w,l,r,ll,previous,atEnd,add){
  const key=w.key;
  if(key==='meas'){
    if(selected(previous).text!=='ពៅ')add(w.raw,'literal','Possible part of a name.');
    add('មាស','review','Possible endearment after ពៅ.');
    return;
  }
  const address=(w.raw==='pov'&&(['kbea','therb','orb','ah','snpjit','ter','krob','slanh','oy'].includes(l)||['ery','krob','snpjit','ah','rbos'].includes(r)))||
    (atEnd&&w.raw==='pov'&&((l==='nv'&&ll==='bay')||(l==='ng'&&ll==='pel')))||
    (atEnd&&w.raw==='pov'&&l==='nov'&&ll==='home')||
    ['na','nah','kon','oun','o','sl','nik','peak','ពាក្យ','ណា','អូន'].includes(l)||
    ['bong','oun','បង','អូន'].includes(r)||
    (atEnd&&['say','tell','do'].includes(ll)&&['something','me'].includes(l));
  const name=!address&&(w.raw!==key||['thanks','tell','know','meet','called','named'].includes(l));
  const pair=key==='povmeas'||r==='meas';
  const english=w.raw==='POV'||['my','your','our','his','her','their','from','the','a','this'].includes(l);
  if(english||name||(!address&&!pair))
    add(w.raw,english?'english':'literal','Possible initials, point of view, or a name.');
  add(key==='pov'?'ពៅ':'ពៅមាស','review','May be an affectionate address. Check the tone and whether this is a name.');
}

// Keep homographs local to the action, its object, or a nearby quantity.
// A repeated spelling can have two grammatical roles in one request.
function replyChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,next){
  const k=w.key;
  const guess=(text,reason)=>({text,kind:'review',reason});
  if(['jg','jng'].includes(k)&&l==='ban'&&['jg','jng','jong','ចង់'].includes(ll)&&['del','dae','dea'].includes(r))
    return guess('ចឹង','May refer back to the thing wanted.');
  if(k==='del'&&atEnd&&ll==='ban'&&priorText==='ចឹង')
    return guess('ដែរ','Possible “too” after a request.');
  if(['jg','jng'].includes(k)&&['tver','ther','tvr'].includes(l)&&['hx','hz','tt','dak'].includes(r))
    return guess('ចឹង','May describe acting that way.');
  if(['lg','leng'].includes(k)&&['lerk','leuk'].includes(l)&&['oy','aoy','b','nh','o','ke'].includes(r))
    return guess('លែង','After “lift”, the pair may mean forgiving someone.');
  if(['lg','leng'].includes(k)&&['tver','tvr','ther'].includes(r)&&['jg','jng'].includes(rr))
    return guess('លែង','Possible promise to stop doing something.');
  if(['dea','dae','del'].includes(k)&&['somtos','somtus'].includes(l)&&['tver','tvr','ther','b','o','nh'].includes(r))
    return guess('ដែល','May introduce the reason for an apology.');
  if(k==='jg'&&l==='heh'&&atEnd&&leftKhmer)return guess('ចឹង','May mean “like that”.');
  if(k==='heh'&&leftKhmer&&(r==='jg'||atEnd&&['te','ot','ban','jg','tt'].includes(l)))
    return guess('ហេ៎','Possible ending in a question or informal reply.');
  if(k==='thea'&&['klun','kloun','sokpeab'].includes(r))
    return guess('ថែ','May mean taking care of yourself or your health.');
  if(k==='thea'&&['merl','mer'].includes(l)&&people.has(r))
    return guess('ថែ','Possible expression for looking after someone.');
  if(['b','o'].includes(k)&&next?.raw==='kg'&&['louk','luk','hv'].includes(rr))
    return guess(k==='b'?'បង':'អូន','Possible subject before a bedtime expression.');
  if(w.raw==='kg'&&(['chab','jol','pel'].includes(l)||
      (['louk','luk','hv','kom'].includes(r)&&(people.has(l)||['dea','mailuv','nguy'].includes(l)))||
      (people.has(l)&&l===r&&['miss','sdab'].includes(rr))))
    return guess('គេង','Possible reference to sleep.');
  if(k==='chab'&&['kg','keg','keng','ngerb'].includes(r))
    return guess('ឆាប់','May mean soon or early.');
  if(['louk','luk'].includes(k)&&['គេង','ដេក'].includes(priorText))
    return guess('លក់','May refer to falling asleep.');
  if(k==='louk'&&r==='pon marn')return guess('លក់','Possible sale price.');
  if(k==='jab'&&l==='dol'&&ll==='rean')return guess('ចប់','Possibly finishing school.');
  if(k==='yu'&&['luv','love'].includes(l)&&r==='so'&&rr==='much')
    return {text:w.raw,kind:'english',reason:'Likely English “you” in a declaration of affection.'};
  if(['snp','np'].includes(l)&&['jit','bsd','bsdd'].includes(k)&&priorText!=='សំណព្វ')
    return {text:w.raw,kind:'literal',reason:'Possible technical initials.'};
  if(k==='snp'&&w.raw!=='SNP'&&!next?.phrase&&['jit','bsd','bsdd'].includes(next?.raw))
    return guess('សំណព្វ','May mean beloved before a word for heart.');
  if(w.raw==='np'&&next?.raw==='jit'&&!next.phrase&&leftKhmer)
    return guess('សំណព្វ','Possibly a shortened endearment.');
  if(k==='bsdd'&&l==='snp'&&priorText==='សំណព្វ')return guess('បេះដូង','Possible emphatic spelling of heart.');
  if(k==='mek'&&l==='krom')return guess('មេឃ','Possibly the sky above.');
  if(k==='dey'&&['ler','លើ'].includes(l))return guess('ដី','May refer to the ground.');
  if(k==='yrk'&&['tv','tov'].includes(l)&&['bn','ban'].includes(r))
    return guess('យក','Possible request to pick something or someone up.');
  if(w.raw==='brb'&&(l==='kron'&&atEnd||r==='tha'&&leftKhmer||r==='ah'&&rr==='bong'||l==='home'&&people.has(r)))
    return guess('ប្រាប់','May mean telling someone.');
  if(k==='jeje'&&w.raw!=='JEJE'&&['kom','chob','chb','khg'].includes(r))
    return guess('ចែចែ','Possible familiar address before a request.');
  if(k==='je'&&(['bart','bat'].includes(l)&&priorText==='បាទ'&&atEnd||['nr','nrr'].includes(l)&&r==='nr'))return guess('ចែ','Possible address after an acknowledgement.');
  if(/^bart+$/.test(k)&&!l&&w.raw!==w.raw.toUpperCase()&&['je','bae','jeng','pov'].includes(r))
    return guess('បាទ','Possible polite reply.');
  if(k==='hv'&&w.raw==='hv'&&leftKhmer&&(['kg','keg','keng','khg','b','ke','bad'].includes(l)||['nrr','nrrr','bbe'].includes(r)))
    return guess('ហើយ','Possible final or completion particle.');
  if(/^nr+$/.test(k)&&w.raw===k&&leftKhmer&&((atEnd&&['tv','somtus','khg','hv','mor'].includes(l))||['b','o','bbe','je','ke','bsd','ounn','povmeas'].includes(r)))
    return guess('ណា','Possible softening particle in a request.');
  if(/^hah+$|^ha{2,}$/.test(k)&&w.raw===k&&leftKhmer&&(atEnd||['o','b','bbe','pov','snp','oun'].includes(r)))
    return guess('ហា','May add emphasis or represent laughter.');
  if(/^pov{2,}$/.test(k)&&w.raw===k&&leftKhmer&&atEnd)
    return guess('ពៅ','Possible affectionate address.');
  if(w.raw==='rn'&&['tv','tov'].includes(l)&&['tmr','ngerb','chab'].includes(ll))
    return guess('រៀន','May mean going to class.');
  if(k==='prs'&&w.raw!=='PRS'&&['kmean','tae','o','b'].includes(r))
    return guess('ព្រោះ','May introduce a reason.');
  if(k==='chop'&&r==='khg')return guess('ឈប់','Possible request to stop being angry.');
  if(k==='leb'&&r==='tham')return guess('លេប','Possible verb for taking medicine.');
  if(k==='tham'&&l==='leb')return guess('ថ្នាំ','Possible medicine after a verb of swallowing.');
  if(k==='mea'&&l==='je'&&r==='hg')return guess('ម៉ែ','Possible reference to a parent in an insult.');
  if(k==='jer'&&r==='jit'&&people.has(rr))return guess('ជឿ','May mean trusting someone.');
  if(k==='lanh'&&l==='chob'&&people.has(r))return guess('ស្រឡាញ់','Possible shortened form of love.');
  if(w.raw==='hzz'&&leftKhmer)return guess('ហើយ','Possible emphatic completion marker.');
  if(k==='plek'&&people.has(l)&&['klang','jit','dak'].includes(r))
    return guess('ប្លែក','May suggest a change in behaviour.');
  if(k==='ahb'&&w.raw!=='AHB'&&(['sl','ot','khom','ther','nk','tha','kuy','khos','orn','dg'].includes(r)||leftKhmer))
    return guess('អាបង','Possible familiar self-reference.');
}

function everydayChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,quantity){
  const k=w.key;
  const guess=(text,reason)=>({text,kind:'review',reason});
  if(k==='jg'&&['mnus','mnous','មនុស្ស'].includes(l)&&people.has(r))return guess('ចឹង','May describe what someone is like.');
  if(k==='jg'&&r==='banh'&&rr==='oy'&&!l)return guess('ចឹង','Possible conclusion before a transfer request.');
  if(k==='jg'&&l==='del'&&r==='orn')return guess('ចឹង','May refer to what happened.');
  if(k==='del'&&l==='cf'&&r==='jg')return guess('ដែរ','May mean “too”.');
  if(k==='muy'&&['tpae','total'].includes(l)&&(people.has(r)||r==='mnus'))return guess('ជាមួយ','Possible “with” before a person.');
  if(k==='chin'&&['mi','mii','មី'].includes(l))return guess('ចិន','Possible style of noodles.');
  if(k==='ang'&&['klun','kloun'].includes(l)&&speaks(r))return guess('ឯង','Possible reflexive before a verb of speech.');
  if(k==='som'&&l==='ng'&&ll==='beb'&&r==='ot')return guess('សម','May ask whether something is appropriate.');
  if(k==='tol'&&l==='bach'&&r==='ta')return guess('ទាល់','Possible emphasis on necessity.');
  if(k==='lvol'&&people.has(r))return guess('រវល់','May mean bothering with someone.');
  if(k==='akk'&&w.raw!=='AKK'&&(l==='plov'||l==='kleng'||(l==='tha'&&r==='me')||(!l&&r==='ot'&&!rr)))
    return guess('អាក្រក់','May mean bad, ugly or unflattering. Check the subject.');
  if(k==='kleng'&&['rk','rok'].includes(l)&&r==='akk')return guess('កន្លែង','May refer to a part or spot.');
  if(k==='tim'&&((r==='dol'&&rr==='teas')||(l==='min'&&r==='jenh')))return guess('ទើប','May indicate something that just happened.');
  if(k==='teas'&&l==='dol'&&leftKhmer)return guess('ផ្ទះ','Possible arrival at home.');
  if(k==='nhem'&&['hx','hz','hy'].includes(r))return guess('ញ៉ាំ','Possible reply about having eaten.');
  if(k==='jun'&&r==='ti'&&['3','៣'].includes(rr)&&w.raw!=='JUN'&&!hardEnglish.has(l))return guess('ជន','A third party may be involved.');
  if(k==="k'orb"&&['pek','klang','klg'].includes(r))return guess('ក្រអូប','May describe a pleasant scent.');
  if(k==='hit'&&['lerng','laeng'].includes(r)&&rr==='nhean')return guess('ហិត','Possible verb for sniffing.');
  if(k==='nhean'&&['lerng','laeng'].includes(l))return guess('ញៀន','May describe becoming hooked.');
  if(k==='lg'&&r==='rompherb')return guess('លែង','May mean no longer feeling excited.');
  if(k==='ng'&&l==='rompherb'&&r==='peak')return guess('នឹង','May introduce what elicits a feeling.');
  if(k==='man'&&speaks(l)&&r==='dg')return guess('ម៉ាន','Possible question about frequency.');
  if(k==='dg'&&l==='man'&&speaks(ll))return guess('ដង','Possible count of occurrences.');
  if(k==='sdey'&&r==='sok'&&people.has(rr))return guess('ក្តី','Possible spelling of the first part of ក្តីសុខ.');
  if(k==='tos'&&r==='hort')return guess('ទោះ','May introduce a concession.');
  if(k==='ror'&&['rerng','rg','រឿង'].includes(r))return guess('រក','Possible expression for picking a fight.');
  if(k==='aii'&&['os','thom','kiss','ngub'].includes(l))return guess('ហើយ','Possible indication of completion.');
  if(k==='haii'&&['sl','skol'].includes(l))return guess('ហើយ','Possible indication of completion.');
  if(k==='bat'&&w.raw!=='BAT'&&!l&&r==='oun')return guess('បាទ','Possible polite answer to a loved one.');
  if(k==='pros'&&['chir','cher'].includes(l)&&['work','rean'].includes(r))return guess('ព្រោះ','May introduce the cause of an illness.');
  if(k==='mg'&&l==='dol'&&/^\d+$/.test(r))return guess('ម៉ោង','Possible time after ដល់.');
  if(k==='tor'&&l==='tver'&&r==='dol')return guess('ត','May indicate continuing an activity.');
  if(k==='hr'&&((l==='bc'&&addressOnly.has(r))||(l==='b'&&ll==='brb')))return guess('ហ៎','Possible question tag.');
  if(k==='nrr'&&l==='ke'&&ll==='ey')return guess('ណ៎','May soften a question.');
  if(k==='pg'&&people.has(l)&&['merl','mer'].includes(r)&&rr==='jit')return guess('កំពុង','May describe an ongoing process.');
  if(k==='kg'&&['nguy','som'].includes(l)&&['tv','hx','hz'].includes(r))return guess('គេង','Possible reference to going to sleep.');
  if(['b','o'].includes(w.raw)&&l==='tv'&&ll==='kg'&&atEnd)return guess(k==='b'?'បង':'អូន','Possible final address.');
  if(k==='hot'&&l==='ka'&&ll==='tver'&&r==='ha')return guess('ហត់','May refer to being tired after work.');
  if(k==='sorm'&&together.has(r))return guess('សម','May refer to being a good match.');
  if(k==='ory'&&r==='me'&&rr==='lir')return guess('ឱ្យ','May introduce someone who hears something.');
  if(k==='lir'&&l==='me'&&r==='tt')return guess('ឮ','May refer to hearing something again.');
  if(k==='dl'&&r==='minh'&&people.has(l))return guess('ដល់','Possible recent arrival.');
  if(k==='bert'&&r==='mort'&&rr==='ach')return guess('បឺត','Possible idiom for kissing.');
  if(k==='brb'&&l==='thlob'&&people.has(r))return guess('ប្រាប់','May mean telling someone.');
  if(k==='tub'&&r==='ot'&&rr==='jerb')return guess('ទប់','May refer to holding back.');
  if(k==='jerb'&&l==='ot'&&ll==='tub')return guess('ជាប់','May complete an expression for holding back.');
  if(k==='lerk'&&l==='serj'&&r==='keang')return guess('ឡើង','Possible intensifier after laughing.');
  if(k==='pin'&&speaks(r)&&['jenag','jeang'].includes(rr))return guess('ពូកែ','May describe being good at talking.');
  if(k==='jom'&&['single','cute'].includes(r))return guess('ចុម','Possible startled reaction.');
  if(k==='jahh'&&addressOnly.has(r))return guess('ចាស','Possible polite answer.');
  if(k==='douy'&&l==='kr'&&r==='ta')return guess('ដោយ','Possible part of a concession.');
  if(k==='hor'&&ll==='nham'&&atEnd)return guess('ហ៎','May be a final particle. Check for a description of the food.');
  if(k==='yat'&&r==='pas')return guess('ប្រយ័ត្ន','Possible warning.');
  if(k==='ai'&&w.raw!=='AI'&&['tt','leng'].includes(l)&&r==='men')return guess('ហើយ','Possible “already” before a question.');
  if(k==='men'&&l==='ai'&&priorText==='ហើយ')return guess('មែន','May ask for confirmation.');
  if(k==='aiii'&&['hx','hz'].includes(l)&&leftKhmer)return guess(w.raw,'Possible final emphasis after ហើយ.');
  if(k==='aii'&&l==='hv'&&ll==='nham')return guess('ហើយ','Possible indication of completion.');
  if(k==='hov'&&l==='confess'&&addressOnly.has(r))return guess('ទៅ','May encourage the listener to proceed.');
  if(k==='hah'&&leftKhmer&&((l==='b'&&r==='kom')||(l==='ng'&&atEnd)))return guess('ហា','Possible final emphasis.');
  if(k==='nr'&&['hx','hz'].includes(l)&&leftKhmer)return guess('ណា','Possible reassurance.');
  if(k==='ling'&&l==='os'&&r==='pi')return guess('លីង','May emphasize a feeling of exhaustion.');
  if(k==='yeam'&&r==='tt'&&['hy','hz','hx'].includes(l))return guess('យាម','Possible reference to guard duty.');
  if(k==='plot'&&l==='pyat')return guess('ភ្លាត់','Possible warning about a slip.');
  if(k==='nhos'&&people.has(r)&&rr==='lg')return guess('ញ៉ោះ','May mean teasing someone.');
  if(k==='nguy'&&['kg','keng','dek'].includes(r))return guess('ងងុយ','Possible description of sleepiness.');
  if(k==='sol'&&['luy','លុយ','jren','chren','ច្រើន'].includes(r)&&!hardEnglish.has(l))
    return guess('សល់','May indicate what is left over.');
  if(k==='kve'&&['pherk','perk','ផឹក'].includes(l))return guess('កាហ្វេ','Possible drink after ផឹក.');
  if(k==='keo'&&/^\d+$/.test(l)&&w.raw===k&&!quantity)return guess('កែវ','Possible count of glasses.');
  if(k==='sour'&&['jes','ot','kom'].includes(l))return guess('សួរ','Possibly asking a question.');
  if(k==='pet'&&w.raw!=='PET'&&(r==='tmenh'||r==='ធ្មេញ'||priorText==='គេង'))
    return guess('ពេទ្យ','May refer to a clinician or a stay in hospital.');
  if(k==='dok'&&['teeth','tooth','tmenh','ធ្មេញ'].includes(r)&&!hardEnglish.has(l))
    return guess('ដក','May refer to pulling a tooth.');
  if(k==='kg'&&((r==='pet'&&['cher','ឈឺ'].includes(l))||(l==='na'&&ll==='smer')))
    return guess('គេង','Possible reference to sleep or a hospital stay.');
  if(k==='ptus'&&['nv','nov','នៅ'].includes(l)&&!['ke','គេ','hg','nh'].includes(r))
    return guess('ផ្ទះ','Possible location after នៅ. Check for blame instead.');
  if(k==='klon'&&reflexive.has(r))return guess('ខ្លួន','Possible reflexive expression.');
  if(k==='luk'&&(l==='dek'||(ll==='dek'&&['del','dae','ot','min'].includes(l))))
    return guess('លក់','May refer to falling asleep.');
  if(k==='prik'&&w.raw===k&&/^\d+$/.test(l))return guess('ព្រឹក','Possible time in the morning.');
  if(k==='c'&&w.raw===k&&['pherk','dek','rok','rk'].includes(l)&&leftKhmer)
    return guess('ស៊ី','May refer to eating, socializing or making a living.');
  if(k==='kok'&&l==='dak'&&leftKhmer)return guess('គុក','Possible reference to jail.');
  if(k==='kab'&&together.has(r)&&l==='tos')return guess('កាប់','Possible challenge to fight.');
  if(k==='kaj'&&l==='kom')return guess('កាច','May mean fierce or mean.');
  if(k==='chong'&&['mii','mi','មី'].includes(r)&&['sin','sen','សិន'].includes(rr))
    return guess('ឆុង','May mean preparing noodles.');
  if(k==='dam'&&['terk','tuk','ទឹក'].includes(r)&&!hardEnglish.has(l))
    return guess('ដាំ','May refer to boiling water.');
  if(k==='ring'&&['lerng','laeng','ឡើង'].includes(l)&&['os','អស់'].includes(r))
    return guess('រីង','May describe liquid drying up.');

  if(k==='bat'&&w.raw!=='BAT'&&((r==='bat'&&addressOnly.has(rr))||(l==='bat'&&addressOnly.has(r))))
    return guess('បាទ','Possible repeated polite answer.');
  if(k==='kne'&&l==='jorn')return guess('គ្នា','Possible reciprocal marker after ជាន់.');
  if(k==='men'&&l==='kne'&&priorText==='គ្នា')return guess('មែន','May express surprise or confirmation.');
  if(k==='tv'&&w.raw!=='TV'&&((r==='shower'&&!hardEnglish.has(l))||(!l&&r==='tv'&&!rr)||(l==='tv'&&priorText==='ទៅ'&&atEnd)))
    return guess('ទៅ','May be a verb of motion or encouragement.');
  if(k==='sin'&&l==='shower'&&['tv','tov','ទៅ'].includes(r))return guess('សិន','May mean doing something first.');
  if(k==='denh'&&l==='why')return guess('ដេញ','May mean sending someone away.');
  if(k==='jg'&&((atEnd&&(l==='tv'&&['mix','kom'].includes(ll)||l==='year'&&ll==='next'||l==='jg'&&ll==='mer'))||
      (l==='mer'&&r==='jg')||(together.has(l)&&r==='jol')||(l==='eng'&&r==='te')||(!l&&r==='sart'&&rr==='ach')))
    return guess('ចឹង','May mean “then” or “like that”.');
  if(k==='ach'&&leftKhmer&&(l==='jout'||(l==='kbal'&&atEnd)||(l==='somleng'&&people.has(r))||(l==='sart'&&r==='ey')))
    return guess('អាចម៍','Possible coarse noun or intensifier.');
  if(k==='jout'&&r==='ach')return guess('ជូត','May refer to wiping.');
  if(['lg','leng'].includes(k)&&((people.has(l)&&r==='sart')||(l==='su'&&r==='rouch')||
      (people.has(l)&&r==='ey'&&['hz','hy','hx'].includes(rr))))
    return guess('លែង','May mean “no longer”.');
  if(k==='su'&&['lg','leng'].includes(r)&&rr==='rouch')return guess('ស៊ូ','May refer to being able to cope.');
  if(k==='jit'&&['chhkuot','chkout','ឆ្កួត'].includes(r)&&!hardEnglish.has(l))
    return guess('ជិត','May mean “almost” before a state.');
  if(k==='chop'&&['joljit','jol','ចូលចិត្ត'].includes(r)&&!hardEnglish.has(l))
    return guess('ឈប់','May mean to stop doing something.');
  if(k==='yor'&&['1','១','ah'].includes(r)&&['eng','eg',''].includes(l))
    return guess('យក','Possible choice of an item.');
  if(k==='lerk'&&r==='rg')return guess('លើក','Possible introduction of a topic.');
  if(k==='ror'&&['sl','slanh'].includes(l)&&['ta','tah'].includes(r))return guess('រក','Possible search for a particular kind of partner.');
  if(k==='tne'&&l==='pel')return guess('ទំនេរ','May mean free time.');
  if(k==='srab'&&l==='mean')return guess('ស្រាប់','May describe what someone already has.');
  if(k==='tang'&&l==='torn'&&['ban','bn'].includes(r))return guess('ទាំង','Possible emphasis after “not yet”.');
  if(k==='ng'&&['jub','joub'].includes(l)&&['kbae','kbea'].includes(r))return guess('និង','May join two actions.');
  if(k==='nous'&&l==='ah')return guess('នោះ','Possible reference to a previous event.');
  if(k==="ch'nas"&&['nv','chob','chop'].includes(l))return guess('ឆ្នាស់','May describe a sharp temperament.');
  if(k==='del'&&l==="ch'nas")return guess('ដដែល','May mean “as usual”.');
  if(k==='mjes'&&r==='fake'&&['real','zin'].includes(l))
    return guess('មិនចេះ','Possible shortened negative before an action.');
  if(k==='srol'&&people.has(l)&&r==='te')return guess(w.raw,'Check for a shortened word for love or comfort.');
}

const lowForms=words('thoak thork thouk thaok thouck ថោក');
const dogForms=words('chkae chkea jkae jkea ឆ្កែ');
const onceForms=words("mdong mdg m'dg mdng ម្តង ម្ដង");
const bothSides=words('pozz pros bros srey zei zeii ប្រុស ស្រី');
const particle=/^h(?:or|r+)$/;
const addressOnly=words('b bong o oun បង អូន');
function threadChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,quantity){
  const k=w.key;
  const guess=(text,reason)=>({text,kind:'review',reason});
  const keep=reason=>({text:w.raw,kind:'english',reason});

  // A reaction can be recognizable even when its spelling and tone are open.
  if(/^ers+$/.test(k)&&w.raw!==w.raw.toUpperCase()&&!l&&(!r||lowForms.has(r)||['doch','duch','nh','jorn','nus','nusnus'].includes(r)))
    return guess(w.raw,'Possible interjection. The spelling and tone are uncertain.');
  if(particle.test(k)&&w.raw===k&&atEnd&&(speaks(l)||(l==='u'&&['hx','hz','hy'].includes(ll))||l==='yg'))
    return guess('ហ៎','Possible final particle expressing surprise or asking for confirmation.');
  if(k==='mean'&&/^ka +ng(?:ea|ia)$/.test(r)&&!hardEnglish.has(l))
    return guess('មាន','Possible reference to having work.');
  if(k==='daem'&&['tlai','thlai','ថ្លៃ'].includes(l)&&r==='laeng')
    return guess('ដើម','May refer to the original cost.');
  if(k==='laeng'&&l==='daem'&&['tlai','thlai','ថ្លៃ'].includes(ll))
    return guess('ឡើង','Possible rise in cost.');
  if(k==='marl'&&people.has(r)&&speaks(rr))return guess('មើល','Possible request to look at what someone said.');
  if(k==='puk'&&['mae','ម៉ែ'].includes(l))return guess('ពុក','Second parent in ម៉ែពុក.');
  if(k==='del'&&leftKhmer&&(lowForms.has(l)||['lop','kert','ke','ach'].includes(l))&&
      (r==='sos'||(lowForms.has(l)&&(atEnd||r==='ah'))||priorText==='អាចម៍'))
    return guess('ដែរ','May mean “too” after a comparison.');
  if(k==='jg'&&(dogForms.has(l)||(l==='eg'&&r==='dea')||
      (together.has(l)&&['doch','duch','ដូច'].includes(ll))||(l==='ke'&&ll==='kmas')))
    return guess('ចឹង','Possible reaction to how someone behaves.');

  // Separate “both” from តាំងពី (since) and a count from a preposition.
  if(k==='mg'&&ll==='tang'&&l==='pi'&&/^[0-9០-៩]/.test(r))
    return guess('ម៉ោង','Possible start time after តាំងពី.');
  if(k==='tang'&&!quantity&&((['2','២'].includes(r)&&(leftKhmer||!l||addressee.has(rr)))||
      (r==='pi'&&(!rr||rr==='mg')&&(leftKhmer||/^ha(?:ha)+h?$/.test(l)))||
      (bothSides.has(r)&&(ll==='tang'||rr==='tang'))))
    return guess('ទាំង','May include both people or both sides.');
  if(k==='pi'&&priorText==='ទាំង'&&(atEnd||r==='mg'))return guess('ពីរ','Possible count of two.');
  if(k==='pi'&&!l&&addressee.has(r)&&rr==='ng')return guess('ពីរ','Possible reference to two people.');
  if((k==='tnerb'||k==="t'nerb")&&l==='ah'&&r==='ery')
    return guess(w.raw,'Possibly a sarcastic address. Check the spelling.');
  if(k==='k'&&w.raw==='k'&&leftKhmer&&lowForms.has(r))return guess('ក៏','Possible “also” before a description.');
  if(k==='man'&&l==='tlai'&&r==='dae')return guess('ម៉ាន','May indicate degree in a negative comparison.');
  if(k==='kne'&&(speaks(l)||(['ta','tah'].includes(l)&&ll==='doch')))
    return guess('គ្នា','Possible reciprocal marker.');
  if(k==='men'&&atEnd&&l==='knr'&&leftKhmer)return guess('មែន','Possible question asking for confirmation.');
  if(k==='aii'&&['songsa','ss','សង្សារ'].includes(l)&&ll==='mean')
    return guess('ហើយ','Possible “already” after mentioning a partner.');

  // Coarse readings require local evidence. Preserve ordinary verbs and names.
  if(['kdouy','kduy'].includes(k)&&(leftKhmer||['mae','dak','សាធារណៈ'].includes(r)))
    return guess('ក្តួយ','Possible vulgar noun. Check the surrounding words.');
  if(k==='ach'&&(['mi','mii','dom','មី','ដុំ'].includes(l)||
      (l==='c'&&dogForms.has(ll))||(l==='kor'&&r==='del')||(l==='នឹង'&&dogForms.has(ll))))
    return guess('អាចម៍','Possible coarse noun. Check against អាច (can).');
  if(k==='dom'&&r==='ach'&&(l==='ah'||w.raw==='dom'))return guess('ដុំ','Possible classifier for a lump.');
  if(k==='c'&&dogForms.has(l)&&r==='ach')return guess('ស៊ី','Possible verb for eating.');
  if(k==='deal'&&['kbal','ក្បាល','mae'].includes(r)&&leftKhmer)
    return guess('ដៀល','May mean insulting or scolding someone.');
  if(k==='jreok'&&lowForms.has(r))return guess(w.raw,'Possible insult. Check the noun.');
  if(k==='yat'&&/^រកា/.test(r))return guess('ប្រយ័ត្ន','Possible warning.');
  if(k==='mut'&&/ដែក$/u.test(l)&&['kduy','kdouy'].includes(r))
    return guess('មុត','Possibly a cut from something sharp.');
  if(k==='lg'&&r==='ban'&&ll==='mut')return guess('លែង','Possible “no longer”.');

  if(k==='perk'&&['a','the','my','your','free','extra','job','this'].includes(l))
    return keep('Possible English noun for a benefit.');
  if(k==='perk'&&w.raw!=='PERK'&&(!l||leftKhmer)&&
      (['ot','ort','orn','jmuy','jmouy','knea','terk','អត់','ជាមួយ','ey','beer','coffee','matcha','water','ទឹក'].includes(r)||
       ['ចង់','តោះ','ខ្ជិល','ទៅ'].includes(priorText)))
    return guess('ផឹក','May refer to drinking. Check against ព្រឹក (morning).');
  if(k==='smai'&&r==='ng')return guess('សម័យ','Possible reference to the present time.');
  if(k==='chab'&&(['mor','mk','mok','មក'].includes(r)||(['tv','tov'].includes(r)&&['kg','keng','dek'].includes(rr))))
    return guess('ឆាប់','Possible request to hurry before a motion verb.');
  if(k==='mor'&&((r==='khmer'&&['brb','brab','ប្រាប់'].includes(rr))||
      (['chab','mor','na','ណា'].includes(l)&&['mor','b','bong','yor'].includes(r))))
    return guess('មក','Possible motion toward the speaker.');
  if(k==='khmer'&&['mor','mk','mok'].includes(l)&&leftKhmer&&['brb','brab'].includes(r))
    return guess('ខ្មែរ','Possibly Cambodia after a verb of motion.');
  if(['b','o'].includes(w.raw)&&leftKhmer&&(l==='brb'||(l==='mor'&&(r==='neek'||ll==='mor'))))
    return guess(k==='b'?'បង':'អូន','Possible form of address.');
  if(k==='neek'&&addressOnly.has(l)&&leftKhmer)return guess('នឹក','May mean missing someone.');
  if(k==='bak'&&r==='kbal'&&['vai','វ៉ៃ'].includes(ll))return guess('បែក','Possible result of a blow to the head.');
  if(k==='kal'&&onceForms.has(l))return guess('ម្កាល','Part of an expression for occasionally.');
  if(k==='yuyu'&&['cheat','mdg','mdong'].includes(r))return guess('យូរៗ','Possible repeated time expression.');
  if(k==='bul'&&['srul','sruol','ស្រួល'].includes(l))return guess('បួល','Part of ស្រួលបួល (carefully or properly).');
  if(k==='mean'&&r==='ney'&&['mx','mix','ey'].includes(rr))return guess('មាន','Part of a question about meaning.');
  if(k==='ney'&&l==='mean'&&['mx','mix','ey'].includes(r))return guess('ន័យ','Part of a question about meaning.');
  if(k==='mx'&&priorText==='ន័យ')return guess('ម៉េច','A question about meaning.');
  if(k==='hov'&&((atEnd&&['pnek','mx'].includes(l))||(l==='ke'&&r==='pkan')))
    return guess('ទៅ','Possibly a colloquial particle. Check against ហៅ (call).');
  if(k==='yor'&&l==='mor'&&people.has(r))return guess('យក','May mean taking or choosing someone.');
  if(k==='na'&&((l==='straight'&&r==='mor')||(l==='time'&&atEnd)))
    return guess('ណា','Possible Khmer question word in a mixed phrase.');
  if(k==='joa'&&l==='block'&&['tv','tov'].includes(r))return guess('ចោល','Possible dismissal following an English verb.');
  if(k==='tub'&&['ot','min','ort'].includes(r)&&rr==='jorb')
    return guess('ទប់','May mean struggling to hold something back.');
  if(k==='tuch'&&l==='tic')return guess('តួច','Part of តិចតួច (a little).');
  if(k==='sit'&&r==='cf'&&leftKhmer)return guess('សុទ្ធ','Possible emphasis before a borrowed abbreviation.');
  if(k==='chom'&&['mer','merl','មើល'].includes(r))return guess('ចុម','Possible interjection of surprise.');
  if(k==='jab'&&addressOnly.has(r)&&rr==='end')
    return guess('ចាំ','Possibly a typo for jam (wait). Check against ចាប់.');
  if(k==='kg'&&['tv','tov'].includes(l)&&ll==='chab')return guess('គេង','Possible invitation to sleep.');
  if(k==='tne'&&l==='na'&&ll==='pel')return guess('ទំនេរ','Possibly asking when someone is free.');
  if(k==='pkot'&&l==='oy'&&['te','teh'].includes(r))return guess('ប្រាកដ','Possibly a reference to certainty.');
  if(k==='tea'&&/^\d+mn$/.test(r)&&speaks(rr))return guess('តែ','Possible “only” before a duration.');
  if(k==='porng'&&atEnd&&['ss','sangsa','សង្សារ'].includes(l))return guess('ផង','Possible final emphasis.');
}

function postChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText) {
  const key=w.key;
  const review=(text,reason)=>({text,kind:'review',reason});
  const keep=reason=>({text:w.raw,kind:'english',reason});
  if(w.raw==='u'&&l==='help')return keep('Possible English shorthand for “you”.');
  if(key==='pot'&&['coffee','tea','flower','cooking'].includes(l))return keep('Possible English noun after a drink or plant.');
  if(key==='jg'&&!l&&['hz','hx','hy','ហើយ'].includes(r)&&['hav','yy','tver','mix','kom','ហៅ'].includes(rr))
    return review('ចឹង','Possible “in that case” before an action.');
  if(key==='doslg'&&people.has(r)&&['tv','tov','ទៅ'].includes(rr))
    return review('ដោះលែង','Possibly a shortened spelling for letting someone go.');
  if(key==='ter'&&['tuk','tok','ទុក'].includes(ll)&&['nv','nov','នៅ'].includes(l)&&['ey','ei','អី'].includes(r))
    return review('ធ្វើ','Possible question about the point of keeping something.');
  if(key==='kne'&&['sdeang','doch','doj','ស្រដៀង','ដូច'].includes(l))
    return review('គ្នា','Possible shortened form after a comparison.');
  if(['jg','jng'].includes(key)&&['kne','knea','គ្នា'].includes(l)&&['sdeang','ស្រដៀង'].includes(ll))
    return review('ចឹង','Emphasis after a comparison.');
  if(key==='thov'&&['ka','ការ','ban','bn','បាន'].includes(r)&&
      (leftKhmer||l==='k'||people.has(l)||(!l&&r==='ka'&&['ey','luy','b','o','ke'].includes(rr))))
    return review('ត្រូវ','Possible part of ត្រូវការ (need) or ត្រូវបាន before a verb.');
  if(key==='k'&&w.raw==='k'&&((people.has(l)&&r==='leng'&&rr==='mean')||
      (leftKhmer&&['thov','trov','ត្រូវ'].includes(r)&&['ban','bn','បាន'].includes(rr))))
    return review('ក៏','Possible connecting particle before a change or an outcome.');
  if(key==='somrok'&&['kilo','គីឡូ'].includes(r))
    return review('សម្រក','Possibly reducing weight.');
  if(key==='kilo'&&priorText==='សម្រក')
    return review('គីឡូ','A weight unit after a verb of reduction.');
  if(key==='aii'&&/^\d+(?:y|yr|yrs|days?|months?)$/.test(l)&&['mor','mk','mok','ban','មក'].includes(ll))
    return review('ហើយ','May mark elapsed time after a duration.');
  if(['dea','dae'].includes(key)&&['avey','អ្វី','mnus','មនុស្ស'].includes(l)&&people.has(r)&&
      ['tver','ther','slanh','sl','ធ្វើ','ស្រឡាញ់'].includes(rr))
    return review('ដែល','May introduce a clause describing a person or thing.');
  if(key==='ng'&&['klun','kloun','ខ្លួន'].includes(ll)&&reflexive.has(l)&&people.has(r))
    return review('និង','May join a reference to oneself and another person.');
  if(key==='bong'&&l==='bat'&&['ban','bn','បាន'].includes(ll)&&['dea','dae','der','ដែរ'].includes(r))
    return review('បង់','Possible loss in បាត់បង់. Check against បង as a person.');
  if(key==='hah'&&atEnd&&['pek','phg','sahav','loy','mg','mes','nas','ke','មែន','ម៉ង'].includes(l)&&leftKhmer)
    return review('ហា','Possible final particle or a laugh.');
  if(key==='aeon'||key==='chip-mong'||(key==='mall'&&(['aeon','chip-mong'].includes(l)||(l==='mong'&&ll==='chip')))||
      (key==='chip'&&r==='mong')||(key==='mong'&&l==='chip'))
    return keep('Part of a name. Keep the spelling and capitalization.');
  if(['b','o'].includes(key)&&l==='mix'&&ll==='tea'&&!leftKhmer)
    return keep('Possible initial after an English product description.');
  if(key==='ahh'&&['ur','your','my'].includes(l))
    return keep('Possible English slang after a possessive.');
  if(key==='jkut'&&['ah','mi','អា','មី'].includes(l))
    return review('ឆ្កួត','Possibly a description of someone acting crazy.');
  if(key==='tv'&&w.raw!=='TV'&&((placeNames.has(r)&&r!=='sr')||district(r))&&!hardEnglish.has(l))
    return review('ទៅ','A possible place abbreviation follows a motion verb.');
  if(key==='o'&&l===''&&r==='hope'&&['bby','babe','bong','b'].includes(rr))
    return review('អូន','Possible first-person pronoun before an English wish.');
  if(/^err+$/.test(key)&&!l&&(['hg','khos','khus','ខុស'].includes(r)||people.has(r)))
    return review('អឺ','Possible acknowledgment before a Khmer response.');
  if(key==='oum'&&['pa','ប៉ា'].includes(l)&&['ery','euy','អើយ'].includes(r))
    return review('អ៊ំ','Possibly addressing an older relative.');
  if(key==='ror'&&['ban','bn','បាន'].includes(l)&&addressee.has(r))
    return review('រក','Possibly looking for someone.');
  if(key==='tne'&&r==='man'&&['bn','ban','បាន'].includes(rr))
    return review('ទំនេរ','Possibly asking whether someone has time on their hands.');
  if(key==='man'&&l==='tne'&&leftKhmer&&['bn','ban','បាន'].includes(r))
    return review('មែន','Possibly emphasis after a description.');
  if(key==='bit'&&r==='sit'&&people.has(rr))
    return review('បិទ','Part of បិទសិទ្ធិ (restrict someone\'s rights).');
  if(key==='nv'&&['vinh','vhin','វិញ'].includes(l)&&['ka','ការ'].includes(r))
    return review('នូវ','May introduce what is given in return. Check against នៅ.');
  if(key==='ah'&&!l&&['make','makes'].includes(r)&&['her','him','me'].includes(rr))
    return keep('Possible interjection in English.');
  if(key==='ham'&&['min','ot','ort','មិន','អត់'].includes(l)&&['te','teh','ទេ'].includes(r))
    return review('ហាម','A negative on either side suggests forbidding something.');
  if(key==='jol'&&['tok','tuk','ទុក'].includes(ll)&&
      (people.has(l)||['me','her','him','them','you','u','គេ'].includes(l)))
    return review('ចោល','After ទុក and a person, this can mean leaving someone alone.');
  if(key==='del'&&atEnd&&['doj','doch','ដូច'].includes(ll)&&['her','him','me','ke','គេ'].includes(l))
    return review('ដែរ','Final “too” after a comparison.');
  if(key==='mg'&&['rorb','rab','រាប់'].includes(l))
    return review('ម៉ោង','After a word for counting, this can mean hours.');
  if(key==='lean'&&/^\d+$/.test(l)&&['khos','khus','ខុស','luy','លុយ'].includes(ll))
    return review('លាន','A number in a Khmer expression may count millions.');
  if(key==='tet'&&atEnd&&['ey','ei','ot','ort','អី','អត់'].includes(l))
    return review('ទៀត','Possible “more” or “else” at the end of a question.');
  if(['ai','aii','ayy'].includes(key)&&l==='ng'&&leftKhmer&&(atEnd||r==='moa')&&w.raw!=='AI')
    return review('ឯង','Possible emphasis in ហ្នឹងឯង.');
  if(key==='thov'&&speaks(l)&&['hx','hy','hz','ហើយ'].includes(r))
    return review('ត្រូវ','May mean someone spoke correctly.');
  if(key==='tvr'&&['ss','ka','sangsa','សង្សារ','ការ'].includes(r)&&leftKhmer)
    return review('ធ្វើ','Short spelling before a relationship or work term.');
  if(key==='yay'&&people.has(l)&&['jg','jng','tha','trov'].includes(r))
    return review('និយាយ','May introduce what someone said.');
  if(['jg','jng'].includes(key)&&(['pler','yay','yey','និយាយ','ភ្លើ'].includes(l)||
      (l==='ban'&&['ot','min','ort'].includes(ll)&&people.has(r))||
      (r==='jos'&&(leftKhmer||ll==='oy'))))
    return review('ចឹង','Possible description of how something happened.');
  if(key==='pjan'&&people.has(r)&&leftKhmer)
    return review('ប្រចណ្ឌ','Possibly jealousy toward someone. Check the intended spelling.');
  if(key==='der'&&r==='tur'&&['komsot','komsort'].includes(rr))
    return review('ដើរ','Part of ដើរតួ (play a role).');
  if(key==='tur'&&['der','ដើរ'].includes(l)&&['komsot','komsort'].includes(r))
    return review('តួ','Possibly playing the victim.');
  if(key==='sit'&&['bit','បិទ'].includes(l)&&leftKhmer&&people.has(r))
    return review('សិទ្ធិ','Possible reference to restricting someone\'s rights.');
  if(key==='men'&&["l'ngung",'lngung','ល្ងង់'].includes(l)&&leftKhmer)
    return review('មែន','May contrast being serious with joking.');
  if(key==='mic'&&['kor','kr','ក៏'].includes(l)&&['nis','ng','នេះ'].includes(r))
    return review('ម៉េច','Possible question about how or why.');
  if(key==='tea'&&r==='mix'&&people.has(rr)&&!l&&w.question)
    return review('តែ','May introduce a contrasting question.');
  if(key==='mix'&&['tea','tae','តែ'].includes(l)&&leftKhmer&&people.has(r))
    return review('ម៉េច','A question following a contrast.');
  if(key==='song'&&people.has(l)&&['oy','aoy','ឱ្យ'].includes(r)&&people.has(rr))
    return review('សង','May mean giving something back to someone.');
  if(key==='bong'&&['bat','បាត់'].includes(l)&&['ey','avey','អី','អ្វី'].includes(r))
    return review('បង់','បាត់បង់ means to lose something. Check against the form of address.');
  if(key==='ng'&&['nis','នេះ'].includes(l)&&r==='bat'&&rr==='bong')
    return review('នឹង','Possible future marker before a loss.');
  if(key==='lanh'&&people.has(r)&&['jit','jet','ban','min','sl','ចិត្ត','បាន'].includes(l))
    return review('ស្រឡាញ់','Possible clipped spelling of the verb for loving someone.');
  if(key==='ng'&&l==='kort'&&people.has(r))
    return review('និង','May link two participants.');
  if(key==='pong'&&people.has(l)&&['sur','su','yy','សួរ'].includes(r))
    return review('កំពុង','May mark an action in progress.');
  if(key==='muy'&&speaks(l)&&['te','teh','ទេ'].includes(r))
    return review('ជាមួយ','A shortened “with” may omit the other participant.');
  if(key==='moa'&&leftKhmer&&['cf','confess'].includes(r))
    return review('មក','Possible direction before a verb of posting.');
}

// Swear words are read like any other word, and keep their dots. Written in capitals, the initials need Khmer beside them:
// KDMV is also a company.
const swearing=new Map([['jmr','ចុយម្រាយ'],['jkj','ចោកាចុយ'],['kdmv','ក្តួយម៉ែវា'],['kdm','ក្តួយម៉ែ'],['kdmh','ក្តួយម៉ែហែង'],['mh','ម៉ែហែង'],
  ['kdmvkmjkj','ក្តួយម៉ែវាកូនមីចោកាចុយ'],['kduy','ក្តួយ'],['kdouy','ក្តួយ'],['mray','ម្រាយ']]);
const copulate=/^ju+i+$/,daughter=words('mi mii mea me មី');
const waiting=words('merl mer mel meul b bong o oun nh je ke tic tix tich bontic tmr jenh sdab song pel yu mes');
const spaced=key=>key.replace(/ +/g,' ');
function placeChoice(w,l,r,rr){
  const key=w.key,place=k=>places.has(spaced(k))||placeNames.has(k)||k==='btb'||k==='phnom'||places.has(k+' '+rr);
  if(key==='tv'&&w.raw!=='TV'&&!hardEnglish.has(l)&&r&&place(r))return {text:'ទៅ',kind:'context',reason:'“Go”, before a place.'};
  if(key==='krong'&&r&&place(r))return {text:'ក្រុង',kind:'context',reason:'“City”, before a place.'};
  if(key==='sihanoukville'&&['khet','ខេត្ត'].includes(l))return {text:'ព្រះសីហនុ',kind:'exact',reason:'A place.'};
  // In small letters, “kep” is more often a slip for “keep”.
  if(key==='kep'&&w.raw==='kep'&&!placeMarkers.has(l)&&!/(?:ខេត្ត|នៅ|ទៅ|ពី|មក)$/u.test(l))return;
  if(places.has(key)&&!w.compound)return {text:places.get(key),kind:'exact',reason:'A place.'};
}
function swearChoice(w,l,r,ll,rr,leftKhmer,hasKhmer){
  const key=w.key,near=leftKhmer||hasKhmer;
  if(key==='e-gets')return {text:w.raw,kind:'english',reason:'A name.',name:true};
  if(/^ti[kx]$/.test(key)&&r==='tok'||/^t[ou]k$/.test(key)&&/^ti[kx]$/.test(l)||key==='tok'&&/^ti[kx]$/.test(r))return {text:w.raw,kind:'english',reason:'A name.',name:true};
  const rude=(text,reason='Swear word.')=>({text,kind:'review',reason});
  if(swearing.has(key)){
    if(w.raw===w.raw.toUpperCase()&&!near&&r!=='ah'||key==='mh'&&!["ey","s'ey",'sey'].includes(r))return;
    if(key==='kdm'&&['nham','hob','tinh','jien','sngor'].includes(l))return rude('ក្តាម','Possibly “crab”.');
    return rude(swearing.get(key));
  }
  if(key==='jm'&&near)return l!=='ah'&&(waiting.has(r)||negated.has(l)||!['anh','vea'].includes(l)&&(speaker.has(l)||people.has(l)))?rude('ចាំ','Possibly “wait”.'):rude('ចុយម៉ាយ');
  if(key==='juy'&&['may','mray','mae'].includes(r))return rude('ចុយ');
  if(copulate.test(key)&&(near||r==='may'||r==='mray'))
    return ['som','tos'].includes(l)||['nh','yg'].includes(r)?rude('ជួយ','Possibly “help”.'):rude('ចុយ','Vulgar verb or exclamation. Possibly also ជួយ (“help”).');
  if(key==='may'&&(copulate.test(l)||near&&['joy','juy'].includes(l)))return rude('ម៉ាយ','The end of a swear word.');
  if(key==='joy'&&near&&!/^[A-Z]/.test(w.raw)&&(['ka','may','mray'].includes(r)||['ka','ah','jg','jng','mi','mii'].includes(l)))return rude('ចុយ','Vulgar verb.');
  if(key==='jor'&&r==='ka')return rude('ចោ','Part of a swear word.');
  if(key==='me'&&l==='kon'&&(swearing.has(r)||['sp','jor','jm','jao'].includes(r)))return rude('មី','Part of an insult.');
  if(key==='kom'&&['mi','mii'].includes(r))return rude('កូន','Possibly “child” in an insult.');
  if(key==='mea'&&near)return rude('ម៉ែ','Somebody’s mother, often in an insult.');
  if(key==='sp'&&daughter.has(l))return rude('សំផឹង','Possibly short for “prostitute”.');
  if(key==='jao'&&daughter.has(l))return rude('ចោរ','Possibly “thief”.');
  if(key==='kdit'&&(daughter.has(l)||['ah','អា','doch','doj','duch','jkj'].includes(l)))return rude('ក្ដិត','Possibly “buttocks”.');
}
// Spellings of Khmer words that also exist in English or as names. Found in messages of several places, always with this meaning
// among Khmer words. Alone, or among English words, they stay as typed.
const amongKhmer=new Map(Object.entries({leg:'លេង',chop:'ឈប់',va:'វា',vae:'វា',vin:'វិញ',lub:'លុប',bas:'ប៉ះ',jog:'ចង់',dl:'ដល់',dal:'ដល់',
  kart:'កើត',kne:'គ្នា',nes:'នេះ',sv:'សូវ',srol:'ស្រួល',pich:'ពេជ្រ',mx:'ម៉េច',mex:'ម៉េច',rvol:'រវល់',kmoch:'ខ្មោច',thort:'ថត',morng:'ម៉ោង',ku:'គូ',moa:'មក',yor:'យក',ster:'ស្ទើរ',kab:'កាប់',bav:'បៅ',vek:'វគ្គ',
  jer:'ជឿ',lerg:'ឡើង',hah:'ហា',haa:'ហា',hv:'ហើយ',sari:'សារី',dok:'ដក',bok:'បុក'}));
const likeForms=words('doch doj dch duch dj do doc dok dock doh dach douch ដូច');
const appNames=words('app server game mobile moonton monton capcut tiktok facebook telegram roblox mlbb pubg ff youtube');
const song=words('som sdab sdap sdapp jam jreang chreang song music rhot nis nih ng laor pirus piros tmey tmei jas muy na');
const praised=words('laor lor sby sbay teak sava am amm emm loy srol srul klang klg pirus orn on jab hot cute');
const negated=words('ot ort min mn អត់ មិន'),speaker=words("nh knh k'nh yg anh nhom knhom khnom khnhom vea");
const player=words('puk pas team sit sot tea ta tah tae knea kn kne lerng lerg');
const otherSense=key=>copulate.test(key)?[['ចុយ','Vulgar verb or exclamation.'],['ជួយ','Possibly “help”.']]:
  key==='jm'?[['ចុយម៉ាយ','Swear word.'],['ចុយម្រាយ','Swear word.'],['ចាំ','Possibly “wait” or “remember”.']]:key==='mea'?[['មា','Possibly “uncle”.']]:
  key==='hv'?[['ហើយ','Possibly “already” or “and”.'],['ហៅ','Possibly “call”.']]:[];
// English beside a word that exists in both languages. Words of games and phones stand in Khmer sentences all the time.
const plainEnglish=key=>(english.has(key)||['day','press','here'].includes(key))&&!collision.has(key)&&!['game','acc','online','app','phone','live','video','song','rank','team'].includes(key);
const verbs=words('ban merl mer meul jea chea yl dg yy tver ther tv tov jol mk mok tinh trov rk chat berk sdab yk jenh hean sl jes kit');
const rare=new Map([['beam',['បៀម','Possibly “keep in the mouth”.']],['yab',['យ៉ាប់','Possibly “bad” or “in trouble”.']],
  ['rub',['រូប','Possibly “picture”.']],['prom',['ព្រម','Possibly “agree”.']],['ham',['ហាម','Possibly “forbid”.']],['dey',['ដី','Possibly “land” or “ground”.']],['mers',['មើល','Possibly “look”, in a playful spelling.']]]);
const goods=words('nham niam nyam nhm hob c see tinh tenh jol tv tov ញ៉ាំ ទិញ ចូល ទៅ'),besideKhmer=words('mao av chub tol poz chern deu ous sorm daj kng ktub veak');
const toHome=words('nv nov tv tov នៅ ទៅ');
const clothes=words('av ao aov khor khao khov sbek អាវ ខោ'),stuck=words('jub jorb jab');
const rest=words('nas jg jng hah has haa ah kdmv kdm jmr kduy kon men tt hz hx hy slow ko sot chkea ach mg te teh rhot anh game');
const afterNumber=/^(?:\d+|[០-៩]+|muy|mouy|moy|pi|pir|bei|bey|bi|buon|pram|dop|ponman|marn|man|មួយ|ពីរ|បី|បួន|ប្រាំ|ដប់|ម៉ាន|ប៉ុន្មាន)$/;
function learnedChoice(w,l,r,ll,rr,leftKhmer,hasKhmer,common){
  // Common English that no Khmer word is spelled like is English here, too.
  const foreign=word=>Boolean(word)&&(plainEnglish(word)||hardEnglish.has(word)||common(word));
  const key=w.key,near=leftKhmer||hasKhmer,found=(text,reason='Found in other messages with this meaning.')=>({text,kind:'review',reason});
  if(likeForms.has(key)&&r==='ach'&&!['doch','doj','dch','duch'].includes(key))return found('ដូច','“Like”, before a coarse word.');
  if(key==='ach'&&!verbs.has(r)&&(likeForms.has(l)||appNames.has(l)&&(!r||rest.has(r))&&(l!=='game'||!leftKhmer)||['ko','sot','chkea'].includes(r)))
    return found('អាចម៍','A coarse comparison or insult. Check against the verb អាច (“can”).');
  if(key==='krom'&&r==='hun')return found('ក្រុម','The first part of ក្រុមហ៊ុន (“company”).');
  if(key==='hun'&&l==='krom')return found('ហ៊ុន','The second part of ក្រុមហ៊ុន (“company”).');
  if(key==='kromhun')return found('ក្រុមហ៊ុន','Possibly “company”.');
  if(key==='ov'&&(['mea','mae','ម៉ែ'].includes(l)||near))return found('ឪ','Somebody’s father, often in an insult.');
  if(key==='kg'&&near&&!/[0-9០-៩]$/.test(l)&&!afterNumber.test(l)&&!/^(?:konlas?|kanlas?|កន្លះ|lerng|sroh|bay|bai|sach|trey)$/.test(l)&&!afterNumber.test(r))return found('គេង','Possibly “sleep”. After a number, a kilogram.');
  // In capitals, NK is mostly a team.
  if(key==='nk'&&near&&!['reap','seim','siem','pp','kd'].includes(r)&&(/^N/.test(w.raw)||['b','bro','bong','pro','som'].includes(l)))return found(w.raw,'Mostly a name. Possibly also អ្នក (“someone”).');
  if(key==='nea'&&(/^N/.test(w.raw)||['b','bong','oun','o','j','je','srey','bro'].includes(l)))return found(w.raw,'Possibly a name.');
  if(key==='nk'&&near&&w.raw!=='NK'&&(!afterNumber.test(l)||l==='man'&&['sdab','merl','mer','lg','jes'].includes(r)))return found('អ្នក','Someone. After a number, នាក់ counts people.');
  if(key==='ko'&&l==='ach')return found('គោ','Possibly “cow”, in an insult.');
  // Rarer spellings, and some that could be English.
  if(rare.has(key)&&near&&!foreign(l)&&!foreign(r)&&!(['ham','beam','prom','rub'].includes(key)&&goods.has(l))&&(key!=='ham'||r))return found(...rare.get(key));
  // Names and English words, unless a Khmer word stands beside them.
  if(besideKhmer.has(key)&&(l||r)&&(!near||(!l||foreign(l))&&(!r||foreign(r))))return {text:w.raw,kind:'unknown',reason:'No Khmer word stands beside it. Original text kept.'};
  if(key==='tv'&&r==='teas'&&w.raw!=='TV')return found('ទៅ','“Go”, before a place.');
  if(key==='peak'&&clothes.has(r))return found('ពាក់','“Wear”, before clothes.');
  if(key==='tea'&&near&&r==='mean'&&!plainEnglish(l))return found('តែ','“But”, before “there is”.');
  if(key==='cheat'&&near&&r==='ey')return found('ជាតិ','“Taste”, before “what”.');
  if(key==='ney'&&near&&(['tha','ta','tah'].includes(r)||['mean','min','mien'].includes(l)))return found('ន័យ','Possibly “meaning”.');
  if(['tub','tob'].includes(key)&&near&&(stuck.has(r)||stuck.has(rr)))return found('ទប់','Possibly “hold back”.');
  if(key==='jub'&&['tub','tob'].includes(ll))return found('ជាប់','“Hold”, after “hold back”.');
  if(key==='bot'&&(player.has(l)||near&&!song.has(l)&&!song.has(r)))return found(w.raw,'In a game, an automatic or a weak player. With music, បទ (“song”).');
  if(key==='card'&&near)return {text:w.raw,kind:'english',reason:'English word kept as typed.'};
  if(key==='deal'&&near&&!plainEnglish(l)&&!['a','the','good','new','no','big'].includes(l)&&!['with','done','price'].includes(r))return found('ដៀល','Possibly “mock” or “insult”.');
  if(key==='sit'&&near&&!plainEnglish(l)&&(r==='bot'||!plainEnglish(r))&&!hardEnglish.has(l)&&!hardEnglish.has(r))return l==='mean'||r==='trv'?found('សិទ្ធិ','Possibly “right” or “permission”.'):found('សុទ្ធ','Possibly “nothing but”.');
  if(['jg','jng','jhg'].includes(key)&&l==='kert')return found('ចឹង','“Like that”, after “not able”.');
  // At the end of a clause, or before whoever speaks next, it is “like that”. “Want” needs a verb after it.
  if(['jg','jng','jhg'].includes(key)&&near&&!negated.has(l)&&(!r&&l&&!speaker.has(l)&&!people.has(l)||['hah','has','haa'].includes(r)||speaker.has(r)&&!speaker.has(l)&&!['b','o','oun','bong','ke'].includes(l)))
    return found('ចឹង','“Like that”. Possibly also ចង់ (“want”).');
  if(['jg','jng','jhg'].includes(key)&&near&&!negated.has(l)&&(['jong','jng','jg'].includes(r)||l&&!speaker.has(l)&&!people.has(l)&&!['mix','mx'].includes(l)&&(['hz','hx','hy'].includes(r)||['b','bong'].includes(r)&&!rr)))
    return found('ចឹង','“Like that”. Possibly also ចង់ (“want”).');
  if(key==='bak'&&(['lg','leng','tic','tix','kat','lung','merl','mer','yl','rk','sdab','tver','ther','jol','mes','nas','lerng'].includes(r)))return found('ពិបាក','“Hard”, from “pibak”.');
  if(key==='bos'&&r==='ke'&&['amm','emm','laor','lor','loy','ngob','sby','sbay','klang','klg','sweet','cute','hot','pirus','toch','jas','pler'].includes(l))return found('បង្អស់','“Most of all”.');
  if(key==='jom'&&near&&!l&&(people.has(r)||['bro','bros','pu','team','khus'].includes(r)))return found('ចាំ','Possibly “wait”.');
  if(key==='jom'&&near)return ['knea','kn','kne'].includes(r)?found('ជុំ','“Together”.'):['reab','riab','rieb'].includes(l)?found('ចំ','The end of រៀបចំ (“prepare”).'):['ot','lg','leng','merl','mer','ke','jng','jg'].includes(r)?found('ចាំ','Possibly “wait”.'):undefined;
  if(key==='der'&&near&&(['leng','lg'].includes(r)&&['tv','tov','mk','mok','jg','jong','jol','nham'].includes(l)||['lerng','lerg','yub','joy','baok','tinh','phsar','toy','rk','ters','muk','kroy'].includes(r)))return found('ដើរ','Possibly “walk” or “go out”.');
  // At the end it is “too”. Before another word, it is mostly the verb.
  if(key==='der'&&near&&r&&!['ban','knea','kn','kne'].includes(l)&&!people.has(r)&&!speaker.has(r)&&!['te','teh','ot','ort','min','mn','hz','hx','hy','tt','ng','nis','pg','has','hah','ha','na','mg'].includes(r))return found('ដើរ','Possibly “walk” or “go”. At the end, ដែរ (“too”).');
  if(key==='kort'&&negated.has(l)&&(!r||['pg','jg','sos','te','teh','tt','hx','hz'].includes(r)))return found('កើត','“Be able to”, after “not”.');
  if(key==='tah'&&r==='mea')return found('តា','“Grandfather”, in an insult.');
  if(key==='puk'&&(r==='hg'||l==='ah'&&r==='jmr'))return found('ពុក','“Father”, in an insult.');
  if(key==='pong'&&near&&l&&!people.has(l)&&!['tver','tv','tov'].includes(r)&&!/^(?:toch|thom|bek|tro|trov|kdor|nk|ah|muy|pi|mon|moan|tea|tear|trey|sot|jien|chien|rik|bay|bai|nham|hob|[0-9]+)$/.test(l)&&!/^(?:toch|thom|bek|mon|moan|tea|tear|trey|sot|jien|chien|kdor)$/.test(r))return found('ផង','A particle at the end: “too”, or a polite request. It can also be ពង (“egg”).');
  if(key==='ss'&&['nis','nih','ng','new','tmey','tmei'].includes(r)&&!['mean','kmean','rk','ban'].includes(l)&&!people.has(l))return found(w.raw,'In a game, a season. Possibly also សង្សារ (“boyfriend” or “girlfriend”).');
  if(key==='ss'&&!['mean','kmean','rk','ban'].includes(l)&&!people.has(l)&&!speaker.has(l)&&(w.raw==='SS'&&(l||r)||/[0-9]$/.test(l)||/^[0-9]/.test(r)||!l&&r==='tmey'))return found(w.raw,'In a game, a season.');
  if(key==='jit'&&!l&&['hx','hz','hy'].includes(r)||key==='jit'&&!['jol','jorl','jul','chol','ខូច','khoch','sby','pibak'].includes(l)&&(/^[0-9]/.test(r)||['dl','dol','dal','ដល់','ban'].includes(r)))return found('ជិត','Possibly “almost”.');
  if(key==='jas'&&l==='ot'&&r==='lg')return found('ចេះ','Possibly “know how to”.');
  if(['dae','dea'].includes(key)&&['mnus','neak','nak','nek','nk','srey','pros','pel','song','rg','reang'].includes(l)&&(l==='mnus'||people.has(r)||speaker.has(r)))return found('ដែល','Possibly “who”, “that”, or “when”, before whoever does it.');
  if(['lg','leng'].includes(key)&&(['kit','trov','srolanh','srlanh','sralanh','nik','nirk','skol','khernh','khvol','klach'].includes(r)||r==='dg'&&(!l||speaker.has(l))||r==='jg'&&rr==='dg'))return found('លែង','Possibly “no longer”, before a verb.');
  if(key==='kort'&&(['chnam','chhnam','jnam','khae'].includes(r)||['tngai','thngai','ngai'].includes(l)||negated.has(l)&&['tver','ther','jol','lg','yk','jenh','tv','berk'].includes(ll)))return found('កើត','“Be born”, or “be able to” after “not”.');
  if(key==='chob'&&['hz','hx','hy'].includes(r)&&['rean','merl','mer','sdab','an','ean','nham','tver','ther'].includes(l))return found('ចប់','Possibly “finished”.');
  if(key==='klg'&&['tv','tov','nv','nov','mk','mok','pi'].includes(l)&&['na','nis','nih','ng','ey','nus'].includes(r))return found('កន្លែង','“Place”, after a word of going or staying.');
  if(key==='nek'&&(speaker.has(l)||['b','o','oun','bong'].includes(l))&&(people.has(r)||['eg','eng'].includes(r)))return found('នឹក','Possibly “miss” someone.');
  if(key==='lov'&&speaker.has(l)&&['b','o','oun','bong','u','you','ke'].includes(r)&&(!rr||['nas','pek','klang','klg','tt','jg'].includes(rr)))return found(w.raw,'Possibly English “love”.');
  if(key==='nah'&&praised.has(l))return found('ណាស់','Possibly “very”.');
  if(key==='bos'&&['jaol','joal','jol','peak'].includes(r))return found('បោះ','Possibly “throw”.');
  if(key==='pong'&&near&&['toch','touch','phg','neak'].includes(r))return found('ពង','Possibly “egg”, or vulgar.');
  if(key==='pong'&&near&&['vai','kvas','reab','rean','merl','mer','nham','tver','ther','lg','leng'].includes(r)&&l!=='kdor')return found('កំពុង','Possibly “in the middle of” doing something.');
  if(key==='kan'&&['merl','mer','jub','juob'].includes(r))return found('ខាន','Possibly “miss” or “not do” for a time.');
  if(key==='tuk'&&l==='kert'&&r!=='oy')return found('ទុក្ខ','Possibly “sorrow”.');
  if(key==='ngob'&&['srey','pros'].includes(r))return found('ងប់','Possibly “be mad about”.');
  if(key==='tah'&&near&&l&&!r&&!['sit','sot','kan','nv'].includes(l))return found('តើ','A particle at the end of a statement.');
  if(key==='teh'&&['sit','sot','kan','khan'].includes(l))return found('តែ','“Only”, or the end of កាន់តែ (“more and more”).');
  if(['ta','tah'].includes(key)&&['arom','yl','yy','brab'].includes(l))return found('ថា','Possibly “that”, after a verb of saying or feeling.');
  if(['tan','ton'].includes(key)&&(negated.has(l)||key==='ton'&&['kom','kit','kut'].includes(l)||['hx','hz','hy'].includes(r)&&near))return found('ទាន់','“In time” or “yet”.');
  if(key==='ta'&&r==='hg')return found('តា','“Grandfather”, in an insult.');
  if(key==='je'&&['pg','phg'].includes(l)&&!r)return found('ចែ','Possibly “older sister”.');
  if(key==='hv'&&near&&['nh','b','ke','o','oun','anh','me','vea'].includes(r)&&['lg','tv','tov','mk','mok','nham','yk','mer','merl','tver','jenh','jol'].includes(rr))return found('ហៅ','Possibly “call”.');
  if(key==='ku'&&near&&['na','oy'].includes(r))return found('គួរ','Possibly “should”, as in គួរណាស់.');
  if(key==='nes'&&!r&&['srul','srol','laor','loy','sby','klang','klg','pirus'].includes(l))return found('ណាស់','Possibly “very”.');
  if(key==='kak'&&/[0-9០-៩]$/.test(l))return found('កាក់','Possibly a coin or small change.');
  if(key==='sat'&&(['ah','អា','puk'].includes(l)||likeForms.has(l)))return found('សត្វ','“Animal”, in an insult.');
  if(key==='dom'&&/^le?r?n?g$/.test(r))return found('ដំ','The first part of ដំឡើង (“install” or “raise”).');
  if(key==='keat'&&near)return negated.has(l)||l==='men'?found('កើត'):found('គាត់','Possibly “he” or “she”.');
  if(key==='jul'&&near)return /^j(?:ua?s|ou?s|uus|uoh)$/.test(l)?found('ជុល','The end of ជួសជុល (“repair”).'):found('ចូល');
  if(key==='c'&&['luy','louy'].includes(r)&&!hardEnglish.has(l))return found('ស៊ី','“Eat” money: make it dishonestly.');
  if(key==='bok'&&near&&['luy','louy','os','ke','anh','nh'].includes(r))return found('បោក','Possibly “cheat”. It can also be បុក (“hit”).');
  // With a capital inside a sentence, or anywhere for those that are names, too, it is somebody.
  if(/^[A-Z][a-z]/.test(w.raw)&&(amongKhmer.has(key)||key==='lanh')&&(l||['vin','dal','yor','jer','pich','lanh','moa','sari','ku','kab','kne'].includes(key)))return;
  if(key==='lanh'&&(people.has(l)||['knh',"k'nh",'anh'].includes(l))&&r&&!['merl','mer','te','neng','nung'].includes(r))return found('ស្រឡាញ់');
  if(amongKhmer.has(key)&&near&&!hasObject.has(r)&&!hardEnglish.has(l)&&!hardEnglish.has(r)&&!plainEnglish(r))return found(amongKhmer.get(key));
}
const hasObject=words('a an the to no not been always never already it he she my his her your this that some any one more');
const eating=words('nham nhm nhum nhom hob houb hop c see si pisa');
// Asked last, when no phrase has settled the word.
function disguisedChoice(w,l,r,leftKhmer,hasKhmer) {
  const key=w.key;
  const uncertain=(text,reason)=>({text,kind:'review',reason});
  // Four spellings of Khmer words that look like English. Among Khmer words they hardly ever are.
  if(/^has+$/.test(key)&&(leftKhmer||hasKhmer&&l&&!english.has(l)&&!hardEnglish.has(l)&&!/s$/.test(l))&&!hasObject.has(r))
    return uncertain('ហាស','Possible emphasis after a statement. Check for English “has”.');
  if(key==='by'&&eating.has(l)&&(!['c','see'].includes(l)||hasKhmer)&&!hasObject.has(r)&&!english.has(r))
    return uncertain('បាយ','Possibly “rice” or “a meal” after a verb for eating.');
  if(key==='teas'&&(leftKhmer||hasKhmer)&&!toHome.has(l))
    return {text:w.raw,kind:'unknown',reason:'Possibly ផ្ទះ (“home”) or ទះ (“slap”). Check the sentence.'};
  if(key==='do'&&leftKhmer&&r&&!hasObject.has(r)&&!['u','you','it','that','this','not'].includes(r))
    return {text:w.raw,kind:'unknown',reason:'Between Khmer words, this may not be English “do”.'};
}
function socialChoice(w,l,r,ll,rr,atEnd,leftKhmer,hasKhmer) {
  const key=w.key;
  const uncertain=(text,reason)=>({text,kind:'review',reason});
  const clear=(text,reason)=>({text,kind:'context',reason});
  if(key==='jg'&&people.has(l)&&(['jrik','jarik','jarek','ចរិត'].includes(r)||
      (['jrik','jarik','jarek','ចរិត'].includes(ll)&&atEnd)))
    return uncertain('ចឹង','A description of how someone behaves.');
  if(key==='mix'&&people.has(r)&&/^te+h?$/.test(l))
    return uncertain('ម៉េច','Possible question after a negative reply.');
  if(key==='jg'&&['del','dea','dae'].includes(r)&&['ber','tver','ther'].includes(l))
    return uncertain('ចឹង','Possible comparison with an earlier action.');
  if(key==='del'&&['jg','jng','ចឹង'].includes(l)&&!atEnd)
    return uncertain('ដែរ','May compare a similar action or reaction.');
  if(key==='dar'&&['somtus','somtos','សុំទោស'].includes(ll)&&people.has(l)&&people.has(r))
    return uncertain('ដែល','May introduce the reason for an apology.');
  if(key==='ng'&&['hz','hx','ហើយ'].includes(l)&&['ot','ort','អត់'].includes(r))
    return uncertain('និង','Possible link between two statements.');
  if(key==="s'ser"&&['ke','គេ'].includes(l))
    return uncertain('សរសើរ','Possibly praising someone.');
  if(key==='men'&&l==="s'ser"&&leftKhmer)
    return uncertain('មែន','Possible question or emphasis after a verb.');
  if(key==='pong'&&['kdor',"k'dor",'ក្ត'].includes(r))
    return uncertain('ពង','Possible anatomical term. Check the context.');
  if(key==='jark'&&l==='orn'&&['mes','nas','ណាស់'].includes(r))
    return uncertain('ចរិត','A possible short form referring to behavior.');
  if(key==='haii'&&l==='trov')return uncertain('ហើយ','Possible confirmation.');
  if(key==='hov'&&leftKhmer)return uncertain('ហៅ','Possibly calling or naming someone.');
  if(key==='tas'&&atEnd&&(leftKhmer||(l==='backpack'&&['knong','ក្នុង'].includes(ll))))
    return uncertain('តើ','Possible emphatic particle. Check the tone.');
  // Keep this clipped spelling out of the swap matcher so it cannot change Kong.
  if(key==='knog'&&hasKhmer)
    return uncertain('ក្នុង','Possible clipped spelling of knong (in).');
  if(key==='hr'&&w.raw==='hr'&&atEnd&&l==='jg'&&leftKhmer)
    return uncertain('ហ៎','Possible question particle after a reaction.');
  if(key==='mean'&&r==='pp'&&['nv','nov','hz','hx','នៅ','ហើយ'].includes(rr))
    return uncertain('មាន','Possible question about a relationship.');
  // A final particle and a marker of experience can share a Latin spelling.
  if(['dae','dea','del'].includes(key)&&l==='me'&&!ll&&atEnd)
    return clear('ដែរ','After English “me”, this short reply means “me too”.');
  if(['dae','dea'].includes(key)&&people.has(l)&&['rk','rok','រក'].includes(r)&&['rg','rerng','រឿង'].includes(rr))
    return uncertain('ដែល','Before រករឿង this can ask whether someone has ever picked a fight.');
  if(key==='dar'&&['pel','peak','somnur','love','ពេល','ពាក្យ','សំណួរ'].includes(l)&&people.has(r))
    return uncertain('ដែល','A clause describing a time, word, or question.');
  if(key==='dar'&&leftKhmer&&(atEnd||people.has(r)))
    return uncertain('ដែរ','Possible final “too” or emphasis. Check the clause boundary.');
  if(key==='mx'&&people.has(l)&&['dg','deng','ដឹង'].includes(r))
    return uncertain('ម៉េច','A question about how someone would know.');
  if(key==='jer'&&people.has(l)&&['ot','ort','អត់'].includes(r))
    return uncertain('ជឿ','May ask whether someone believes something.');
  if(key==='muy'&&['nv','nov','នៅ'].includes(l)&&['mnus','mnos','pd','bdey','មនុស្ស','ប្តី'].includes(r))
    return uncertain('ជាមួយ','After a verb for staying, this can introduce a companion.');
  // “Je” is mostly ជេរ. After “with”, and before a word for pampering, it is an older sister.
  if(['muy','moy','muoy','mouy'].includes(key)&&['nv','nov','នៅ'].includes(l)&&r==='je')
    return uncertain('ជាមួយ','After a verb for staying, this can introduce a companion.');
  if(key==='je'&&(['jmuy','jmouy','jamuy','ជាមួយ'].includes(l)||['muy','moy','muoy','mouy'].includes(l)&&['nv','nov','នៅ'].includes(ll)||r==='tnom'))
    return uncertain('ចែ','Possibly “older sister”.');
  if(key==='neng'&&['pel','sorb','ពេល','សព្វ'].includes(l))
    return uncertain('ហ្នឹង','Possibly pointing back to a time or topic.');
  if(key==='teas'&&["k'pleang",'kpleang','កំផ្លៀង'].includes(r))
    return clear('ទះ','Part of an expression for slapping.');
  if(key==='ving'&&['mor','mok','mk','មក','tv','tov','ទៅ'].includes(l))
    return uncertain('វិញ','After a verb of motion this can mean “back”.');
  if(key==='ton'&&(['ot','ort','min','ving','vinh','វិញ','អត់','មិន'].includes(l)||
      (l==='maybe'&&atEnd)))
    return uncertain('ទាន់','May mean “in time” or “yet”. Check against the English unit.');
  if(key==='ter'&&l==='ey'&&['dl','dol','ដល់'].includes(r))
    return uncertain('ធ្វើ','Possible verb in a phrase about something to do.');
  if(key==='dl'&&['ng','nis','ហ្នឹង'].includes(r)&&leftKhmer)
    return uncertain('ដល់','May introduce an extent or limit.');
  if(key==='mex'&&['sok','b','o','ban','ke','nh','hg'].includes(r)&&hasKhmer)
    return uncertain('ម៉េច','Possible question about how or why.');
  if(key==='jg'&&['sur','su','សួរ'].includes(l)&&atEnd)
    return uncertain('ចឹង','A question about asking like that.');
  if(key==='jet'&&['berk','បើក'].includes(l)&&leftKhmer)
    return clear('ចិត្ត','Part of បើកចិត្ត (open up emotionally).');
  if(key==='arch'&&people.has(l)&&['berk','tver','nv','tv','ធ្វើ','បើក'].includes(r))
    return uncertain('អាច','A verb after a pronoun suggests ability.');
  if(key==='nak'&&['pseng',"p'seng",'ផ្សេង'].includes(r)&&leftKhmer)
    return clear('អ្នក','Part of អ្នកផ្សេង (someone else).');
  if(w.raw==='b'&&['yep','yeah'].includes(l)&&(!r||r==='morning'))
    return uncertain('បង','Possible familiar address inside an English reply.');
  if(w.raw==='o'&&l==='morning'&&atEnd)
    return uncertain('អូន','Possible familiar address after a greeting.');
  if(key==='slob'&&['ngit','ngongit','ងងឹត'].includes(l))
    return uncertain('ស្លុប','Possible intensifier for deep darkness.');
  if(key==='yg'&&['muy','moy','មួយ'].includes(l)&&['ey','ei','អី'].includes(ll))
    return uncertain('យ៉ាង','Possibly “some kind of”. Check against the pronoun យើង.');
  if(key==='jg'&&['ngit','ngongit','ងងឹត','pink','laor','orn','sart','sby','ស្អាត','ល្អ'].includes(l)&&(atEnd||['hz','hx','hy','ហើយ'].includes(r)))
    return uncertain('ចឹង','A description followed by “like this” or “like that”.');
  if(key==='jg'&&['mban','មិនបាន'].includes(l)&&['nus','nos','នោះ'].includes(r))
    return uncertain('ចឹង','Possible reference to a situation.');
  if(key==='touch'&&['tic','tix','តិច'].includes(l)&&leftKhmer)
    return clear('តួច','The two words form តិចតួច (a little).');
  if(key==='kam'&&["l'mob",'ល្មោភ'].includes(l))
    return clear('កាម','Part of ល្មោភកាម (lustful).');
  if(key==='khan'&&['ptus','ptos',"p'tus"].includes(l)&&r==='srey')
    return uncertain('ខាង','Possible clipped spelling before a reference to a person.');
  if(key==='brb'&&['min','ot','ort'].includes(l)&&leftKhmer&&!hardEnglish.has(r))
    return uncertain('ប្រាប់','A negative may precede the verb for telling.');
  if(key==='mov'&&leftKhmer&&['tha','yy','ថា'].includes(r))
    return uncertain('មក','A direction before a verb of speaking.');
  if(key==='hey'&&((l==='hey'&&r==='dak')||(r==='hey'&&rr==='dak')))
    return uncertain('ហី','Possibly acting indifferent toward someone. Check against English “hey”.');
  if(key==='aii'&&['jg','jng','ចឹង'].includes(l)&&leftKhmer)
    return uncertain('ឯង','Possible emphasis after “like that”.');
  if(key==='mor'&&r==='ving')return uncertain('មក','May be the first part of “come back”.');
  if(key==='khu'&&['neak','nak','អ្នក'].includes(l))
    return uncertain('គ្រូ','Possible clipped form of a term for a teacher.');
  if(['mouy','muy'].includes(key)&&['lg','leng','លេង'].includes(l)&&addressee.has(r))
    return uncertain('ជាមួយ','Possibly playing with someone.');
  // Tone and syntax can distinguish a reaction from a desire.
  if(key==='orr'&&!l&&['jg','jng','hx','hy','hz'].includes(r))
    return uncertain('អូ','A reaction at the start of a reply. Check against “or”.');
  if(key==='bat'&&!l&&['trov','trv','ត្រូវ'].includes(r))
    return uncertain('បាទ','Possible acknowledgment before agreement.');
  if(['jg','jng'].includes(key)&&(
      (['hr','ហ៎'].includes(r)&&['ban','orr','oh','អូ'].includes(l))||
      (['tea','tae','តែ'].includes(l)&&['trov','trv','ត្រូវ'].includes(ll))||
      (['mes','mles','ម៉េះ'].includes(r)&&['na','nah','ណា'].includes(l))||
      (['hx','hz','hy','ហើយ'].includes(r)&&['see','kernh','ឃើញ'].includes(l))||
      (['kit','គិត'].includes(l)&&['dea','dae','ដែរ'].includes(r))||
      (['ai','aii'].includes(r)&&leftKhmer)))
    return uncertain('ចឹង','A description or reaction can mean “like this” or “like that”.');
  if(key==='hot'&&['mes','mles','ណាស់','ម៉េះ'].includes(r)&&!hardEnglish.has(l))
    return uncertain('ហត់','Before Khmer emphasis this may mean tired. Check against English “hot”.');
  if(key==='del'&&atEnd&&['read','arn','dg','pnek','tver','អាន','ដឹង','ភ្នែក'].includes(l))
    return uncertain('ដែរ','Possible final “too” after an action or reaction.');
  if(key==='ov'&&['hg','haeng','ហែង'].includes(r))
    return uncertain('ឪ','Possibly a reference to someone\'s father in a retort.');
  if(key==='teas'&&toHome.has(l))
    return uncertain('ផ្ទះ','After “at” or “go”, this may mean home.');
  if(key==='het'&&['ey','ei','avey','អី','អ្វី'].includes(r))
    return clear('ហេតុ','Part of a question asking why.');
  if(key==='mx'&&(speaks(l)||['tver','kit','ធ្វើ'].includes(l)))
    return uncertain('ម៉េច','A possible question about how to do or say something.');
  if(key==='su'&&(r==='norm'||(['ot','ort','min','អត់','មិន'].includes(l)&&['ng','ke','b','bong','oun','te'].includes(r))))
    return uncertain('សួរ','Possible question or inquiry.');
  if(key==='norm'&&['su','sur','sua','សួរ'].includes(l))
    return clear('នាំ','Part of សួរនាំ (ask about something).');
  if(key==='ng'&&['su','sur','សួរ'].includes(l)&&['tell','brab','yy'].includes(r))
    return uncertain('នឹង','Possible future marker before a verb of telling.');
  if(key==='ng'&&['serj','serch','សើច'].includes(l)&&people.has(r))
    return uncertain('នឹង','May introduce the person being laughed at.');
  if(key==='tang'&&['tae','tea','តែ'].includes(r)&&['mean','tver','មាន','ធ្វើ'].includes(rr))
    return clear('តែង','Part of តែងតែ (usually or always).');
  if(key==='tang'&&['jit','chet','ចិត្ត'].includes(r)&&['min','មិន'].includes(rr))
    return uncertain('ទាំង','Possibly “even though” before a negative statement about feelings.');
  if(key==='men'&&['del','ដែល'].includes(r)&&['sby','saby','sabay','សប្បាយ'].includes(l))
    return uncertain('មិន','A possible negative in the phrase “never”.');
  if(key==='ng'&&['nhom','khnom','khnhom','ខ្ញុំ'].includes(l)&&['oy','aoy','ឱ្យ'].includes(r))
    return uncertain('នឹង','Possible future action after a first-person pronoun.');
  if(key==='an'&&['hx','hy','hz','ហើយ'].includes(r)&&!hardEnglish.has(l))
    return uncertain('អាន','A completion marker may follow the verb “read”.');
  if(key==='kee'&&['ey','ei','អី'].includes(l))
    return uncertain('គេ','Possible lengthened particle in a question.');
  if(key==='yat'&&['mae','pa','ke','ម៉ែ','គេ'].includes(r))
    return uncertain('ប្រយ័ត្ន','Possible clipped warning about someone noticing.');
  if(key==='ham'&&(r==='mban'||(['ot','ort','អត់'].includes(r)&&['ban','bn','បាន'].includes(rr))))
    return uncertain('ហាម','Possible verb for stopping or restraining something.');
  if(key==='jol'&&['kat','កាត់'].includes(l)&&['tv','tov','ទៅ'].includes(r))
    return uncertain('ចោល','After cutting, this may mean throwing something away.');
  if(['joa','joul'].includes(key)&&['kdor',"k'dor",'ក្ត','kat'].includes(l)&&['tv','tov','ទៅ'].includes(r))
    return uncertain('ចោល','Possible direction after discarding something.');
  if(key==='tv'&&w.raw!=='TV'&&(['joa','joul'].includes(l)&&leftKhmer||
      (['bat','alone','បាត់'].includes(l)&&['oy','nv','នៅ','ឱ្យ'].includes(ll))||
      (['hashtag','link'].includes(l)&&['joch','ចុច'].includes(ll))))
    return uncertain('ទៅ','A direction or instruction in a mixed phrase.');
  if(key==='mong'&&['thoak','thork','thouk','laor','ថោក'].includes(l)&&!howMany.has(r))
    return uncertain('ម៉ង','An intensifier after a description.');
  if(key==='nor'&&['ot','ort','អត់'].includes(l)&&leftKhmer)
    return uncertain('ណ៎','May emphasize a question.');
  if(key==='zeii'&&['khang','ខាង','man','ម៉ាន','nh'].includes(l))
    return uncertain('ស្រី','Possible informal spelling for a girl or woman.');
  if(key==='man'&&['zeii','srey','ស្រី'].includes(r)&&!hardEnglish.has(l))
    return uncertain('ម៉ាន','Possible question about how many.');
  if(key==='jui'&&['jg','jng','ចង់'].includes(l)&&['man','ម៉ាន'].includes(r))
    return uncertain('ចុយ','A vulgar verb is possible here. Check the wording.');
  if(key==='tang'&&['mul','moul','មូល'].includes(r))
    return clear('ទាំង','Part of ទាំងមូល (entire).');
  if(['mul','moul'].includes(key)&&['tang','teang','ទាំង'].includes(l))
    return clear('មូល','Part of ទាំងមូល (entire).');
  if(key==='moa'&&['confess','yy','tha','និយាយ'].includes(r)&&leftKhmer)
    return uncertain('មក','Possible direction before an action.');
  if((key==='lot'&&['suggested','suggestion'].includes(r)&&l==='will'&&ll==='it')||
      (key==='lort'&&r==='suggestion'&&leftKhmer))
    return uncertain('លោត','Can describe an account popping up in suggestions.');
}

function contextualChoice(w,l,r,ll,rr,atEnd,leftKhmer,hasKhmer,priorText,next) {
  const key=w.key;
  const uncertain=(text,reason)=>({text,kind:'review',reason});
  const clear=(text,reason)=>({text,kind:'context',reason});
  // Public spellings with competing readings need an adjacent phrase cue.
  // Keep these out of the global lexicon and the compound splitter.
  const local=(text,reason)=>({...clear(text,reason),phraseOnly:true});
  if(key==='morng'&&w.raw!=='MORNG'&&!hardEnglish.has(l)&&
     (['marn','ponman','ម៉ាន','ប៉ុន្មាន'].includes(r)||
      (r==='man'&&leftKhmer)||(['dol','tang','ដល់','តាំង'].includes(l)&&/^(?:[01]?\d|2[0-3]|[០១]?[០-៩]|២[០-៣])$/.test(next?.raw))))
    return local('ម៉ោង','A question or a number gives an hour.');
  if(key==='man'&&l==='morng'&&priorText==='ម៉ោង')
    return local('ម៉ាន','A question about the hour.');
  if(key==='ngut'&&w.raw!=='NGUT'&&!next?.phrase&&['terk','teuk','tirk','tuk','ទឹក'].includes(r))
    return local('ងូត','Before water, this means to bathe.');
  if(key==='lbeng'&&w.raw!=='LBENG'&&['ចាក់','ចាញ់','លេង'].includes(priorText))
    return local('ល្បែង','Playing, betting or losing suggests a game.');
  if(key==='leas'&&w.raw==='leas'&&['ញ៉ាំ','ហូប'].includes(priorText))
    return local('លាស','After eating, this can refer to clams.');
  if(key==='nheak'&&w.raw!=='NHEAK'&&['sach','សាច់'].includes(r))
    return local('ញាក់','Part of ញាក់សាច់, a strong reaction.');
  if(key==='hob'&&next?.raw==='leas')return local('ហូប','Eating before a food noun.');
  if(key==='hob'&&(['ey','ei','bay','bai','kafe','អី','បាយ','អ្វី','កាហ្វេ'].includes(r)||
      (['hz','hx','hy','ហើយ'].includes(r)&&people.has(rr))||
      (['jg','jng','jong','ចង់'].includes(l)&&['tik','tuk','ទឹក'].includes(r))))
    return clear('ហូប','A food, drink, or meal question supports eating or drinking.');
  if(key==='thvey'&&['ey','ei','avey','ka','អី','អ្វី','ការ'].includes(r))
    return clear('ធ្វើ','A question about an activity or work.');
  if(key==='jg'&&(
      (!l&&(r==='hr'||(r==='te'&&rr==='hr')||
        (['bong','oun'].includes(r)&&['sok','soksabay','soksabai','hr','tv','tver'].includes(rr))))||
      (['bong','oun'].includes(r)&&(l==='mk'||(r===l&&rr==='hr')))))
    return uncertain('ចឹង','Possibly “so” or “then” before addressing someone.');
  if(key==='kat'&&['juy','ជួយ'].includes(r)&&(people.has(rr)||['ខ្ញុំ','គេ'].includes(rr)))
    return uncertain('គាត់','A third-person pronoun may be the subject of “help”.');
  if(key==='neng'&&((['mae','mday','mey'].includes(l)&&r==='kon')||(!l&&r==='kruosa')))
    return uncertain('និង','Possibly linking family members.');
  if(key==='man'&&l==='me'&&r==='baby'&&['hr','hz','hx','ហើយ'].includes(rr))
    return uncertain('មាន','Possibly “have” between English words. Check the meaning.');
  if(key==='luy'&&l==='ka'&&['trov','trv','trauv','ត្រូវ'].includes(ll))
    return clear('លុយ','The phrase for needing something supports money.');
  if(key==='dng'&&(/^\d+$/.test(l)||['muy','pir','moy','ponman','ច្រើន'].includes(l)))
    return uncertain('ដង','A number before this form suggests a count of times.');
  if(key==='luy'&&['nas','klg','mes','klang'].includes(r)&&!['mean','os','som','jay'].includes(l))
    return uncertain('ឡូយ','Before an intensifier this can be a compliment.');
  if(key==='men'&&r==='ten'&&(hasKhmer||(!l&&!rr)))
    return uncertain('មែន','Possible first half of មែនទែន.');
  if(key==='ten'&&l==='men'&&leftKhmer)
    return uncertain('ទែន','Second half of មែនទែន, meaning “really”.');
  if(key==='mix'&&r==='ban'&&(hasKhmer||people.has(rr)||leftKhmer)&&!hardEnglish.has(l))
    return uncertain('ម៉េច','A question about how something happened.');
  if(key==='ban'&&l==='mix'&&leftKhmer)return clear('បាន','Completes the question ម៉េចបាន.');
  if(key==='ter'&&['nv','nov','នៅ'].includes(l)&&r)
    return uncertain('តែ','The two words together can mean “still”.');
  if(key==='neng'&&['song','bot','rg','year','ah','រឿង'].includes(l))
    return uncertain('ហ្នឹង','May point back to a thing.');
  if(key==='ng'&&['kvol',"k'vol",'ខ្វល់'].includes(l)&&(people.has(r)||r==='vea'))
    return uncertain('នឹង','Introduces what someone cares about.');
  if(key==='teas'&&['kbal','kabal','ក្បាល'].includes(r))
    return uncertain('ទះ','A possible action before a body part.');
  if(key==='yey'&&['jenh','chenh','tha','ta','pi'].includes(r))return uncertain('និយាយ','A verb of speaking before another word or clause.');
  if(key==='jit'&&['doch','dch','ដូច'].includes(r)&&!['jol','kreng','mean','tik'].includes(l))
    return uncertain('ជិត','Possible degree before a comparison.');
  if(['jg','jng','jang'].includes(key)&&['doch','dch','ដូច'].includes(ll)&&['nis','ng','nih','នេះ'].includes(l))
    return uncertain('ចឹង','Follows a comparison with this or that.');
  if(key==='see' && leftKhmer && !hardEnglish.has(r) && !['you','me','u','ya','him','her','us','them'].includes(r)){
    const finding=(['rk','rok','រក'].includes(ll)&&(together.has(l)||people.has(l)))||
      ['mer','merl','meul'].includes(l)||/(?:រកគ្នា|មើល)$/u.test(l);
    if(finding)return uncertain('ឃើញ','After looking or searching, English “see” may complete the Khmer expression for finding something.');
    if(['bay','bai','បាយ'].includes(r)&&['jg','jng','jong','nh','ot','tv','ban'].includes(l))
      return uncertain('ស៊ី','Before rice, this may mean “eat”.');
  }
  if(/^nrr+$/.test(key)&&atEnd&&leftKhmer&&(finalCue.has(l)||/(?:ដែរ|ទេ|អត់)$/u.test(l)))
    return uncertain('ណ៎','Possible question or emphasis at the end of a Khmer clause.');
  if(key==='nr'&&r==='ke'&&['ot','ort','mean'].includes(l))return uncertain('ណា','Possible question word before គេ.');
  if(['dea','dae','del','der'].includes(key)){
    if(['ot','ort','min','mn','មិន','អត់'].includes(l)&&r)
      return clear('ដែល','After a negative, this can express “never”.');
    if((['mnus','mnak','mnk','mnek','m\'nak','sl','slanh','rg','tngai','ngai','sorry','somtos'].includes(l)
         ||(['na','nah'].includes(l)&&['nak','neak','mnus','pozz','pros'].includes(ll)))&&
       ['nv','nov','jg','jng','jong','sl','tver','jbas','oy','knea','ke','nh','ban','mean','min','ot'].includes(r))
      return clear('ដែល','Introduces a clause describing the preceding word.');
    if(key==='del'&&atEnd&&['na','nah'].includes(l)&&ll==='pel')
      return uncertain('ដែរ','A final particle after a comparison.');
    if(key==='der'&&['jenh','chenh','tv','tov','mk','mok','lg'].includes(r))
      return uncertain('ដើរ','Possible motion verb before a direction.');
  }
  if(['jg','jng','jhg','jong','chong','jang'].includes(key)){
    if((l==='ach'&&['doch','dch','ដូច'].includes(ll))||
       (['hx','hy','hz','hery','ហើយ'].includes(r)&&['ban','ot','ort','min','បាន','អត់'].includes(rr))
       ||(l==='kom'&&r==='ey')||(['ta','tah','tea'].includes(l)&&ll==='klach'&&r==='te'))
      return clear('ចឹង','The clause describes a situation or its consequence.');
  }
  if(key==='ng'){
    if(['hx','hz','hy','hery','ke','friendship','laor2','laor²'].includes(l)&&
        ['meet','rg','jnen','jnern','j\'nen','sneha'].includes(r))
      return uncertain('និង','May join two parallel items or actions.');
    if(['soniya','sonya','jnern',"j'nern","j'nen",'jnen',"s'mapheab",'samatheap','សន្យា'].includes(l)&&
       (people.has(r)||['pdol','tver','nak','neak'].includes(r)))
      return uncertain('នឹង','May introduce the complement of a promise, ability, or feeling.');
    if(people.has(l)&&['nv','nov','min','mn','នៅ','មិន'].includes(r))
      return uncertain('នឹង','Possible future marker before a state or negative verb.');
  }
  if(['muy','moy','muoy','mouy'].includes(key)&&
      (together.has(r)||people.has(r))&&(['nv','nov','chlong',"ch'log",'chnam','ឆ្លងឆ្នាំ','នៅ'].includes(l)||
        (l==='y'&&['chlong',"ch'log",'ឆ្លង'].includes(ll))))
    return uncertain('ជាមួយ','May abbreviate “with” before a companion.');
  if(['tus','tos','tors'].includes(key)&&(r==='bei'||r==='bi'||['orr','rer','ឬ'].includes(rr)))
    return clear('ទោះ','Introduces a concession or two alternatives.');
  if(key==='tik'&&['jit','chet','jitt','ចិត្ត'].includes(r))
    return uncertain('ទឹក','Part of ទឹកចិត្ត, a word for kindness or spirit.');
  if(key==='ter'&&['oy','aoy','ឱ្យ'].includes(l))return clear('តែ','Part of ឱ្យតែ (as long as).');
  if(key==='sit'&&['tea','tae'].includes(r)&&['knea','kn','ke','yg'].includes(l)||key==='set'&&leftKhmer&&!goods.has(l)&&['tea','tae'].includes(r))
    return uncertain('សុទ្ធ','Possible first half of សុទ្ធតែ.');
  if(['jit','jet','jitt'].includes(key)&&['lop','ngob','ដល់','dol'].includes(r)&&l!=='jol')
    return uncertain('ជិត','Before a limit, this can mean “almost”.');
  if(['lg','leng'].includes(key)&&['jom','mean','sl','slanh','jes'].includes(r))
    return uncertain('លែង','May mean “no longer” before a verb.');
  if(key==='bak'&&(together.has(r)||['sloy','slooy'].includes(r)))return clear('បែក','Part of an expression for separation or breaking.');
  if(key==='ka'&&/^(19|20)\d\d$/.test(r)&&['miss','nik','nirk','kal'].includes(l))
    return uncertain('កាល','A past year may indicate a time reference.');
  if(key==='dol'&&r==='komsot')return uncertain('ដ៏','An intensifier before an adjective.');
  if(key==='mos'&&['tv','tov','ទៅ'].includes(r))return uncertain('មោះ','Possible informal invitation.');
  if(key==='bat'&&r==='top'&&rr==='fan'&&!l)return uncertain('បាត់','May ask where the fans have gone.');
  if(key==='tv'&&['sen','sin','jun','joun','jam','cham'].includes(l)&&w.raw!=='TV')
    return uncertain('ទៅ','A direction or a particle after a Khmer verb.');
  if(key==='nk'&&['mean','ot','ort','kmean','មាន','អត់'].includes(l))
    return clear('អ្នក','After an existence word, this can refer to a person.');
  if(key==='job'&&['hx','hz','hy','hery','ហើយ'].includes(r)&&!hardEnglish.has(l))
    return uncertain('ចប់','Before a completion particle, this may mean “finished”.');
  if(key==='job'&&(hardEnglish.has(l)||['mean','find','new','dream','great','good','som','want','a','get'].includes(l)))
    return {text:w.raw,kind:'english',reason:'Possible English noun for employment.'};
  if(leftKhmer&&key==='tv'&&l==='kg'&&w.raw!=='TV')return uncertain('ទៅ','May follow the verb for sleep.');
  if(leftKhmer&&key==='tea'&&(l==='sit'||l==='set'&&!goods.has(ll)))return uncertain('តែ','Possible second half of សុទ្ធតែ.');
  if(['ros','bak','rong'].includes(key)&&/^[A-Z]/.test(w.raw)&&
      (!hasKhmer||w.raw===w.raw.toUpperCase()))
    return {text:w.raw,kind:'literal',reason:'Possible name or acronym.'};
  if(key==='ach'&&(['ah','អា'].includes(l)||(['doch','dch','ដូច'].includes(l)&&
     (!r||['jg','jng','tang','teang','nas','mes'].includes(r)))))
    return uncertain('អាចម៍','A coarse comparison or insult is possible. Check against the verb អាច.');
  if(key==='c'&&['bai','bay','បាយ','mii'].includes(r)&&!hardEnglish.has(l))
    return uncertain('ស៊ី','Possible verb for eating before food.');
  if((['ponman','marn','ម៉ាន','ប៉ុន្មាន'].includes(l)||(l==='man'&&leftKhmer))&&/^nagii+$/.test(key))
    return uncertain('ថ្ងៃ','A quantity may precede a duration. Possible letter swap in ngai.');
  if(key==='mit'&&['laor','lao','smos'].includes(r))return uncertain('មិត្ត','May describe a friend.');
  if(key==='kg'&&['tv','tov','os','sdab','sdap'].includes(r)&&!/^\d+$/.test(l))
    return uncertain('គេង','Possible verb “sleep”.');
}

for(const key of [...commonEnglish,...sharedEnglish,...literalFirst])english.add(key);

// Provinces, towns, and well-known places, as they are usually written. Spaces may be missing.
const places=new Map(Object.entries({'preah sihanouk':'ព្រះសីហនុ','otdar meanchey':'ឧត្តរមានជ័យ','ratanak kiri':'រតនគិរី','mondul kiri':'មណ្ឌលគិរី','siem reap':'សៀមរាប','siem reab':'សៀមរាប',battambang:'បាត់ដំបង',battambong:'បាត់ដំបង',
  sihanoukville:'ក្រុងព្រះសីហនុ',kampot:'កំពត',kep:'កែប',kandal:'កណ្ដាល',takeo:'តាកែវ','ta keo':'តាកែវ','prey veng':'ព្រៃវែង','svay rieng':'ស្វាយរៀង',
  pursat:'ពោធិ៍សាត់',pailin:'ប៉ៃលិន',kratie:'ក្រចេះ','stung treng':'ស្ទឹងត្រែង','steung treng':'ស្ទឹងត្រែង',ratanakiri:'រតនគិរី',rattanakiri:'រតនគិរី',
  mondulkiri:'មណ្ឌលគិរី',mondolkiri:'មណ្ឌលគិរី','preah vihear':'ព្រះវិហារ','oddar meanchey':'ឧត្តរមានជ័យ','banteay meanchey':'បន្ទាយមានជ័យ',
  'tboung khmum':'ត្បូងឃ្មុំ','tbong khmum':'ត្បូងឃ្មុំ','koh kong':'កោះកុង','koh pich':'កោះពេជ្រ','koh rong':'កោះរ៉ុង','angkor wat':'អង្គរវត្ត',poipet:'ប៉ោយប៉ែត',bavet:'បាវិត',
  'toul kork':'ទួលគោក','tuol kork':'ទួលគោក',kirirom:'គិរីរម្យ',bokor:'បូកគោ'}));
for(const first of ['kampong','kompong'])for(const [second,khmer] of Object.entries({cham:'កំពង់ចាម',thom:'កំពង់ធំ',speu:'កំពង់ស្ពឺ',spue:'កំពង់ស្ពឺ',chhnang:'កំពង់ឆ្នាំង',chnang:'កំពង់ឆ្នាំង',som:'កំពង់សោម'}))
  places.set(first+' '+second,khmer);
for(const [name,khmer] of [...places])if(name.includes(' '))places.set(name.replace(' ',''),khmer);
const compounds=new Map([
  ['pon marn','ប៉ុន្មាន'],['tong ver','ទង្វើ'],['kom hos','កំហុស'],['teak tong','ទាក់ទង'],['tham leb','ថ្នាំលេប'],
  ['het pol','ហេតុផល'],['dach srach','ដាច់ស្រេច'],
  ['kru sa','គ្រួសារ'],['doy sa','ដោយសារ'],['prey psai','ព្រៃផ្សៃ'],
  ['merl thae','មើលថែ'],['mer thae','មើលថែ'],['bror mol','ប្រមូល'],
  ['jong kroy','ចុងក្រោយ'],['bom pot','បំផុត'],
  ['tung kech','ទង្គិច'],['dom ert','ដុំឥដ្ឋ'],
  ['tneak tnorng','ទំនាក់ទំនង'],['bom plex','បំភ្លេច'],
  ['ka ngia','ការងារ'],['ka ngea','ការងារ'],['chea nich','ជានិច្ច'],
  ['kamral prom','កម្រាលព្រំ'],['cham bab','ចំបាប់'],['banh cheak','បញ្ជាក់'],
  ['banh-ha','បញ្ហា'],['banh ha','បញ្ហា'],
  ['jom vinh','ជុំវិញ'],['peak por','ពាក់ព័ន្ធ'],['pi bak','ពិបាក'],['pi phub','ពិភព'],['pdas sa','ផ្តាសា'],['rerng morm','រឹងមាំ'],
  ['r kun','អរគុណ'],['ah rom','អារម្មណ៍'],['nea tii','នាទី'],['heto pol','ហេតុផល'],
  ['bes dung','បេះដូង'],['chy vit','ជីវិត'],['sous dey','សួស្តី'],['nhe nhai','ញ៉ែញ៉ៃ'],
  ['som rab','សម្រាប់'],['song kherm','សង្ឃឹម']]);
for(const [name,khmer] of places)if(name.includes(' '))compounds.set(name,khmer);
// These clues classify text already left in Latin script. Short forms need
// a grammatical cue, since an initial on its own can have several readings.
const socialEnglish=words("dream dreams online lucky kidding movie yesterday worry focus random fine manual anything confused used mention ball win challenge forgot rest shopping better school back site starts moves many options spain goodnight chill actually well confident yourself enough explanation compare i'll kiss group confessed fake hate chocolate priority married teeth tooth shower forget important past hunting until part second badness paste bye wait yep yeah morning situation heart ready enjoy that's someone can't force few days without feelings stopped loving oh god believe guys storylines storyline hashtag sending hug wlw ending hurt diamond confess confession act cheap save control stalk police ex join matcha single find suggestion suggested maybe reality straight facebook skincare never care block change backpack use princess one request took almost week space cheat treat ignore pls put up telling reason out uncomfortable clear relationship she's every things lunch then between confusing ask anyway other fun there's nothing wrong stop mature waste uncertain thing both white text girl bruh screenshot manly gay series wake guy gayed aren't supposed festival bestie flag ego end here's short bio age height weight lean skinny live around questions interested languages refund gym unblock style smart question brain treated little sister something doesn't");
const chatEnglish=words('decided even struggling waiting talking shit');
const chatParticiples=words('talking waiting struggling speaking looking going');
const chatVerbs=words("decided say said need want know have think like help don't dont are were can will did do");
function chatCue(key,l,r,ll) {
  if(/^(?:ah)?b{2,3}e{1,4}$/.test(key))return 'Possible shortening of “babe”.';
  if(/^aww+$/.test(key)&&!l)return 'Possible affectionate exclamation.';
  if(key==='pic'&&l==='mean'&&r==='ot')return 'Possibly short for picture.';
  if(key==='hey'&&!l&&!r)return 'Possible English greeting.';
  if(key==='tmr'&&['tv','mk','jam','sin','chab'].includes(r))return 'Possibly tomorrow.';
  if(key==='swt'&&['dream','dreams'].includes(r))return 'Possibly “sweet”.';
  if(key==='fri'&&l==='ex')return 'Possible abbreviation for friend.';
  if(/^(?:eh{2,}|huh{2,}|oh{2,})$/.test(key)&&(!r||r==='yy'))return 'Possible written interjection.';
  if(key==='u'&&l==='man'&&clockWord.has(ll))return 'Possible English shorthand for you.';
  if(key==='u'&&['sl','see','block','ber','te'].includes(l))return 'Possible English shorthand for you.';
  if(key==='gf'&&l==='mean')return 'Possible abbreviation for girlfriend.';
  if(key==='fri'&&l==='gf')return 'Possible abbreviation for friend.';
  if(key==='bby'&&l==='pek')return 'Possible term of affection.';
  if(key==='bb'&&l==='mix')return 'Possible term of affection.';
  if(key==='talking'&&r==='stage'||key==='stage'&&l==='talking')return 'Possible early stage of a relationship.';
  if(key==='cfs'&&l==='mjas')return 'Possible abbreviation for a confession post.';
  if(key==='tmr'&&r==='sonya')return 'Possibly tomorrow.';
  if(key==='u'&&['nik','dauch','joljit'].includes(l))return 'May mean “you” in a mixed phrase.';
  if(key==='bby'&&l==='mk')return 'Possible term of affection.';
  if(key==='bby'&&!l&&!r)return 'Possible term of affection.';
  if(key==='tmr'&&together.has(l))return 'Possibly tomorrow.';
  if(key==='u'&&particle.test(r))return 'May mean “you”.';
  if(key==='lvl'&&r==='of')return 'Possible abbreviation for level.';
  if(/^(?:ha){2,}h?$|^hahha+$/i.test(key))return 'Possible laughter.';
  if(/^omg+a+h+$/.test(key))return 'Possible written exclamation.';
  if(key==='bl'&&r==='series')return 'Genre abbreviation.';

  if((key==='fk'&&r==='u')||(key==='u'&&l==='fk'))return 'English shorthand in a retort.';
  if(/^eh+$/.test(key)&&!l)return 'An interjection at the start of a sentence.';
  if(key==='boi'&&['smart','good','bad'].includes(l))return 'Informal English spelling of “boy”.';
  if(key==='um'&&!l&&['i','we','you','it'].includes(r))return 'Possible English hesitation.';
  if(key==='u'&&(['find','and'].includes(l)||['tok','tuk','never','keep'].includes(r)))return 'Possible English shorthand for “you”.';
  if(key==='ur'&&['time','gf','ahh'].includes(r))return 'Possible English shorthand for “your”.';
  if(key==='gf'&&['ur','your','my','his'].includes(l))return 'Likely short for girlfriend.';
  if(key==='rls'&&['mature','our','my'].includes(l))return 'Possibly short for relationship.';
  if(key==='cf'&&['moa','mk','mok'].includes(l))return 'May abbreviate “confess” or “confession”.';
  if(key==='go'&&r==='to')return 'English verb of motion.';
  if(key==='bby'&&['do','you','hey','hope','morning'].includes(l))return 'Possible term of affection.';
  if(/^hmm+$/.test(key))return 'Possible hesitation.';
  if(socialEnglish.has(key))return 'English word kept as typed.';
  if(key==='moots'&&['on','fb','with'].includes(r))return 'May mean mutual followers.';
  if(key==='fb'&&(['on','fri','friend','friends'].includes(l)||['friend','friends'].includes(r)))return 'Possible abbreviation for Facebook.';
  if(key==='hiv'&&['kert','koet','កើត'].includes(l))return 'Possible reference to HIV. Keep the original initials.';
  if(key==='acc'&&['lock','suggestion','my','your'].includes(l))return 'May abbreviate “account”.';
  if(key==='lock'&&['acc','account'].includes(r))return 'Possible English verb before an account.';
  if(key==='pf'&&['mer','merl','meul'].includes(l))return 'May abbreviate “profile”.';
  if(key==='fri'&&r==='fb')return 'Possibly short for friend.';
  if(key==='tmr'&&['save','tuk','read','see'].includes(l))return 'May abbreviate “tomorrow”.';
  if(key==='u'&&l==='took'&&['almost','one','a'].includes(r))return 'Likely short for “you”.';
  if(/^huh+$/.test(key)&&!l)return 'Possible interjection.';
  if(/^hue{2,}$/.test(key))return 'Possible written sound of crying.';
  if((key==='open'&&r==='salary')||(key==='salary'&&l==='open'))
    return 'In a payroll conversation, “open salary” can mean getting paid.';
  if(key==='salary')return 'English word for pay.';
  if(key==='doing'&&['bong','oun','បង','អូន'].includes(r)&&(!l||['hi','hello','bong','oun'].includes(l)))
    return 'In a greeting, this can ask “What are you doing?”';
  if(key==='busy'||key==='doing')return 'English word kept as typed.';
  if(key==='etc')return 'English abbreviation.';
  if(key==='u'&&l==='for'&&['waiting','wait','looking','here','there','happy'].includes(ll))
    return 'Likely short for “you” after “for”.';
  if(key==='huh'&&!l)return 'English interjection at the start of a sentence.';
  if((key==='waiting'&&r==='for')||(['decided','talking'].includes(key)&&r==='to')||(key==='go'&&l==='to'))
    return 'Likely part of an English verb phrase.';
  if(chatEnglish.has(key)&&[l,r].some(n=>chatEnglish.has(n)||english.has(n)&&!collision.has(n)||n==='ur'))
    return 'English word in a familiar English phrase.';
  if(key==='u'&&(chatVerbs.has(r)||['are','can','did','do','will','would','could'].includes(l)))
    return 'Likely short for “you” in this English phrase.';
  if(key==='ur'&&['struggling','waiting','talking','friend','family','name','money','phone'].includes(r))
    return 'Possibly “your” or “you\'re” in this phrase.';
  if(key==='tf'&&['why','what','how','where','who'].includes(l)&&['are','is','do','did','was','would'].includes(r))
    return 'English emphasis in a question.';
}

const numberToken=t=>t?.kind==='number'||/^[០-៩]+$/.test(t?.raw||'');
function markDialogue(chunks,input) {
  let beginning=true;
  for(const [i,t] of chunks.entries()){
    if(t.kind==='space'){
      if(/[\r\n\u2028\u2029]/.test(t.raw))beginning=true;
      continue;
    }
    const left=input[t.start-1]||'', right=input[t.end]||'';
    if(t.raw==='/'&&(/\s/.test(left)&&/\s/.test(right)||/[\r\n\u2028\u2029]/.test(left+right))){
      // Preserve fractions and dates, including spaced numeric notation.
      const before=chunks[i-(chunks[i-1]?.kind==='space'?2:1)];
      const after=chunks[i+(chunks[i+1]?.kind==='space'?2:1)];
      if(!numberToken(before)||!numberToken(after)){
        t.kind='divider';
        beginning=true;
        continue;
      }
    }
    if(beginning&&t.raw==='-'&&/[ \t]/.test(right)){
      t.kind='bullet';
      continue;
    }
    if(beginning&&t.kind==='latin'&&/^[A-Z]$/.test(t.raw)&&
       right===':'&&/[ \t]/.test(input[t.end+1]||''))t.kind='speaker';
    beginning=false;
  }
}

// Whitespace is already filtered. A turn break remains a separate token.
function dollarAmountAt(tokens,i){
  const digits=p=>/^[0-9០-៩]+$/.test(p?.raw||'');
  if(tokens[i]?.raw==='$')return digits(tokens[i+1]);
  if(!digits(tokens[i]))return false;
  if(tokens[i+1]?.raw==='$')return true;
  return tokens[i+1]?.raw==='.'&&digits(tokens[i+2])&&tokens[i+3]?.raw==='$';
}

// Whole-word spellings checked against paired public sources. Keep separate
// from the lexicon so they cannot become automatic readings or context cues.
const chatSuggestions=new Map([
  ["b'oun",'ប្អូន'],['khoenh','ឃើញ'],['bontich','បន្តិច'],['phnhae','ផ្ញើ'],
  ['chlery','ឆ្លើយ'],['tomlai','តម្លៃ'],['preuk','ព្រឹក'],['khae','ខែ'],
  ['saek','ស្អែក'],['pleang','ភ្លៀង'],['plet','ភ្លែត'],['psa','ផ្សារ'],
  ['por','ពណ៌'],['dok','ដក'],['leun','លឿន'],['kchei','ខ្ចី']
]);

// Extra homographs and abbreviations only veto the short-form review cue.
// They never classify text or alter the normal dictionary lookup.
const reviewLatin=words('abs aka ale ant api are ate avi bad bae bay bee bib boa bod bop boy bra buy car cat caw cod col con cop coy cpa cup cur dad day dev die doc dog dub due duh eel eta eye fan fat fit fun gas gen git god got guy gym had her hey hip his hmu hop hub ice idk ima imo inn ipo jar jet job jog joy jul jun key kid kip kit lab lag law leg lie lol loo low luv mac mag map may men mic mob mod mom moo mop nag naw net new nip nod noo nor oar omg our pay pea pen pet phi pid pie pop pub pus rag rec red rep rev rid rob rod roe rub rue run say sea set sex sip sir sit ski sky sly son sos sow sry sub sun suv tea the toe top tug two uri use via vie way win yep yes you yup zip');
const suggestionWord=p=>p?.kind==='latin'&&p.choices&&!p.phrase&&!p.compound&&!p.phraseOnly&&
    p.choices[0].kind!=='english'&&!english.has(p.key)&&!hardEnglish.has(p.key)&&
    !keepLatin.has(p.key)&&!socialEnglish.has(p.key)&&!chatEnglish.has(p.key);
function suggestionStrength(parts,i,excluded){
  let anchors=0,blocked=false;
  for(const d of [-1,1]){
    for(let step=0;step<2;step++){
      const j=i+2*d*step;
      const gap=parts[j+d],word=parts[j+2*d];
      if(gap?.kind!=='space'||!/^ +$/.test(gap.raw)||!word)break;
      if(!suggestionWord(word)||(excluded&&(excluded.has(word)||word.changed||reviewLatin.has(word.key)))){
        if(!step&&word.choices)blocked=true;
        break;
      }
      const c=word.choices[0];
      if(word.raw.length<2||!['exact','context'].includes(c.kind)||!/^[ក-៓]+$/u.test(c.text))break;
      anchors++;
    }
  }
  return blocked?-1:anchors;
}
function suggestUnknown(parts,heads){
  for(const [i,p] of parts.entries()){
    if(p.choices?.[0].kind!=='unknown'||!suggestionWord(p)||p.raw!==p.raw.toLowerCase())continue;
    const text=chatSuggestions.get(p.key);
    if(!text||!heads.has(text))continue;
    if(suggestionStrength(parts,i)<(p.raw.length===3?2:1))continue;
    const n=p.choices.findIndex(c=>c.text===text);
    if(n===0||n===1)continue;
    const choice=n<0?{text,kind:'review',reason:'Possible Khmer spelling. Check the intended word.'}:
      p.choices.splice(n,1)[0];
    p.choices.splice(1,0,choice);
  }
}

// Explicit English frames. Keep the Khmer option in the same editable token.
// Use lexer neighbors so URLs, speaker changes, and sentence stops cannot act as cues.
function englishFrame(ws,i,key,l,r,allowExtra){
  if(key!=='pg'&&key!=='sos')return;
  const right=ws[i+1];
  if(ws[i-1]?.compound)l='';
  if(right?.compound)r='';
  if(key==='pg'){
    const number=right?.raw==='-'?ws[i+2]:right;
    if((number?.kind==='number'&&number.raw==='13')||
       /^(?:rated|ratings?)$/.test(l)||/^(?:rated|ratings?)$/.test(r))
      return 'Film rating in English.';
  }else if(['send','sent','sending'].includes(l)||r==='signal'||(l==='an'&&r==='call')){
    return 'Possible distress signal in English.';
  }
  // The added cues are ambiguous after Khmer and in tab-separated text.
  // Keep the established rating and distress phrases available in both cases.
  if(allowExtra){
    if(key==='pg'&&/^(?:movies?|films?)$/.test(r))return 'Film rating in English.';
    if(key==='sos'&&(['emergency','satellite'].includes(l)||
       /^(?:only|mode|feature|button|icon|calls?|messages?)$/.test(r)))
      return 'English emergency or phone status term.';
  }
}

// Decide these exact spellings after lookup. Changing the language of SOS
// earlier can remove a dictionary reading from a nearby Khmer word.
function preserveAbbreviations(parts){
  const neighbor=(i,d)=>{
    const word=parts[i+2*d];
    if(/^ +$/.test(parts[i+d]?.raw)&&word?.kind==='latin'&&word.choices&&!word.compound)
      return word.raw.toLowerCase();
  };
  for(const [i,w] of parts.entries()){
    if((w.raw!=='SOs'&&w.raw!=='SOS')||w.choices?.[0].kind!=='exact')continue;
    const gap=parts[i-1];
    const prev=gap?.kind==='space'&&!/[\r\n\u2028\u2029]/.test(gap.raw)?parts[i-2]:gap;
    if(prev&&prev.kind!=='boundary'&&/[\u1780-\u17ff]/.test(selected(prev).text))continue;
    const left=neighbor(i,-1);
    let reason;
    if(w.raw==='SOs'&&['my','our','your','their','his','her'].includes(left))
      reason='English abbreviation after a possessive.';
    if(w.raw==='SOS'&&(left==='international'||neighbor(i,1)==='international'))
      reason='English abbreviation next to “International”.';
    if(!reason)continue;
    w.choices=[{text:w.raw,kind:'english',reason},...w.choices.filter(c=>c.text!==w.raw)];
  }
}

// Only literal spaces and direct, uncorrected readings count. These additions
// belong to the menu and must never supply evidence to the comma pass.
const actionEvidence=new WeakMap();
const completedActions=new Set(['ញ៉ាំ បាយ','ហូប បាយ','មក ដល់','ទៅ ដល់','ធ្វើ ការ','រៀន ចប់','ធ្វើ រួច']);
const additivePredicates=new Set(['ចង់','នឹក គេ','អស់ ចិត្ត','ចង់ ទៅ','ចង់ បាន','ធ្វើ ការ','ញ៉ាំ បាយ','ហូប បាយ','ទៅ','ដឹង','រៀន']);
function finalAlternative(parts,i,inferred,evidence){
  const w=parts[i];
  if(!w||!['hai','del'].includes(w.raw)||w.key!==w.raw||w.phrase||w.compound||
     !w.choices||w.changed||w.selected!==0||inferred.has(w)||selected(w).kind==='english')return;
  const next=parts[i+1]?.kind==='space'&&/^ +$/.test(parts[i+1].raw)?parts[i+2]:parts[i+1];
  if(next&&!ending.test(next.raw))return;
  const prior=[];
  for(let j=i-2;j>=0&&prior.length<3;j-=2){
    const p=parts[j];
    if(parts[j+1].kind!=='space'||!/^ +$/.test(parts[j+1].raw)||p.kind!=='latin'||!p.choices||p.changed||
       p.selected!==0||inferred.has(p)||p.compound||p.phrase||p.phraseOnly||
       p.raw!==p.key||!['exact','context','review'].includes(selected(p).kind))break;
    evidence?.push(p);
    prior.unshift(selected(p).text);
    if(w.raw==='hai'&&prior.length===2&&completedActions.has(prior.join(' ')))
      return {text:'ហើយ',kind:'review',reason:'After an action this can mean “already”.'};
    if(w.raw==='del'&&prior.length===1&&prior[0]==='ម៉េច')
      return {text:'ដែរ',kind:'review',reason:'After ម៉េច this can be a question particle.'};
    if(w.raw==='del'&&prior[0]==='ក៏'&&additivePredicates.has(prior.slice(1).join(' ')))
      return {text:'ដែរ',kind:'review',reason:'After ក៏ this can mean “also”.'};
  }
}

export function createReader(source,readings=null,defaults={}) {
  const lex=new Map(), rows=[];
  for (const line of source.trim().split(/\r?\n/)) {
    if (!line || line.startsWith('#')) continue;
    const [forms,values]=line.split('|');
    for (const key of forms.split(' ')) {
      if (lex.has(key)||!values) throw Error('Check lexicon entry '+key);
      lex.set(key,values.split(' '));
      for(const khmer of lex.get(key)) rows.push({latin:key,khmer,source:'reader'});
    }
  }
  const lookupContext=readings?{lex,english,heads:new Set(readings.words),
    frequent:new Set(readings.words.slice(0,readings.common??0)),review:kinds.review}:null;
  const match=createMatcher(rows);
  const breakable=new Set([...lex.keys()].filter(k=>!english.has(k)||k==='jam'));
  // One extra letter on a word of two or three, as in “loyy”. Initials, a name inside a sentence, an English word, and a
  // common word of the dictionaries look the same, and come first. In three letters, two vowels spell a long one, as in
  // “tii”: the editor suggests those.
  function drawnOut(raw,key,found,left,hasKhmer){
    if(/^[a-z]([aeiou])\1$/.test(key)||/[A-Z]{2}$/.test(raw)||left&&/^[A-Z]/.test(raw))return false;
    const entry=readings?.english?.[key];
    if(entry&&!(entry.khmerOften&&hasKhmer))return false;
    const listed=key.length===4&&readings&&Object.hasOwn(readings.keys,key)?readings.keys[key].filter(id=>id<readings.common):[];
    return !listed.length||listed.some(id=>found.some(r=>r.khmer===readings.words[id]));
  }
  const known=k=>['mea','pteas','phteah','phteas'].includes(k)||swearing.has(k)&&k!=='mh'||lex.has(k)&&!english.has(k)&&!collision.has(k)&&!weak.has(k);
  // An editor may surface a choice, never change its index or select it.
  // Ignore words whose evidence depended on punctuation inference or a correction.
  const inferred=new WeakSet();
  function reviewSuggestion(parts,word){
    if(word.raw==='hai'||word.raw==='del'){
      if(!word.choices||word.changed||word.selected!==0)return;
      const option=finalAlternative(parts,parts.indexOf(word),inferred);
      if(option)return word.choices.find(c=>c.text===option.text&&c!==selected(word));
      // Do not present the dictionary-only greeting as a confident correction.
      if(word.raw==='hai')return;
    }
    if(!readings||!suggestionWord(word)||word.changed||word.selected!==0||
       word.choices[0].kind!=='unknown'||!/^[a-z]{3}$/.test(word.raw)||
       word.raw!==word.key||reviewLatin.has(word.key)||inferred.has(word))return;
    const ids=Object.hasOwn(readings.keys,word.key)&&readings.keys[word.key];
    if(!ids||ids.length!==1)return;
    const matches=word.choices.filter(c=>/^[ក-៓]+$/u.test(c.text));
    if(matches.length!==1||matches[0].text!==readings.words[ids[0]])return;
    const i=parts.indexOf(word);
    if(i>=0&&suggestionStrength(parts,i,inferred)>=2)return matches[0];
  }
  // Editor-only alternatives. Derive repeat evidence from the current batch,
  // so reset, deletion, and re-editing cannot leave stale confirmations.
  const batches=new WeakMap(),directChoices=new WeakSet(),wholeWords=new WeakSet(),amongEnglish=new WeakSet(),alone=new Map();
  const eligible=w=>suggestionWord(w)&&w.choices[0].kind==='unknown'&&
    /^[a-z]{2,32}$/.test(w.raw)&&w.key===w.raw&&!reviewLatin.has(w.key)&&
    w.key!=='hai'&&w.key!=='del'&&!inferred.has(w);
  function repeatedReading(rows,row,word,batch){
    const index=rows.indexOf(row);
    let start=index;
    while(start>0&&!rows[start].blank)start--;
    const contexts=new Set();
    let text;
    for(let i=start;i<rows.length&&(i===start||!rows[i].blank);i++){
      const other=rows[i];
      if(other.speaker!==row.speaker||other.inferred!==row.inferred||other.group!==row.group)continue;
      for(const w of other.words){
        if(!w.changed||w.raw!==word.raw||batches.get(w)!==batch)continue;
        if(selected(w).kind==='expansion')return;
        const value=selected(w).text.normalize('NFC');
        // Choosing the Latin spelling is also a decision against reuse.
        if(!/^[ក-ឳ][ក-៓]{0,31}$/u.test(value)||(text&&value!==text))return;
        text=value;
        if(other!==row&&eligible(w))contexts.add(other.words.map(p=>p.key).join(' '));
      }
    }
    if(contexts.size>=2)return text;
  }
  const cleanCue=w=>suggestionWord(w)&&!reviewLatin.has(w.key)&&!w.changed&&
    !inferred.has(w)&&w.selected===0&&/^[ក-៓]+$/u.test(w.choices[0].text);
  function plainTurn(row){
    const body=row.parts.map(p=>p.raw).join('');
    return /^ *[A-Za-z][a-z]*(?: +[a-z]+)*[ .!?។…\p{Emoji_Presentation}\uFE0F]*$/u.test(body);
  }
  // A split filename or a label can look like a Khmer cue. Require a whole
  // turn of unedited Khmer readings with only spaces and a natural ending.
  function cleanTurn(row,word){
    if(!plainTurn(row))return;
    return row.words.every(w=>w===word||cleanCue(w));
  }
  const exact=(w,text)=>w?.choices[0].kind==='exact'&&w.choices[0].text===text;
  // A listed or dictionary reading stays selected. Only a single Khmer
  // default and its Latin original leave room for a second Khmer choice.
  function secondReading(row,word,batch){
    const {raw,choices}=word;
    if(!readings||word.key!==raw||
       choices.length!==2||choices[1].text!==raw||!cleanTurn(row)||
       !row.words.every(w=>batches.get(w)===batch)||
       suggestionStrength(row.parts,row.parts.indexOf(word),inferred)<2)return;
    const i=row.words.indexOf(word);
    const left=row.words[i-1],right=row.words[i+1],last=row.words[i+2];
    const [first,second]=row.words;
    const wants=first.key==='nh'&&first.choices[0].text==='ខ្ញុំ'&&
      second?.raw==='jg'&&second.choices[0].kind==='context'&&second.choices[0].text==='ចង់';
    if(raw==='royak'){
      if(row.words.length!==3||i!==1||choices[0].kind!=='review'||choices[0].text!=='រយ៉ក'||
         !/^[Mm]ouy$/.test(left.raw)||!exact(left,'មួយ')||right.raw!=='nis'||!exact(right,'នេះ')||
         !lookupContext.heads.has('រយៈ'))return;
      return {text:'រយៈ',kind:'contextChoice',reason:'The phrase may mean “lately.”'};
    }
    if(raw==='jut'){
      if(!exact(word,'ជិត')||right?.raw!=='terk'||!exact(right,'ទឹក')||
         last?.raw!=='pnek'||!exact(last,'ភ្នែក')||!lookupContext.heads.has('ជូត'))return;
      // Allow a short request or a personal subject, never a location cue.
      const end=row.words[i+3];
      if(!wants){
        if(i>2||(i===2&&(first.key!=='mos'||first.choices[0].text!=='មក')))return;
        if(left&&!((left.key==='b'&&left.choices[0].text==='បង')||
           (left.key==='nh'&&left.choices[0].text==='ខ្ញុំ')||
           (left.key==='som'&&left.choices[0].text==='សុំ')))return;
      }else if(i!==2)return;
      if(end&&(row.words.length!==i+4||end.raw!=='oy'||end.choices[0].text!=='ឱ្យ'))return;
      return {text:'ជូត',kind:'contextChoice',reason:'Possibly “wipe” before the word for tears.'};
    }
    // Account for the whole turn. Never search a substring for the swimming cue.
    if(raw!=='heal'||choices[0].kind!=='review'||choices[0].text!=='ហ៊ាល'||
       !/^[Rr]ean$/.test(left?.raw)||!exact(left,'រៀន')||
       right?.raw!=='terk'||!exact(right,'ទឹក')||!lookupContext.heads.has('ហែល'))return;
    // A first-person intention can precede an exact movement verb.
    let start=wants?2:0;
    if(row.words[start].key==='tov'&&exact(row.words[start],'ទៅ'))start++;
    if(i!==start+1)return;
    if(last){
      const final=row.words[i+3];
      if(row.words.length!==i+4||last.raw!=='tt'||!exact(last,'ទៀត')||
         !/^h[xyz]$/.test(final.raw)||!exact(final,'ហើយ'))return;
    }
    return {text:'ហែល',kind:'contextChoice',reason:'Possibly “swim” in a phrase about learning to swim.'};
  }
  // Only a complete request to relay a year can disambiguate initial
  // “mean”. Check every token, including the number outside row.words.
  function reportedYear(row,word){
    const first=row.words[0],[say,now,done]=row.words.slice(-3);
    const year=row.parts[row.parts.indexOf(say)+2];
    if(first.kind!=='latin'||first.changed||first.selected!==0||inferred.has(first)||
       first.phrase||first.compound||first.phraseOnly||first.choices[0].kind!=='context'||
       first.choices[0].text!=='មាន'||!exact(say,'ថា')||year?.kind!=='number'||
       !/^20[0-9]{2}$/.test(year.raw)||now.choices[0].text!=='ឥឡូវ'||!exact(done,'ហើយ'))return false;
    const body=row.parts.map(p=>p.raw).join('');
    return /^ *[Mm]ean(?: +[a-z]+){10} +tha +20[0-9]{2} +[Ll]ov +hx[ .!?។…\p{Emoji_Presentation}\uFE0F]*$/u.test(body)&&
      row.words.every(w=>w===first||w===word||cleanCue(w));
  }
  function locationOption(row,word){
    const n=row.words.length;
    if(![6,10,14].includes(n)||!lookupContext.heads.has('ជិត')||
       !row.words.every(w=>batches.get(w)===batches.get(word)))return;
    const report=n===14;
    if(!(report ? reportedYear(row,word) : cleanTurn(row,word)))return;
    const [who,person,at,near,them,ask,help,tell,again,please]=row.words.slice(report?1:0);
    if(near!==word||who.key!=='na'||who.choices[0].text!=='ណា'||person.raw!=='ke'||!exact(person,'គេ')||
       at.raw!=='nv'||!exact(at,'នៅ')||them.raw!=='kort'||them.choices[0].text!=='គាត់'||
       ask.raw!=='ot'||!exact(ask,'អត់'))return;
    if(help&&(help.raw!=='juy'||!exact(help,'ជួយ')||tell.raw!=='brab'||!exact(tell,'ប្រាប់')||
       again.raw!==them.raw||again.choices[0].text!=='គាត់'||please.raw!=='phg'||!exact(please,'ផង')))return;
    return {text:'ជិត',kind:'contextChoice',reason:'Possibly “near” in a question about who is nearby.'};
  }
  // Neither turn has enough adjacent evidence for a visible suggestion.
  // A deliberate lookup can check the listed spelling without counting
  // tentative readings or the unresolved final word as extra cues.
  function dachLookup(row,word,batch){
    const words=row.words,n=words.length;
    if(word.raw!=='daj'||(n!==6&&n!==9)||batch.phonetic===false||
       word.choices.length!==1||word.choices[0].text!==word.raw||
       lex.get('dach')?.[0]!=='ដាច់'||!Object.hasOwn(readings.keys,'dach')||
       !readings.keys.dach.some(i=>readings.words[i]==='ដាច់'))return;
    if(!plainTurn(row))return;
    const tail=words.at(-1),tokens=row.parts.filter(p=>p.choices);
    if(!eligible(tail)||tail.choices[0].text!==tail.raw||tokens.length!==n||
       !words.every((w,i)=>tokens[i]===w&&batches.get(w)===batch&&!w.changed&&w.selected===0&&
         w.key===w.raw.toLowerCase()&&(w===word||w===tail||cleanCue(w))))return;
    const matches=(w,key,text,kind='review')=>w.key===key&&w.choices[0].kind===kind&&w.choices[0].text===text;
    const i=n===6?1:5;
    if(words[i]!==word||!matches(words[i+1],'jit','ចិត្ត'))return;
    if(n===6){
      if(!matches(words[0],'min','មិន')||!matches(words[3],'hav','ហៅ','exact')||
         !matches(words[4],'te','ទេ')||tail.raw!=='bii')return;
    }else{
      if(!matches(words[0],'pin','ប៉ុណ្ណ')||!matches(words[1],'ng','ហ្នឹង','context')||
         !matches(words[2],'hz','ហើយ','exact')||!matches(words[3],'nah','ណា')||
         !matches(words[4],'ke','គេ','exact')||!matches(words[7],'jorl','ចោល','exact')||
         tail.raw!=='heh')return;
    }
    return {text:'ដាច់',kind:'contextChoice',lookupOnly:true,reason:'Check whether ដាច់ចិត្ត fits here.'};
  }
  function contextualOption(row,word){
    if(word.raw==='jert')return locationOption(row,word);
    if((word.raw!=='tne'&&word.raw!=='beam')||!cleanTurn(row,word))return;
    const i=row.words.indexOf(word);
    const left=row.words[i-1],right=row.words[i+1];
    if(word.raw==='tne'){
      if(i===1&&row.words.length===3&&/^[Nn]v$/.test(left.raw)&&exact(left,'នៅ')&&
         right.raw==='ot'&&exact(right,'អត់'))
        return {text:'ទំនេរ',kind:'contextChoice',reason:'Possibly asking whether someone is free.'};
      return;
    }
    // Keep English beam unless a request and two exact Khmer cues agree.
    if(!left||right?.raw!=='kdor'||!exact(right,'ក្ត'))return;
    // A tentative prefix alone can be a label. Accept a first-person
    // subject or require an exact word immediately before the request.
    const prefix=row.words[i-2];
    if(prefix&&prefix.choices[0].kind!=='exact'&&
       !(i===2&&prefix.key==='nh'&&prefix.choices[0].text==='ខ្ញុំ'))return;
    const degree=row.words[i+2],final=row.words[i+3];
    if(!degree||row.words.length>i+4)return;
    const want=/^[Jj](?:g|ong)$/.test(left.raw)&&left.choices[0].text==='ចង់';
    const ask=/^[Ss]om$/.test(left.raw)&&left.choices[0].text==='សុំ';
    const ending=(final?.raw==='mk'&&exact(final,'មក'))||(final?.raw==='mer'&&exact(final,'មើល'));
    if((want&&!final&&degree.raw==='mes'&&exact(degree,'ម៉េះ'))||
       (ask&&ending&&degree.raw==='tic'&&exact(degree,'តិច')))
      return {text:'បៀម',kind:'contextChoice',reason:'Possible verb in an explicit phrase. Check the context.'};
  }
  // Only these complete posting contexts can contain inert English or
  // unresolved words. Neither supplies evidence for the time expression.
  function postingPeriod(row,word,batch){
    const joined=word.raw==='1royak',words=row.words;
    if(!readings||words.length!==(joined?9:12)||words[joined?2:1]!==word||
       !lookupContext.heads.has('រយៈ')||!lookupContext.heads.has('មួយ')||
       suggestionStrength(row.parts,row.parts.indexOf(word),inferred)<2)return;
    const body=row.parts.map(p=>p.raw).join('');
    if(!/^ *[A-Za-z][a-z]*(?: +(?:[a-z]+|1royak))*(?: +ចាំ[ក-ឳ][ក-ឳា-៓]{0,19} +ផុសវិញ(?:ហើយ)?ណា +កុំ[ក-ឳ][ក-ឳា-៓]{0,19})?[ .!?។…\p{Emoji_Presentation}\uFE0F]*$/u.test(body))return;
    const content=row.parts.filter(p=>p.kind!=='space');
    if(!words.every((w,i)=>w===content[i]&&batches.get(w)===batch&&!w.changed&&w.selected===0&&
       !inferred.has(w)&&!w.phrase&&!w.compound&&!w.phraseOnly&&w.key===w.raw.toLowerCase()&&
       w.kind===(joined&&w===word?'mixedDigits':'latin')))return;
    const literal=(w,key,kind='unknown')=>w.key===key&&w.choices[0].kind===kind&&w.choices[0].text===w.raw;
    const cue=(w,key,text)=>w.key===key&&cleanCue(w)&&exact(w,text);
    const end=words.at(-1);
    if(end.raw!=='te'||!cleanCue(end)||end.choices[0].text!=='ទេ')return;
    if(joined){
      const [mood,degree,,now,neg,can,post,what]=words;
      if(content.some(p=>p.kind==='khmer')||word.choices.length!==1||!literal(word,'1royak','literal')||
         !literal(mood,'sad','english')||!cue(degree,'nas','ណាស់')||!cue(now,'nis','នេះ')||
         !cue(neg,'ot','អត់')||can.raw!=='ban'||!cleanCue(can)||can.choices[0].kind!=='context'||
         can.choices[0].text!=='បាន'||!literal(post,'update')||!literal(what,'eii'))return;
      return {text:'មួយរយៈ',kind:'contextChoice',reason:'The digit may mean “one” in the phrase for “lately.”'};
    }
    const [one,,now,busy,degree,neg,often,have,pic,and,video]=words;
    if(![12,13,14].every(i=>content[i]?.kind==='khmer')||
       !cleanCue(word)||word.choices.length!==2||word.choices[0].kind!=='review'||
       word.choices[0].text!=='រយ៉ក'||word.choices[1].text!==word.raw||
       !cue(one,'mouy','មួយ')||!cue(now,'nis','នេះ')||!literal(busy,'bz')||
       !cue(degree,'nas','ណាស់')||!cue(neg,'ot','អត់')||!literal(often,'sav')||
       !literal(have,'mean','english')||!literal(pic,'pic')||!literal(and,'and','english')||!literal(video,'video','english'))return;
    return {text:'រយៈ',kind:'contextChoice',reason:'The phrase may mean “lately.”'};
  }
  // Phrase evidence belongs to the editor. Never turn a possible reading
  // into an anchor, an automatic replacement, or a new dictionary entry.
  function phraseReview(row,word,batch){
    const {words}=row;
    if(!readings||!batch||word.changed||word.selected!==0||row.marked||row.speaker||
       !words.includes(word)||!plainTurn(row)||words.length>8)return;
    const tokens=row.parts.filter(p=>p.choices);
    if(tokens.length!==words.length||!words.every((w,i)=>w===tokens[i]&&batches.get(w)===batch&&
       w.kind==='latin'&&w.key===w.raw.toLowerCase()&&!w.phrase&&!w.compound&&!w.phraseOnly&&!inferred.has(w)))return;
    const [first,second,last]=words;
    const form=words.map(w=>w.key).join(' ');
    const untouched=w=>!w.changed&&w.selected===0;
    const literal=(w,kind)=>w.choices[0].kind===kind&&w.choices[0].text===w.raw;
    const has=(key,text)=>Object.hasOwn(readings.keys,key)&&readings.keys[key].some(id=>readings.words[id]===text);
    const existing=(w,text)=>w.choices.length===2&&w.choices[1].kind==='review'&&w.choices[1].text===text;
    const enough=()=>suggestionStrength(row.parts,row.parts.indexOf(word),inferred)>=2;
    const option=(text,reason,lookupOnly=false)=>({text,kind:'contextChoice',reason,lookupOnly});

    // The other two choices may be accepted in any order. Reject arbitrary
    // corrections, including an explicit decision to keep the Latin spelling.
    if(form==='kg min luk'||form==='kg ot luk'){
      const neg=second.raw==='min'?'មិន':'អត់';
      if(!literal(first,'literal')||!existing(first,'គេង')||!lookupContext.heads.has('គេង')||
         !lookupContext.heads.has('លក់')||
         (neg==='មិន'?(!literal(second,'english')||!existing(second,neg)):!exact(second,neg))||
         !eligible(last)||!literal(last,'unknown')||!words.every((w,i)=>untouched(w)||
           (w.changed&&selected(w).text===['គេង',neg,'លក់'][i]&&
             (i===2?selected(w).kind==='custom':w.selected===1))))return;
      if(word===first)return option('គេង','Possibly “sleep” in គេង'+neg+'លក់ (“can’t sleep”).');
      if(neg==='មិន'&&word===second)return option(neg,'Possibly “not” in គេងមិនលក់ (“can’t sleep”).');
      // With ot the two dictionary slots are already occupied. Only fill
      // the empty manual lookup for min, using the related spelling lok.
      if(neg==='មិន'&&word===last&&last.choices.length===1&&batch.phonetic!==false&&has('lok','លក់'))
        return option('លក់','Check whether គេងមិនលក់ (“can’t sleep”) fits here.',true);
      return;
    }
    // In the clothing phrase the original peak means “word”. Neither
    // that reading nor a correction to “wear” counts as an anchor for av.
    if(form==='peak av nis sart'&&(word===first||word===second)){
      const fits=(w,text)=>untouched(w)||(w.changed&&selected(w).kind==='custom'&&selected(w).text===text);
      if(!exact(first,'ពាក្យ')||first.choices[1]?.text!==first.raw||!eligible(second)||
         !literal(second,'unknown')||!fits(first,'ពាក់')||!fits(second,'អាវ')||
         !untouched(last)||!untouched(words[3])||!exact(last,'នេះ')||!exact(words[3],'ស្អាត')||
         !has('peak','ពាក់')||!has('aaw','អាវ'))return;
      if(word===first&&first.choices.length===2)
        return option('ពាក់','Check whether ពាក់អាវ means “wear a shirt” here.',true);
      if(word===second&&second.choices.length===1)
        return option('អាវ','Possibly “shirt”. Check ពាក់ for the preceding word.');
      return;
    }
    // The two exact words on the right supply all the evidence. As with
    // clothing, allow either order, but only the existing "near" choice.
    if(word.raw==='dl'&&word===second&&eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&
       batch.phonetic!==false&&first.raw==='jit'&&/^jit dl (?:ngai|tngai|thngai) (?:hx|hz|heuy|hery)$/.test(form)&&
       first.choices[0].text==='ចិត្ត'&&first.choices[1]?.kind==='review'&&first.choices[1].text==='ជិត'&&
       (cleanCue(first)||(first.changed&&first.selected===1))&&
       cleanCue(last)&&exact(last,'ថ្ងៃ')&&cleanCue(words[3])&&exact(words[3],'ហើយ')&&
       has('jit','ជិត')&&has('dal','ដល់')&&lex.get('dol')?.[0]==='ដល់')
      return option('ដល់','Check ជិតដល់ថ្ងៃហើយ (“the day is almost here”).'+
        (first.changed?'':' Choose ជិត for jit separately if it fits.'),true);
    // Check the two halves of ដាច់ខ្យល់ independently. The current kjol
    // default is a different word. A matching manual edit may coexist
    // with the other lookup but never supplies evidence for it.
    if((word.raw==='daj'||word.raw==='kjol')&&words.length===6&&
       batch.phonetic!==false&&batch.learned!==false&&
       exact(first,'ដល់')&&first.key==='dol'&&
       exact(second,'ម្តង')&&exact(last,'ម្តង')&&second.raw===last.raw&&
       ['mdg','mdong'].includes(second.raw)&&['jg','jong'].includes(words[3].raw)&&
       words[3].choices[0].kind==='review'&&words[3].choices[0].text==='ចង់'&&
       words.slice(0,4).every(cleanCue)){
      const [cut,breath]=words.slice(4);
      const fits=(w,n,text)=>untouched(w)?w.choices.length===n:
        w.changed&&w.selected===n&&w.choices.length===n+1&&
        selected(w).kind==='custom'&&selected(w).text===text;
      if(cut.raw==='daj'&&eligible(cut)&&literal(cut,'unknown')&&fits(cut,1,'ដាច់')&&
         breath.raw==='kjol'&&suggestionWord(breath)&&fits(breath,2,'ខ្យល់')&&
         breath.choices[0].kind==='review'&&breath.choices[0].text==='ខ្ជោល'&&
         breath.choices[1].kind==='unknown'&&breath.choices[1].text===breath.raw&&
         lex.get('dach')?.[0]==='ដាច់'&&has('dach','ដាច់')&&has('khyal','ខ្យល់')&&
         Object.hasOwn(readings.listed??{},'kjol')&&readings.words[readings.listed.kjol]==='ខ្យល់')
        return option(word===cut?'ដាច់':'ខ្យល់',
          'Check ដាច់ខ្យល់ (literally “breath stops”). Choose each word separately.',true);
    }
    // Both tokens must already offer សាប. Explain the repetition without
    // joining the words or letting a custom reading validate its neighbor.
    if(batch.phonetic!==false&&batch.learned!==false&&word.raw==='sab'&&
       words.length===4&&(word===last||word===words[3])&&
       /^(?:(?:tver|tveu|tve) (?:kloun|klun|khluon)|(?:ot|ort) (?:sart|saat)) sab sab$/.test(form)&&
       cleanCue(first)&&cleanCue(second)&&
       ((exact(first,'ធ្វើ')&&exact(second,'ខ្លួន'))||(exact(first,'អត់')&&exact(second,'ស្អាត')))&&
       has('sab','សាប')&&has('saap','សាប')&&[last,words[3]].every(w=>
         eligible(w)&&literal(w,'unknown')&&w.choices.some(c=>c.kind==='review'&&c.text==='សាប')&&
         (untouched(w)||(w.changed&&selected(w).kind==='review'&&selected(w).text==='សាប'))))
      return option('សាប','Check whether the pair means សាបៗ (“plain” or “low-key”). Choose each word separately.');

    if(!words.every(untouched))return;

    // Explain a choice or a manual lookup that the reader already offers.
    // "bay" is also English. Never let it unlock a reading. Explain only
    // an existing button between a first-person cue and an exact degree.
    if(word.raw==='hev'&&eligible(word)&&literal(word,'unknown')&&
       batch.phonetic!==false&&has('hev','ហេវ')&&has('heew','ហេវ')&&
       (word.choices.length===1||existing(word,'ហេវ'))){
      const i=words.indexOf(word),subject=words[i-1],object=words[i+1];
      const self=subject&&['nh','khnhom','knhom'].includes(subject.key)&&
        subject.choices[0].text==='ខ្ញុំ'&&cleanCue(subject);
      const degree=w=>w?.raw==='nas'&&exact(w,'ណាស់')&&cleanCue(w);
      const hungry=()=>option('ហេវ','Possibly “hungry” in ហេវបាយ.',true);
      if(i===1&&form==='kamlang hev'&&exact(first,'កម្លាំង'))
        return option('ហេវ','កម្លាំងហេវ can mean feeling weak from hunger.',true);
      // The English homograph sin must already have its contextual reading.
      // Explain an existing choice only. There is no explicit food object.
      if(i===4&&/^dak (?:muy|mouy) sin (?:hx|hz) hev nas$/.test(form)&&
         exact(first,'ដាក់')&&exact(second,'មួយ')&&last.choices[0].kind==='context'&&
         last.choices[0].text==='សិន'&&exact(words[3],'ហើយ')&&degree(object)&&existing(word,'ហេវ'))
        return option('ហេវ','ហេវណាស់ can mean “very hungry”. Check for figurative use here.',true);
      if(i===1&&self&&words.length===3&&['klang','klg'].includes(object.raw)&&
         cleanCue(object)&&object.choices[0].kind==='review'&&object.choices[0].text==='ខ្លាំង')
        return option('ហេវ','If ខ្លាំង means “very”, check whether ហេវ expresses hunger or thirst.',true);
      if(i===1&&self&&words.length===4&&object.raw==='bay'&&exact(object,'បាយ')&&
         degree(words[3])&&existing(word,'ហេវ'))return hungry();
      if(cleanTurn(row,word)){
        if((i===0||(i===1&&self))&&object&&
           (words.at(-1)===object||(words.length===i+3&&degree(words.at(-1))))){
          if(object.raw==='bai'&&exact(object,'បាយ'))return hungry();
          if(['teuk','terk','tirk'].includes(object.raw)&&exact(object,'ទឹក'))
            return option('ហេវ','Possibly “thirsty” with ទឹក (“water”).',true);
        }
        // Seeing or wanting to watch can cue figurative hunger. Never
        // infer what is wanted, or use English "see" as evidence.
        const watch=w=>exact(w,'មើល')&&['mer','merl','meul'].includes(w.key);
        const viewing=(i===0&&words.length===2&&watch(object))||
          (self&&(i===1||(i===2&&exact(first,'សុំអង្វរ')))&&words.length===i+3&&
           watch(object)&&degree(words.at(-1)))||
          ((i===0||(i===1&&self))&&words.length===i+3&&['jg','jong'].includes(object.raw)&&
           object.choices[0].text==='ចង់'&&watch(words.at(-1)));
        if(viewing)return option('ហេវ','With មើល (“watch”), check for figurative hunger, such as eagerness to watch.',true);
        if(i===2&&words.length===4&&(watch(first)||exact(first,'ឃើញ'))&&
           exact(second,'ហើយ')&&exact(object,'ម៉ង')&&existing(word,'ហេវ'))
          return option('ហេវ','After seeing something, ហេវ could express literal hunger or a figurative craving.',true);
        // A final first-person statement can be figurative. Don't supply
        // an object or use the preceding question to infer one.
        if(self&&((i===1&&(!object||(words.length===3&&degree(object))))||
           (word===words.at(-1)&&i===5&&exact(first,'កុំ')&&second.choices[0].text==='ចង់'&&
            last.choices[0].text==='បាន'&&exact(words[3],'អត់'))))
          return option('ហេវ','ហេវ can express hunger or thirst. Check for a figurative use here.',true);
      }
    }

    if(batch.phonetic!==false&&batch.learned!==false){
      // Two dictionary readings already occupy the slots for sab. Explain
      // the water compound only after lookup, without displacing either.
      if(word===second&&word.raw==='sab'&&eligible(word)&&literal(word,'unknown')&&
         word.choices.length===1&&/^(?:teuk|terk|tirk) sab$/.test(form)&&exact(first,'ទឹក')&&
         has('sab','សាប')&&has('saap','សាប'))
        return {lookupNote:'ទឹកសាប means “fresh water”. If it fits, enter សាប yourself.'};

      if(word.raw==='aii'&&word===words.at(-1)&&has('haeuy','ហើយ')&&lex.get('hz')?.[0]==='ហើយ'){
        // Both expressions are possible. Do not replace the emphasis reading.
        if(form==='ng aii'&&first.raw==='ng'&&first.choices[0].text==='ហ្នឹង'&&
           word.choices[0].kind==='review'&&word.choices[0].text==='ឯង'&&cleanTurn(row))
          return {lookupNote:'ហ្នឹងឯង adds emphasis. For “that’s right”, check ហ្នឹងហើយ and enter ហើយ if it fits.'};
        const again=words.at(-2);
        if(eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&cleanTurn(row,word)&&
           !Object.hasOwn(readings.keys,'aii')&&!Object.hasOwn(readings.listed??{},'aii')&&
           again?.raw==='tt'&&exact(again,'ទៀត')&&(
             (form==='loy tt aii'&&exact(first,'ឡូយ'))||
             (form==='pirus tt aii'&&first.choices[0].text==='ពិរោះ')||
             (/^(?:ot|ort) jorb (?:nh|khnhom) tt aii$/.test(form)&&exact(first,'អត់')&&
               exact(second,'ជាប់')&&last.choices[0].text==='ខ្ញុំ')))
          return option('ហើយ','Check ទៀតហើយ (“again”).',true);
      }

      if(word.raw==='dl'&&eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&
         /^(?:(?:nh|khnhom) )?dl (?:phteah|pteah) (?:hx|hz|heuy|hery)$/.test(form)&&
         cleanTurn(row,word)&&(word===first||first.choices[0].text==='ខ្ញុំ')&&
         exact(words.at(-2),'ផ្ទះ')&&exact(words.at(-1),'ហើយ')&&enough()&&
         lex.get('dol')?.[0]==='ដល់'&&has('dal','ដល់'))
        return option('ដល់','Check ដល់ផ្ទះហើយ (“arrived home”).',true);

      // In the longer sleep phrase, min already reads មិន. Explain only
      // the existing kg choice. Never replace the dictionary slots for luk.
      if(word.raw==='kg'&&literal(word,'literal')&&existing(word,'គេង')&&
         /^(?:nh|khnhom) (?:vinh )?kg min luk$/.test(form)&&cleanCue(first)&&
         first.choices[0].text==='ខ្ញុំ'&&(word===second||exact(second,'វិញ'))&&
         words.at(-2).choices[0].text==='មិន'&&literal(words.at(-1),'unknown')&&
         has('keng','គេង')&&has('lok','លក់'))
        return option('គេង','Possibly “sleep” in គេងមិនលក់ (“can’t sleep”). Check លក់ for luk separately.');
    }

    // Require the complete evening phrase. Neither English "today" nor
    // the short demonstrative on its own establishes availability.
    if(word.raw==='tne'&&word===last&&eligible(word)&&word.choices.length===1&&
       batch.phonetic!==false&&has('tumner','ទំនេរ')&&
       /^yub (?:nis|nih|ng) tne(?: (?:ot|te))?$/.test(form)&&exact(first,'យប់')&&
       (second.raw==='ng'?second.choices[0].kind==='review'&&second.choices[0].text==='ហ្នឹង':exact(second,'នេះ'))&&
       (!words[3]||(words[3].raw==='ot'?exact(words[3],'អត់'):words[3].choices[0].text==='ទេ')))
      return option('ទំនេរ','Possibly “free” or “available” this evening.',true);

    // Only the two exact words after dl supply evidence. The optional
    // English lead stays literal. Never interpret English "cheat" as ជាតិ.
    if(word.raw==='dl'&&word===words.at(-3)&&eligible(word)&&word.choices.length===1&&
       batch.phonetic!==false&&has('dal','ដល់')&&lex.get('dol')?.[0]==='ដល់'&&
       exact(words.at(-2),'ជាតិ')&&exact(words.at(-1),'ក្រោយ')&&
       (form==='dl jeat kroy'||(form==='song nis pirus dl jeat kroy'&&literal(first,'english')&&
         exact(second,'នេះ')&&last.choices[0].kind==='review'&&last.choices[0].text==='ពិរោះ')))
      return option('ដល់','Check ដល់ជាតិក្រោយ (“until the next life”).',true);

    // The English noun is a fixed part of the question, never a Khmer cue.
    // Require the question word, negative and speaker to agree independently.
    if(word.raw==='chlery'&&eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&
       batch.phonetic!==false&&batch.learned!==false&&
       /^(?:mix|mech) (?:bn )?(?:ot|min) chlery message (?:nh|nhm|nhom|knhom|khnhom)$/.test(form)&&
       first.choices[0].text==='ម៉េច'&&(words.length===5||exact(second,'បាន'))&&
       literal(words.at(-2),'english')&&words.at(-1).choices[0].text==='ខ្ញុំ'&&
       chatSuggestions.get('chlery')==='ឆ្លើយ'&&readings.words[readings.listed?.chlery]==='ឆ្លើយ'){
      const neg=words.at(-4);
      if(neg.raw==='ot'?exact(neg,'អត់'):neg.choices[0].text==='មិន')
        return option('ឆ្លើយ','Possibly “reply” in a question about an unanswered message.',true);
    }

    if(word.raw==='daj'&&word===second&&eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&
       batch.phonetic!==false&&first.raw===first.key&&/^(?:o|oun) daj jit (?:tv|tov) jorl (?:b|bong)$/.test(form)&&
       first.choices[0].text==='អូន'&&last.choices[0].kind==='review'&&last.choices[0].text==='ចិត្ត'&&
       words[3].choices[0].text==='ទៅ'&&exact(words[4],'ចោល')&&words[5].choices[0].text==='បង'&&
       lex.get('dach')?.[0]==='ដាច់'&&has('dach','ដាច់'))
      return option('ដាច់','Check ដាច់ចិត្តទៅចោល (“bring oneself to leave someone”).',true);

    // A time expression needs two exact cues. For dal, explain the
    // existing choice. Only dl can use an empty slot for this reading.
    if((word.raw==='dl'||word.raw==='dal')&&word===first&&eligible(word)&&literal(word,'unknown')&&
       (word.raw==='dal'||word.choices.length===1)&&cleanTurn(row,word)&&enough()&&
       has('dal','ដល់')&&lex.get('dol')?.[0]==='ដល់'&&second.raw==='pel'&&exact(second,'ពេល')){
      const end=words.at(-1);
      const done=['hx','hz','heuy','hery'].includes(end.raw)&&exact(end,'ហើយ');
      const length=words.length-Number(done);
      if(length===2&&done)return option('ដល់','Possibly “it’s time” in ដល់ពេលហើយ.');
      if(length===3&&last.raw==='keng'&&exact(last,'គេង'))
        return option('ដល់','Possibly “time to sleep” in ដល់ពេលគេង.');
      if(length===4&&last.raw==='nham'&&exact(last,'ញ៉ាំ')&&words[3].raw==='bai'&&exact(words[3],'បាយ'))
        return option('ដល់','Possibly “time to eat” in ដល់ពេលញ៉ាំបាយ.');
      if(word.raw==='dl'&&words.length===6&&last.raw==='del'&&exact(last,'ដែល')&&
         words[3].raw==='yu'&&exact(words[3],'យូរ')&&words[4].raw==='yk'&&exact(words[4],'យក')&&
         words[5].raw==='ss'&&words[5].choices[0].text==='សង្សារ')
        return option('ដល់','Possibly “when the time comes” before ពេលដែល.');
    }
    if(word.raw==='av'&&eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&
       cleanTurn(row,word)&&enough()&&has('aaw','អាវ')){
      const i=words.indexOf(word);
      const buy=/^(?:nh jg |jg )?tinh av nis$/.test(form)&&exact(words[i-1],'ទិញ')&&exact(words[i+1],'នេះ')&&
        (i===1||words[i-2].choices[0].text==='ចង់')&&(i!==3||first.choices[0].text==='ខ្ញុំ');
      const size=/^av nis thom(?: pek (?:hx|hz|heuy))?$/.test(form)&&exact(second,'នេះ')&&exact(last,'ធំ')&&
        (words.length===3||(exact(words[3],'ពេក')&&exact(words[4],'ហើយ')));
      if(buy||size)return option('អាវ','Possibly “shirt” in អាវនេះ (“this shirt”).');
    }

    // In this frame the dictionary already suggests ញាណ. Leave it selected
    // and retain the original Latin option. Only use the second Khmer slot.
    if(word.raw==='nhean'&&word===last&&words.length===5&&batch.phonetic!==false&&
       suggestionWord(word)&&!reviewLatin.has(word.key)&&cleanTurn(row,word)&&
       word.choices.length===2&&word.choices[0].kind==='review'&&word.choices[0].text==='ញាណ'&&
       word.choices[1].kind==='unknown'&&word.choices[1].text===word.raw&&
       exact(first,'ខ្លាច')&&exact(second,'គេ')&&['bos','robos','rbos'].includes(words[3].raw)&&
       words[3].choices[0].text==='របស់'&&['nh','khnhom'].includes(words[4].raw)&&
       words[4].choices[0].text==='ខ្ញុំ'&&has('nhien','ញៀន')&&has('nhean','ញាណ'))
      return option('ញៀន','Could mean “hooked on” before របស់. Check against ញាណ (“knowledge”).',true);

    // Capitalized tokens may be names. Offer only a phrase explanation
    // after a manual check, never a reading, even when a slot is free.
    if(word===first&&['Tnong','Sgat','Nhean'].includes(word.raw)&&batch.phonetic!==false&&
       batch.learned!==false&&literal(word,'unknown')&&suggestionWord(word)&&!reviewLatin.has(word.key)&&
       cleanTurn(row,word)){
      const degree=second?.raw==='mes'&&exact(second,'ម៉េះ');
      const address=w=>['o','oun'].includes(w.raw)&&w.choices[0].text==='អូន';
      if(word.raw==='Tnong'&&degree&&(word.choices.length===1||existing(word,'ធ្នង់'))&&
         (words.length===2||(words.length===3&&address(last))||
          (words.length===4&&last.choices[0].text==='ចង់'&&exact(words[3],'សាក')))&&
         readings.words[readings.listed?.tnong]==='ទំនង'&&has('tumnong','ទំនង')&&has('thnong','ធ្នង់'))
        return {lookupNote:'ទំនងម៉េះ can mean “looks so appealing”. ធ្នង់ is a tree. Keep the spelling if it’s a name.'};
      if(word.raw==='Sgat'&&degree&&words.length===4&&word.choices.length===1&&
         exact(last,'ឥឡូវ')&&address(words[3])&&readings.words[readings.listed?.sgat]==='ស្ងាត់'&&has('sngat','ស្ងាត់'))
        return {lookupNote:'ស្ងាត់ម៉េះ can mean “so quiet”. Keep the spelling if it’s a name.'};
      if(word.raw==='Nhean'&&words.length===6&&existing(word,'ញាណ')&&
         exact(second,'មើល')&&exact(last,'ខ្លួន')&&words[3].choices[0].text==='ឯង'&&
         exact(words[4],'ម៉ង')&&words[5].choices[0].text==='ហា'&&has('nhien','ញៀន')&&has('nhean','ញាណ'))
        return {lookupNote:'ញៀនមើល can mean “hooked on watching”. Check for a name or ញាណ (“knowledge”) first.'};
    }

    if(word.raw==='tnong'&&word===second&&words.length===2&&eligible(word)&&
       literal(word,'unknown')&&word.choices.length===1&&cleanTurn(row,word)&&
       exact(first,'ដូច')&&batch.learned!==false&&batch.phonetic!==false&&
       readings.words[readings.listed?.tnong]==='ទំនង'&&has('tumnong','ទំនង')&&has('thnong','ធ្នង់'))
      return option('ទំនង','Possibly “seems appealing” after ដូច. ធ្នង់ is a tree.',true);

    // The English noun does not count as evidence. Check every Khmer cue.
    if((word.raw==='nhean'||word.raw==='nhien')&&batch.phonetic!==false&&eligible(word)&&
       literal(word,'unknown')&&word.choices.length===1&&
       /^nh(?:ea|ie)n (?:coffee|game) (?:nas|pek|mes|jbas(?: nas)?)$/.test(form)&&
       literal(second,'english')&&cleanCue(last)&&exact(last,({nas:'ណាស់',pek:'ពេក',mes:'ម៉េះ',jbas:'ច្បាស់'})[last.raw])&&
       (!words[3]||(cleanCue(words[3])&&exact(words[3],'ណាស់')))&&has('nhien','ញៀន')&&has('nhean','ញាណ'))
      return option('ញៀន',word.raw==='nhean'?
        'Check whether “hooked on” fits here. The spelling can also represent ញាណ.':
        'Check whether ញៀន means “hooked on” here.',true);

    if(word.raw==='besdoung'&&batch.phonetic!==false&&eligible(word)&&literal(word,'unknown')&&
       word.choices.length===1&&cleanTurn(row,word)&&has('behdoung','បេះដូង')&&lex.get('besdong')?.[0]==='បេះដូង'){
      if(/^besdoung robos (?:ke|nh|khnhom)$/.test(form)&&exact(second,'របស់')&&
         (last.raw==='ke'?exact(last,'គេ'):last.choices[0].text==='ខ្ញុំ'))
        return option('បេះដូង','Possibly “heart” before របស់ (“of”).',true);
      if(/^(?:nh )?chheu besdoung nas$/.test(form)&&exact(words.at(-1),'ណាស់')&&
         words.at(-3).choices[0].text==='ឈឺ'&&(words.length===3||first.choices[0].text==='ខ្ញុំ'))
        return option('បេះដូង','Check “heart” in ឈឺបេះដូង.',true);
    }
    if(['sgat','tnong','yuu'].includes(word.raw)&&word===first&&words.length===2&&
       eligible(word)&&literal(word,'unknown')&&word.choices.length===1&&cleanTurn(row,word)){
      const degree=(second.raw==='mes'&&exact(second,'ម៉េះ'))||(second.raw==='nas'&&exact(second,'ណាស់'));
      if(word.raw==='yuu'&&has('yuu','យូរ')&&(degree||
         (['hx','hz','heuy','hery'].includes(second.raw)&&exact(second,'ហើយ'))))
        return option('យូរ','Possibly “a long time” here.',true);
      const intense=word.raw==='sgat'&&['klang','klg'].includes(second.raw)&&
        second.choices[0].kind==='review'&&second.choices[0].text==='ខ្លាំង';
      const tooQuiet=word.raw==='sgat'&&second.raw==='pek'&&exact(second,'ពេក');
      if((degree||tooQuiet||intense)&&batch.learned!==false&&batch.phonetic!==false&&Object.hasOwn(readings.listed??{},word.raw)){
        const listed=readings.words[readings.listed[word.raw]];
        if(word.raw==='sgat'&&listed==='ស្ងាត់'&&has('sngat',listed))
          return option(listed,intense?'If ខ្លាំង means “very”, check ស្ងាត់ខ្លាំង (“very quiet”).':
            tooQuiet?'Possibly “too quiet” here.':'Possibly “so quiet” here.');
        if(word.raw==='tnong'&&listed==='ទំនង'&&has('tumnong',listed))
          return option(listed,'Possibly “appealing” here. ធ្នង់ is a tree.',true);
      }
    }

    if(word.raw==='pleang'&&eligible(word)&&literal(word,'unknown')&&batch.phonetic!==false&&
       batch.learned!==false&&has('phlieng','ភ្លៀង')&&chatSuggestions.get('pleang')==='ភ្លៀង'&&
       /^(?:pel )?pleang (?:klang|klg)(?: nas)?$/.test(form)&&cleanTurn(row,word)){
      const degree=words[words.indexOf(word)+1];
      if(degree.choices[0].kind!=='review'||degree.choices[0].text!=='ខ្លាំង'||
         (first!==word&&!exact(first,'ពេល'))||(words.at(-1)!==degree&&!exact(words.at(-1),'ណាស់')))return;
      return option('ភ្លៀង','Possibly “rain” in ភ្លៀងខ្លាំង (“heavy rain”).',true);
    }
    if(word.key==='teas'&&(word.choices.length===1&&literal(word,'english')||literal(word,'unknown'))&&batch.phonetic!==false){
      if(form==='teas pheap sart'&&exact(second,'ភាព')&&exact(last,'ស្អាត')&&enough()&&
         has('tes','ទេស')&&lookupContext.heads.has('ទេសភាព'))
        return option('ទេស','Possibly “beautiful scenery” in ទេសភាពស្អាត.');
      if(form==='dek teas'&&first.choices[0].kind==='review'&&first.choices[0].text==='ដេក'&&
         lex.get('phteah')?.[0]==='ផ្ទះ'&&lookupContext.heads.has('ផ្ទះ'))
        return option('ផ្ទះ','Check whether ដេកផ្ទះ means “sleep at home” here.',true);
    }
    if(word.raw==='sma'&&eligible(word)&&literal(word,'unknown')&&has('sma','ស្មា')&&
       /^(?:(?:nik jg )?lerk jerng )?dak ler sma(?: tt)?$/.test(form)&&cleanTurn(row,word)&&enough()){
      const i=words.indexOf(word);
      if(exact(words[i-2],'ដាក់')&&exact(words[i-1],'លើ')&&
         (!words[i+1]||exact(words[i+1],'ទៀត'))&&
         (i===2||(exact(words[i-4],'លើក')&&exact(words[i-3],'ជើង'))))
        return option('ស្មា','Possibly “shoulder” in ដាក់លើស្មា (“put on the shoulder”).');
    }
    if(form==='mun kg'&&word===second&&exact(first,'មុន')&&literal(word,'literal')&&
       existing(word,'គេង')&&lookupContext.heads.has('គេង'))
      return option('គេង','Possibly “sleep” in មុនគេង (“before sleep”).');
    if(form==='ot chlery'&&word===second&&exact(first,'អត់')&&eligible(word)&&existing(word,'ឆ្លើយ'))
      return option('ឆ្លើយ','Possibly “reply” in អត់ឆ្លើយ (“no reply”).');
    if(form==='hev bai'&&word.raw==='hev'&&eligible(word)&&exact(second,'បាយ')&&has('hev','ហេវ'))
      return option('ហេវ','Possibly “hungry” in ហេវបាយ.',true);
  }
  // Explain a button that is already present. A short spelling can have
  // different roles even twice in one turn. Never use advice as evidence.
  function spokenAdvice(row,word){
    const batch=batches.get(word), {words}=row;
    if(!batch||batch.khmer||row.marked||row.speaker||words.length>5||
       !words.includes(word)||!plainTurn(row))return;
    const tokens=row.parts.filter(p=>p.choices);
    if(tokens.length!==words.length||!words.every((w,i)=>w===tokens[i]&&
       batches.get(w)===batch&&wholeWords.has(w)&&!inferred.has(w)&&
       w.kind==='latin'&&!w.phrase&&!w.compound&&!w.phraseOnly&&!w.changed&&
       w.selected===0&&w.raw===w.key&&['review','context','exact'].includes(w.choices[0].kind)))return;
    const form=words.map(w=>w.raw).join(' '), i=words.indexOf(word);
    const has=(j,text)=>words.at(j)?.choices[0].text===text;
    function explain(text,reason){
      const choice=word.choices.find(c=>c.text===text&&['review','context','exact'].includes(c.kind));
      if(choice&&lex.get(word.key)?.includes(text))return {choice,reason};
    }
    if(i===1&&/^(mix|mech) (jg|jeng)$/.test(form)&&has(0,'ម៉េច')&&has(1,'ចឹង'))
      return explain('ចឹង','If the first word means ម៉េច, this can shorten អ៊ីចឹង (“like that”).');
    if(i===0&&/^jeng (hx|hz|heuy)$/.test(form)&&has(1,'ហើយ'))
      return explain('ចឹង','As a reply, ចឹងហើយ can mean “that’s it”. Compare អ៊ីចឹង.');
    if(i===1&&/^(tver|tov|dek) mg (tv|tov)$/.test(form)&&has(2,'ទៅ')&&
       has(0,{tver:'ធ្វើ',tov:'ទៅ',dek:'ដេក'}[words[0].raw]))
      return explain('ម៉ង','If the first word is a verb, ម៉ង before ទៅ can mean “right away” (តែម្ដង).');
    if(word.raw==='nhm'&&has(i,'ខ្ញុំ')){
      if(i===0&&/^nhm (ot|ort) (dg|deng)( te)?$/.test(form)&&
         has(1,'អត់')&&has(2,'ដឹង')&&(words.length===3||has(3,'ទេ')))
        return explain('ខ្ញុំ','Before អត់ដឹង (“don’t know”), this may mean “I”.');
      if(i===1&&/^(doch|jmuy|somrab|samrab) nhm$/.test(form)&&
         has(0,{doch:'ដូច',jmuy:'ជាមួយ',somrab:'សម្រាប់',samrab:'សម្រាប់'}[words[0].raw]))
        return explain('ខ្ញុំ','After '+words[0].choices[0].text+', check whether this means “me”.');
      if(i===words.length-2&&has(-1,'អី')&&(
         /^(neak )?(jg|jong) nhm (ey|ei)$/.test(form)&&has(i-1,'ចង់')&&(i===1||has(0,'អ្នក'))||
         /^(tv|tov) nhm (ey|ei)$/.test(form)&&has(0,'ទៅ')))
        return explain('ញ៉ាំ','In a question about what to eat, check ញ៉ាំ (“eat”) before អី.');
      if(i===words.length-2&&/^((jg|jong) )?(tv|tov) nhm (bay|bai)$/.test(form)&&
         has(i-1,'ទៅ')&&has(-1,'បាយ')&&(i===1||has(0,'ចង់')))
        return explain('ញ៉ាំ','Between ទៅ (“go”) and បាយ (“rice”), this may mean “eat”.');
    }
    const wants=(form==='nhm chong tov'||/^(nhm|nhom) (jg|jong) (tv|tov)( nhm (bay|bai))?$/.test(form))&&
      has(0,'ខ្ញុំ')&&has(1,'ចង់')&&has(2,'ទៅ')&&(words.length===3||has(4,'បាយ'));
    if(wants&&i===0){
      if(word.raw==='nhom')return explain('ញុំ','If ចង់ទៅ follows, this may stand for ខ្ញុំ (“I”).');
      return explain('ខ្ញុំ','This may mean “I” in ខ្ញុំចង់ទៅ (“I want to go”).');
    }
    if(i===words.length-2&&has(-1,'បាយ')&&(wants||
       /^(?:(?:nh )?(?:jg|jong) )?nhm (bay|bai)$/.test(form)&&
       (i===0||has(i-1,'ចង់'))&&(i!==2||has(0,'ខ្ញុំ'))))
      return explain('ញ៉ាំ','This may mean “eat” in ញ៉ាំបាយ (“eat a meal”).');
  }

  // Explain an existing button without duplicating it or changing its index.
  function reviewAdvice(row,word){
    if(['jg','jeng','mg','nhm','nhom'].includes(word.key))return spokenAdvice(row,word);
    if(!['sab','aii','hev','kg','min','sma','chlery','pleang','dal'].includes(word.key)&&!['Tnong','Sgat','Nhean'].includes(word.raw))return;
    const note=phraseReview(row,word,batches.get(word));
    if(!note||note.lookupNote)return note;
    const choice=word.choices.find(c=>c.kind==='review'&&c.text===note.text);
    if(choice)return {choice,reason:note.reason,prefer:word.key==='sma'||word.key==='pleang'};
    // Keep both competing dictionary buttons. A manual check can still
    // explain the phrase without adding a third selectable reading.
    if(word.key==='pleang')return {lookupNote:note.reason+' If it fits, enter ភ្លៀង yourself.'};
  }
  function reviewOptions(rows,row,word){
    const batch=batches.get(word);
    if(!batch)return [];
    if(!rows.includes(row)||!row.words.includes(word))return [];
    if(['teas','luk','peak','nhean','nhien'].includes(word.key)){
      const option=phraseReview(row,word,batch);
      if(option&&!option.lookupNote)return [option];
    }
    if(word.raw==='aii'||word.raw==='kjol'||(word.raw==='daj'&&row.words.at(-1)?.raw==='kjol')){
      const note=phraseReview(row,word,batch);
      if(note&&!note.lookupNote&&!repeatedReading(rows,row,word,batch))return [note];
    }
    const unresolved=eligible(word);
    if(!unresolved&&word.raw!=='jut'&&word.raw!=='heal'&&word.raw!=='royak'&&word.raw!=='1royak')return [];
    if(!unresolved){
      const posting=word.raw==='1royak'||(word.raw==='royak'&&row.words.length>3);
      const option=posting?postingPeriod(row,word,batch):secondReading(row,word,batch);
      return option?[option]:[];
    }
    const strength=suggestionStrength(row.parts,row.parts.indexOf(word),inferred);
    const phrase=(word.raw==='tne'||word.raw==='av'||word.raw==='dl'||(word.raw==='chlery'&&word.choices.length===1))&&
      phraseReview(row,word,batch);
    // The clothing and time pairs can still have two exact cues on
    // the right after the companion choice blocks the left side.
    if(strength<0)return phrase?[phrase]:[];
    const short=word.raw.length<=3;
    const lookupOnly=word.changed||word.selected!==0||strength<(short?2:1);
    const result=[];
    const repeat=!lookupOnly&&repeatedReading(rows,row,word,batch);
    if(repeat)result.push({text:repeat,kind:'repeatChoice',reason:'You chose this in two other turns. Check it here.'});
    if(phrase&&!repeat)return [phrase];
    if(!readings||word.raw.length<3)return result;
    const seen=new Set(word.choices.filter(c=>c.kind!=='custom').map(c=>c.text).filter(t=>/^[ក-៓]+$/u.test(t)));
    if(repeat)seen.add(repeat);
    if(seen.size>=2)return result;
    // Use only the spelling, never context from another clause. Keep the
    // literal choice, indices, flags, and lookup evidence on the real word.
    const copy={...word,choices:[word.choices[0]]};
    addReadings([copy],readings,{...batch,khmer:true},lookupContext);
    for(const c of copy.choices){
      if(!/^[ក-៓]+$/u.test(c.text)||seen.has(c.text))continue;
      if(!word.choices.some(option=>option.text===c.text))result.push({text:c.text,kind:'fallback',lookupOnly,reason:c.compound?
        'Possible word break. Check both parts.':c.reason});
      seen.add(c.text);
      if(seen.size===2)break;
    }
    if(['hev','yuu','sgat','tnong','besdoung'].includes(word.raw)){
      const note=phraseReview(row,word,batch);
      if(note){
        const fallback=result.find(c=>c.kind==='fallback'&&c.text===note.text);
        if(fallback&&(word.raw!=='hev'||fallback.lookupOnly))fallback.reason=note.reason;
        if(!repeat&&seen.size<2&&!seen.has(note.text)&&
           (word.raw==='tnong'||(word.raw==='besdoung'&&!seen.size)))return [...result,note];
      }
    }
    if(!seen.size){
      const option=lookupOnly
        ? dachLookup(row,word,batch)||(word.raw==='daj'&&row.words[2]?.key==='jit'&&phraseReview(row,word,batch))
        : contextualOption(row,word);
      if(option)result.push(option);
    }
    return result;
  }
  function read(input,options=defaults) {
    const parts=readWithContext(input,options);
    if(options.suggestions!==false){
      for(const [i,w] of parts.entries()){
        if(w.raw!=='hai'&&w.raw!=='del')continue;
        const evidence=[];
        const option=finalAlternative(parts,i,inferred,evidence);
        if(option&&!w.choices.some(c=>c.text===option.text)){
          actionEvidence.set(option,evidence);
          w.choices.push(option);
        }
      }
    }
    if(input.includes('SO')&&!input.includes('\t'))preserveAbbreviations(parts);
    if(options.suggestions!==false&&!input.includes('\t')){
      const batch={khmer:options.khmer,phonetic:options.phonetic,learned:options.learned,compounds:options.compounds};
      const endOfWord=/[.,!?។…]*(?:\s|$)/uy;
      for(const word of parts)if(word.choices){
        batches.set(word,batch);
        // Avoid file names, paths and pieces of identifiers, even if the
        // tokenizer offers an editable word on one side of punctuation.
        endOfWord.lastIndex=word.end;
        if((!word.start||/\s/u.test(input[word.start-1]))&&endOfWord.test(input))wholeWords.add(word);
      }
      if(!options.khmer){recognizeEnglish(parts);keepPlaces(parts)}
      markAmongEnglish(parts);
    }
    return parts;
  }
  const inEnglish=choice=>choice.kind==='english'||Boolean(choice.common);
  // The last step: what nothing else could read, and is a common English word, stays as typed without a mark. A word that
  // looks like Khmer counts only beside a sure English word, in a clause with two of them and with no Khmer next to it. One
  // that is mostly Khmer needs them on both sides. The word is still an unknown one for
  // every rule that asks about its neighbors, here or in the editor: only the mark goes.
  function recognizeEnglish(parts){
    const list=readings?.english;
    if(!list)return;
    const entryOf=p=>{
      const key=p.raw.toLowerCase();
      return list[key]||list[shortened(key).find(form=>list[form])];
    };
    const open=p=>p?.choices&&p.kind==='latin'&&!p.selected&&!p.phrase&&!p.compound&&
      p.choices[0].kind==='unknown'&&!p.choices[0].common&&p.choices[0].text===p.raw&&p.key!=='teas'&&p.key!=='do'?entryOf(p):undefined;
    const settle=p=>{
      const name=entryOf(p)?.name;
      p.choices[0]={text:p.raw,kind:'unknown',reason:name?'A name.':'A common English word.',common:true,...(name?{name}:{})};
    };
    for(const p of parts){
      if(open(p)?.free)settle(p);
      // Known as English already, or read as the Khmer name of the same country.
      const first=p.choices?.[0],entry=first&&p.kind==='latin'?list[p.raw.toLowerCase()]:undefined;
      if(entry?.name&&first.kind==='english')Object.assign(first,{name:true,reason:'A name.'});
      else if(entry?.name&&first.dictionary&&entry.khmer?.some(([text])=>text===first.text))Object.assign(first,{kind:'exact',reason:'A name.'});
    }
    // A guess by sound, by a split, or by a swapped letter gives way to the English word, unless it is what the word means.
    for(const p of parts){
      const first=p.choices?.[0],entry=first&&p.kind==='latin'&&!p.selected&&!p.phrase&&!p.compound?entryOf(p):undefined;
      if(!entry?.free||!(first.dictionary||['split','swap','stretch'].includes(first.kind)))continue;
      const base=entry.of?list[entry.of]:entry;
      if(base.khmer?.some(([text])=>text===first.text))continue;
      p.choices=[{text:p.raw},...p.choices.filter(c=>c.text!==p.raw).map(c=>({...c,dictionary:true}))];
      settle(p);
    }
    const beside=(i,step)=>{
      const gap=parts[i+step];
      return gap?.kind==='space'&&/^ +$/.test(gap.raw)?parts[i+2*step]:undefined;
    };
    const sure=new Set(parts.filter(p=>p.choices&&inEnglish(p.choices[0]))),isKhmer=p=>p&&/[ក-ឳ]/u.test(p.choices?p.choices[0].text:p.raw);
    let clause=[];
    const close=()=>{
      if(clause.filter(i=>sure.has(parts[i])).length>1)for(const i of clause){
        const entry=open(parts[i]),near=[beside(i,-1),beside(i,1)];
        if(entry&&!near.some(isKhmer)&&near.filter(p=>sure.has(p)).length>(entry.khmerOften?1:0))settle(parts[i]);
      }
      clause=[];
    };
    for(const [i,p] of parts.entries())if(p.choices)clause.push(i);else if(p.kind!=='space'||/[\r\n]/.test(p.raw))close();
    close();
  }
  // In an English sentence or phrase, a place stays as typed: an English word in the clause, and no Khmer but places.
  function keepPlaces(parts){
    let clause=[];
    const close=()=>{
      const named=p=>['phnom','penh'].includes(p.key)||places.has(spaced(p.key))&&p.choices[0].reason==='A place.';
      const at=clause.filter(p=>named(p)&&!p.selected),rest=clause.filter(p=>!at.includes(p));
      if(at.length&&!rest.some(p=>/[ក-ឳ]/u.test(p.choices[0].text))&&
         rest.some(p=>inEnglish(p.choices[0])||hardEnglish.has(p.key)||readings?.english?.[p.key]?.free))
        for(const p of at)p.choices=[{text:p.raw,kind:'english',reason:'A name.',name:true},...p.choices.filter(c=>c.text!==p.raw).map(c=>({...c,kind:'review'}))];
      clause=[];
    };
    for(const p of parts)if(p.choices)clause.push(p);else if(p.kind!=='space'&&!/^[,;:'"()-]+$/.test(p.raw)||/[\r\n]/.test(p.raw))close();
    close();
  }
  // A word with nothing but English within two words of it, two of them at least, or in a clause of three words or more
  // that has English in it and nothing read as Khmer: “he sat down”, “I met sokha”.
  function markAmongEnglish(parts){
    let run=[];
    const close=()=>{
      const english=run.length>2&&run.some(w=>inEnglish(w.choices[0]))&&!run.some(w=>/[ក-ឳ]/u.test(w.choices[0].text));
      for(const [i,word] of run.entries()){
        if(english)amongEnglish.add(word);
        const near=[...run.slice(Math.max(0,i-2),i),...run.slice(i+1,i+3)];
        if(near.length>1&&near.every(w=>inEnglish(w.choices[0])))amongEnglish.add(word);
      }
      run=[];
    };
    for(const p of parts)if(p.choices)run.push(p);else if(p.kind!=='space'||/[\r\n]/.test(p.raw))close();
    close();
  }
  function readWithContext(input,options) {
    const parts=readClause(input,options);
    // Only the original, hard-bounded pass can supply evidence. Never run on a comma shadow.
    if(readings&&options.suggestions!==false)suggestUnknown(parts,lookupContext.heads);
    if(!readings||options.punctuationAware===false||!input.includes(','))return parts;

    // Only an isolated, unspaced comma inside a short Khmer phrase.
    // Spaces around it, lists, and all other punctuation stay opaque.
    const ws=parts.filter(p=>p.kind!=='space'||!/^ +$/.test(p.raw));
    const plain=p=>p?.kind==='latin'&&p.choices&&!p.phrase&&!p.compound&&
      /^[a-z]{1,32}$/.test(p.raw)&&p.choices[0].kind!=='english'&&
      !english.has(p.key)&&!hardEnglish.has(p.key)&&!socialEnglish.has(p.key)&&
      !chatEnglish.has(p.key)&&!keepLatin.has(p.key);
    const cue=(p,set)=>set.has(p.key)||lex.get(p.key)?.some(word=>set.has(word));
    for(const [i,gap] of ws.entries()){
      if(gap.raw!==','||gap.kind!=='boundary'||ws[i-1]?.end!==gap.start||ws[i+1]?.start!==gap.end)continue;
      let start=i,end=i+1;
      while(i-start<10&&ws[start-1]?.choices)start--;
      while(end-i<=10&&ws[end]?.choices)end++;
      const n=i-start,m=end-i-1;
      if(!n||!m||n+m<3||n+m>10||Math.min(n,m)>2||ws[start-1]?.raw===','||ws[end]?.raw===',')continue;
      const left=ws[i-1],right=ws[i+1];
      if(finalCue.has(left.key)||cue(left,clauseEnd)||particle.test(left.key)||cue(right,clauseStart)||
         people.has(right.key)||addressee.has(right.key))continue;
      const span=[...ws.slice(start,i),...ws.slice(i+1,end)];
      if(!span.every(plain))continue;
      // The initial read already includes fallback suggestions. Only count
      // original lexicon hits, never guesses from the dictionary index.
      const cues=span.filter(p=>known(p.key)&&!p.phraseOnly&&p.raw.length>1&&
        lex.get(p.key)?.includes(p.choices[0].text)&&
        /[ក-ឳ]/u.test(p.choices[0].text));
      if(cues.length<2||!cues.some(p=>['exact','context'].includes(p.choices[0].kind)))continue;
      const text=input.slice(span[0].start,gap.start)+' '+input.slice(gap.end,span.at(-1).end);
      const shadow=readClause(text,options).filter(p=>p.kind!=='space');
      // Decline a merged compound, an English reinterpretation, or a new
      // token boundary. Keep the original parts, offsets, and manual options.
      if(shadow.length!==span.length||!shadow.every((p,j)=>plain(p)&&p.raw===span[j].raw))continue;
      // Accept a consistent reading or none. Otherwise a paired winner
      // could depend on changing an exact neighbor that we keep fixed.
      const changed=span.map((p,j)=>j).filter(j=>selected(span[j]).text!==selected(shadow[j]).text);
      if(!changed.every(j=>{
        const prior=selected(span[j]),next=selected(shadow[j]);
        return j>=n-2&&j<n+2&&/^[ក-៓]+$/u.test(next.text)&&
          (prior.kind==='unknown'||prior.kind==='review'&&(next.paired||next.kind==='context'));
      }))continue;
      for(const j of changed){
        const p=span[j],choices=shadow[j].choices;
        inferred.add(p);
        p.choices=choices.concat(p.choices.filter(c=>!choices.some(x=>x.text===c.text)));
      }
    }
    return parts;
  }
  function readClause(input,options) {
    const hasTabs=input.includes('\t');
    const parts=[];
    // Preserve the spelling of a listed compound as one editable unit.
    const chunks=tokenize(input).flatMap(t=>{
      if(t.kind!=='khmer'||!/[។៕៖៘៚០-៩]/u.test(t.raw))return [t];
      return Array.from(t.raw.matchAll(/[^។៕៖៘៚០-៩]+|[។៕៖៘៚០-៩]+/gu),m=>({
        raw:m[0],start:t.start+m.index,end:t.start+m.index+m[0].length,
        kind:/[។៕៖៘៚០-៩]/u.test(m[0])?'boundary':'khmer'
      }));
    });
    markDialogue(chunks,input);
    for(let i=0;i<chunks.length;i++){
      const a=chunks[i],gap=chunks[i+1],b=chunks[i+2];
      // A hyphen needs its own entry. Other punctuation still ends a phrase.
      const sep=gap&&(/^ +$/.test(gap.raw)?' ':gap.raw==='-'?'-':'');
      // Keep a numbered neighborhood editable as one unit, including its space.
      if(a.kind==='latin'&&/^(?:chip|bkk|ttp|e)$/i.test(a.raw)){
        const end=sep?b:gap;
        const label=end&&fold(a.raw+sep+end.raw);
        const quantity=end&&quantityAfter(input,end.end);
        if(label==='chip-mong'||label==='e-gets'||(label&&district(label)&&!quantity)){
          parts.push({start:a.start,end:end.end,raw:input.slice(a.start,end.end),kind:'latin'});
          i+=sep?2:1;
          continue;
        }
      }
      // A split verb meaning “lie” is plausible between two people.
      // Do not join two free-standing initials or cross a message boundary.
      const betweenPeople=sep===' '&&a.raw==='ko'&&b?.raw==='hk'&&
        /^ +$/.test(chunks[i-1]?.raw)&&/^ +$/.test(chunks[i+3]?.raw)&&
        [chunks[i-2],chunks[i+4]].every(p=>p?.kind==='latin'&&p.raw.length>1&&people.has(fold(p.raw)));
      // Before a weight unit, som rok can be one verb. Elsewhere it can
      // be two words, as in a request to find something.
      const weight=sep===' '&&/^som$/i.test(a.raw)&&/^rok$/i.test(b?.raw)&&
        /^ +$/.test(chunks[i+3]?.raw)&&/^(?:kilo|គីឡូ)$/i.test(chunks[i+4]?.raw);
      const pair=weight?'សម្រក':betweenPeople?'កុហក':b&&a.kind==='latin'&&b.kind==='latin'&&sep&&
        compounds.get(fold(a.raw)+sep+fold(b.raw));
      if(pair){
        parts.push({start:a.start,end:b.end,raw:input.slice(a.start,b.end),kind:'latin',compound:pair});
        i+=2;
      }else parts.push(a);
    }
    // Keep lines independent even in a full batch of unrelated comments.
    const ws=parts.filter(t=>t.kind!=='space'||/[\r\n\u2028\u2029]/.test(t.raw));
    const hints=phraseHints(parts,englishPhrases);
    let h=0;
    for (const w of ws){
      w.key=fold(w.raw);
      while(h<hints.length&&hints[h].end<=w.start)h++;
      if(hints[h]?.start<=w.start&&hints[h]?.end>=w.end) w.phrase=hints[h].form;
    }
    const cache=new Map();
    const partial=x=>/[\p{Script=Latin}\u0300-\u036f]/u.test((input[x.start-1]||'')+(input[x.end]||''));
    for (const [i,w] of ws.entries()) {
      if (w.kind!=='latin'&&w.kind!=='mixedDigits')continue;
      const key=w.key;
      // Avoid changing pieces of accented Latin words split by the ASCII lexer.
      if(partial(w))continue;
      const near=d=>{
        const x=ws[i+d];
        if(!x||x.kind==='latin'&&partial(x))return '';
        if(key==='jun'&&d===2&&x.raw==='៣')return x.raw;
        return ['latin','mixedDigits','khmer','number'].includes(x.kind)?x.key:'';
      };
      const l=near(-1),r=near(1),ll=l?near(-2):'',rr=r?near(2):'';
      const local=[ll,l,r,rr].filter(Boolean);
      const hasKhmer=local.some(v=>known(v)||/[\u1780-\u17ff]/.test(v));
      const hasEnglish=local.some(v=>english.has(v)&&!collision.has(v));
      const choices=[];
      const add=(text,kind,reason=kinds[kind])=>{
        if(text&&!choices.some(c=>c.text===text))choices.push({text,kind,reason});
      };
      const prefer=(text,reason)=>add(text,'context',reason);
      if(key==='bc')busyOptions(w,l,r,rr,add);
      else placeOptions(w,l,r,ll,rr,ws[i-1],ws[i-2],input,add);
      if(choices.length){
        w.choices=choices;
        w.selected=0;
        continue;
      }
      if(w.kind==='mixedDigits') {
        if(w.raw==='tus3'&&l==='ber')add('ទោះបី','review','The digit may stand for the sound of three.');
        if(lex.has(key))for(const v of lex.get(key))add(v,'exact','Listed numeral spelling.');
        else if(/^[a-z]{2,}[2²]$/.test(key)&&lex.has(key.slice(0,-1))&&!english.has(key.slice(0,-1))) {
          add(lex.get(key.slice(0,-1))[0]+'ៗ','repeat','Final 2 may mean “repeat this word”.');
        }
        const span=/^(\d+)(jnam|khae)$/.exec(key);
        if(span&&hasKhmer&&w.raw===key&&!lex.has(key))
          add(span[1]+' '+(span[2]==='jnam'?'ឆ្នាំ':'ខែ'),'review','Possible duration in years or months.');
        if(/^\d+mn$/.test(key)&&['yy','knea','និយាយ'].includes(r)){
          add(w.raw,'review','Possible duration in minutes.');
          add(w.raw.slice(0,-2)+' នាទី','review','Possible number of minutes.');
        }
        if(/^\d+(?:hx|hz)$/.test(key)&&!choices.length)
          add(w.raw,'review','The number may be followed by ហើយ (already). Check the date or quantity.');
        if(key==='2day'&&r==='ng'&&hasKhmer&&!choices.length)
          add(w.raw,'review','Check whether this means “today” or a duration.');
        add(w.raw,'literal');
      } else {
        const entries=lex.get(key)||[];
        // Specific constructions precede the wider language test.
        const next=ws[i+1];
        const atEnd=!next||next.kind==='divider'||next.kind==='space'||(!r&&ending.test(next.raw));
        const priorText=l?selected(ws[i-1]).text:'';
        // A name or a word of games that stays as typed stands in a Khmer sentence all the same.
        const leftKhmer=/[\u1780-\u17ff]/.test(priorText)||hasKhmer&&['nk','nea','bot','card'].includes(l);
        if(key==='tea'&&r==='mix'&&people.has(rr)&&!l){
          const nextVerb=ws[i+3];
          w.question=nextVerb?.kind==='latin'&&['song','tver','ot','ort','min','ban','dg','yy','tv','jg'].includes(nextVerb.key);
        }
        const followingQuantity=key==='tang'&&(
          (['2','២'].includes(r)&&(quantityAfter(input,next.end)||/^(?:am|pm|hrs?|mins?|mg|h|kg|ម៉ោង)$/.test(rr)))||
          (r==='pi'&&rr==='mg'&&/^[0-9០-៩]/.test(ws[i+3]?.raw||'')));
        const cue=placeChoice(w,l,r,rr)||swearChoice(w,l,r,ll,rr,leftKhmer,hasKhmer)||conversationCue(w,l,r,ll,rr,leftKhmer,priorText)||
          replyChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,next)||
          !(key==='akk'&&next?.raw==='OT')&&everydayChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,
            key==='keo'&&!!l&&/\d[.,:]$/.test(input.slice(Math.max(0,ws[i-1].start-2),ws[i-1].start)))||
          threadChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText,followingQuantity)||
          postChoice(w,l,r,ll,rr,atEnd,leftKhmer,priorText)||
          socialChoice(w,l,r,ll,rr,atEnd,leftKhmer,hasKhmer)||
          contextualChoice(w,l,r,ll,rr,atEnd,leftKhmer,hasKhmer,priorText,next)||
          disguisedChoice(w,l,r,leftKhmer,hasKhmer)||learnedChoice(w,l,r,ll,rr,leftKhmer,hasKhmer,word=>Boolean(readings?.english?.[word]?.free));
        const jit=['jit','jet','chet','chit','jitt'].includes(key);
        const want=['jg','jng','jhg','jong'].includes(key);
        const frame=englishFrame(ws,i,key,l,r,!leftKhmer&&!hasTabs);
        if(frame)add(w.raw,'english',frame);
        else if(w.raw==='B'&&!l&&next?.raw==='?')add(w.raw,'review','An initial or a way of calling someone.');
        else if(key==='job'&&next?.raw===':')add(w.raw,'english','Possible employment label.');
        else if(key.endsWith('ness')&&lowForms.has(key.slice(0,-4))){
          if((!hasKhmer&&l!=='of')||w.raw===w.raw.toUpperCase())add(w.raw,'review','Possible mixed spelling.');
          add('ភាពថោកទាប','review','A Khmer root with English “-ness” may describe how low someone has sunk.');
          add('ភាពថោក','review','A more literal noun. Check the intended meaning.');
        }else if(w.compound){
          if(['ប៉ុន្មាន','ទង្វើ','កំហុស','ទាក់ទង','ថ្នាំលេប','ចុងក្រោយ','បំផុត','ព្រៃផ្សៃ','ប្រមូល','ហេតុផល','ដាច់ស្រេច','មើលថែ','គ្រួសារ','ដោយសារ'].includes(w.compound)&&hasEnglish&&!hasKhmer&&/^[A-Z][a-z]+ +[A-Z]/.test(w.raw))
            add(w.raw,'literal','Possible name in English.');
          if(places.has(spaced(key)))add(w.compound,'exact','A place.');
          else add(w.compound,'review','A possible compound spelling.');
          if(w.compound==='សម្រក')add('សុំរក','review','Possible request to find something.');
        }else if(key==='pov'||key==='povmeas'||(key==='meas'&&l==='pov'))
          addressOptions(w,l,r,ll,ws[i-1],atEnd,add);
        else if(key==='bat'&&!l&&w.raw!=='BAT'&&next?.raw===','&&ws[i+2]?.key==='oun')
          add('បាទ','review','Possible polite response before a term of address.');
        else if(w.phrase==='plan b'&&w.raw==='b'&&r==='jg'&&rr==='married')
          add('បង','review','Possible self-reference after a plan.');
        else if(w.phrase) add(w.raw,'english','Part of “'+w.phrase+'”.');
        else if(!l&&/^[A-Z]$/.test(w.raw)&&chatParticiples.has(r))
          add(w.raw,'english','Possible initial before an English verb.');
        else if(chatParticiples.has(key)&&l&&/^[A-Z]$/.test(ws[i-1].raw))
          add(w.raw,'english','Possible English verb after an initial.');
        else if(possibleNames.has(key)&&w.raw===w.raw.toUpperCase()&&l&&/^[A-Z]+$/.test(ws[i-1].raw)&&!leftKhmer)
          add(w.raw,'literal','Possible capitalized name or abbreviation.');
        else if(possibleNames.has(key)&&!hasKhmer&&!cue&&
                (hasEnglish||local.some(v=>socialEnglish.has(v))||w.raw===w.raw.toUpperCase()||key==='kdor'))
          add(w.raw,'literal','Possible name or abbreviation. Check the Khmer alternative.');
        else if(['tv','mor'].includes(key)&&((r==='sr'&&next.raw==='SR')||r==='btb')&&w.raw!==w.raw.toUpperCase()&&!hardEnglish.has(l))
          add(key==='tv'?'ទៅ':'មក','review','Possible motion before a destination.');
        else if(key==='tuk'&&l==='ngut'&&priorText==='ងូត'){
          prefer('ទឹក','Water after the verb for bathing.');
          w.phraseOnly=true;
        }
        else if(crossLanguage.has(key)&&hasEnglish&&!hasKhmer&&
          (hardEnglish.has(l)||hardEnglish.has(r)||['feel','feels','bros','em','key'].includes(l)||['ros','rong','bros','bak','mn'].includes(key)))
          add(w.raw,'literal','An English word, initial, or name may fit here.');
        else if(cue){
          add(cue.text,cue.kind,cue.reason);
          if(cue.name)choices[0].name=true;
          // The other sense, where the word alone cannot tell.
          for(const [text,reason] of otherSense(key))add(text,'review',reason);
          // Read the same in any sentence, so that a visitor's own default may stand for it.
          if(cue.text===swearing.get(key)||cue.text===places.get(key))directChoices.add(choices[0]);
          if(cue.phraseOnly)w.phraseOnly=true;
        }
        else if(literalFirst.has(key))add(w.raw,'literal','Possible English or ambiguous short form.');
        else if(key==='kg'&&/^\d+$/.test(l))add(w.raw,'literal','Unit after a number.');
        else if(key==='ot'&&w.raw==='OT'&&!hasKhmer)add(w.raw,'literal','Possible initials.');
        else if(sharedEnglish.has(key)&&(!hasKhmer||hardEnglish.has(l)||hardEnglish.has(r)||key==='kg'))
          add(w.raw,'literal','Possible English word, name, or abbreviation.');
        else if(key==='team'&&r==='tea'&&(l==='jes'||l==='ot'||known(rr)))prefer('ទាម','Part of ទាមទារ (demand).');
        else if(key==='tea'&&l==='team'&&(ll==='jes'||ll==='ot'||known(r)))prefer('ទារ','Part of ទាមទារ (demand).');
        else if(key==='mean'&&(['him','her','she','he','b','o'].includes(l)&&l===r||['luy','jit','knea','ss','nak','ey','na','ot'].includes(r)||['min','ot','ber','sov','ke'].includes(l)&&!w.phrase))
          prefer('មាន','Possession or existence fits the surrounding words.');
        else if(jit&&['nv','nov','នៅ','pi','kbea','kbae'].includes(l))prefer('ជិត','Near or close to someone or something.');
        else if(jit&&['kreng','terk','teuk','jol','sby','mean','khok','kat','os','tam','tirk','tik','ទឹក','ចូល'].includes(l))prefer('ចិត្ត','Part of an expression about feelings or the mind.');
        else if(jit&&(/^\d+(?:y|yr|yrs|m|mo|d|days?|h|hr|min|mins|s)$/.test(r)||
          (/^\d+$/.test(r)&&/^(?:years?|months?|weeks?|days?|hours?|minutes?|mins?|ឆ្នាំ|ខែ|ថ្ងៃ|ម៉ោង|នាទី)$/.test(rr))))
          prefer('ជិត','Before a duration, this can mean “nearly”.');
        else if(key==='min'&&/^\d+$/.test(l))add(w.raw,'english','A number followed by a unit of time.');
        else if(['tos','tus'].includes(key)&&['som','sum','soum','sorm'].includes(l))prefer('ទោស','Part of an apology.');
        else if(want&&(['tver','tve','ther','mix','mech','yy','kae','ធ្វើ','ម៉េច'].includes(l)||['na','nas','men'].includes(r)&&l!=='ot'))
          prefer('ចឹង','The preceding expression suggests “like that”.');
        else if(want&&(['min','ot','del','nh','kom','khnom'].includes(l)||['dg','brab','jes','meet','sl','tver','merl','បាន'].includes(r)))
          prefer('ចង់','A following action or a negative suggests “want”.');
        else if(key==='jol'&&['jit','chet','ចិត្ត','rean','mk','tv','chnam'].includes(r))prefer('ចូល','Entering or forming a compound.');
        else if(key==='jol'&&['b','o','oun','nh','ke','knea'].includes(r)&&['na','kom','tv'].includes(l))prefer('ចោល','Leaving someone behind.');
        else if(key==='yy'&&l==='ta')prefer('យាយ','Grandmother in the kinship pair.');
        else if(key==='ta'&&r==='yy')prefer('តា','Grandfather in the kinship pair.');
        else if(key==='yy'&&(['kom','ot','jg','jng'].includes(l)||['tha','jg','peak'].includes(r)))prefer('និយាយ','A verb of speaking fits here.');
        else if(key==='ng'&&['mk','tv','tver','kan','mean','jol','ban','chlong','tov','merl','yk','sl','slanh','janh','ទៅ','មក'].includes(r)&&['b','o','yg','ke','nh','knh','kort','oun','we','him','me'].includes(l))
          prefer('នឹង','Between a subject and an action, a future marker is possible.');
        else if(key==='ng'&&['b','o','oun','bong','nh','knh','ke','srey','pros'].includes(l)&&['b','o','oun','bong','nh','ke','srey','pros'].includes(r))
          prefer('និង','May connect two people.');
        else if(key==='ng'&&['ah','year','ngai','day','tis','nis','pin','នោះ'].includes(l))prefer('ហ្នឹង','A reference to the preceding word.');
        else if(['nak','nek','neak','nk'].includes(key)&&afterNumber.test(l)&&!(l==='man'&&['sdab','merl','mer','lg','jes'].includes(r)))prefer('នាក់','Counts people after a number.');
        else if(key==='pi'&&['nak','nek','neak','nk'].includes(r))prefer('ពីរ','A number before the word for counting people.');
        else if(key==='som'&&r==='khan')prefer('សំ','Part of សំខាន់ (important).');
        else if(key==='khan'&&l==='som')prefer('ខាន់','Part of សំខាន់ (important).');
        else if(key==='y'&&['chlong',"ch'log"].includes(l))add('ឆ្នាំ','review','Possible short form for year.');
        else if(key==='tea'&&l==='men'&&ll==='ot')prefer('តែ','Part of a negative contrast.');
        else if(key==='man'&&r==='ss'&&hasKhmer)prefer('មាន','Likely possession before a noun.');
        else if(key==='man'&&l==='ban'&&!hardEnglish.has(r))prefer('ម៉ាន','A question about quantity.');
        else if(key==='khmer'&&hasKhmer&& !hasEnglish)prefer('ខ្មែរ','The surrounding words suggest a Khmer phrase.');
        else if(key==='tv'&&['b','o','oun','nh','yg','ke','kort'].includes(l)&&!hardEnglish.has(ll)&&!hardEnglish.has(r)&&w.raw!=='TV')
          prefer('ទៅ','A motion verb can follow a Khmer pronoun.');
        else if(['mean','min','ban','tea','men'].includes(key)&&(l==='b'||l==='o'||r==='b'||r==='o')&&hasKhmer&&!hardEnglish.has(l)&&!hardEnglish.has(r))
          prefer(entries[0],'Other Khmer words support this reading.');
        else if(key==='team'||key==='khmer'||key==='song'||key==='see'||key==='year')add(w.raw,'english');
        else if(key==='y'&&/ឆ្លង$/.test(l))add('ឆ្នាំ','review','Possibly “year” after ឆ្លង.');
        else if(key==='ng'&&r==='tang')prefer('និង','A link in a list.');
        else if(['tea','min','tv','mean','ban','men','mix'].includes(key)&&
          (known(l)||known(r)||/[\u1780-\u17ff]/.test(l+r))&&!hardEnglish.has(l)&&!hardEnglish.has(r))
          prefer(entries[0],'Nearby Khmer favors a Khmer reading.');
        else if(['jam','kit','bat','sin'].includes(key)&&(hasKhmer||weak.has(r)||weak.has(l))&&!hardEnglish.has(l)&&!hardEnglish.has(r))prefer(entries[0],'A nearby Khmer word or pronoun favors this reading.');
        else if(topic.has(key)&&entries.length&&hasEnglish&&!hasKhmer)add(w.raw,'english','English context. Select to see a Khmer alternative.');
        else if(['jam','kit','bat','sin'].includes(key)&&!hasEnglish&&local.length===0)add(entries[0],'review');
        else if(english.has(key)&&(!entries.length||!hasKhmer||hasEnglish||topic.has(key)))add(w.raw,'english');
        else if((weak.has(key)||broad.has(key))&&!hasKhmer&&hasEnglish&&!local.some(v=>weak.has(v)))add(w.raw,'literal','A short form inside English may be an initial.');
        else if(['b','o'].includes(key)&&local.length===0)add(w.raw,'literal','An isolated initial is uncertain.');
        if(/^ers+$/.test(key)&&cue&&cue.kind==='review')
          add('អឺស','review','Tentative sound spelling. Check the tone.');
        if(particle.test(key)&&cue?.text==='ហ៎')add('ហា','review','Alternative final particle.');
        if((key==="t'nerb"||key==='tnerb')&&cue)add('ទំនើប','review','Possibly “modern” or “fancy”.');
        if(key==='jreok'&&cue){
          add('ជ្រូក','review','Possible animal name or insult.');
          add('ចរិត','review','Possibly a variant of jarik (conduct).');
        }
        if(key==='rp'&&w.raw==='rp'&&((ll==='jam'&&people.has(l))||['ot','min','ort','jam','online','torn','juy'].includes(l)||
            (people.has(r)&&['tic','tix','phg','pleam','vnh','vinh'].includes(rr)))){
          add(w.raw,'review','May stand for reply.');
          add('reply','spelling','Possible English expansion.');
        }
        if(key==='cf'&&w.raw!=='CF'&&((l==='nh'&&ll==='chat')||(l==='jam'&&r==='again')||['nak','nek','neak','moa','tah','sit','ahh'].includes(l)||
            /មក$/u.test(l)||['hz','hx'].includes(r))){
          add(w.raw,'review','May stand for “confession” or “confess” in a post.');
          add('confession','spelling','Possible English noun.');
          add('confess','spelling','Possible English verb.');
        }
        if(/^jui+$/.test(key)&&w.raw!==w.raw.toUpperCase()&&(people.has(l)||['jg','jong'].includes(l)||r==='jg')){
          add(w.raw,'review','Check for a vulgar verb, an exclamation, or a spelling of “help”.');
          add('ចុយ','review','Vulgar verb or exclamation.');
          add('ជួយ','review','Possibly “help”.');
        }
        if(['kdm','kdmv'].includes(key)&&!l&&w.raw!==w.raw.toUpperCase()&&['ah','nov','nv'].includes(r))
          add(w.raw,'review','Possible abbreviated expletive. The expansion is uncertain.');
        if(key==='bibi'&&people.has(r))add(w.raw,'review','Possible nickname or affectionate address.');
        if(key==='c'){
          if(!cue)add(w.raw,'unknown','An isolated letter may be an initial.');
          add('ស៊ី','review','Possible informal spelling of the verb for eating.');
        }
        if(key==='has'&&atEnd&&l==='ng'&&leftKhmer){
          choices[0].kind='review';
          choices[0].reason='This may be a Khmer final particle rather than an English verb.';
          add('ហាស','review','Possible final emphasis.');
        }
        if(key==='teas'&&choices[0]?.kind==='unknown'){
          add('ផ្ទះ','review','Possibly “home”.');
          add('ទះ','review','Possibly “slap”.');
        }
        if(key==='tea'&&r==='again'&&['b','o','nh','ke'].includes(l)){
          choices[0].kind='review';
          choices[0].reason='Check for ទារ if someone is asking for something again.';
        }
        if(key==='or'&&l==='tpea'&&r==='job'){
          add('អត់','review','Possible negative before ចប់ (finish).');
          choices[0].kind='review';
          choices[0].reason='English “or” or a shortened negative. Check the question.';
        }
        if(key==='job'&&ll==='tpea'&&l==='or'){
          choices[0].kind='review';
          choices[0].reason='Check whether this means “finish” in a question.';
        }
        if(key==='sit'&&l==='song')add('សឹក','review','Possible ending of សងសឹក. The two words could also be English.');
        if(key==='kdet'&&l==='sneha'&&r==='ey'){
          add(w.raw,'review','Possible coarse intensifier. The spelling and tone are uncertain.');
          add('ក្តិត','review','Possible coarse noun.');
        }
        if(key==='total'&&((l==='jam'&&r==='ban')||(l==='mk'&&r==='muy')))
          add(w.raw,'review','English word or a playful request to save something up. Check the intended sense.');
        if(key==='akk'&&leftKhmer&&r==='te'){
          add(w.raw,'unknown','Uncertain short form.');
          add('អាក្រក់','review','A possible short spelling for bad.');
        }
        if(key==='hr'&&w.raw==='hr'&&
           ((['jg','te','bong','oun','baby','ហើយ'].includes(l)&&['bong','oun','បង','អូន'].includes(r))||
            (['bong','oun'].includes(l)&&r==='hob'))){
          add(l==='baby'?'ហើយ':'ហ៎','review','Check for a question particle or “already”.');
          add('ហើយ','review','Possibly “already”.');
          add('ហ៎','review','Possibly a question or reaction.');
        }
        if(key==='mp'&&['srey','pros'].includes(r)&&people.has(rr)){
          add(w.raw,'unknown','Unconfirmed abbreviation before a possible reference to a person.');
          if(r==='srey')add('មិត្ត','review','Use មិត្តស្រី for “girlfriend” if the relationship is clear.');
          add('មិត្តភក្តិ','review','Possibly a friend. Check who is meant.');
        }
        if(key==='miis'&&['i','me','nh','knh'].includes(l)&&['you','u','bong','oun'].includes(r)){
          add(w.raw,'review','Possible English typo. Keep the original unless corrected.');
          add('miss','spelling','Possible English verb before the addressee.');
        }
        if(key==='kat'&&['som','kjey','ខ្ចី','សុំ'].includes(l)&&dollarAmountAt(ws,i+1)){
          add(w.raw,'literal','A request for money leaves the spelling of this word open.');
          add('កាត','review','Card, if the conversation mentions one.');
          add('កាត់','review','Cut or deduct, if a deduction is meant.');
        }
        if(key==='sn'&&ws[i-1]?.raw==='$'&&ws[i-2]?.kind==='number'&&['mk','mok','មក'].includes(r))
          add('សិន','review','May mean “first” or “for now” in a request.');
        if(key==='b'&&w.raw==='b'&&l==='yes'&&r==='i'&&rr==='know'){
          add('បង','review','Possible form of address inside an English reply.');
          choices[0].kind='review';
          choices[0].reason='Possibly an initial or a familiar form of address.';
        }
        if(key==='see')add('ឃើញ','review','Khmer equivalent of English “see”.');
        if(/^nrr+$/.test(key)){
          if(!cue)add(w.raw,'unknown','Unclear abbreviation outside a final question.');
          add('ណា៎','review','Another possible final particle.');
        }
        for(const k of entries){
          const before=choices.length;
          add(k,entries.length>1||broad.has(key)?'review':'exact');
          if(choices.length>before)directChoices.add(choices[before]);
        }
        if(key==='del')add('ដដែល','review','A clipped spelling can refer to something unchanged.');
        if(!w.compound && !choices.length && !entries.length && !english.has(key) && key.length<=64 && !(hasEnglish&&!hasKhmer)) {
          if(!cache.has(key)){
            const edits=match(key).candidates;
            const splits=edits.length?[]:proposeBreaks(key,breakable);
            cache.set(key,{edits,splits});
          }
          const {edits,splits}=cache.get(key);
          for(const c of edits){
            if(c.rule==='possible-stretch'&&key.length<5&&!drawnOut(w.raw,key,c.readings,l,hasKhmer))continue;
            if(c.rule==='swap'&&(!hasKhmer||key.length<4||edits.length>1))add(w.raw,'unknown');
            for(const {khmer} of c.readings)add(khmer,c.rule==='possible-stretch'?'stretch':c.rule,kinds[c.rule]||'Possible spelling of '+c.form);
          }
          for(const s of splits){
            const spelling=s.pieces.map(q=>q.form).join(' · ');
            add(s.pieces.map(q=>lex.get(q.form)[0]).join(''),'split',spelling);
          }
        }
        if(!choices.length){
          const reason=chatCue(key,l,r,ll);
          if(reason)add(w.raw,'english',reason);
          else add(w.raw,'unknown','No reliable match. Original text kept.');
          if(swearing.has(key)&&key!=='mh')add(swearing.get(key),'review','Swear word.');
        }
        if(key==='srol'&&cue){
          add('ស្រួល','review','Possibly at ease.');
          add('ស្រឡាញ់','review','Possibly love.');
        }
        if(key==='ka'&&speaker.has(r))add('កាល','review','Possibly “when”, in the past.');
        if(key==='perk'){
          add('ផឹក','review','Possibly drinking in a social context.');
          add('ព្រឹក','review','Possible transposition of prek (morning).');
        }
        add(w.raw,'literal');
      }
      w.choices=choices;
      w.selected=0;
    }
    if(parts.some(p=>p.raw==='K'))markAcknowledgments(parts);
    if(readings){
      // Keep protected spans, sentence boundaries, and speaker changes opaque.
      let clause=[];
      for(const part of parts){
        if(part.choices)clause.push(part);
        else if(part.kind!=='space'||part.raw.match(messageBreak)){
          if(clause.length)addReadings(clause,readings,options,lookupContext);
          clause=[];
        }
      }
      if(clause.length)addReadings(clause,readings,options,lookupContext);
    }
    return parts;
  }
  function englishOptions(row,word){
    const batch=batches.get(word);
    if(!batch||batch.khmer||!row.words.includes(word))return [];
    const tokens=row.parts.filter(p=>p.choices);
    if(tokens.length!==row.words.length||!tokens.every((w,i)=>w===row.words[i]&&
       batches.get(w)===batch&&!inferred.has(w)))return [];
    const existing=listedExpansions(word);
    return existing.length?existing:spellOut(row,word);
  }
  // What a common English word means in Khmer. Only the editor asks, so that it never changes a reading.
  function translations(row,word){
    const batch=batches.get(word);
    if(!readings?.english||!batch||batch.khmer||!row.words.includes(word)||word.kind!=='latin'||word.phraseOnly||word.compound)return [];
    const typed=word.raw.toLowerCase(),list=readings.english,form=list[typed]?typed:shortened(typed).find(f=>list[f]);
    let base=form,entry=list[form];
    if(entry?.of){base=entry.of;entry=readings.english[base]}
    return (entry?.khmer||[]).map(([text,sense])=>({text,kind:'translation',
      reason:'Khmer for “'+base+'”'+(sense?' ('+sense+')':'')}));
  }
  // Only direct dictionary alternatives may become personal defaults.
  // A contextual decision, protected text or inferred suggestion always wins.
  function catalogue(word){
    return lex.get(fold(word))||[];
  }
  // Whether a visitor's own default may stand for this word here: only where the page itself would read the spelling the
  // same in any sentence. A reading that comes from the words around it, whatever its kind, is not a direct one, and a
  // word left in Latin letters must be left so when it stands alone, too.
  function openToDefault(word){
    if(!word.choices||word.kind!=='latin'||word.phrase||word.phraseOnly||word.compound||
       !wholeWords.has(word)||amongEnglish.has(word)||batches.get(word).khmer)return false;
    const first=word.choices[0];
    if(directChoices.has(first)||first.dictionary||first.kind==='unknown')return true;
    // What these two are in any Khmer sentence is a mere habit of the page, and a star is stronger.
    if(['card','bot'].includes(word.key)&&first.text===word.raw)return true;
    if(first.kind!=='literal')return false;
    if(!alone.has(word.raw))alone.set(word.raw,read(word.raw)[0]?.choices?.[0].kind);
    return alone.get(word.raw)==='literal';
  }
  return {read,reviewSuggestion,reviewOptions,reviewAdvice,englishOptions,translations,openToDefault,
    catalogued:(word,text)=>catalogue(word).includes(text)||knownExpansion(fold(word),text),
    romanize:text=>transcription(text,readings),size:lex.size};
}

export function selected(part) {
  return part.choices?.[part.selected] || {text:part.raw,kind:part.kind};
}
export function render(parts,spaced=false) {
  const khmer=p=>p&&p.kind!=='boundary'&&/^[\u1780-\u17ff]+$/.test(selected(p).text);
  return parts.map((p,i)=>{
    if(!spaced&&p.kind==='space'&&/^ +$/.test(p.raw)&&khmer(parts[i-1])&&khmer(parts[i+1])&&
      (parts[i-1].choices||parts[i+1].choices))return '';
    return selected(p).text;
  }).join('');
}

// A line can hold several turns. Conversation clues only explain a choice.
// Never apply another occurrence's selection or change the rendered reading.
const messageBreak=/\r\n|[\r\n\u2028\u2029]/g;
const checks=new Set(['review','unknown','repeat','split','stretch','swap','apostrophe']);
// Spellings with several readings whose first one proved right in at least 95% of eight or more messages with a known
// Khmer version, from more than one source. They need no mark. The other readings stay in the editor.
const proven=new Map([['b','បង'],['ng','ហ្នឹង'],['klang','ខ្លាំង'],['khlang','ខ្លាំង'],['na','ណា'],['sl','ស្រឡាញ់'],['ah','អា'],['te','ទេ'],
  ['o','អូន'],['pi','ពី'],['jong','ចង់'],['eng','ឯង'],['yy','និយាយ'],['luy','លុយ'],['tos','តោះ'],['ter','តើ'],['khnhom','ខ្ញុំ'],
  ['nung','នឹង'],['knong','ក្នុង'],['pteas','ផ្ទះ']]);
// Judged blind in 21 to 36 messages each, picked at random from many sources: this reading in all of them or all but one,
// whatever stood beside the word. See docs/DATA.md.
const settled=new Map([['nh','ខ្ញុំ'],['oy','ឱ្យ'],['klg','ខ្លាំង'],['pler','ភ្លើ'],['neak','អ្នក'],['nek','អ្នក'],['nak','អ្នក'],['ngob','ងាប់'],['oun','អូន'],
  ['chob','ឈប់'],['ha','ហា'],['tix','តិច'],['dek','ដេក'],['kort','គាត់'],['mor','មក'],['lg','លេង'],['leng','លេង'],['lov','ឥឡូវ'],['tae','តែ'],['dae','ដែរ'],
  ['kdmv','ក្តួយម៉ែវា'],['kdm','ក្តួយម៉ែ'],['kduy','ក្តួយ'],['jmr','ចុយម្រាយ'],['mea','ម៉ែ'],
  // Judged by two blind readers in 17 to 20 messages each, among those where the word still had dots.
  ['ach','អាចម៍'],['jol','ចូល'],['som','សុំ'],['vai','វ៉ៃ'],['vaii','វ៉ៃ'],['dea','ដែរ'],['jm','ចុយម៉ាយ'],['kak','កាក'],['hah','ហា'],['has','ហាស'],
  ['jkj','ចោកាចុយ'],['siem','សៀម'],['mray','ម្រាយ'],['sp','សំផឹង'],['min','មិន'],['mx','ម៉េច'],['mix','ម៉េច'],['yor','យក'],['ku','គូ'],['jern','ច្រើន'],
  ['sit','សុទ្ធ'],['jas','ចាស់'],['ther','ធ្វើ']]);
const units=words('chhnam chnam chnăm khae khe kae sapada sabda atit athit ngai tngai thngai maong mong mg nati vinati nak neak bal kon krub dorng dong dg years year months month weeks week days day hours hour mins min');
// Three of them have another common sense in one place: ចុង (“end”) before a period of time, ពីរ (“two”) before what is
// counted or at the end, and ទោស in an apology. There they keep their mark.
// Where a settled spelling could still be another word, it keeps its dots.
const insulting=words('hg vea ov ah eg anh ey'),abusive=words('kduy kdouy ah je kdmv');
function elsewhere(word,row) {
  const i=row.words.indexOf(word),l=row.words[i-1]?.key??'',r=row.words[i+1]?.key??'',key=word.key;
  if(key==='mea')return !insulting.has(r)&&!abusive.has(l);
  if(['lg','leng'].includes(key))return ['knea','kn','kne','jg','dg','srolanh'].includes(r);
  if(key==='kort')return ['ot','ort','min'].includes(l);
  if(key==='chob')return ['hz','hx','hy'].includes(r)&&Boolean(l);
  if(['neak','nek','nak'].includes(key))return ['nh','knh','b','o','oun','bong'].includes(l);
  if(key==='dae')return Boolean(r)&&!['te','teh','ot','hz','hx','ng','pg','tt','b','bong'].includes(r);
  if(key==='lov')return ['nh','knh','b','o','oun','bong'].includes(l)&&Boolean(r);
  if(key==='som')return r==='jeang'||['leng','min'].includes(l);
  if(key==='kak')return ['sday','yk','tinh'].includes(l)||r==='buy';
  if(key==='mix')return r!=='ban';
  if(key==='jas')return ['lg','leng'].includes(r);
  if(key==='ther')return l==='ah';
  if(key==='dea')return ['mer','merl','lg','tver','vai'].includes(r);
  return key==='ngob'?['srey','pros','lg'].includes(r):key==='klg'?['tv','tov','nv','nov','pi'].includes(l):false;
}
function provesRight(word,choice,row) {
  if(['review','swap'].includes(choice.kind)&&settled.get(word.key)===choice.text)return !elsewhere(word,row);
  if(choice.kind!=='review'||proven.get(word.key)!==choice.text||choice.reason!==kinds.review&&!choice.dictionary)return false;
  const i=row.words.indexOf(word),next=row.words[i+1]?.key;
  if(word.key==='jong')return !units.has(next);
  if(word.key==='pi')return Boolean(next)&&!units.has(next)&&!/^\d/.test(next);
  return word.key!=='tos'||!i;
}
// Separate source lines from dialogue turns. Slash and newline together
// mark a single change of speaker. Never invent a turn for whitespace.
function messageRows(parts) {
  const rows=[];
  let line=1, current, leading=[], slash=false, blank=false;
  for(const part of parts){
    if(part.kind==='divider'){
      leading=[];
      slash=true;
      current=null;
      continue;
    }
    if(part.kind==='space'){
      const breaks=part.raw.match(messageBreak);
      if(breaks){
        leading=[];
        line+=breaks.length;
        if(breaks.length>1)blank=true;
        current=null;
      }else if(current)current.parts.push(part);
      else if(!slash)leading.push(part);
      continue;
    }
    if(!current){
      const prev=rows.at(-1);
      const join=Boolean(prev&&slash&&!blank);
      current={line,speaker:'',parts:leading,words:[],flags:new Map(),hints:new Map(),explained:new Set(),
        turn:rows.length+1,blank,marked:join||part.kind==='bullet'};
      if(join)prev.marked=true;
      if(join&&prev.line===line)prev.inline=current.inline=true;
      rows.push(current);
      leading=[];
      slash=blank=false;
    }
    current.parts.push(part);
    if(part.kind==='speaker'){current.speaker=part.raw;current.labelEnd=part.end;}
    if(part.choices)current.words.push(part);
  }
  let group=0, prev;
  for(const row of rows){
    while(row.parts.at(-1)?.kind==='space')row.parts.pop();
    const hasBody=row.parts.some(p=>p.kind!=='bullet'&&p.kind!=='space'&&
      (row.labelEnd==null||p.start>row.labelEnd));
    row.inferred=!!(hasBody&&row.marked&&!row.speaker);
    if(row.blank||!prev?.group||prev.inferred!==row.inferred)group++;
    if(row.inferred)row.speaker=prev?.group===group&&prev.speaker==='A'?'B':'A';
    row.group=hasBody&&row.speaker?group:0;
    row.reference=row.inline||row.inferred?'Turn '+row.turn:'Line '+row.line;
    prev=row;
  }
  return rows;
}

// Keep choices on unchanged outer turns. A speaker change invalidates
// a match even when the text happens to be identical.
export function retainChoices(previous,next) {
  if(!previous.some(t=>t.changed))return;
  const oldRows=messageRows(previous),newRows=messageRows(next);
  const same=(a,b)=>a.speaker===b.speaker&&a.inferred===b.inferred&&a.parts.length===b.parts.length&&
    a.parts.every((p,i)=>p.raw===b.parts[i].raw&&p.kind===b.parts[i].kind);
  function carry(a,b) {
    for(const [i,word] of a.words.entries()){
      if(!word.changed)continue;
      const target=b.words[i], choice=selected(word);
      let index=target.choices.findIndex(c=>c.text===choice.text);
      if(index<0&&choice.kind==='expansion')index=target.choices.push({...choice})-1;
      if(index<0&&['custom','spelling'].includes(choice.kind))
        index=target.choices.push({text:choice.text,kind:'custom',reason:choice.reason,suggested:choice.suggested})-1;
      if(index>=0)Object.assign(target,{selected:index,changed:true});
    }
  }
  const count=Math.min(oldRows.length,newRows.length);
  let head=0,tail=0;
  while(head<count&&same(oldRows[head],newRows[head]))head++;
  while(tail<count&&same(oldRows.at(-1-tail),newRows.at(-1-tail)))tail++;
  // Identical turns can match either side of an insertion or deletion.
  // Drop ambiguous matches rather than moving a correction to another reply.
  const overlap=oldRows.length===newRows.length?0:Math.max(0,head+tail-count);
  for(let i=0;i<head-overlap;i++)carry(oldRows[i],newRows[i]);
  for(let i=1;i<=Math.min(tail-overlap,count-head);i++)carry(oldRows.at(-i),newRows.at(-i));
}

// A neighboring spelling can explain a missing letter. The suggestion
// must come from actual English text by that speaker, never another hint.
function missingLetter(word,spellings) {
  if(!/^[a-z]{6,30}$/.test(word.key))return;
  let candidate;
  for(const key of spellings.keys()){
    if(key.length!==word.key.length+1)continue;
    let i=0;
    while(key[i]===word.key[i])i++;
    if(key.slice(i+1)===word.key.slice(i)){
      if(candidate)return; // Two different words fit. Neither wins.
      candidate=key;
    }
  }
  return candidate;
}

// Review priority is separate from candidate ranking. Only lower a flag
// with positive evidence inside this clause. Keep every option editable.
const reviewPairs=new Map([
  ['ស្ម័គ្រ ចិត្ត','The two parts form ស្ម័គ្រចិត្ត (voluntarily).'],
  ['ជំពាក់ គុណ','A debt of gratitude.'],
  ['ទាម ទារ','The two parts form ទាមទារ (demand).'],
  ['បង្ខូច ឈ្មោះ','Damaging a reputation.'],
  ['ត្រង់ ណា','Asking which part.'],
  ['និយាយ គ្នា','Speaking to one another.'],
  ['និយាយ ពី','Speaking about something.'],
  ['ពេល ណា','Asking when.'],
  ['ជាមួយ អ្នក','A person after “with”.'],
  ['ដែរ ហ្នឹង','Conversational particles.'],
  ['មិន មែន','A negative contrast.']
]);
const paymentVerbs=words('ខ្ចី ជំពាក់ សង ទារ ឱ្យ យក ចាំ បើក រក');
const negativeWords=words('អត់ មិន កុំ');
// These constructions support a spelling. Tone, intent, and the referent of
// a form of address can still depend on the conversation.
const constructions=[
  ['ទទួល យក','Together these mean accepting something.'],
  ['ទឹក ភ្នែក','The two words mean tears.'],
  ['សួរ នាំ','A question or inquiry.'],
  ['បើក ចិត្ត','An expression about opening up emotionally.'],
  ['កាត់ ចិត្ត','An expression about letting go.'],
  ['សុខ សប្បាយ','The two words form a greeting about well-being.'],
  ['សុខសប្បាយ ទេ','A question or response about well-being.'],
  ['សុខ សប្បាយ ទេ','A question or response about well-being.'],
  ['នៅ ទេ បង','A possible “not yet” addressed to someone.'],
  ['ធ្វើ អី ហ្នឹង','A question about what someone is doing.'],
  ['ពី ព្រោះ','The two parts form ពីព្រោះ (because).'],
  ['អត់ អី ទេ','A negative expression often meaning “it\'s okay.”'],
  ['ពី ដំបូង','A starting point in time.'],
  ['ហា មាត់ សុំ','Opening one\'s mouth to ask for something.'],
  ['មិន ដែល','A negative about past experience.'],
  ['ត្រូវ ចាំ ណា','A reminder with a final particle.'],
  ['តែ ឪ ខ្ញុំ','A restriction to the speaker\'s father.'],
  ['ខ្ចី ថា សង','A loan followed by a statement about repayment.'],
  ['ខ្លួន ឯង ហ្នឹង ហើយ','Emphasis on the person who did it.'],
  ['អត់ យល់ ទេ','A negative statement about understanding.'],
  ['អត់ ដឹង មែន','Emphasis after a negative verb.'],
  ['អ្នក ជុំវិញ ខ្លួន','People around someone.'],
  ['និយាយ អី ពី','Speaking about someone or something.'],
  ['និយាយ គ្នា ជាមួយ','The following person is a participant in the conversation.'],
  ['យក លុយ មក វិញ','Taking money back.'],
  ['ក្រៅ ពី','The two words introduce an exception.']
].map(([phrase,why])=>[phrase.split(' '),why]);

function supportConstructions(clause,support){
  for(const [i,{value}] of clause.entries()){
    if(!value)continue;
    // Distinguish an emphatic subject from the verb “miss” after a negative.
    if(value==='អ្នក'&&clause[i+1]?.value==='ឯង'&&clause[i+2]?.value==='អ្នក'&&
       ['ឱ្យ','ស្ម័គ្រ'].includes(clause[i+3]?.value)&&
       (i===0||(clause[i-1]?.value==='អត់'&&clause[i-2]?.value==='ឯង'&&clause[i-3]?.value==='អ្នក'))){
      for(const word of [clause[i].part,clause[i+2].part])
        if(selected(word).kind==='review')support.set(word,'The repeated subject emphasizes who gave or volunteered.');
    }
    for(const [phrase,why] of constructions){
      if(phrase[0]!==value||!phrase.every((v,j)=>clause[i+j]?.value===v))continue;
      for(let j=i;j<i+phrase.length;j++){
        const word=clause[j].part;
        if(selected(word).kind==='review')support.set(word,why);
      }
    }
  }
}

// A reply must immediately follow a different speaker in the same group.
// Punctuation inside a message and non-word content stop short-turn matches.
function shortTurn(row){
  const body=row.parts.filter(p=>p.kind!=='space'&&p.kind!=='bullet'&&
    (row.labelEnd==null||p.start>row.labelEnd));
  while(body.length&&/^[.!?។…]$/.test(body.at(-1).raw))body.pop();
  if(!body.every(p=>!p.changed&&['khmer','exact','context','review'].includes(selected(p).kind)))return '';
  return body.map(p=>selected(p).text).join(' ');
}
function supportDialogue(row,previous,support){
  const reply=previous&&previous.speaker!==row.speaker;
  const turn=shortTurn(row);
  // A standalone English homograph can be a Khmer answer. Offer a hint
  // without changing the transcription when turns are added or removed.
  const first=row.words[0];
  if(reply&&row.words.length===1&&first.key==='mean'&&!first.changed&&
      selected(first).kind==='english'&&/(?:^| )អត់$/.test(previous.shortTurn)){
    row.hints.set(first,'The previous question ends in អត់. Check មាន as a possible affirmative reply.');
    row.flags.set(first,'review');
  }
  const mark=(word,why)=>{
    if(word&&!word.changed&&selected(word).kind==='review')support.set(word,why);
  };
  if(reply&&turn==='ព្រឹក'&&/(?:^| )ម៉ោង ?(?:ម៉ាន|ប៉ុន្មាន)$/.test(previous.shortTurn))
    mark(row.words[0],'The preceding question asks for a time. Morning fits here.');
  if(turn==='បើក នៅ បង'){
    mark(row.words.at(-1),'បង fits as a form of address at the end of the question.');
    if(reply&&previous.endsWithPayroll&&row.words[0]?.key==='berk')
      support.set(row.words[0],'The previous turn mentions pay. This likely asks whether someone has been paid yet.');
  }
  if(reply&&previous.shortTurn==='បើក នៅ បង'&&/^នៅ បង ផង(?: |$)/.test(turn))
    mark(row.words.find(w=>selected(w).text==='បង'),'បង fits the reply. It could refer to either speaker.');
  if(reply&&previous.endsWithPayment&&/^ម៉ោង (?:ម៉ាន|ប៉ុន្មាន) បាញ់ ឱ្យ$/.test(turn)){
    for(const word of row.words)mark(word,'The previous message mentions money. This asks what time to send it.');
  }
  row.shortTurn=turn;
}

function payrollCue(p){
  return p&&!p.changed&&((['paycheck','salary'].includes(p.key)&&selected(p).kind==='english')||
    (p.kind==='khmer'&&p.raw.includes('ប្រាក់ខែ')));
}
function moneyCue(p){
  return !p.changed&&((p.key==='luy'&&selected(p).text==='លុយ')||
    (p.kind==='khmer'&&p.raw.includes('លុយ')));
}

function supportedReadings(row) {
  const allowExtra=!row.parts.some(p=>p.raw.includes('\t'));
  const support=new Map();
  let clause=[];
  function check(){
    if(!clause.length)return;
    row.endsWithPayroll=clause.some(({part})=>payrollCue(part));
    row.endsWithPayment=row.endsWithPayroll||clause.some(({part})=>moneyCue(part));
    supportConstructions(clause,support);
    // Give an explanation only for an intact pronoun–predicate–pronoun turn.
    // Neither initials alone nor a speaker label can establish a relationship.
    const shortPair=clause.length===3;
    const withEnding=clause.length===4&&['អត់','ណាស់'].includes(clause[3].value);
    if((shortPair||(allowExtra&&withEnding))&&clause.every(({part,value},i)=>
        value&&!part.compound&&!part.phrase&&(part.raw===part.key||
          (allowExtra&&i===0&&['B','O'].includes(part.raw))))){
      const [a,v,b]=clause;
      if(((a.part.key==='b'&&a.value==='បង'&&b.part.key==='o'&&b.value==='អូន')||
          (a.part.key==='o'&&a.value==='អូន'&&b.part.key==='b'&&b.value==='បង'))&&
         ['ស្រឡាញ់','ស្រលាញ់','នឹក','សុំទោស','អោប'].includes(v.value)){
        // Only the original lowercase triple can clear review flags.
        const hints=shortPair&&a.part.raw===a.part.key?support:row.hints;
        for(const p of [a,b])hints.set(p.part,'បង and អូន can refer to the two speakers around this verb.');
      }
    }
    const value=i=>clause[i]?.value||'';
    const englishAt=(i,key)=>{
      const part=clause[i]?.part;
      return part?.key===key&&!part.changed&&selected(part).kind==='english';
    };
    let negative=false, lastMoney=-10;
    for(const [i,{part,value:v}] of clause.entries()){
      if(!v){negative=false;lastMoney=-10;}
      // Preserve English. A clue about meaning does not settle speaker roles.
      if(part.key==='baby'&&englishAt(i,'baby')){
        if((value(i-1)==='មាន'&&value(i+1)==='ហើយ')||
           (englishAt(i-2,'have')&&englishAt(i-1,'a')))
          row.hints.set(part,'Having a baby suggests a child here.');
        else if(englishAt(i-1,'hi')||englishAt(i-1,'hello')||
                (englishAt(i-2,'love')&&englishAt(i-1,'you')))
          row.hints.set(part,'Possibly an affectionate way to address someone.');
        else row.hints.set(part,'This can mean a child or a term of affection.');
      }
      // Direct complements take precedence over nearby salary references.
      if(v==='បើក'&&part.key==='berk'){
        const object=value(i+1);
        if(object.startsWith('ភ្លើង'))
          support.set(part,'Before ភ្លើង this means turning on a light.');
        else if(object.startsWith('ចិត្ត'))
          support.set(part,'Here បើកចិត្ត means opening up emotionally.');
        else if(/^(?:ឃើញ|មើល|កាបូប)/u.test(object)||englishAt(i+1,'backpack')||englishAt(i-1,'backpack'))
          support.set(part,'An object or a verb of seeing suggests opening something here.');
        else if(payrollCue(clause[i+1]?.part)||payrollCue(clause[i-1]?.part))
          support.set(part,'Beside a salary term, បើក can mean getting paid.');
      }
      if(v==='លុយ'&&paymentVerbs.has(value(i-1)))lastMoney=i;
      if(negativeWords.has(v))negative=true;
      if(negative&&part.raw==='sos'&&v==='សោះ'&&i>=2&&['មិន','អត់'].includes(value(i-2))){
        const verb=value(i-1),end=i===clause.length-1,oneMore=i===clause.length-2;
        const knownVerb=['ដឹង','យល់','មាន','ចង់','ឃើញ'].includes(verb);
        const usualEnd=end||(oneMore&&value(i+1)==='ទេ');
        const reason='សោះ can mean “at all” after a negative verb.';
        if(knownVerb&&usualEnd)support.set(part,reason);
        else if(allowExtra&&(knownVerb||['ស្គាល់','សុំ','ឈប់'].includes(verb))&&
                (usualEnd||(oneMore&&value(i+1)==='បង')))row.hints.set(part,reason);
      }
      if(i===clause.length-1&&value(i-1)==='និយាយ'&&value(i-2)==='ទេ'&&
         !part.changed&&/^menn+$/.test(part.key)&&selected(part).text==='មែន'&&
         ['stretch','review'].includes(selected(part).kind)){
        const reason='The final emphasis fits មែន. The speaker may be asking a question or insisting.';
        support.set(part,reason);
        if(selected(clause[i-1].part).kind==='review')support.set(clause[i-1].part,reason);
      }
      if(!v||selected(part).kind!=='review')continue;
      const l=value(i-1),r=value(i+1),ll=value(i-2),rr=value(i+2);
      const left=reviewPairs.get(l+' '+v),right=reviewPairs.get(v+' '+r);
      const mark=why=>support.set(part,why);
      if(v==='ខ្ញុំ'&&(l||r)&&['nh','knh','nhom','khnom','knyom'].includes(part.key))
        mark('The readings differ in spelling only.');
      else if(v==='ខ្ញុំ'&&['nh','knh'].includes(part.key)&&englishAt(i-1,'help')&&ll==='ថា')
        mark('An English verb in reported speech followed by a Khmer pronoun.');
      else if(v==='ណា'&&englishAt(i-1,'staff')&&r==='ក្រៅ'&&rr==='ពី')
        mark('An exception following a reference to staff.');
      else if(v==='ឱ្យ'&&(l||r)&&['oy','aoy','ouy'].includes(part.key))
        mark('The readings differ in spelling only.');
      else if(v==='អ្នក'&&['ឯង','ណា'].includes(r)&&
              (negativeWords.has(l)||['ខ្ញុំ','បង','អូន','ក៏','ចង់','នៅ','ធ្លាប់','នឹក','យើង','គេ','តែង'].includes(l)))
        continue; // Can also mean missing someone.
      else if(v==='អ្នក'&&r==='ឯង'&&
              (['ពី','ជាមួយ','ឱ្យ','សុំ','ជួយ','ខ្ចី','លុយ','ខ្លួន'].includes(l)||
               ['មាន','អត់','ស្ម័គ្រ','លំបាក','និយាយ'].includes(rr)))
        mark('The surrounding words support direct address.');
      else if(v==='ទេ'&&negative&&((ll==='អ្នក'&&l==='ណា'&&r==='ខ្ញុំ')||
              (ll==='លុយ'&&l==='ខ្ញុំ'&&r==='អ្នក'&&rr==='ឯង')))
        mark('The negative ends before a new subject.');
      else if(v==='ណា'&&ll==='ស្ម័គ្រ'&&l==='ចិត្ត'&&i===clause.length-1)
        mark('A final particle after a statement of willingness.');
      else if(v==='ទេ'&&i===clause.length-1&&ll&&l&&negative)
        mark('Closes a negative clause.');
      else if(v==='ទេ'&&i===clause.length-1&&l==='ឯង'&&ll==='អ្នក'&&i>=3)
        mark('A final particle after direct address.');
      else if((left||right)&&v!=='ណា')
        mark(left||right);
      else if(v==='ណា'&&['ត្រង់','ពេល','អ្នក'].includes(l))
        mark(left||'Question word following a person.');
      else if(v==='អ្នក'&&r==='ណា'&&(negative||rr==='ទេ'||l==='ជាមួយ'))
        mark('Refers to an unspecified person.');
      else if(v==='លុយ'&&(paymentVerbs.has(l)||['ខ្ចី','វិញ','ប្រើ'].includes(r))&&
              !['ណាស់','ខ្លាំង','ម៉េះ'].includes(r))
        mark('A financial expression supports money.');
      else if(v==='អ្នក'&&r==='ឱ្យ'&&rr==='លុយ')
        mark('The person giving money.');
      else if(v==='ព្រម'&&l==='ខំ'&&r==='ជួយ')
        mark('Agreement to help.');
      else if(v==='ទារ'&&r==='លុយ'&&l==='មក')
        mark('Asking for money back.');
      else if(v==='បាញ់'&&r==='ឱ្យ'&&i-lastMoney<=5)
        mark('An earlier payment in this clause supports a transfer.');
      else if(v==='និយាយ'&&(['ស្រួល','ម៉េច','មក'].includes(r)||['ត្រូវ','អត់','ដែល'].includes(l)))
        mark('The surrounding Khmer supports a verb of speaking.');
      else if(v==='ចង់'&&l==='អត់'&&r==='មាន')
        mark('Wanting something after a negative.');
      else if(v==='ទៅ'&&l==='បាន'&&negative&&['ខ្ចី','ទាម','និយាយ'].includes(r))
        mark('A movement verb before another action.');
      else if(v==='ធ្វើ'&&r==='ការ'&&rr==='ចប់')
        mark('A phrase about finishing work.');
      else if(v==='មក'&&l==='និយាយ'&&part.key==='moa')
        mark('An invitation to speak.');
      else if(v==='ដែរ'&&l==='លុយ'&&!r&&i===clause.length-1)
        mark('A final particle after the noun.');
      else if((v==='មាន'&&r==='សិទ្ធិ'&&['អី','អ្វី'].includes(rr))||
              (v==='សិទ្ធិ'&&l==='មាន'&&['អី','អ្វី'].includes(r)))
        mark('A question about having a right.');
      else if((v==='ចប់'&&r==='ម៉ោង'&&['ម៉ាន','ប៉ុន្មាន'].includes(rr))||
              (v==='ម៉ោង'&&l==='ចប់'&&['ម៉ាន','ប៉ុន្មាន'].includes(r))||
              (v==='ម៉ាន'&&l==='ម៉ោង'&&ll==='ចប់'))
        mark('A question about what time something ends.');
      else if((v==='នឹង'&&l==='ហត់'&&r==='ឈ្លោះ')||
              (v==='ជាមួយ'&&['ឈ្លោះ','និយាយ'].includes(l)&&r==='អ្នក'&&rr==='ឯង'))
        mark('The verb and participant support this linking word.');
    }
    clause=[];
  }
  for(const part of row.parts){
    if(part.kind==='space')continue;
    if(!part.choices&&part.kind!=='khmer'){check();continue;}
    const {kind,text}=selected(part);
    const reliable=!part.changed&&['khmer','review','context','exact'].includes(kind)&&/^[\u1780-\u17ff]+$/u.test(text);
    clause.push({part,value:reliable?text:''});
  }
  check();
  return support;
}

// A short acknowledgment needs a preceding turn. A possible typo stays
// visible, with an optional spelling supplied by the same speaker.
function nearbySpellings(rows,index){
  const row=rows[index],spellings=new Map();
  if(!row.group)return spellings;
  for(const other of rows.slice(Math.max(0,index-3),index+4)){
    if(other===row||other.group!==row.group||other.speaker!==row.speaker)continue;
    for(const w of other.words){
      if(!w.changed&&selected(w).kind==='english'&&w.key.length>=7&&(english.has(w.key)||chatEnglish.has(w.key)))
        spellings.set(w.key,other.reference);
    }
  }
  return spellings;
}

function markAcknowledgments(parts) {
  const rows=messageRows(parts);
  for(const [i,row] of rows.entries()){
    if(!row.group)continue;
    const previous=rows[i-1];
    for(const word of row.words){
      if(selected(word).kind!=='unknown')continue;
      if(word.raw==='K'&&previous?.group===row.group&&previous.speaker!==row.speaker&&!previous.words.some(w=>w.key==='k')&&
         row.words.length===1&&row.parts.every(p=>p===word||
           ['speaker','space','bullet'].includes(p.kind)||/^[.:!…]$/.test(p.raw))){
        word.choices[0]={text:word.raw,kind:'english',reason:'A short acknowledgment meaning “OK”.'};
      }
    }
  }
}

// The list is refreshed on review because a manual edit can invalidate
// the supporting word. A chosen correction remains the reader's own text.
function spellingOption(word,match,reference){
  const old=word.choices.findIndex(c=>c.kind==='spelling');
  if(old>=0){
    if(word.selected===old){
      if(!match)word.choices[old]={text:word.choices[old].text,kind:'custom',reason:'Your reading'};
      return;
    }
    word.choices.splice(old,1);
    if(word.selected>old)word.selected--;
  }
  if(match)word.choices.push({text:match,kind:'spelling',reason:'English spelling used on '+reference.toLowerCase()+'.'});
}

function refreshFinalOptions(parts){
  for(const p of parts){
    if(!p.choices||!['hai','del'].includes(p.raw))continue;
    const index=p.choices.findIndex(c=>actionEvidence.has(c));
    if(index<0||!actionEvidence.get(p.choices[index]).some(w=>w.changed||w.selected!==0))continue;
    if(p.selected===index){
      p.choices[index]={text:p.choices[index].text,kind:'custom',reason:'Your reading'};
    }else{
      p.choices.splice(index,1);
      if(p.selected>index)p.selected--;
    }
  }
}

export function reviewMessages(parts) {
  refreshFinalOptions(parts);
  const messages=messageRows(parts);
  let recent=[];
  for(const [index,row] of messages.entries()){
    if(!row.group||recent.at(-1)?.group!==row.group)recent=[];
    const support=supportedReadings(row);
    if(row.group)supportDialogue(row,recent.at(-1),support);
    let spellings;
    let open=0;
    row.anchors=new Map();
    for(const word of row.words){
      let typo;
      if(row.group&&word.choices[0].kind==='unknown'&&!word.choices[0].common&&/^[a-z]{6,30}$/.test(word.key)){
        spellings??=nearbySpellings(messages,index);
        const match=missingLetter(word,spellings);
        spellingOption(word,match,spellings.get(match));
        if(match)typo=spellings.get(match)+' uses “'+match+'”. Check for a missing letter.';
      }
      if(word.changed)continue;
      const {kind,text,common}=selected(word);
      if(common)continue;
      const sure=provesRight(word,selected(word),row)&&!row.hints.has(word);
      const clue=kind==='unknown'&&row.group&&(
        (word.key==='k'&&row.words.length===1&&row.parts.every(p=>p===word||
          ['speaker','space','bullet'].includes(p.kind)||/^[.:!?…]$/.test(p.raw)))?
        'A short reply can mean “OK”. Check for an initial.':typo);
      if(clue)row.hints.set(word,clue);
      if(word.raw==='K'&&kind==='english')row.hints.set(word,selected(word).reason);
      const pending=!clue&&(kind==='unknown'||(kind==='literal'&&word.choices.length>1));
      if(pending)open++;
      if(support.has(word)){
        row.hints.set(word,support.get(word));
        row.explained.add(word);
      }
      else if(pending||checks.has(kind)&&!sure)row.flags.set(word,pending?'unresolved':'review');
      if(!row.speaker)continue;
      if(kind==='context'||(word.key==='job'&&kind==='review'&&text==='ចប់')){
        if(!row.anchors.has(word.key))row.anchors.set(word.key,new Set());
        row.anchors.get(word.key).add(text);
      }
      // Require direct evidence. A hint cannot become evidence on the next line.
      if((word.key==='berk'&&text==='បើក'&&!support.has(word))||
         (word.key==='banh'&&(text==='បាញ់'||(pending&&!word.phrase&&word.choices.some(c=>c.text==='បាញ់'))))){
        const clue=recent.findLast(r=>r.payment);
        if(clue){
          const sense=word.key==='berk'?'getting paid':'sending money';
          if(!support.has(word)){
            row.hints.set(word,clue.reference+' mentions money. Check whether this means '+sense+'.');
            if(!pending)row.flags.set(word,'review');
          }
        }
      }
      if(['jit','tea','mean','job','jam'].includes(word.key)&&
          ['review','unknown','literal','exact'].includes(kind)&&word.choices.length>1){
        const readings=new Map();
        for(const earlier of recent){
          if(earlier.speaker!==row.speaker)continue;
          for(const value of earlier.anchors.get(word.key)||[])readings.set(value,earlier.reference.toLowerCase());
        }
        if(readings.size===1){
          const [[value,n]]=readings;
          if(word.choices.some(c=>c.text===value)){
            row.hints.set(word,row.inferred?'If speakers alternate, '+n+' suggests '+value+'. Check it here.':
              'The same speaker used this spelling on '+n+', where '+value+' fit the sentence. Check it here.');
            if(!pending)row.flags.set(word,'review');
          }
        }
      }
    }
    row.unresolved=open;
    row.level=open?'unresolved':row.flags.size?'review':'clear';
    row.payment=row.parts.some(p=>payrollCue(p)||moneyCue(p));
    // Numbers and emoji still count as replies.
    if(row.group){
      recent.push(row);
      if(recent.length>3)recent.shift();
    }else recent=[];
  }
  return messages;
}

export function translationURL(text,target='en') {
  if(!text.trim()||text.length>5000)return null;
  const url=new URL('https://translate.google.com/');
  url.search=new URLSearchParams({sl:'km',tl:target,text,op:'translate'});
  return url.href;
}
