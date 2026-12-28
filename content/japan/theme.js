/* 日本史の設定: 題名、切り口、時代の色、位、クイズの対象など。
   カードの番号は、data.js の i(tools/build.py が並び順に付ける番号)と同じ */
const TITLE={name:'日本史',yomi:'にほんし',icon:'helmet',flowIcon:'bigwave',doneIcon:'sun',
 done:['1万6500年、','完走。'],splash:'ほとんど、縄文。',find:'道灌、こうとく、ゾウ…',
 first:{q:'日本史の8割は、縄文?',a:'縄文から令和までを1日にすると、縄文が終わるのは夜の8時前。『古事記』ができてからは、最後の2時間だけ。'}};
const KEY='nihonshi-swipe-1'; // 記録の置き場。変えると、これまでの記録が消える
const VB={kuya:'0 0 180 100'}; /* 横長の絵 */

/* 切り口: [名前, 地の色, 字の色, 問い] */
const LENS={
 all:['全部','#ffffff','#14121a'],
 pol:['政治','#d3261d','#ffffff','だれが決めた?'],
 land:['土地','#0b7a43','#ffffff','だれのもの?'],
 tax:['税','#ffcb1f','#14121a','何を納めた?'],
 world:['外国','#1457e0','#ffffff','どうつながった?'],
 cul:['文化','#b81d86','#ffffff','何をつくった?'],
 dis:['災い','#2b2733','#ffffff','何に苦しんだ?'],
 ppl:['人','#ff7a1a','#14121a','どんな人?'],
 leg:['謎','#3f1fa3','#ffffff','うそ? ほんと?'],
 old:['今昔','#0b6472','#ffffff','習ったのとちがう?'],
};
const HASH={menu:'menu',pick:'pick',zukan:'zukan',flow:'flow',all:'all',pol:'politics',land:'land',tax:'tax',world:'world',cul:'culture',dis:'disaster',ppl:'people',leg:'mystery',old:'then-and-now',gacha:'gacha',quiz:'quiz'};
/* 絵の色は、明るい地のときだけ組み替える */
const ICONC={tax:'--m1:#fff;--m2:#e5352b;',ppl:'--m1:#fff;--m2:#ffe14d;',dis:'--m2:#ff7a1a;--m3:#000;'};
const ERAC={jomon:['#f26a1b','#14121a','pot'],yayoi:['#ffcb1f','#14121a','rice','--m2:#e5352b;'],kofun:['#0b7a43','#fff','kofun'],asuka:['#6d1f9c','#fff','pagoda'],
 nara:['#d3261d','#fff','lotus'],heian:['#c01f6c','#fff','cart'],kamakura:['#1b2a6b','#fff','helmet'],muromachi:['#00747d','#fff','hall'],
 sengoku:['#26222e','#fff','fire','--m1:#ff4b2b;'],azuchi:['#e0a800','#14121a','castle','--m2:#d3261d;'],edo:['#1457e0','#fff','bigwave'],meiji:['#a31a2b','#fff','train'],
 taisho:['#ff93b8','#14121a','radio','--m2:#d3261d;'],showa1:['#3f3c47','#fff','candle'],showa2:['#ff6a4d','#14121a','bullet'],heisei:['#19bcd6','#14121a','phone']};
const RULE={mura:'ムラとクニ',court:'天皇と貴族',samurai:'武士',state:'近代の政府',people:'国民が主役'};

// 位: [見つけた枚数, 名前, 説明]
const RANKS=[[0,'足軽','歩いて戦う兵'],[5,'御家人','将軍の家来'],[20,'地頭','村をまかされた武士'],[50,'守護','一つの国をまかされた武士'],[100,'管領','将軍をすぐそばで助ける人'],[180,'将軍','武士のトップ'],[Infinity,'天下人','国じゅうをまとめた人']];
const NOTWORD=['外国人','中国人','蝦夷地']; // 「国人」と取りちがえない
// 切り口えらびの絵
const LICO={pol:'seal',land:'rice',tax:'bale',world:'ship',cul:'brush',dis:'fire',ppl:'face',leg:'oni',old:'book',all:'scroll'};
const KNOWN=[36,49,69,105,114,115,117,127,134,143,157,170,197,220,230,234,236,311]; // 絵や名前から見当をつけやすい出来事
const NOTDATE=[112,227,304]; // 「どっちが先?」に向かないもの
// 「どこかから始める」の出発点
const START=[66,263,251,254,24,39,69,95,106,124,160,169,182,218];
