import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createReader, render, selected, translationURL} from './reader.mjs';
import '../js/reader.js';

const dictionary=readFileSync(new URL('../data/reader.txt',import.meta.url),'utf8');
const model=createReader(dictionary);
const app=globalThis.Khmersing;
assert.equal(app.size,model.size);
assert.throws(()=>createReader('abc|ក\nabc|ខ'),/abc/);

// Synthetic contrasts. Change a neighbor, hold the ambiguity constant.
const cases=[
  ['ngut tuk and rest','ងូតទឹក and rest'],['ngut tuk tuk','ngut tuk tuk'],
  ['dol morng ៧','ដល់ម៉ោង ៧'],['dol morng ២៥','ដល់ morng ២៥'],
  ['hob leas','ហូបលាស'],['ngut\nterk','ngut\nទឹក'],
  ['morng marn','ម៉ោងប៉ុន្មាន'],['heuy morng man','ហើយម៉ោងម៉ាន'],
  ['dol morng 7','ដល់ម៉ោង 7'],['job morng man','ចប់ម៉ោងម៉ាន'],
  ['ngut teuk','ងូតទឹក'],['ngut tuk','ងូតទឹក'],['ngut ទឹក','ងូតទឹក'],
  ['janh lbeng','ចាញ់ល្បែង'],['nh jak lbeng','ខ្ញុំចាក់ល្បែង'],
  ['nham leas','ញ៉ាំលាស'],['nheak sach','ញាក់សាច់'],
  ['good morng man','good morng man'],['the morng man','the morng man'],
  ['nham Leas','ញ៉ាំ Leas'],['ngut | terk','ngut | ទឹក'],
  ['nheak, sach','nheak, សាច់'],['ngut. terk','ngut. ទឹក'],
  ...['morng','ngut','leas','lbeng','nheak','I saw Leas','morng man'].map(s=>[s,s]),
  ['B kg louk','បងគេងលក់'],['O kg hv','អូនគេងហើយ'],
  ['b somtos dea tvr','បងសុំទោសដែលធ្វើ'],['muy kg hv','មួយ kg hv'],
  ['បី kg louk','បី kg louk'],['I know Bart Je','I know Bart Je'],
  ['a snp JIT compiler','a snp JIT compiler'],['Bart je! nh jam','បាទចែ! ខ្ញុំចាំ'],
  // Repeated spellings, apologies, and affectionate forms.
  ['b jng ban jg del','បងចង់បានចឹងដែរ'],['nh jg ban jg dae','ខ្ញុំចង់បានចឹងដែរ'],
  ['ke tver jg hx','គេធ្វើចឹងហើយ'],['b lg tver jg tt','បងលែងធ្វើចឹងទៀត'],
  ['b lerk lg nh','បងលើកលែងខ្ញុំ'],['lerk leng oy o','លើកលែងឱ្យអូន'],
  ['b dg kom hos','បងដឹងកំហុស'],['oun chb khg ke','អូនឈប់ខឹងគេ'],
  ['b somvor ke','បងសុំអង្វរគេ'],['b mdea khg','បងមិនដែលខឹង'],
  ['b snp jit','បងសំណព្វចិត្ត'],['snpjit nh','សំណព្វចិត្តខ្ញុំ'],
  ['snbjit b','សំណព្វចិត្តបង'],['b snp bsd','បងសំណព្វបេះដូង'],
  ['sl povvv','ស្រឡាញ់ពៅ'],['ahb ot dg','អាបងអត់ដឹង'],
  ['jeje chob khg','ចែចែឈប់ខឹង'],['b tv yrk bn','បងទៅយកបាន'],
  ['ke merl thea nh','គេមើលថែខ្ញុំ'],['nh rean dol jab','ខ្ញុំរៀនដល់ចប់'],
  ['nh chab kg','ខ្ញុំឆាប់គេង'],['nh kg louk','ខ្ញុំគេងលក់'],
  ['b jol kg','បងចូលគេង'],['nh kg hv','ខ្ញុំគេងហើយ'],
  ['chab ngerb','ឆាប់ងើប'],['ke louk pon marn','គេលក់ប៉ុន្មាន'],
  ['nv krom mek','នៅក្រោមមេឃ'],['nv ler dey','នៅលើដី'],
  ['l’geach','ល្ងាច'],['moang man','ម៉ោងម៉ាន'],['ber tus3 nh','បើទោះបីខ្ញុំ'],
  ['nh luv yu so much','ខ្ញុំ luv yu so much'],
  ...['SNP JIT','SNP BSD','I know Bart','from my POV','42 kg louk','100 kg hv','tus3'].map(s=>[s,s]),
  ['o kg luk','អូនគេងលក់'],['b kg hv','បងគេងហើយ'],
  ['ke leb tham','គេលេបថ្នាំ'],['ke jer jit b','គេជឿចិត្តបង'],
  ['nh chop khg','ខ្ញុំឈប់ខឹង'],['b chob lanh ke','បងឈប់ស្រឡាញ់គេ'],
  ['nh tver kom hos','ខ្ញុំធ្វើកំហុស'],['b snp bsd nh','បងសំណព្វបេះដូងខ្ញុំ'],
  ...['My TVR is red','hello Snya','I know Velea','I know Moang','DHG','DLE','SNPJIT',
    'CHB','MDEA','KBT','snp JIT','snp BSD','SNP jit','SNP bsd','I use snp jit compiler'].map(s=>[s,s]),
  // Local action and object, time and duration, or a protected English phrase.
  ['nh nv ptus','ខ្ញុំនៅផ្ទះ'],['b ptus ke','បងបន្ទោសគេ'],
  ['b sol luy','បងសល់លុយ'],['sol jren','សល់ច្រើន'],['pherk kve','ផឹកកាហ្វេ'],
  ['6 keo','6 កែវ'],['8:30 keo','8:30 keo'],['6 Prik','6 Prik'],
  ['nh pet tmenh','ខ្ញុំពេទ្យធ្មេញ'],['jg dok teeth','ចង់ដក teeth'],
  ['nh cher kg pet','ខ្ញុំឈឺគេងពេទ្យ'],['my pet dog','my pet dog'],
  ['b jg rok c','បងចង់រកស៊ី'],['nh chong mii sin','ខ្ញុំឆុងមីសិន'],
  ['dam terk','ដាំទឹក'],['ke lerng ring os','គេឡើងរីងអស់'],
  ['nguy dek nas','ងងុយដេកណាស់'],['nguy kg tv o','ងងុយគេងទៅអូន'],
  ['Dek luk','ដេកលក់'],['ke som kg hz','គេសុំគេងហើយ'],
  ['tv shower','ទៅ shower'],['I watch TV','I watch TV'],['TV SR','TV SR'],
  ['tv SR','ទៅសៀមរាប'],['mor SR','មកសៀមរាប'],['nh nv SR','ខ្ញុំនៅសៀមរាប'],
  ['my tv SR','my tv SR'],['tv sr','tv sr'],['tv SRé','tv SRé'],['tv BTBé','tv BTBé'],
  ['tv BTB','ទៅ BTB'],['from btb','from btb'],['my TV BTB','my TV BTB'],
  ['from BTB to បាត់ដំបង','from BTB to បាត់ដំបង'],
  ['b nv 3khae','បងនៅ 3 ខែ'],['nh nv 4jnam','ខ្ញុំនៅ 4 ឆ្នាំ'],
  ['b sos mg man 5jnam','បងសោះម៉ង man 5 ឆ្នាំ'],['b dol mg 8','បងដល់ម៉ោង 8'],
  ['tver tor dol 5','ធ្វើតដល់ 5'],['b yy man dg','បងនិយាយម៉ានដង'],['b dg','បងដឹង'],
  ['k’orb pek','ក្រអូបពេក'],['nh hit lerng nhean','ខ្ញុំហិតឡើងញៀន'],
  ['I hit it','I hit it'],['p’kut ball','ប្រកួត ball'],['som3 ke','សូម្បីគេ'],
  ['rk kleng akk','រកកន្លែងអាក្រក់'],['Akk OT','Akk OT'],['b jit chhkuot','បងជិតឆ្កួត'],
  ['tver jun ti 3','ធ្វើជនទី 3'],['tver jun ti ៣','ធ្វើជនទី ៣'],['jun o tv','ជូនអូនទៅ'],
  ['b pg merl jit knea','បងកំពុងមើលចិត្តគ្នា'],['nh thlob brb o','ខ្ញុំធ្លាប់ប្រាប់អូន'],
  ['bat, oun','បាទ, អូន'],['Jahh b','ចាសបង'],['today bc hr b','today រវល់ហ៎បង'],
  ['bc ey ke','រវល់អីគេ'],['Plan b jg married','Plan បងចង់ married'],
  ['sart ach tver','ស្អាតអាចធ្វើ'],['kbal ach tv','ក្បាលអាចទៅ'],
  ['Bert is my friend','Bert is my friend'],['Bert mort ach','បឺតមាត់អាច'],
  ['somleng b','សំឡេងបង'],['I know Somleng','I know Somleng'],
  ['I know Toch','I know Toch'],['hello Kapea','hello Kapea'],['hello Chir','hello Chir'],
  ['I know Krop','I know Krop'],['I know Mukh','I know Mukh'],['hello Rouch','hello Rouch'],
  ['I know Prey Psai','I know Prey Psai'],['tell Bror Mol','tell Bror Mol'],
  ['I know Het Pol','I know Het Pol'],['NGUY','NGUY'],['PDOM','PDOM'],
  ['b jg perk','បងចង់ផឹក'],['tos perk','តោះផឹក'],['perk coffee','ផឹក coffee'],
  ['perk ot b','ផឹកអត់បង'],['nh nov perk','ខ្ញុំនៅព្រឹក'],['perk jmuy nh','ផឹកជាមួយខ្ញុំ'],
  ['b tang pi mg','បងទាំងពីរម៉ង'],['nh tang pi mg 9:00','ខ្ញុំតាំងពីម៉ោង 9:00'],
  ['tang 2 nak','ទាំង 2 នាក់'],['tang 2.5','តាំង 2.5'],['tang 2%','តាំង 2%'],
  ['tang 2:30','តាំង 2:30'],['tang 2 pm','តាំង 2 pm'],['tang pi mun b','តាំងពីមុនបង'],
  ['tang bros tang srey','ទាំងប្រុសទាំងស្រី'],['pi nek ng','ពីរនាក់ហ្នឹង'],
  ['ke yy hor','គេនិយាយហ៎'],['b yy hrr','បងនិយាយហ៎'],['b yy hr','បងនិយាយហ៎'],
  ['marl o yy','មើលអូននិយាយ'],['mae puk','ម៉ែពុក'],['thork del','ថោកដែរ'],
  ['doch knea jg','ដូចគ្នាចឹង'],['knea ng','គ្នាហ្នឹង'],['ke k thoak','គេក៏ថោក'],
  ['tlai man dae','ថ្លៃម៉ានដែរ'],['yy kne','និយាយគ្នា'],['ke meet knr men','គេ meet គ្នាមែន'],
  ['ke mean ss aii','គេមានសង្សារហើយ'],['min ach tv','មិនអាចទៅ'],
  ['dom ach','ដុំអាចម៍'],['ah dom ach nas','អាដុំអាចម៍ណាស់'],['jkae c ach','ឆ្កែស៊ីអាចម៍'],
  ['kom deal kbal','កុំដៀលក្បាល'],['ke kduy','គេក្តួយ'],['kduy mae','ក្តួយម៉ែ'],
  ['smai ng','សម័យហ្នឹង'],['chab mk','ឆាប់មក'],['chab tv kg','ឆាប់ទៅគេង'],
  ['mk khmer brb nh','មកខ្មែរប្រាប់ខ្ញុំ'],['mor khmer brb o','មកខ្មែរប្រាប់អូន'],
  ['chab mor mor b','ឆាប់មកមកបង'],['o neek','អូននឹក'],['vai ke bak kbal','វ៉ៃគេបែកក្បាល'],
  ['mdg kal','ម្តងម្កាល'],['mdng mkal','ម្តងម្កាល'],['yuyu mdg','យូរៗម្តង'],
  ['srul bul','ស្រួលបួល'],['mean ney mx','មានន័យម៉េច'],['terk pnek hov','ទឹកភ្នែកទៅ'],
  ['straight na mor yor nh','straight ណាមកយកខ្ញុំ'],['time na?','time ណា?'],
  ['block joa tov','block ចោលទៅ'],['tub min jorb','ទប់មិនជាប់'],
  ['tic tuch','តិចតួច'],['chom merl','ចុមមើល'],['jab o end ka ngea','ចាំអូន end ការងារ'],
  ['pel na tne','ពេលណាទំនេរ'],['oy pkot te','ឱ្យប្រាកដទេ'],['tea 5mn yy','តែ 5mn និយាយ'],
  ['ss porng','សង្សារផង'],['mean ka ngea ey','មានការងារអី'],['tlai daem laeng','ថ្លៃដើមឡើង'],
  ['phei te','ភ័យទេ'],['nh phey','ខ្ញុំភ័យ'],['s’orb ke','ស្អប់គេ'],['s’ser b','សរសើរបង'],
  ['chgol ke','ឆ្ងល់គេ'],['kom pkan','កុំប្រកាន់'],['denh nh','ដេញខ្ញុំ'],['chhop yy','ឈប់និយាយ'],
  ['kroin ta','គ្រាន់តែ'],['thouck mes','ថោកម៉េះ'],['ah jkea','អាឆ្កែ'],['pozz zei','ប្រុសស្រី'],
  ['mi zeii','មីស្រី'],['ah ppler','អាភ្លើ'],['ah lngong','អាល្ងង់'],
  ['level of thoakness','level of ភាពថោកទាប'],['ke thorkness','គេភាពថោកទាប'],
  ...['a perk','the perk','I need a job','Job: designer','I know Smai','I know Phey',
    'It’s a big deal','an English deal','ERS','BRB','my screenshot','a red flag','red flag',
    'your kindness','business','sickness','THOAKNESS','KDM','CF','2 hr','HR','B?',
    'g@y','chao ni ma','tặng 2','5mn','@phey','https://example.org/thoakness'].map(s=>[s,s]),
  ['sl pov meas','ស្រឡាញ់ពៅមាស'],['sl povmeas','ស្រឡាញ់ពៅមាស'],
  ['pov  meas','ពៅមាស'],['na pov','ណាពៅ'],['povmeas bong','ពៅមាសបង'],
  ['tell me pov','tell me ពៅ'],['jong kroy ke','ចុងក្រោយគេ'],
  ['bom pot','បំផុត'],['ngub','ងាប់'],['songsai','សង្ស័យ'],
  ['som rok kilo','សម្រកគីឡូ'],['som  rok  kilo','សម្រកគីឡូ'],
  ['somrok kilo','សម្រកគីឡូ'],['som rok គីឡូ','សម្រកគីឡូ'],
  ['som rok luy','សុំរកលុយ'],['som rok / kilo','សុំរក / kilo'],
  ['som rok\nkilo','សុំរក\nkilo'],['jg hy yy','ចឹងហើយនិយាយ'],
  ['doslg ke tov','ដោះលែងគេទៅ'],['tuk nv ter ey','ទុកនៅធ្វើអី'],
  ['nv ter ey','នៅតែអី'],['sdeang kne jg','ស្រដៀងគ្នាចឹង'],
  ['ke k thov ban','គេក៏ត្រូវបាន'],['thov ka ey','ត្រូវការអី'],
  ['nh thov ka','ខ្ញុំត្រូវការ'],['o k leng mean ss','អូនក៏លែងមានសង្សារ'],
  ['ke ban bat bong dea','គេបានបាត់បង់ដែរ'],['bat bong','បាត់បង'],
  ['b khom mk 2y aii','បងខំមក 2y ហើយ'],['ng aii','ហ្នឹងឯង'],
  ['mnus dea o sl','មនុស្សដែលអូនស្រឡាញ់'],['avey dea o tver','អ្វីដែលអូនធ្វើ'],
  ['klun eg ng ke','ខ្លួនឯងនិងគេ'],['klang mg hah','ខ្លាំងម៉ងហា'],
  ...['tell Songsai','I know NGUB','I know Jong Kroy','thanks pov meas','Pov Meas','POV: hello','from my pov','I know Pov Meas','Povmeas','pov / meas','POV','pov',
    'a coffee pot','I need a kilo','good boi','say something POV','your little sister',
    'Can I help u','Um we know','K','K / K','new style'].map(s=>[s,s]),
  ['nv pp','នៅភ្នំពេញ'],['tv SHV','ទៅក្រុងព្រះសីហនុ'],['mok pi TTP','មកពីទួលទំពូង'],
  ['tov BKK','ទៅបឹងកេងកង'],['ទៅBKK២','ទៅបឹងកេងកងទី២'],
  ['nv BKK 1','នៅបឹងកេងកងទី១'],['BKK-3','បឹងកេងកងទី៣'],
  ['BKK1 and BKK2','បឹងកេងកងទី១ and បឹងកេងកងទី២'],
  ['TTP ១','ទួលទំពូងទី១'],['TTP2','ទួលទំពូងទី២'],
  ['ស្រឡាញ់ pp','ស្រឡាញ់ប្រពន្ធ'],['pp nh','ប្រពន្ធខ្ញុំ'],['mean pp nov','មានប្រពន្ធនៅ'],
  ['bong bc ot','បងរវល់អត់'],['bc','រវល់'],['bc nh ot tv','ពីព្រោះខ្ញុំអត់ទៅ'],
  ['b bc nas','បងរវល់ណាស់'],['jorl ke rorb mg','ចោលគេរាប់ម៉ោង'],
  ['tok ke jol','ទុកគេចោល'],['tuk him jol','ទុក him ចោល'],['jol mk','ចូលមក'],
  ['tver doj ke del','ធ្វើដូចគេដែរ'],['min ham teh','មិនហាមទេ'],
  ['bit sit ke','បិទសិទ្ធិគេ'],
  ['ke yay tha','គេនិយាយថា'],['bong song oy nh','បងសងឱ្យខ្ញុំ'],
  ['tamdan ke','តាមដានគេ'],['nh ahnit ke','ខ្ញុំអាណិតគេ'],
  ['ah jkut','អាឆ្កួត'],['khus hx','ខុសហើយ'],['khos 10 lean','ខុស 10 លាន'],
  ['b pong yy','បងកំពុងនិយាយ'],['ot ban lanh ke','អត់បានស្រឡាញ់គេ'],
  ['ke pjan nh','គេប្រចណ្ឌខ្ញុំ'],['heuy mong man','ហើយម៉ោងម៉ាន'],
  ['tea mix o ot dg','តែម៉េចអូនអត់ដឹង'],
  ['ot ban jg o','អត់បានចឹងអូន'],['der tur komsot','ដើរតួកម្សត់'],
  ['khos ng aii','ខុសហ្នឹងឯង'],['ke yey thov hy','គេនិយាយត្រូវហើយ'],
  ...['Aeon','aeon mall','Chip Mong','Chip-Mong Mall','Aeon or chip mong','at Chip Mong Mall',
    'thanks Khus','tell Ahnit','tea mix B for sale','I mean 2 lean days','PP','SHV','BKK','TTP',
    'BKK 2.5','TTP3','BKK 1$','BKK 2h','BKK airport','flight to BKK','I am in BKK1',
    'meet me in PP','300 BC','BC','bc of rain','I am in BC','your ahh','new song','a ham sandwich',
    'take ur time','I need a mature rls','the other men','I can shoot a bit','We are going out'].map(s=>[s,s]),
  ['bc today','រវល់ today'],['bc b','រវល់បង'],['sl pp','ស្រឡាញ់ប្រពន្ធ'],
  ['BKK1 to TTP2','បឹងកេងកងទី១ to ទួលទំពូងទី២'],
  ['BKK1 or BKK2','បឹងកេងកងទី១ or បឹងកេងកងទី២'],
  ['tv BKK 2 days','ទៅបឹងកេងកង 2 days'],
  ...['BKK1.5','BKK1,000','BKK1:30','BKK1$','BKK1%','BKK១.៥','BKK 2 days',
    'BKK 2 tickets','in BKK1 or BKK2','bc I love you','PP / SHV','in PP and SHV'].map(s=>[s,s]),
  ['bong jg oun tv sala','បងចង់អូនទៅសាលា'],
  ['oun jg bong tver ka','អូនចង់បងធ្វើការ'],
  ['bong jg oun soksabay','បងចង់អូនសុខសប្បាយ'],
  ['jg oun tver ka','ចឹងអូនធ្វើការ'],
  ['hob bay hz','ហូបបាយហើយ'],['jg hob ey','ចង់ហូបអី'],['thvey ka','ធ្វើការ'],
  ['doing oun?','doing អូន?'],['I am busy','I am busy'],['I use a hob','I use a hob'],
  ['HR','HR'],['1hr','1hr'],['bong HR','បង HR'],
  ['nh ko hk ke','ខ្ញុំកុហកគេ'],['ko hk','ko hk'],['nh ko / hk ke','ខ្ញុំ ko / hk គេ'],
  ['kat juy bong','គាត់ជួយបង'],['kat jit','កាត់ចិត្ត'],
  ['trov ka luy klg','ត្រូវការលុយខ្លាំង'],['som kat 2','សុំកាត់ 2'],
  ['b som kat 2$','បងសុំ kat 2$'],['kjey Kat $5','ខ្ចី Kat $5'],['5$ sn mk','5$ សិនមក'],
  ['eylov nis','ឥឡូវនេះ'],['samrab ke','សម្រាប់គេ'],['chran nas','ច្រើនណាស់'],
  ['kruosa nh','គ្រួសារខ្ញុំ'],['songkhem tha','សង្ឃឹមថា'],['ka ngia','ការងារ'],
  ['nh mean banh-ha','ខ្ញុំមានបញ្ហា'],
  ['banh ha','បញ្ហា'],['banh cheak','បញ្ជាក់'],
  ['chambab','ចំបាប់'],['cham bab','ចំបាប់'],['kamral prom','កម្រាលព្រំ'],
  ['team-tear','team-tear'],['banh. ha','banh. ហា'],['banh\nha','banh\nហា'],
  ['trv knea muy ke','ត្រូវគ្នាមួយគេ'],
  ['yy knea muy nek','និយាយគ្នាជាមួយអ្នក'],
  ['5 min prom video and 10 min jam','5 min prom video and 10 min jam'],
  ['nh brb ke','ខ្ញុំប្រាប់គេ'],
  ['I am on team tear','I am on team tear'],
  ['jam ov nh','ចាំឪខ្ញុំ'],
  // Conversation, counting, and English words that also occur in Khmer.
  ['b yy pi nek','បងនិយាយពីអ្នក'],
  ['yy pi nk eg','និយាយពីអ្នកឯង'],
  ['ខ្ញុំនិយាយ pi nek','ខ្ញុំនិយាយពីអ្នក'],
  ['chlus muy nk eg','ឈ្លោះជាមួយអ្នកឯង'],
  ['moy nek','មួយនាក់'],
  ['hort ng chlus','ហត់នឹងឈ្លោះ'],
  ['ot team tear','អត់ទាមទារ'],
  ['tv team tear','ទៅទាមទារ'],
  ['team tear oy nh','ទាមទារឱ្យខ្ញុំ'],
  ['tear luy','ទារលុយ'],
  ['b jg song luy','បងចង់សងលុយ'],
  ['kjey tha song','ខ្ចីថាសង'],
  ['song luy nas','song ឡូយណាស់'],
  ['song loy nas','song ឡូយណាស់'],
  ['b mean sit ey','បងមានសិទ្ធិអី'],
  ['mean sit tver','មានសិទ្ធិធ្វើ'],
  ['smak jit','ស្ម័គ្រចិត្ត'],
  ['jpeak kun','ជំពាក់គុណ'],
  ['jpek luy','ជំពាក់លុយ'],
  ['juy ov nh','ជួយឪខ្ញុំ'],
  ['min tdel dg','មិនដែលដឹង'],
  ['min prom','មិនព្រម'],
  ['min jam','មិនចាំ'],
  ['pi tbung','ពីដំបូង'],
  ['roll thngai','រាល់ថ្ងៃ'],
  ['kom brb nh','កុំប្រាប់ខ្ញុំ'],
  ['perl na','ពេលណា'],
  ['yey moa','និយាយមក'],
  ['khernh les','ឃើញលេស'],
  ['ter ka hx','ធ្វើការហើយ'],
  ['chob mg man','ចប់ម៉ោងម៉ាន'],
  ['mong man','ម៉ោងម៉ាន'],
  ['ot bn tv work','អត់បានទៅ work'],
  ['jom vinh','ជុំវិញ'],
  ['peak por','ពាក់ព័ន្ធ'],
  ['pkhoch chmus','បង្ខូចឈ្មោះ'],
  ['dgg menn','ដឹងមែន'],
  ['som pyul','សុំពន្យល់'],
  ['oy luy vhin','ឱ្យលុយវិញ'],
  ['banh oy','បាញ់ឱ្យ'],
  ['tver bab','ធ្វើបាប'],
  ['tpea','តាប៉ែ'],
  ['pleam','ភ្លាម'],
  ['kagea','ការងារ'],
  ['trov ka luy prer','ត្រូវការលុយប្រើ'],
  ['prek','ព្រឹក'],
  ['team\ntear','team\ntear'],
  ...['I like the song','Team tear it up','I saw the team tear it down','a team tear sheet',
    'TV team tear','I mean sit down','10 min jam','5 min prom video','a prom date','I ate Banh Mi',
    'I use Perl','BRB','a 30 mg dose','100 MG','My team will win','I can sit','First of all','Speak up please',
    'I need a new ring','Can you send it back?'].map(s=>[s,s]),
  ['12 dng','12 ដង'],['nh dng','ខ្ញុំដឹង'],
  ['luy klg','ឡូយខ្លាំង'],['mean luy nas','មានលុយណាស់'],
  ['men ten','មែនទែន'],['I know ten men','I know ten men'],
  ['we have ten teas','we have ten teas'],['mix ban nh','ម៉េចបានខ្ញុំ'],
  ['nov ter sl','នៅតែស្រឡាញ់'],['song neng','song ហ្នឹង'],
  ['kvol ng ke','ខ្វល់នឹងគេ'],['teas kbal','ទះក្បាល'],
  ['yey tha','និយាយថា'],['jit doch','ជិតដូច'],['doch nis jg','ដូចនេះចឹង'],
  ['koat jea kru','គាត់ជាគ្រូ'],['ot komnert','អត់កំណើត'],['lerng kak','ឡើងកាក'],
  // Short synthetic contrasts for code switching, particles, and counters.
  ['rk knea see dae nrr?', 'រកគ្នាឃើញដែរណ៎?'],
  ['យើងរកគ្នាsee ot','យើងរកគ្នាឃើញអត់'],
  ['rk knea see you','រកគ្នា see you'],
  ['merl see ot','មើលឃើញអត់'],
  ['nh jg see bay','ខ្ញុំចង់ស៊ីបាយ'],
  ['ot nrrr?','អត់ណ៎?'],
  ['ot nrr on Monday','អត់ nrr on Monday'],
  ['ot NRR | tea','អត់ NRR | tea'],
  ['ot. nrr','អត់. nrr'],
  ['អត់ nrr😢','អត់ណ៎😢'],
  ['mean nk lg','មានអ្នកលេង'],
  ['min dae tver','មិនដែលធ្វើ'],
  ['nh sl dae','ខ្ញុំស្រឡាញ់ដែរ'],
  ['mnus dea nv','មនុស្សដែលនៅ'],
  ['pel na del','ពេលណាដែរ'],
  ['der jenh','ដើរចេញ'],
  ['jg hx ban','ចឹងហើយបាន'],
  ['kom jg ey','កុំចឹងអី'],
  ['b ng nv','បងនឹងនៅ'],
  ['b ng min','បងនឹងមិន'],
  ['ke ng nh','គេនិងខ្ញុំ'],
  ['ngai ng','ថ្ងៃហ្នឹង'],
  ['tus laor orr','ទោះល្អឬ'],
  ['tos bei','ទោះបី'],
  ['ot tik jit','អត់ទឹកចិត្ត'],
  ['oy ter ban','ឱ្យតែបាន'],
  ['jit lop','ជិតឡប់'],
  ['leng jom','លែងចំ'],
  ['nv muy knea','នៅជាមួយគ្នា'],
  ['kg tv','គេងទៅ'],
  ['sous dey','សួស្តី'],
  ['sen tv','សិនទៅ'],
  ['knea sit tea','គ្នាសុទ្ធតែ'],
  ['kuy serj','អង្គុយសើច'],
  ['min torn','មិនទាន់'],
  ['bot pirus','បទពិរោះ'],
  ['b mean job ot','បងមាន job អត់'],
  ['job hx','ចប់ហើយ'],
  ...['I mean it','two men NRR','I want to see you','see you','100 kg','I have a bit of jam',
    'I need a ticket to Phnom Penh','Buy a ticket to Koh Rong','I feel torn','The key is in the bag',
    'I love my bros','I have a pot of tea','I like my job','TikTok','OT','nrr'].map(s=>[s,s]),
  ['b ach tver','បងអាចធ្វើ'],['doch ach jg','ដូចអាចម៍ចឹង'],
  ['ach tver','អាចធ្វើ'],['ban man nagii','បានម៉ានថ្ងៃ'],
  ['pi bak nas','ពិបាកណាស់'],['ah pler','អាភ្លើ'],['c bai','ស៊ីបាយ'],
  ['nh nv Phnom Penh','ខ្ញុំនៅភ្នំពេញ'],['del nh','ដែលខ្ញុំ'],
  ['torn mean','ទាន់មាន'],['b som job','បងសុំ job'],['knea ng ke','គ្នាហ្នឹងគេ'],
  ['nh tv na','ខ្ញុំទៅណា'],
  ['B nv jit o','បងនៅជិតអូន'],
  ['sby jit','សប្បាយចិត្ត'],
  ['jol jit b','ចូលចិត្តបង'],
  ['B kom tver jg','បងកុំធ្វើចឹង'],
  ['min jg ban','មិនចង់បាន'],
  ['ot team tea','អត់ទាមទារ'],
  ['ta yy','តាយាយ'],
  ['kom yy','កុំនិយាយ'],
  ['b ng tv','បងនឹងទៅ'],
  ['jit 3y hy','ជិត 3y ហើយ'],['jit 45 min','ជិត 45 min'],
  ['jit 30 នាទី','ជិត 30 នាទី'],['jol jit 3y','ចូលចិត្ត 3y'],
  ['pi nk','ពីរនាក់'],['pi nh','ពីខ្ញុំ'],['som tos','សុំទោស'],
  ['I use a JIT compiler','I use a JIT compiler'],
  ['pi nak','ពីរនាក់'],
  ['nh mean luy','ខ្ញុំមានលុយ'],
  ['បងot oy nh tv','បងអត់ឱ្យខ្ញុំទៅ'],
  ['ញ៉ាំ tea ot','ញ៉ាំតែអត់'],
  ['ចិត្ត។ nh dg','ចិត្ត។ ខ្ញុំដឹង'],
  ['Nh slanh coffee','ខ្ញុំស្រឡាញ់ coffee'],
  ['I love my team. nh sl b','I love my team. ខ្ញុំស្រឡាញ់បង'],
  ['nh laro nas','ខ្ញុំល្អណាស់'],
  ['jahhh','ចាស'],['ngaiii','ថ្ងៃ'],['slanhhhklg','ស្រឡាញ់ខ្លាំង'],
  ['laor2','ល្អៗ'],['klg²','ខ្លាំងៗ'],['derm3','ដើម្បី'],['la3','ល្បី'],
  ['som rab','សម្រាប់'],['song kherm','សង្ឃឹម'],
  ['me dae','me ដែរ'],['ke dae rok rg o ot','គេដែលរករឿងអូនអត់'],
  ['mix ban jg hr','ម៉េចបានចឹងហ៎'],['nh jg read del','ខ្ញុំចង់ read ដែរ'],
  ['sur jg','សួរចឹង'],['ngit jg','ងងឹតចឹង'],['jg tv','ចង់ទៅ'],
  ['berk phlerng','បើកភ្លើង'],['berk jet','បើកចិត្ត'],['niyey kapit','និយាយការពិត'],
  ['hot mes oun','ហត់ម៉េះអូន'],['ngit slob','ងងឹតស្លុប'],
  ['ngai nis pink jg','ថ្ងៃនេះ pink ចឹង'],['jg buy pink','ចង់ buy pink'],
  ['tang tae mean','តែងតែមាន'],['tang pi mun','តាំងពីមុន'],
  ['ot su norm','អត់សួរនាំ'],['neak pseng','អ្នកផ្សេង'],
  ['jam nh arn','ចាំខ្ញុំអាន'],['tung kech','ទង្គិច'],['tneak tnorng','ទំនាក់ទំនង'],
  ['nh nerk ke','ខ្ញុំនឹកគេ'],['o t’tul yk','អូនទទួលយក'],['o jg pherk coffee','អូនចង់ផឹក coffee'],
  ['mer see ke','មើលឃើញគេ'],['berk ភ្លើងទៀត','បើកភ្លើងទៀត'],
  ['mean pp hz','មានប្រពន្ធហើយ'],['pd pp','ប្តីប្រពន្ធ'],['ot ton ready','អត់ទាន់ ready'],
  ['teas k’pleang','ទះកំផ្លៀង'],['nov teas','នៅផ្ទះ'],['moy neak','មួយនាក់'],
  ['nv muy pd','នៅជាមួយប្តី'],['moots on fb','moots on fb'],['ot ton','អត់ទាន់'],
  ['tang mul','ទាំងមូល'],['ey kee','អីគេ'],['nh mx dg','ខ្ញុំម៉េចដឹង'],
  ['neak khu','អ្នកគ្រូ'],['kom jorl','កុំចោល'],['khnhom ng oy','ខ្ញុំនឹងឱ្យ'],
  ['sneaha','ស្នេហា'],['tom’da','ធម្មតា'],['pit men','ពិតមែន'],
  ['o mean ahrom','អូនមានអារម្មណ៍'],['b sur norm','បងសួរនាំ'],
  ['jrik laor','ចរិតល្អ'],['anh jg kit','អញចង់គិត'],
  ['Mean','Mean'],['hey hey','hey hey'],['hot coffee','hot coffee'],['a hot mess','a hot mess'],
  ['Use ARN for the request','Use ARN for the request'],['Tell Jarek about it','Tell Jarek about it'],
  ['KDOR','KDOR'],['I hope B can help','I hope B can help'],['a Rob Roy','a Rob Roy'],
  ['My name is Trung','My name is Trung'],['The jet is ready','The jet is ready'],
  ['One ton of ice','One ton of ice'],['I need space','I need space'],['Good morning O','Good morning O'],
  ['I remember Kong Rong','I remember Kong Rong'],['knog ka','ក្នុងការ'],
  ['b berk jet','បងបើកចិត្ត'],['nh sby jg','ខ្ញុំសប្បាយចឹង'],
  ['b dg tha','បងដឹងថា'],['Jg dg','ចង់ដឹង'],
  ...['','  \n','ខ្មែរ  ភាសា','I love jam and bread','My team likes tea',
    'I mean tea and TV.','I have a kit and a bat','What do you mean?',
    'I will see you in 5 min','My TV is on.','What does this mean in English?',
    'ABC@example.org','Café à côté','@kit https://example.org/tv?q=jam',
    '2027','😅💛','zzxqvv','2y7m26day'].map(s=>[s,s])
];

for(const [input,expected] of cases){
  const parts=model.read(input);
  assert.equal(parts.map(p=>p.raw).join(''),input);
  for(const p of parts){
    assert.equal(input.slice(p.start,p.end),p.raw);
    if(p.choices)assert.ok(p.choices.some(c=>c.text===p.raw),p.raw);
  }
  assert.equal(render(parts),expected,input);
  assert.equal(app.render(app.read(input)),expected,'Browser bundle: '+input);
}
for(const api of [model,app]){
  for(const sep of [' / ','\n','\n- ']){
    assert.equal(selected(api.read('snp'+sep+'jit')[0]).text,'snp');
    assert.equal(selected(api.read('lerk'+sep+'lg oy ke').find(p=>p.key==='lg')).text,'លេង');
  }
  const parts=api.read('nv PP / sl pp / PP / b bc');
  const codes=parts.filter(p=>p.key==='pp');
  assert.deepEqual(codes.map(p=>selected(p).text),['ភ្នំពេញ','ប្រពន្ធ','PP']);
  assert.match(selected(codes[1]).reason,/wifey/);
  assert.equal(selected(codes[2]).kind,'unknown');
  for(const p of codes){
    assert.ok(p.choices.some(c=>c.text==='ប្រពន្ធ'));
    assert.ok(p.choices.some(c=>c.text==='ភ្នំពេញ'));
  }
  const bc=parts.find(p=>p.key==='bc');
  assert.equal(selected(bc).kind,'review');
  assert.deepEqual(bc.choices.map(c=>c.text),['រវល់','busy','ពីព្រោះ','bc']);
  bc.selected=1;
  assert.equal(render(parts),'នៅភ្នំពេញ / ស្រឡាញ់ប្រពន្ធ / PP / បង busy');
  const label=api.read('BKK 2');
  assert.equal(label.length,1);
  label[0].selected=label[0].choices.findIndex(c=>c.text==='BKK 2');
  assert.equal(render(label),'BKK 2');
}
for(const api of [model,app]){
  const fullName=api.read('Pov Meas');
  for(const [i,text] of [[0,'ពៅ'],[2,'មាស']]){
    fullName[i].selected=fullName[i].choices.findIndex(c=>c.text===text);
    assert.ok(fullName[i].selected>0);
  }
  assert.equal(render(fullName),'ពៅមាស');
  const pet=api.read('povmeas / POV / pov').filter(t=>t.choices);
  assert.equal(selected(pet[0]).kind,'review');
  assert.equal(selected(pet[1]).kind,'english');
  assert.ok(pet[2].choices.some(c=>c.text==='ពៅ'));
  const weight=api.read('som  rok kilo');
  assert.equal(weight[0].raw,'som  rok');
  assert.equal(selected(weight[0]).kind,'review');
  weight[0].selected=weight[0].choices.findIndex(c=>c.text==='សុំរក');
  assert.equal(render(weight),'សុំរកគីឡូ');
  const loss=api.read('ke ban bat bong dea').find(t=>t.key==='bong');
  assert.equal(selected(loss).kind,'review');
  assert.ok(loss.choices.some(c=>c.text==='បង'));
  for(const s of ['gym','unblock','style','smart boi','question','your little sister',
    'treated','brain','something','doesn’t','Um we','help u']){
    for(const word of api.read(s).filter(t=>t.choices))assert.equal(selected(word).kind,'english',s);
  }
}
for(const api of [model,app]){
  const options=(s,key)=>api.read(s).find(w=>w.key===key).choices;
  for(const s of ['Ers','Erss','Ers nh']){
    const first=api.read(s)[0];
    assert.equal(selected(first).text,first.raw);
    assert.equal(selected(first).kind,'review');
    assert.ok(first.choices.some(c=>c.text==='អឺស'));
  }
  for(const s of ['perk','perk ey','nh nov perk','your perk']){
    const list=options(s,'perk');
    for(const text of ['ផឹក','ព្រឹក','perk'])assert.ok(list.some(c=>c.text===text));
  }
  assert.equal(options('a perk','perk')[0].kind,'english');
  for(const s of ['ThoAKness','THOAKNESS','Thorkness']){
    assert.ok(options(s,s.toLowerCase()).some(c=>c.text==='ភាពថោកទាប'));
  }
  for(const [s,k,text] of [['ot rp','rp','reply'],['nak cf','cf','confession'],
    ['5mn yy','5mn','5 នាទី'],['b jui','jui','ជួយ'],['B?','b','បង'],
    ['ke yy hor','hor','ហា'],['ah t’nerb ery',"t'nerb",'ទំនើប'],
    ['jreok thork','jreok','ជ្រូក'],['jab o end','jab','ចាប់']]){
    const choices=options(s,k);
    assert.equal(choices[0].kind,'review',s);
    assert.ok(choices.some(c=>c.text===text),s);
  }
  for(const s of ['screenshot','a red flag','short bio','body weight','reply','bestie','bruh',
    'a straight looking guy','water festival','manly','questions','refund','languages','Bby']){
    for(const w of api.read(s).filter(w=>w.choices&&w.key!=='body'))assert.equal(selected(w).kind,'english',s);
  }
  for(const sep of [' / ','\n']){
    assert.notEqual(selected(api.read('ke yy'+sep+'hor').at(-1)).text,'ហ៎');
    assert.notEqual(selected(api.read('tos'+sep+'perk').at(-1)).text,'ផឹក');
  }
}
for(const api of [model,app]){
  for(const s of ['BTB','from btb','mor BTB ទៅ បាត់ដំបង','to BTB not បឹងត្របែក']){
    const code=api.read(s).find(w=>w.key==='btb');
    assert.equal(selected(code).kind,'review');
    assert.deepEqual(code.choices.map(c=>c.text),[code.raw,'បាត់ដំបង','បឹងត្របែក']);
    code.selected=2;
    assert.equal(selected(code).text,'បឹងត្របែក');
  }
  for(const [s,key,alt] of [['sneha kdet ey','kdet','ក្តិត'],['b srol te','srol','ស្រឡាញ់'],
    ['b srol te','srol','ស្រួល'],['Ers nus','ers','អឺស'],['Erssss jorn','erssss','អឺស']]){
    const w=api.read(s).find(t=>t.key===key);
    assert.equal(selected(w).text,w.raw);
    assert.equal(selected(w).kind,'review');
    assert.ok(w.choices.some(c=>c.text===alt));
  }
  for(const sep of [' / ','\n','\n- ']){
    assert.equal(selected(api.read('tv'+sep+'SR').at(-1)).text,'SR');
    assert.equal(selected(api.read('hit'+sep+'lerng nhean')[0]).text,'hit');
  }
}
const multiline=cases.map(([s])=>s).join('\n');
assert.equal(render(model.read(multiline)),cases.map(([,s])=>s).join('\n'));
const both=model.read('jol jit. nv jit');
const jits=both.filter(t=>t.key==='jit');
assert.deepEqual(jits.map(t=>selected(t).text),['ចិត្ត','ជិត']);
assert.equal(render(both,true),'ចូល ចិត្ត. នៅ ជិត');
jits[0].selected=jits[0].choices.findIndex(c=>c.text==='jit');
assert.equal(render(both),'ចូល jit. នៅជិត');
assert.equal(render(model.read('jol jit. nv jit')),'ចូលចិត្ត. នៅជិត');

for(const api of [model, app]){
  const reading=api.read('rok knea see dae nrr');
  const visible=reading.filter(t=>t.choices);
  const see=visible.find(t=>t.raw==='see'),last=visible.at(-1);
  assert.equal(selected(see).kind,'review');
  assert.equal(selected(last).kind,'review');
  assert.deepEqual(see.choices.map(c=>c.text),['ឃើញ','ស៊ី','see']);
  assert.deepEqual(last.choices.map(c=>c.text),['ណ៎','ណា៎','nrr']);
  see.selected=2;
  assert.equal(render(reading),'រកគ្នា see ដែរណ៎');
  assert.equal(selected(api.read('c')[0]).text,'c');
  assert.ok(api.read('del')[0].choices.some(c=>c.text==='ដដែល'));
}
for(const api of [model,app]){
  const time=api.read('mg man');
  assert.equal(selected(time[0]).kind,'review');
  assert.ok(time[0].choices.some(c=>c.text==='ម៉ង'));
  const count=api.read('yy pi nek');
  assert.ok(count.at(-1).choices.some(c=>c.text==='នាក់'));
  assert.ok(count.find(p=>p.key==='pi').choices.some(c=>c.text==='ពីរ'));
  const ambiguous=api.read('song sit');
  assert.equal(render(ambiguous),'song sit');
  assert.ok(ambiguous.at(-1).choices.some(c=>c.text==='សឹក'));
}
const mixed='អូន & បង?\n50% + #1';
for(const makeLink of [translationURL,app.translationURL]){
  assert.equal(makeLink(' '),null);
  assert.equal(makeLink('a'.repeat(5001)),null);
  assert.equal(new URL(makeLink(mixed)).searchParams.get('tl'),'en');
  const link=new URL(makeLink(mixed,'fr'));
  assert.equal(link.origin,'https://translate.google.com');
  assert.deepEqual(Object.fromEntries(link.searchParams),{sl:'km',tl:'fr',text:mixed,op:'translate'});
}
export default 'Passed '+cases.length+' synthetic readings in source and bundle, line isolation, overrides, and translation links.';
