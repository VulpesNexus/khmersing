// Swear words, places, names, and the spellings learned from real messages. The lines were written for this test.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import {createReader,render,reviewMessages} from './reader.mjs';
import {joinDictionaries} from './dictionaries.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const context=createContext({});
for(const name of ['order','wiktionary','google','chuon-nath','spellings','english'])runInContext(read('data/lookup/'+name+'.js'),context);
const source=read('data/reader.txt'),full=createReader(source,joinDictionaries(context.KhmersingParts)),lite=createReader(source);
const look=(text,api=full)=>{
  const parts=api.read(text),dots=new Set(reviewMessages(parts).flatMap(r=>[...r.flags.keys()]));
  return {text:render(parts),parts,dotted:raw=>dots.has(parts.find(p=>p.raw===raw)),first:raw=>parts.find(p=>p.raw===raw).choices[0]};
};
const reads=(cases,apis=[full,lite])=>{for(const api of apis)for(const [text,expected] of cases)assert.ok(look(text,api).text.includes(expected),text+': '+look(text,api).text)};
// Swear words are read like any other word.
reads([['kon mi jmr','កូនមីចុយម្រាយ'],['kdmv ot ban lg','ក្តួយម៉ែវាអត់បាន'],['mea hg','ម៉ែហែង'],['kon mi sp','សំផឹង'],['ah jm','ចុយម៉ាយ'],['doch ach','ដូចអាចម៍'],
  ['doj ach nas','ដូចអាចម៍'],['kom mii jkj nis','កូនមីចោកាចុយ']]);
// The same letters in another place mean something else.
reads([['nh jm merl b','ចាំមើល'],['som juii nh','សុំជួយខ្ញុំ'],['b ach merl ban','អាចមើល']]);
// Said in two ways. The choices stand in this order, after the reading of the sentence.
for(const [text,list] of [['ah jm hg jg ngorb men?','ចុយម៉ាយ ចុយម្រាយ ចាំ'],['nh jm merl b','ចាំ ចុយម៉ាយ ចុយម្រាយ']])for(const api of [full,lite])
  assert.equal(look(text,api).parts.find(p=>p.raw==='jm').choices.map(c=>c.text).filter(t=>t!=='jm').slice(0,3).join(' '),list,text);
// Long messages. Made up, with the words that such messages had and the page did not know.
reads([['b bboul nh tv lg','បងបបួលខ្ញុំទៅលេង'],['nh ot skorl kort','ខ្ញុំអត់ស្គាល់គាត់'],['kort jinh hz','គាត់ចេញហើយ'],['nh mao vinh hz','ខ្ញុំមកវិញហើយ'],['mao pi na','មកពីណា'],
  ['kort peak av thmey','គាត់ពាក់អាវថ្មី'],['ous tv ler','អូសទៅលើ'],['nh jab pderm rean','ខ្ញុំចាប់ផ្តើមរៀន'],['pel tbong nh ot dg','ពេលដំបូងខ្ញុំអត់ដឹង'],['tv teas vinh','ទៅផ្ទះវិញ'],
  ['nh kor prom tam','ខ្ញុំក៏ព្រមតាម'],['nv kng ptas','នៅក្នុង'],['ptes yg sart','ប្រទេសយើងស្អាត'],['anit nh tic','អាណិតខ្ញុំតិច'],['ot mean ney ta ot laor te','អត់មានន័យ'],['chub lg hz','ឈប់លេងហើយ'],
  ['veak kroy nh mer','វគ្គក្រោយខ្ញុំមើល'],['nh kjil nas','ខ្ញុំខ្ជិលណាស់'],['nek nis set tea bro','សុទ្ធតែ'],['ot dg cheat ey','ដឹងជាតិអី'],['nh jng tv tea mean rg','តែមានរឿង'],['ot tub ot jub','ទប់អត់ជាប់'],['tbong khmum','ត្បូងឃ្មុំ'],['nh mer rub b','មើលរូបបង']]);
// The same letters in English.
for(const text of ['Did you read about Mao in school?','I bought an av cable','He has a chub face','I know Chern well','ous people','nh nham ham','nh jol prom night','rub it in','a beam of light','ham and cheese','prom night was fun','set the tea down','they cheat a lot','the tub is full'])
  assert.ok(!/[ហបឈអជ](?:ាម|ៀម|ប់|ាវ|្រើន)|ព្រម|រូប|មក/.test(look(text).text)&&(/^nh /.test(text)||look(text).text===text),text+': '+look(text).text);
// Neither a season of a game, nor “walk”.
reads([['nh mean ss tmey','សង្សារថ្មី'],['nh der min dg','ខ្ញុំដែរមិនដឹង']]);
// English stays English, in a sentence or a phrase, whatever else its words could be.
for(const text of ['KDMV Digital','sp price','I think Joy may win the game','He said Joy may leave','joy may fade','I love Phnom Penh and Kampot','Visit Siem Reap','Siem Reap Airport','kep going','Dara from Kampot'])
  assert.equal(look(text).text,text);
// A spelling that is settled elsewhere, and its other word.
reads([['tv ponman nak','នាក់'],['bei nak','នាក់'],['neak dae nh sl','ដែលខ្ញុំ'],['nh lg kit dol ke','លែងគិត'],['tngai kort','កើត'],['tv der leng','ទៅដើរលេង'],['rean chob hz','ចប់'],['tv klg na','កន្លែងណា'],['nh nek b nas','នឹក'],['nham kdm','ក្តាម'],
  ['app ach rk luy','អាចរកលុយ'],['doch ach tv ban','ដូចអាចទៅ'],['mean ss 2 neak','សង្សារ'],['mk bot nis','បទ'],['nh jes der','ដែរ'],['b jui nh ban ot','ជួយ'],['nh ot jm te','ចាំ'],['nham bay hv b','ហើយបង']]);
reads([['nh tv pteas vin','ផ្ទះវិញ']],[full]);
for(const [text,name] of [['Vin mk hz','Vin'],['bong Lanh tver ey','Lanh'],['nh jg jmuy Dal','Dal']])assert.ok(look(text).text.includes(name),text);
// What blind readings corrected, and the other word in its place.
reads([['ke deal anh','ដៀល'],['team vai doch bot','bot'],['som bot nis b','បទ'],['b NK lg klang','NK'],['b nea laor nas','nea'],['anh jer hx','ជឿ'],['nh jg der leng','ដើរ'],
  ['ss nis klang nas','ss'],['nh nik ss nh','សង្សារ'],['ke pong reab','កំពុង'],['kan merl yu hx','ខាន'],['laor nah','ណាស់'],['jg jong tv','ចឹង'],['ot jg tv','ចង់'],['b NK pong toch','ពង']]);
for(const [text,raw] of [['nh jol lg','jol'],['doch ach nas','ach'],['mix ban ke tver','mix'],['lg jern nas','jern'],['nh min tv','min'],['som tv pg','som']])assert.ok(!look(text).dotted(raw),text+' has no dots');
for(const [text,raw] of [['ot jas lg','jas'],['yk kak tinh','kak'],['b der leng','der']])assert.ok(look(text).dotted(raw),text+' has dots');
// A swear word after a comma without a space.
for(const text of ['ot ban lg,kdmv','lg ot ban,jmr','ah kdm,tver ey nh'])assert.ok(look(text).text,text);
// Places, in any case, and their initials after a word that leads to a place.
reads([['nh nov Siem Reap','នៅសៀមរាប'],['tv siem reap','ទៅសៀមរាប'],['tv Kampot jmuy b','ទៅកំពតជាមួយបង'],['nh mk pi Battambang','មកពីបាត់ដំបង'],['nov Kampong Cham','នៅកំពង់ចាម'],
  ['nh nv sr','នៅសៀមរាប'],['tv PP','ទៅភ្នំពេញ'],['nv btb','នៅបាត់ដំបង'],['nv BMC','នៅបន្ទាយមានជ័យ'],['tv kps','ទៅកំពង់សោម'],['krong sr','ក្រុងសៀមរាប'],['khet Sihanoukville','ខេត្តព្រះសីហនុ'],['tv Siem  Reap','ទៅសៀមរាប']]);
for(const text of ['sr bong','btb','kpc','kps'])assert.ok(look(text).text.startsWith(text.split(' ')[0]),text);
for(const text of ['We went to Siem Reap last year','I live in Kampot with my friends','close to Sihanoukville, just a small place'])assert.equal(look(text).text,text);
// Names stay as typed, without dots, and are called names.
for(const [text,name] of [['pay ABA nh','ABA'],['PassApp mk hz','PassApp'],['kom E-Gets mk','E-Gets'],['nh tv Malaysia','Malaysia'],['tik tok laor nas','tok']]){
  const {text:out,first,dotted}=look(text);
  assert.ok(out.includes(name),text);
  assert.equal(first(name).name,true,text);
  assert.equal(dotted(name),false,text);
}
// Learned among Khmer words only.
reads([['lg ot kart','លេងអត់កើត'],['nh jg leg','លេង'],['dak kne','គ្នា'],['ot sv laor','សូវល្អ'],['dek luk hz','ដេកលក់ហើយ'],['bak lg nas','ពិបាកលេង'],['laor bos ke','ល្អបង្អស់គេ'],
  ['pas tea bot','bot'],['sit ta puk ah','សុទ្ធតែ'],['mean nk merl','មានអ្នកមើល'],['2 nk','2 នាក់'],['nh kg hx','គេងហើយ'],['10 kg','10 kg'],['jit dl ngai hx','ជិតដល់ថ្ងៃហើយ'],['muy kg hv','មួយ kg'],['khoch hz jg','ចឹង'],['nh ot jg','អត់ចង់']]);
for(const text of ['my leg hurts','chop it up','do not sit there','a small jar of jam'])assert.equal(look(text).text,text);
console.log('Learned: swear words, places, names, and spellings');
