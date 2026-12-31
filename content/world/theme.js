/* 世界史の設定: 題名、切り口、場所、時代の色など。
   カードの番号は、data.js の i(原稿に書いた番号)と同じ */
const TITLE={name:'世界史',yomi:'せかいし',icon:'globe',flowIcon:'ship2',doneIcon:'sun',
 done:['700万年、','完走。'],splash:'ほとんど、歩いてた。',ticks:[-500,1,500,1000,1500,2000],find:'マリー、ゼロ、モアイ…',
 first:{q:'世界史って、どれくらい長い?',a:'人の祖先が二本足で歩いてから、いままでを1日にすると、ホモ・サピエンスがあらわれるのは、夜の11時ごろ。文字ができてからは、最後の1分と少ししかない。'}};
const KEY='sekaishi-swipe-1'; // 記録の置き場。変えると、これまでの記録が消える
const VB={};

/* 切り口: [名前, 地の色, 字の色, 問い] */
const LENS={
 all:['全部','#ffffff','#14121a'],
 pol:['国','#d3261d','#ffffff','だれが決めた?'],
 road:['道','#1457e0','#ffffff','どうつながった?'],
 money:['お金','#ffcb1f','#14121a','だれが、もうけた?'],
 food:['食べもの','#0b7a43','#ffffff','何を食べた?'],
 sci:['発明','#0b6472','#ffffff','だれが気づいた?'],
 cul:['文化','#b81d86','#ffffff','何をつくった?'],
 rel:['宗教','#cdbbff','#14121a','何を信じた?'],
 dis:['災い','#2b2733','#ffffff','何に苦しんだ?'],
 ppl:['人','#ff7a1a','#14121a','どんな人?'],
 leg:['謎','#3f1fa3','#ffffff','うそ? ほんと?'],
 old:['今昔','#6b4a2b','#ffffff','習ったのとちがう?'],
};
/* 場所でえらぶ: [名前, 地の色, 字の色, 説明, 絵]。カードの at の印と同じ */
const PLACE={
 ea:['東アジア','#a31a2b','#ffffff','中国、朝鮮、日本','silkworm'],
 sa:['南・東南アジア','#e0a800','#14121a','インドから、島の国まで','elephant'],
 wa:['西・中央アジア','#00747d','#ffffff','砂漠と、草原の道','camel'],
 af:['アフリカ','#0b7a43','#ffffff','人類の、ふるさと','africa'],
 eu:['ヨーロッパ','#1b2a6b','#ffffff','ギリシアから、EUまで','knight'],
 am:['アメリカ・太平洋','#c2410c','#ffffff','インカ、モアイ、合衆国','pyramid2'],
};
const HASH={menu:'menu',pick:'pick',zukan:'zukan',flow:'flow',all:'all',yet:'unseen',pol:'states',road:'routes',money:'money',food:'food',sci:'inventions',cul:'culture',rel:'religion',dis:'disaster',ppl:'people',leg:'mystery',old:'then-and-now',
 ea:'east-asia',sa:'south-asia',wa:'west-asia',af:'africa',eu:'europe',am:'americas',gacha:'gacha',quiz:'quiz'};
/* 絵の色は、明るい地のときだけ組み替える */
const ICONC={rel:'--m1:#fff;--m2:#7a2bd0;',money:'--m1:#fff;--m2:#e5352b;',ppl:'--m1:#fff;--m2:#ffe14d;',dis:'--m2:#ff7a1a;--m3:#000;',sa:'--m1:#fff;--m2:#d3261d;'};
const ERAC={hajimari:['#f26a1b','#14121a','mammoth'],bunmei:['#ffcb1f','#14121a','pyramid','--m2:#e5352b;'],kangaeru:['#0b7a43','#fff','sage'],teikoku:['#d3261d','#fff','colosseum'],
 kudakeru:['#3f3c47','#fff','helmet'],choan:['#00747d','#fff','camel'],shonin:['#c01f6c','#fff','knight'],mongol:['#1457e0','#fff','horseman'],
 umi:['#1b2a6b','#fff','caravel'],tsunagaru:['#e0a800','#14121a','globe','--m2:#d3261d;'],ousama:['#6d1f9c','#fff','crown'],kakumei:['#ff6a4d','#14121a','steam'],
 tetsu:['#a31a2b','#fff','train'],taisen:['#26222e','#fff','plane','--m1:#ff4b2b;'],reisen:['#ff93b8','#14121a','rocket','--m2:#d3261d;'],ima:['#19bcd6','#14121a','smartphone']};
const RULE={hito:'国のない時代',kawa:'町と、国のはじまり',teikoku:'皇帝の帝国',michi:'商人と、道の時代',umi:'王と、海の時代',kokka:'国民と、植民地の時代',minna:'国ぐにが集まる時代'};

// 1字の国の名が、ほかの語の中の字と取りちがえられないように
const NOTWORD=['孔明','清教徒','清らか','漢字','漢方薬','武漢','元寇','元日','元気','元素','地元','元年','元の人','元外交','字の元','発明','説明','不明','文明','証明','明日','明暦','明治','明るい','明かり','夜明','天明','明らか','日清','大秦','北魏','マリー','マリンチェ','マリア','ソマリア','国民議会'];
// 切り口えらびの絵
const LICO={pol:'crown',road:'ship2',money:'coin',food:'corn',sci:'bulb',cul:'brush',rel:'candle',dis:'volcano',ppl:'crownq',leg:'q',old:'book',all:'scroll'};
// 「どこかから始める」の出発点
const START=[2,19,31,37,51,61,89,100,113,118,127,139,146,160,171,181,195,206,226,233,265,268];
