/* それで？: 1枚1ネタのカードを縦にめくる、共通の仕組み。
   題材ごとの中身は content/<題材>/ にあり、ビルドのときに @theme と @figures の所へ入る */
{
const $=s=>document.querySelector(s), feed=$('#feed');
const calm=matchMedia('(prefers-reduced-motion:reduce)');
const svg=k=>`<svg viewBox="${VB[k]||'0 0 100 100'}" aria-hidden="true">${ICON[k]}</svg>`;
const arrow='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v15M5 13l7 7 7-7"/></svg>';

/*@theme*/

/* ---- データの下ごしらえ ---- */
const EV=[],BY={};
ERAS.forEach((e,n)=>{e.n=n;e.ev.forEach(v=>{v.e=e;v.l=Object.keys(v.x);EV.push(v);BY[v.i]=v})});
const TOTAL=EV.length;
Object.assign(LENS,PLACE); // 場所も、切り口の1つとしてめくれる
LENS.yet=['まだ','#14121a','#ffffff']; // まだ見てないカードだけをめくる
const RAR=['','定番','通好み','激レア'];

/* ---- 記録(この端末だけ) ---- */
let S={seen:{},best:0,at:{}};
try{S=Object.assign(S,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch{}
const MODE='sorede-kid'; // 小学生モードかどうかは、題材どうしでそろえる
try{const k=localStorage.getItem(MODE);if(k!=null)S.kid=k==='1'}catch{}
delete S.v; // 諸説の説を選べたころの記録。いまは使わない
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}};
const seenIn=a=>a.filter(v=>S.seen[v.i]).length,count=()=>seenIn(EV);
/* まだ見てない割合。1枚でも残っていれば0%にせず、1枚でも見ていれば100%にしない */
const yet=(n,all)=>n>=all?0:n?Math.min(99,Math.max(1,Math.round((all-n)/all*100))):100;
let YET=null; // 「まだ」でめくっている間のカード。見たそばから消えないように、始めたときに決める

let tt;const toast=t=>{const b=$('#toast');b.textContent=t;b.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>b.classList.remove('on'),1700)};
const buzz=p=>{try{navigator.vibrate&&!calm.matches&&navigator.vibrate(p)}catch{}};
function confetti(host,n=22){if(calm.matches)return;const c=['#ffd21e','#ff4b2b','#19bcd6','#ff93b8','#fff'];for(let i=0;i<n;i++){const b=document.createElement('i');b.className='cf';const a=Math.random()*6.28,d=110+Math.random()*170;b.style.cssText=`background:${c[i%5]};--x:${Math.cos(a)*d}px;--z:${Math.sin(a)*d}px;--r:${Math.random()*720-360}deg;border-radius:${i%3?2:9}px`;host.append(b);setTimeout(()=>b.remove(),950)}}

/* ---- カード ---- */
/* ことば: 本文に出てきた語を押すと、説明と、つながるカードが出る */
const WORD={};TERMS.forEach((t,j)=>t[0].forEach(w=>WORD[w]=j));
const TRE=new RegExp([...NOTWORD,...Object.keys(WORD)].sort((a,b)=>b.length-a.length).map(w=>w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'g');
const kw=(j,w)=>{const t=TERMS[j];return `<span class="kw" role="button" tabindex="0" data-t="${j}">${w}</span>`};
function mark(s,id,max=6){ // 1つの文では、同じ語は初めの1回だけ
 const f=[],seen=new Set();for(const m of s.matchAll(TRE)){const j=WORD[m[0]];if(j==null)continue;const t=TERMS[j];if(seen.has(j)||(BY[id]&&t[0].some(w=>BY[id].t.includes(w))))continue;seen.add(j);f.push([m.index,m[0],j])}
 const use=f.length>max?new Set([...f].sort((a,b)=>(TERMS[b[2]][4]||0)-(TERMS[a[2]][4]||0)).slice(0,max)):new Set(f);
 let o='',p=0;for(const x of f)if(use.has(x)){o+=s.slice(p,x[0])+kw(x[2],x[1]);p=x[0]+x[1].length}return o+s.slice(p)}
const title=v=>v.t+(v.ys?`<small>${v.yo}</small>`:'');
const headline=(h,t='h2')=>`<${t}${h.length>3||h.some(x=>x.length>8)?' class="l"':''}>${h.map(x=>`<span>${x}</span>`).join('')}</${t}>`;
const look=l=>`--bg:${LENS[l][1]};--fg:${LENS[l][2]};${ICONC[l]||''}`;
const has=(v,m)=>m==='all'||(PLACE[m]?!!v.at?.[0].includes(m):m==='yet'?!!YET?.has(v.i):m==='old'?!!v.old:!!v.x[m]);
const pick=(v,l)=>l==='yet'||PLACE[l]?pick(v,'all'):v.x[l]?l:(l==='all'&&v.d?v.d:l==='all'&&v.p&&v.x.ppl?'ppl':v.l[0]);
/* ヒキ: v.n=[[先,問い,答え,切り口?],…]。最初の1つを大きく、ほかの筋は横にならべる */
const INTO={};EV.forEach(v=>v.n.forEach(x=>(INTO[x[0]]??=[]).push([v,x])));
const strand=x=>x[0]?(x[3]||pick(BY[x[0]],'all')):'';
const chip=x=>{const l=LENS[strand(x)];return l?`<i style="--c:${l[1]};--k:${l[2]}">${l[0]}</i>`:''};
const hooks=(v,skip,tail='')=>{const L=v.n.map((x,j)=>[x,j]).filter(([x])=>!skip?.has(x[0])),out=(v.o||[]).map(x=>`<button type="button" data-out="${x[0]}.${x[1]}"><i style="--c:#14121a;--k:#fff">${PAIRS.names[x[0]]}</i><span>${x[2]}</span></button>`);if(!L.length)return tail||out.length?`<div class="hk">${out.length?`<div class="ho">${out.join('')}</div>`:''}${tail}</div>`:'';const [m,...o]=L;
 return `<div class="hk"><button type="button" class="hm" data-hk="${v.i}.${m[1]}">${chip(m[0])}<span>${m[0][1]}</span>${arrow}</button>${o.length||out.length?`<div class="ho" aria-label="ほかの筋">${o.map(([x,j])=>`<button type="button" data-hk="${v.i}.${j}">${chip(x)}<span>${x[1]}</span></button>`).join('')}${out.join('')}</div>`:''}${tail}</div>`};
const KIND={d:'伝説',r:'諸説'};
const moreOf=v=>v.mo?`<div class="mo">${v.fig?MOFIG[v.fig]():''}<dl>${v.mo.map(([a,b])=>`<dt>${a}</dt><dd>${mark(b,v.i,4)}</dd>`).join('')}</dl></div>`:'';
const extraOf=v=>v.kd==='r'?`<div class="th"><p>おもな説</p><ul>${v.th.map(([n,s,t])=>`<li><b>${n}</b><em>${s}</em><span>${t}</span></li>`).join('')}</ul><p class="nt">${v.src}</p></div>`:'';
const lenses=(v,l)=>v.l.map(k=>`<button type="button" data-l="${k}" aria-pressed="${k===l}">${LENS[k][0]}</button>`).join('');
// むかし習ったことと、いまの説明。それと、年の覚え方
const oldOf=v=>(v.old?`<dl class="old"><div><dt>${S.kid?'おうちの大人は、こう習ったかも':'むかし、こう習った'}</dt><dd>${v.old[0]}</dd></div><div><dt>いまは</dt><dd>${v.old[1]}</dd></div></dl>`:'')+(v.go?`<p class="goro"><b>覚え方</b>${v.go}</p>`:'');
// 本文。長い話はその場で広げず、ボタンで下から出す(openMore)。広げるとカードが伸びて、読むつもりが次のカードへ進んでしまうため
const DEEP=(k,t)=>`<button type="button" class="${k}" data-more="${k}">${t}</button>`;
const deep=v=>(v.kd==='d'?DEEP('rv','で、実際は?'):'')+(S.kid||v.mo?DEEP('mr',S.kid||!v.fig?'もっとくわしく':'図とくわしい話'):'');
const body=(v,l)=>{const b=deep(v),m=b&&`<div class="mb">${b}</div>`;return S.kid?`<p class="tx ez">${mark(v.ez,v.i,3)}</p>${m}${extraOf(v)}`
 :`${v.old?oldOf(v):''}<p class="tx ad">${mark(v.x[l],v.i)}</p>${m}${v.old?'':oldOf(v)}${extraOf(v)}`};
function evCard(v,lens,{top='',tail='',skip,k}={}){
 const l=pick(v,lens),many=v.l.length>1;
 return `<section class="c ev${v.kd?' k'+v.kd:''}${v.th?.length>2?' lo':''}" data-i="${v.i}" data-l="${l}"${k==null?'':` data-k="${k}"`} style="${look(l)}"><div class="in">${top}
<p class="meta"><b>${v.y}</b><span class="tag">${v.at?v.at[1]:v.e.name}</span>${v.j?`<button type="button" class="tag jp" data-near>${place(PAIRS.near.t)}は${v.j[0]||'?'}</button>`:''}${v.kd?`<span class="st ${v.kd}">${KIND[v.kd]}</span>`:v.s?'<span class="tag">諸説あり</span>':''}</p>
${headline(v.h)}<div class="art">${svg(v.m)}</div>
<h3>${title(v)}</h3><div class="bd">${body(v,l)}</div>
${many&&!S.kid?`<div class="ft">${lenses(v,l)}</div>`:''}</div>
${hooks(v,skip,tail)}</section>`}
function eraCard(e){
 const c=ERAC[e.id];
 return `<section class="c era" data-era="${e.n}" style="--bg:${c[0]};--fg:${c[1]};${c[3]||''}"><div class="in">
<div class="art">${svg(c[2])}</div><p class="meta"><b>${e.name}</b><span>${e.span}</span><span class="tag">${RULE[e.g]}</span></p>
${headline(e.hook.split("/"))}
<p class="tx one">${S.kid?e.ez:e.one}</p>
<div class="mb">${DEEP('mr',!e.n&&TITLE.first?TITLE.first.q:S.kid?'もっとくわしく':'だれが治め、なぜ終わった?')}</div>
<div class="rc"><p>${S.kid?'会ってみる?':'聞き覚え、ある?'}</p>${e.rc.map(([n,i])=>`<button type="button" data-rc="${i}">${n}</button>`).join('')}<button type="button" class="dig" data-dig="${e.n}">この時代の全${e.ev.length}枚</button></div></div>
${e.hk?`<div class="hk"><button type="button" class="hm" data-eh="${e.n}">${chip(e.hk)}<span>${e.hk[1]}</span>${arrow}</button></div>`:''}${e.next?`<p class="nx">${arrow}<span>${e.next}</span></p>`:''}</section>`}
const fig=(lens,h,f,t,note='',id='')=>`<section class="c dg" data-dg="${id}" style="${look(lens)}"><div class="in">${headline(h)}<div class="fig">${f}</div><p class="tx">${t}</p>${note?`<p class="nt">${note}</p>`:''}</div></section>`;

/* ---- 図 ---- */
const T=(x,y,t,a='start',c='currentColor',s=13)=>`<text x="${x}" y="${y}" text-anchor="${a}" fill="${c}" style="font-size:${s}px">${t}</text>`;
const R=(x,y,w,h,c,r=0)=>`<rect x="${x.toFixed(1)}" y="${y}" width="${Math.max(w,1).toFixed(1)}" height="${h}" fill="${c}" rx="${r}"/>`;
function gantt(rows,a,b,label,top=''){ // [名, 始, 終, 色?]
 const W=328,h=25;let o=top,y0=top?30:0;
 TITLE.ticks.filter(v=>v>=a&&v<=b).forEach(v=>{const x=(v-a)/(b-a)*W;o+=`<path d="M${x} ${y0}V${y0+rows.length*h}" stroke="currentColor" opacity=".25"/>`+T(Math.min(x+(x<9?0:0),W),y0+rows.length*h+15,v<0?'前'+-v:v,x<20?'start':x>300?'end':'middle')});
 rows.forEach(([n,s,e,c],i)=>{const x=(s-a)/(b-a)*W,w=(e-s)/(b-a)*W,y=y0+i*h,len=[...n].length*13.2,right=x+w+6+len<=W;o+=R(x,y+3,w,h-6,c||'#ffd21e',4)+(right?T(x+w+6,y+17.5,n):T(x-6,y+17.5,n,'end'))});
 return `<svg class="d" viewBox="0 0 328 ${y0+rows.length*h+20}" role="img" aria-label="${label}">${o}</svg>`}
/*@figures*/

/* ---- 画面 ---- */
let mode='',io;
const done=()=>`<section class="c mid" data-dg="done" style="--bg:#ffcb1f;--fg:#14121a;--m1:#fff;--m2:#e5352b"><div class="in">${headline(TITLE.done)}<div class="art" style="flex:0 0 130px">${svg(TITLE.doneIcon)}</div><p class="tx">流れはつかめた。次は、寄り道の番。</p><button class="btn big" type="button" data-start style="background:#14121a;color:#fff;border-color:#14121a">つながりをたどる</button><button class="btn" type="button" data-menu>メニューへ</button></div></section>`;
let seenT,cur;
function enter(c){
 if(cur===c)return;cur?.classList.remove('on');cur=c;c.classList.add('on');nears();fit(c);clearTimeout(seenT);
 const i=c.dataset.i,e=c.dataset.era;
 if(c.dataset.k!=null||c.dataset.end!=null)trailAt(c);
 if(i){const v=BY[i];if(mode!=='gacha')S.last={m:LENS[mode]?mode:'all',i:+i};S.at[mode]=+i;seenT=setTimeout(()=>see(v),500)}
 else if(e!=null){const n=+e,E=ERAS[n];S.at.flow=n;S.last={e:n};if(!S.es?.[n])seenT=setTimeout(()=>{(S.es??={})[n]=1;save()},500);save()}
 else if(c.dataset.dg==='done'){S.last=null;save();confetti(c,30);buzz([20,40,20])}
}
function see(v){S.seen[v.i]=1;save()}
function watch(){io?.disconnect();cur=null;io=new IntersectionObserver(es=>{const m=es.filter(x=>x.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(m)enter(m.target)},{root:feed,threshold:[.51]});feed.querySelectorAll('.c').forEach(c=>io.observe(c))}
function setTabs(){document.body.dataset.m=LENS[mode]?'lens':mode;$('#home').setAttribute('aria-label',playing()?'ひと休み':mode==='menu'?'題名をえらぶ画面へ':'メニューへ戻る')}
const playing=()=>mode==='trail'||mode==='flow'||!!LENS[mode];
/* めくっている間に出しておくのは、右上のボタン1つだけ。ほかは、押したときにここへ出す */
function pause(){const v=BY[cur?.dataset.i],f=mode==='flow',big=(d,t,c='')=>`<button type="button" class="op ${c}" ${d}><b>${t}</b></button>`,from=v?INTO[v.i]?.length||0:0;
 $('#sh').textContent='ひと休み';$('#list').innerHTML=`<div class="ops">${big('data-menu','メニューへ','main')}${mode==='trail'?big('data-back','元の場所へ','h')+big('data-tl','この時代へ','h'):big('data-repick','切り口をえらび直す')}</div>`
 +(mode==='trail'?`<h3>たどった道</h3><div class="pth">${Tr.st.slice(0,Tr.r+1).map((s,k)=>`<button type="button" data-k="${k}"${+cur?.dataset.k===k?' aria-current="true"':''}>${BY[s.i].t}</button>`).join('')}</div>`
  :`<h3>時代へ飛ぶ</h3><div class="ers">${ERAS.map(e=>{const x=f||e.ev.find(x=>has(x,mode)),k=ERAC[e.id];return x?`<button type="button" data-era-go="${f?`[data-era='${e.n}']`:`[data-i='${x.i}']`}" style="--c:${k[0]};--k:${k[1]}"${+cur?.dataset.era===e.n||v?.e===e?' aria-current="true"':''}>${e.name}</button>`:''}).join('')}</div>`)
 +(from>1?`<h3>このカードへ来る道</h3><button type="button" class="btn" data-into="${v.i}">${from}本の道を見る</button>`:'');
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0}
const jump=sel=>{const c=feed.querySelector(sel);if(c){feed.scrollTop=c.offsetTop-feed.offsetTop;return true}};
function show(m,target){
 if(m==='yet'&&!(YET??=new Set(EV.filter(v=>!S.seen[v.i]||v.i===S.at.yet).map(v=>v.i))).size)m='menu';
 mode=m;setTabs();Tr=null;feed.style.scrollSnapType='none';
 if(m==='flow')feed.innerHTML=ERAS.map(eraCard).join('')+done();
 else if(LENS[m]){let h='';
  for(const v of EV)if(has(v,m)){h+=evCard(v,m);const a=AFTER[v.i];if(a&&a.indexOf(m,1)>0)h+=F[a[0]]()}feed.innerHTML=h}
 else if(m==='menu')menu();else if(m==='zukan')zukan();else if(m==='pick')pickLane();else if(m==='gacha')gacha();else quiz();
 feed.scrollTop=0;if(target)jump(target);
 requestAnimationFrame(()=>{feed.style.scrollSnapType='';if(m==='flow'||LENS[m])watch()});
 try{const k='#'+HASH[m];if(location.hash!==k)history.replaceState(history.state,'',k)}catch{}
}
/* 画面の行き来: メニューがいちばん下で、開くたびに1つ積む。戻る操作で1つずつ戻る */
const depth=()=>history.state?.d||0;
const push=h=>{try{history.pushState({d:depth()+1,p:fake?'pick':HASH[mode]||mode},'','#'+h)}catch{}};
function wipe(c){if(calm.matches)return;const i=document.createElement('i');i.className='wp';i.style.background=c;document.body.append(i);setTimeout(()=>i.remove(),440)}
let fake=0;
function go(m,target='',c=LENS[m]?.[1]||'#ffd21e'){if(mode==='zukan')keepZ();wipe(c);buzz(10);if(m!==mode)push(HASH[m]);fake=0;show(m,target)}
const at=m=>m==='flow'?(S.at.flow!=null?`[data-era="${S.at.flow}"]`:''):LENS[m]&&S.at[m]?`[data-i="${S.at[m]}"]`:'';
function toMenu(){const d=depth();wipe('#d3261d');buzz(8);if(d>0){history.go(-d);setTimeout(()=>{if(mode!=='menu')show('menu')},350)}else show('menu')}

/* ---- メニュー ---- */
function resume(){let l=S.last;if(l===undefined&&S.at.flow!=null)l={e:S.at.flow};if(!l)return null;
 if(l.e!=null)return {m:'flow',sel:`[data-era="${l.e}"]`,t:ERAS[l.e].name};const v=BY[l.i];return v?{m:LENS[l.m]?l.m:'all',sel:`[data-i="${v.i}"]`,t:v.t}:null}
/* 題名をえらぶページ(data-top)へ。そこから来たのなら、来た道を戻る */
function toTop(){const u=new URL(document.documentElement.dataset.top,location.href).href;if(document.referrer===u&&!depth())history.back();else location.href=u}
function menu(){cur=null;const n=count(),k=resume(),y=yet(n,TOTAL);
 const op=(d,t,sub='',c='')=>`<button type="button" class="op ${c}" ${d}><b>${t}</b>${sub?`<small>${sub}</small>`:''}</button>`;
 feed.innerHTML=`<section class="c menu on" data-dg="menu"><div class="in"><h1>それで？<span><ruby>${TITLE.name}<rt>${TITLE.yomi}</rt></ruby></span></h1><div class="pic">${svg(TITLE.icon)}</div>
<div class="ops">${k?op('data-play="go"','つづきから',k.t,'main')+op('data-play="pick"','切り口をえらぶ'):op('data-play="pick"','はじめる','','main')}${op('data-play="gacha"','ガチャ','','h')}${op('data-play="quiz"','クイズ',S.best?`最高 ${S.best}連続`:'','h')}${op('data-play="zukan"','ずかん',n?`${n}/${TOTAL}`:'')}</div>
${S.kid==null&&!n?'':`<div class="foot">${!n?'<p></p>':y?`<button type="button" class="yt" data-play="yet">まだ見てない <b>${y}%</b></button>`:'<p>ぜんぶ見た</p>'}<button type="button" data-lv aria-label="モードを変える。いまは${S.kid?'小学生モード':'大人モード'}">${S.kid?'小学生モード':'大人モード'}</button></div>`}</div></section>`;fit(feed.firstElementChild)}
/* 切り口をえらぶ: ここで選んだ切り口のカードだけをめくる */
function pickLane(){cur=null;const n=count(),T=(k,b,t,i,c,f,x='')=>`<button type="button" class="ln ${x}" data-go="${k}" style="--c:${c};--k:${f};${ICONC[k]||''}">${svg(i)}<span><b>${b}</b><small>${t}</small></span>${n?`<em>${yet(k==='flow'?ERAS.filter(e=>S.es?.[e.n]).length:seenIn(inLens(k)),k==='flow'?ERAS.length:inLens(k).length)}%</em>`:''}</button>`;
 feed.innerHTML=`<section class="c pk ov zk" data-dg="pick"><div class="in"><h2>切り口をえらぶ</h2>${n?'<p class="yn">%は、まだ見てないカードの割合</p>':''}${T('flow','流れ',`はじめてなら、ここから。${ERAS.length}枚で一周`,TITLE.flowIcon,'#ffd21e','#14121a','top').replace('--c:','--m1:#1457e0;--m2:#fff;--c:')}<div class="lns">${[...Object.keys(LICO)].map(k=>T(k,k==='all'?'ぜんぶ':LENS[k][0],LENS[k][3]||'時代の順に',LICO[k],LENS[k][1],LENS[k][2])).join('')}</div>${Object.keys(PLACE).length?`<h3>場所でえらぶ</h3><div class="lns plc">${Object.keys(PLACE).map(k=>T(k,PLACE[k][0],PLACE[k][3],PLACE[k][4],PLACE[k][1],PLACE[k][2])).join('')}</div>`:''}</div></section>`}
/* 読み方は、はじめて遊ぶときに1回だけ聞く */
const lv=$('#lv');let after=null;
function ask1(f){after=f;lv.innerHTML=`<div class="top"><h2>どっちで遊ぶ?</h2><button type="button" data-lx>閉じる</button></div><div class="lvs"><button type="button" data-kid="1" aria-pressed="${S.kid===true}"><b>小学生モード</b><span>短い文</span></button><button type="button" data-kid="0" aria-pressed="${S.kid===false}"><b>大人モード</b><span>くわしい文</span></button></div><p>あとからでも、メニューの右下で変えられる。</p>`;if(!lv.open)lv.showModal()}
function play(m){const f=()=>{if(m==='go'){const k=resume();push(HASH.pick);fake=1;go(k.m,k.sel)}else go(m,'',{gacha:'#6d1f9c',quiz:'#1b2a6b',zukan:'#fff6dc',pick:'#ffd21e',yet:'#14121a'}[m])};if(m==='yet'){YET=null;delete S.at.yet}if(S.kid==null)ask1(f);else f()}

/* ---- ガチャ ---- */
let last=[];
function draw(){const r=Math.random(),k=r<.55?1:r<.87?2:3;let p=EV.filter(v=>v.r===k&&!S.seen[v.i]);if(!p.length)p=EV.filter(v=>v.r===k&&!last.includes(v.i));const v=p[Math.floor(Math.random()*p.length)];last=[v.i,...last].slice(0,12);return v}
function gacha(){cur=null;feed.innerHTML=`<section class="c mid" style="--bg:#6d1f9c;--fg:#fff"><div class="in">${headline([EV.length+'枚から、','1枚。'])}<button class="pack" type="button" data-draw aria-label="ガチャを引く">?</button><p class="tx">激レアは、名前も逸話もクセが強い。</p></div></section>`}
function reveal(){const v=draw(),l=v.x.ppl&&Math.random()<.5?'ppl':v.l[Math.floor(Math.random()*v.l.length)];
 feed.innerHTML=evCard(v,l,{top:`<p class="rar r${v.r}">${RAR[v.r]}</p>`,tail:'<div class="again"><button class="btn big" type="button" data-draw>もう1枚</button></div>'}).replace('class="c ev','class="c gone ev');
 feed.scrollTop=0;const c=feed.firstElementChild;cur=null;enter(c);if(v.r===3){confetti(c,34);buzz([20,50,30])}else buzz(10)}

/* ---- クイズ: 2つの題材の出来事を突き合わせる。中身は content/pairs.txt ---- */
let streak=0,Qz,used=[];
const rnd=a=>a[Math.floor(Math.random()*a.length)],shuf=a=>a.map(x=>[Math.random(),x]).sort((p,q)=>p[0]-q[0]).map(x=>x[1]);
const picOf=x=>x.t===PAIRS.me?svg(BY[x.i].m):`<svg viewBox="0 0 100 100" aria-hidden="true">${PICON[x.m]}</svg>`;
const other=x=>PAIRS.ids[1-PAIRS.ids.indexOf(x.t)];
const place=t=>PAIRS.place[t];
const kidOk=x=>!S.kid||x.k;
/* まだ出していない問題から選ぶ。出しきったら、はじめから */
const fresh=(a,key)=>{let c=a.filter(x=>!used.includes(key(x)));if(!c.length){const z=new Set(a.map(key));used=used.filter(k=>!z.has(k));c=a}const x=rnd(c);used.push(key(x));return x};
const POOL=()=>PAIRS.same.filter(kidOk);
const QS={
 /* 同じころ、もう一方では? まちがいの選択肢は、年がはなれた出来事だけにする */
 same(){const L=POOL(),p=fresh(L,x=>'s'+x.a.i),[x,y]=Math.random()<.5?[p.a,p.b]:[p.b,p.a],far=streak<4?200:streak<9?90:50;
  const W=shuf(L.flatMap(q=>q.a.t===y.t?[q.a]:[q.b]).filter(z=>z!==y&&Math.abs(z.q-x.q)>=far+(z.g||y.g?60:0))).slice(0,2),o=shuf([y,...W]);
  return {q:`「${x.n}」のころ、${place(y.t)}では?`,o:o.map(z=>({t:z.n,x:z})),a:o.indexOf(y),why:p.w,two2:[p.a,p.b]}},
 /* どっちが先? 連続正解がのびるほど、近い年どうしになる */
 first(){const L=POOL(),[lo,hi]=S.kid?[100,1500]:streak<3?[120,900]:streak<6?[60,300]:streak<10?[25,120]:[12,50];
  for(let n=0;n<600;n++){const p=rnd(L).a,q=rnd(L).b,g=Math.abs(p.q-q.q),key='f'+[p.i,q.i];if(g<lo+(p.g||q.g?40:0)||g>hi||used.includes(key))continue;used.push(key);const o=shuf([p,q]),[x,y]=p.q<q.q?[p,q]:[q,p];
   return {q:'どっちが先?',o:o.map(z=>({t:z.n,x:z})),a:o.indexOf(x),why:`${place(x.t)}のほうが先で、${x.y}。${place(y.t)}は${y.y}。${p.g||q.g?'およそ':''}${p.g||q.g?Math.round(g/10)*10:g}年ちがう。`,two2:[p,q]}}
  return QS.same()},
 like(){const L=PAIRS.like.filter(kidOk),p=fresh(L,x=>'l'+x.a.i),[x,y]=Math.random()<.5?[p.a,p.b]:[p.b,p.a],o=shuf([y,...shuf(L.filter(q=>q!==p)).slice(0,2).map(q=>q.a.t===y.t?q.a:q.b)]);
  return {q:`「${x.n}」に、いちばん似ている${place(y.t)}の話は?`,o:o.map(z=>({t:z.n,x:z})),a:o.indexOf(y),why:p.w,two2:[p.a,p.b]}},
 tf(){const x=fresh(PAIRS.tf.filter(kidOk),x=>'t'+x.q);return {q:`ほんと? ${x.q}。`,two:1,o:[{t:'ほんと'},{t:'うそ'}],a:x.v?0:1,why:x.w,two2:[x.a,x.b]}},
 /* そのとき、もう一方は何時代? となりどうしの時代は、境目があいまいなので並べない */
 era(){const L=POOL().filter(p=>PAIRS.eras.some(e=>p.b.q>=e.a+3&&p.b.q<=e.b-3)),p=fresh(L,x=>'e'+x.b.i),i=PAIRS.eras.findIndex(e=>p.b.q>=e.a&&p.b.q<e.b),w=S.kid||streak<6?6:4;
  const N=shuf(PAIRS.eras.map((e,j)=>j).filter(j=>Math.abs(j-i)>1&&Math.abs(j-i)<=w)),o=[i];for(const j of N)if(o.length<3&&o.every(k=>Math.abs(k-j)>1))o.push(j);const z=shuf(o);
  return {q:`「${p.b.n}」のとき、${place(p.a.t)}は何時代?`,o:z.map(j=>({t:PAIRS.eras[j].name})),a:z.indexOf(i),why:p.w,two2:[p.a,p.b]}},
 /* この題材だけの問題 */
 own(){const Z=QUIZ.filter(x=>!S.kid||x.c!==0&&x.k!=='who'),x=fresh(Z,x=>'o'+x.q),v=BY[x.e],why=x.w||v.x[x.l]||v[x.l];
  if(x.k==='who'){const o=shuf(x.o);return {q:`${x.q}は、だれの名乗り?`,o:o.map(t=>({t})),a:o.indexOf(x.o[0]),why,e:v}}
  return {q:`ほんと? ${x.q}。`,two:1,o:[{t:'ほんと'},{t:'うそ'}],a:x.a?0:1,why,e:v}}};
/* 出やすさ。小学生モードと、はじめの3問は、知らなくても考えられる問題を多めに */
const MIX=()=>S.kid||streak<3?{same:.36,like:.2,tf:.22,first:.1,era:0,own:.12}:{same:.38,like:.13,tf:.09,first:.2,era:.08,own:.12};
function ask(){let r=Math.random();for(const [k,w] of Object.entries(MIX()))if((r-=w)<0)return QS[k]();return QS.same()}
/* 答えのあとの小さな年表と、両方のカードへの入口 */
function twoRows([p,q]){const lo=Math.min(p.q,q.q),hi=Math.max(p.q,q.q),pad=Math.max(12,(hi-lo)*.2),X=v=>62+(v-lo+pad)/(hi-lo+pad*2)*246,row=(x,y,c)=>T(0,y+5,place(x.t))+`<path d="M52 ${y}H320" stroke="currentColor" stroke-width="3" opacity=".35"/><circle cx="${X(x.q).toFixed(1)}" cy="${y}" r="7" fill="${c}"/>`+T(X(x.q),y-12,x.y,X(x.q)>250?'end':X(x.q)<110?'start':'middle');
 return `<svg class="d tw" viewBox="0 0 328 92" role="img" aria-label="${place(p.t)}は${p.y}、${place(q.t)}は${q.y}">${row(p,28,'#ffd21e')}${row(q,76,'#ff93b8')}</svg>`}
const doors=a=>`<div class="ds">${a.map(x=>`<button type="button" class="hm" ${x.t===PAIRS.me?`data-own="${x.i}"`:`data-out="${x.t}.${x.i}"`}>${picOf(x)}<span><small>${place(x.t)}</small>${x.c}</span>${arrow}</button>`).join('')}</div>`;
function quiz(keep){if(!keep)streak=0;Qz=ask();
 feed.innerHTML=`<section class="c qz on" style="--bg:#1b2a6b;--fg:#fff"><div class="in"><p class="stz"><b>${streak}</b><em>連続正解</em><span>最高 ${S.best}</span></p><p class="qq">${Qz.q}</p><div class="qs">${Qz.two?'<div class="two">':''}${Qz.o.map((o,i)=>`<button type="button" data-a="${i}">${o.x?picOf(o.x):''}<span${Qz.two?' style="flex:none"':''}>${o.t}</span></button>`).join('')}${Qz.two?'</div>':''}</div></div></section>`;feed.scrollTop=0;cur=null}
function answer(i){if(Qz.done)return;Qz.done=1;const ok=i===Qz.a,c=feed.firstElementChild,was=streak;
 c.querySelectorAll('[data-a]').forEach((b,j)=>{b.classList.add(j===Qz.a?'ok':'ng');const x=Qz.o[j].x;if(x?.y)b.insertAdjacentHTML('beforeend',`<em>${x.y}</em>`);b.disabled=true});
 if(ok){streak++;if(streak>S.best){S.best=streak;save()}confetti(c,Math.min(12+streak*3,40));buzz(streak%5?15:[15,40,15,40,30])}else{streak=0;buzz(60)}
 c.querySelector('.stz').innerHTML=`<b>${streak}</b><em>連続正解</em><span>最高 ${S.best}</span>`;
 const t=ok?(streak%5===0?`${streak}連続!`:rnd(['正解!','お見事!','その通り!'])):(was>1?`残念、${was}連続でストップ`:'残念!'),z=Qz.two2;
 c.querySelector('.qs').insertAdjacentHTML('afterend',`<div class="an" role="status"><strong>${t}</strong><p>${Qz.why}</p>${z&&z[0].y&&z[1].y?twoRows(z):''}</div>${z?doors(z):hooks(Qz.e)}<div class="again"><button class="btn big" type="button" data-nextq>次の問題</button></div>`);
 c.querySelector('[data-nextq]').focus({preventScroll:true});fit(c);const n=c.querySelector('.in');n.scrollTo({top:n.scrollHeight,behavior:calm.matches?'auto':'smooth'})}

/* ---- たどる: ヒキを押すか、そのままめくると、答えのカードへつながる ---- */
let Tr=null; // {from:戻り先, st:[{i,q,a,l}], r:見たところまで}
const visited=k=>new Set(Tr.st.slice(0,k+1).map(s=>s.i));
const trailCard=k=>{const s=Tr.st[k];return evCard(BY[s.i],s.l||'all',{k,skip:visited(k),top:s.q?`<p class="ans"><small>${s.q}</small><b>${s.a}</b></p>`:'',tail:!k&&FROM?.to===s.i?`<p class="rt"><button type="button" data-ret>${PAIRS.names[FROM.t]}へもどる</button></p>`:''})};
const nextOf=k=>{const seen=visited(k);return BY[Tr.st[k].i].n.find(x=>!seen.has(x[0]))};
const add=h=>{feed.insertAdjacentHTML('beforeend',h);io.observe(feed.lastElementChild)};
const cut=k=>feed.querySelectorAll('.c').forEach(c=>{if(c.dataset.end!=null||+c.dataset.k>k){io.unobserve(c);c.remove()}});
function endCard(last){
 const seen=visited(Tr.st.length-1),L=[];Tr.st.forEach(s=>BY[s.i].n.forEach((x,j)=>{if(x[0]&&!seen.has(x[0])&&!L.some(y=>y[1][0]===x[0]))L.push([s.i,x,j])}));
 return `<section class="c mid" data-end style="--bg:#ffcb1f;--fg:#14121a"><div class="in">${last?`<p class="ans"><small>${last[1]}</small><b>${last[2]}</b></p>`:''}${headline(last?['つづきは、','これから。']:['この筋は、','ここまで。'])}
<p class="tx">${Tr.st.length}枚、つながった。</p>${L.length?`<p class="tx">通らなかった筋が、まだある。</p><div class="hk">${shuf(L).slice(0,3).map(([i,x,j])=>`<button type="button" class="hm" data-hk="${i}.${j}" data-on>${chip(x)}<span>${x[1]}</span>${arrow}</button>`).join('')}</div>`:''}<button class="btn" type="button" data-back>元の場所にもどる</button><button class="btn" type="button" data-tl>この時代へ</button></div></section>`}
function extend(){const k=Tr.st.length-1,x=nextOf(k);if(x&&x[0]){Tr.st.push({i:x[0],q:x[1],a:x[2],l:x[3]});add(trailCard(k+1))}else add(endCard(x))}
function trailAt(c){
 if(c.dataset.end!=null){Tr.r=Tr.st.length-1;confetti(c,30);buzz([20,40,20]);return}
 const k=+c.dataset.k;if(k>Tr.r){Tr.r=k;const n=k+1;if(n>(S.tr||0)){S.tr=n;save()}buzz(10)}
 if(k===Tr.st.length-1&&!feed.querySelector('[data-end]'))extend();}
const toCard=k=>{const c=feed.querySelector(`.c[data-k="${k}"]`);if(c)feed.scrollTo({top:c.offsetTop-feed.offsetTop,behavior:calm.matches?'auto':'smooth'})};
function begin(st,from,at){const was=mode==='trail';if(mode==='zukan')keepZ();
 Tr={from,st,r:0};mode='trail';setTabs();feed.style.scrollSnapType='none';feed.innerHTML=st.map((s,k)=>trailCard(k)).join('');feed.scrollTop=0;
 if(!was)push('trail');
 requestAnimationFrame(()=>{feed.style.scrollSnapType='';watch();if(at)requestAnimationFrame(()=>toCard(at))})}
function here(){const c=cur||feed.firstElementChild,d=c?.dataset||{};
 return {mode,sel:d.i?`[data-i="${d.i}"]`:d.era!=null?`[data-era="${d.era}"]`:'',html:mode==='gacha'||mode==='quiz'?feed.innerHTML:''}}
/* 別の題材のカードへ。戻ってきたときに続きから見せるため、いまの画面をひかえる */
const BACK=KEY+'-back',GO='sorede-from';
let FROM; // 別の題材から来たときの、元のカード: {t:題材, i:番号, to:ここで開いた番号}
function goBack(){const t=setTimeout(()=>{location.href=PAIRS.path[FROM.t]+(FROM.i?`#c${FROM.i}`:'')},700);addEventListener('pagehide',()=>clearTimeout(t),{once:true});history.back()}
function leaveFor(t,i){const k=mode==='trail'?+cur?.dataset.k||0:0,h=here();save();
 try{sessionStorage.setItem(GO,JSON.stringify({t:PAIRS.me,i:+(cur?.dataset.i||0),to:+i}));sessionStorage.setItem(BACK,JSON.stringify({h:location.hash,m:mode,html:h.html,streak,Tr,k}))}catch{}
 location.href=`${PAIRS.path[t]}#c${i}`}
function comeBack(){let b;try{b=JSON.parse(sessionStorage.getItem(BACK));sessionStorage.removeItem(BACK)}catch{}
 if(!b||b.h!==location.hash)return false;streak=b.streak||0;
 if(b.m==='trail'&&b.Tr){mode='trail';const f=b.Tr;begin(f.st,f.from,b.k);Tr.r=f.r;return true}
 if(b.html&&(b.m==='quiz'||b.m==='gacha')){show(b.m);feed.innerHTML=b.html;cur=feed.firstElementChild;cur.classList.add('on');fit(cur);return true}
 return false}
/* #c番号 で開くと、そのカードから。元の場所は、メニュー */
const cardIn=()=>{const m=/^#c(\d+)$/.exec(location.hash);return m&&BY[m[1]]?+m[1]:0};
function openCard(i){try{const f=JSON.parse(sessionStorage.getItem(GO));FROM=f&&f.t!==PAIRS.me&&PAIRS.path[f.t]&&f.to===i?f:null}catch{FROM=null}show('menu');history.replaceState(history.state,'','#c'+i);mode='trail';begin([{i}],{mode:'menu',sel:'',html:''})}
function follow(id,j,b){const v=BY[id],x=v.n[j],c=b.closest('.c')||wc;travel(v,x,c,b.dataset.on!=null)}
function travel(v,x,c,on){const next={i:x[0],q:x[1],a:x[2],l:x[3]};buzz(10);
 if(Tr){const k=on?Tr.st.length-1:+c.dataset.k;
  if(x[0]&&Tr.st[k+1]?.i===x[0]&&Tr.st[k+1].q===x[1]&&!on)return toCard(k+1);
  Tr.st.length=k+1;Tr.r=Math.min(Tr.r,k);cut(k);if(!x[0]){add(endCard(x));return feed.lastElementChild.scrollIntoView({behavior:calm.matches?'auto':'smooth'})}
  Tr.st.push(next);add(trailCard(k+1));return toCard(k+1)}
 if(!v){begin([next],here());return}
 const first={i:v.i,l:c.dataset.l};if(!x[0]){begin([first],here());return}
 begin([first,next],here(),1)}
function leave(){const f=Tr?.from;if(!f)return;if(f.html){show(f.mode);feed.innerHTML=f.html;cur=feed.firstElementChild;cur.classList.add('on');fit(cur)}else show(f.mode,f.sel)}
const back=()=>{history.back();setTimeout(()=>{if(mode==='trail')leave()},250)};
function into(id){const v=BY[id];$('#sh').textContent='ここへ来る道';
 $('#list').innerHTML=`<p>「${v.t}」には、${INTO[id].length}本の道がつながっている。</p>`+INTO[id].map(([f,x])=>`<button type="button" data-from="${f.i}"><small>${f.y}</small><span>${f.t}<br><small>${x[1]}</small></span></button>`).join('');
 if(!sheet.open)sheet.showModal();sheet.scrollTop=0;$('#close').focus()}

/* ---- ことばの説明 ---- */
const word=$('#word');let MENT;
function mentions(){if(MENT)return MENT;MENT=TERMS.map(()=>[]);for(const v of EV){const s=new Set();for(const [l,x] of [...Object.entries(v.x),...(v.mo||[]).map(a=>[v.l[0],a[1]])])for(const m of x.matchAll(TRE)){const j=WORD[m[0]];if(j!=null&&!s.has(j)){s.add(j);MENT[j].push([v.i,l])}}}return MENT}
let wc; // ことばを押したときのカード
function openWord(j,c){if(c!==undefined)wc=c;const t=TERMS[j],me=+(wc?.dataset.i||0),main=t[2].filter(i=>i!==me).map(i=>BY[i]);
 const ls=mentions()[j].filter(([i])=>i!==me&&!t[2].includes(i)).slice(0,8);
 const nx=main.length||ls.length||!me?[]:BY[me].n.map((x,k)=>[x,k]).filter(([x])=>x[0]); // ほかに出てこない語は、いまの話の続きへ
 word.innerHTML=`<div class="top"><h2>${t[0][0]}<small>${t[1]}</small></h2><button type="button" data-wx>閉じる</button></div><p class="wd">${mark(t[3],-1,4).replace(new RegExp(`<span class="kw"[^>]*data-t="${j}">(.*?)</span>`,'g'),'$1')}</p>
<div class="wl">${main.map(v=>`<button type="button" class="hm" data-w="${j}.${v.i}">${svg(v.m)}<span>${v.h.join('')}<small>${v.t}</small></span>${arrow}</button>`).join('')}</div>${ls.length?`<p class="wn">この言葉が出てくる、ほかのカード</p><div class="ho">${ls.map(([i,l])=>`<button type="button" data-w="${j}.${i}.${l}">${BY[i].t}</button>`).join('')}</div>`:''}${nx.length?`<p class="wn">この話の続き</p><div class="ho">${nx.map(([x,k])=>`<button type="button" data-wn="${k}">${x[1]}</button>`).join('')}</div>`:''}`;
 if(!word.open)word.showModal();word.scrollTop=0;buzz(8)}
/* 同じころの、別の題材のカード */
function openNear(c){const v=BY[c.dataset.i],n=PAIRS.near,[e,far,L]=v.j,at=place(n.t);wc=c;
 word.innerHTML=`<div class="top"><h2>このころ、${at}では?<small>${v.y}</small></h2><button type="button" data-wx>閉じる</button></div><p class="wd">${e?`${at}は、${e.replace('〜','から')}時代。`:n.none}</p>
${L.length?`${far?'<p class="wn">ちょうどこのころのカードはない。いちばん近いのは、これ</p>':''}<div class="wl">${L.map(([i,same])=>{const [y,t,m,k]=n.c[i];return `<button type="button" class="hm" data-out="${n.t}.${i}">${picOf({t:n.t,m})}<span>${t}<small>${y}${same?'<em>同じ年</em>':''}${k?`<em>${KIND[k]}</em>`:''}</small></span>${arrow}</button>`}).join('')}</div>`:''}`;
 if(!word.open)word.showModal();word.scrollTop=0;buzz(8)}
function fromWord(s){const [j,i,l]=s.split('.'),t=TERMS[j],v=BY[i],c=wc;word.close();shut();
 const x=[+i,l?`「${t[0][0]}」が出てくる話、ほかには?`:`「${t[0][0]}」って?`,l?`${v.t}。`:t[3],l||undefined];
 const id=+(c?.dataset.i||0);travel(id&&c.isConnected?BY[id]:null,x,c)}

/* ---- くわしい話: 下から出す。中で動かしても、カードは進まない ---- */
const more=$('#more');
function openMore(c,k,l){wc=c;let t='',h='';
 if(c.dataset.era!=null){const e=ERAS[c.dataset.era];t=e.name;h=`${e.n?'':`<p>${TITLE.first.a}</p><div class="fig zm">${F0()}</div>`}<dl><dt>治めた人</dt><dd>${mark(e.who,0,4)}</dd><dt>変わったこと</dt><dd>${mark(e.change,0,4)}</dd><dt>${e.next?'なぜ終わった':'そしていま'}</dt><dd>${mark(e.end,0,4)}</dd><dt>時代の区切り方</dt><dd>${e.edge}</dd></dl>`}
 else{const v=BY[c.dataset.i];t=v.t;l=l||c.dataset.l;
  h=k==='rv'?`<dl><dt>実際は</dt><dd>${mark(v.real,v.i)}</dd><dt>話の出どころ</dt><dd>${mark(v.src,v.i)}</dd></dl>`
   :(S.kid?`<p>${mark(v.x[l],v.i)}</p>${v.l.length>1?`<div class="ml">${v.l.map(j=>`<button type="button" data-ml="${j}" aria-pressed="${j===l}">${LENS[j][0]}</button>`).join('')}</div>`:''}`:'')+moreOf(v)+(S.kid?oldOf(v):'')}
 const n=c.querySelector('.hk .hm');
 more.innerHTML=`<div class="top"><h2>${t}</h2><button type="button" data-mx>閉じる</button></div><div class="md">${h}</div>${n?`<p class="wn">この話の続き</p><div class="wl">${n.outerHTML}</div>`:''}`;
 if(!more.open)more.showModal();more.scrollTop=0;buzz(8)}

/* ---- 一覧と検索 ---- */
const sheet=$('#sheet');
const kana=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96));
const words=a=>a.map(j=>`<button type="button" data-t="${j}"><small>${TERMS[j][1]}</small><span>${TERMS[j][0][0]}</span></button>`).join('');
let Z={top:0,open:null,q:''};
const keepZ=()=>{const n=feed.querySelector('.zk .in');if(n)Z={top:n.scrollTop,open:[...feed.querySelectorAll('details[open]')].map(e=>e.dataset.z),q:$('#zq').value}};
const inLens=k=>k==='all'?EV:EV.filter(v=>has(v,k));
function zukan(){cur=null;const n=count();
 feed.innerHTML=`<section class="c zk ov" data-dg="zukan" style="--bg:#fff6dc;--fg:#14121a;--m1:#fff;--m2:#ffd21e;--m3:#14121a"><div class="in"><h2>ずかん</h2><p class="pg">${n<TOTAL?`まだ見てない <b>${yet(n,TOTAL)}%</b>`:'<b>ぜんぶ見た</b>'}<small>${n}/${TOTAL}枚、見つけた</small><i style="--p:${n/TOTAL*100}%"></i></p>
${n&&n<TOTAL?'<button type="button" class="btn big" data-play="yet">まだのカードを、めくる</button>':''}
<input id="zq" type="search" placeholder="${TITLE.find}" aria-label="出来事・人物・ことば・よみがなでさがす" autocomplete="off"><div id="zl"></div></div></section>`;
 $('#zq').value=Z.q;zlist(Z.q);feed.querySelector('.zk .in').scrollTop=Z.top}
function zlist(q=''){q=kana(q.trim());const box=$('#zl');
 const tile=v=>`<button type="button" class="tl${S.seen[v.i]?'':' un'}" data-open="${v.i}">${svg(v.m)}<span>${v.t}</span></button>`;
 if(q){const c=EV.filter(v=>kana(v.t+v.y+v.h.join('')+Object.values(v.x).join('')+v.yo+(v.real||'')+(v.src||'')+(v.th||[]).join('')+(v.mo||[]).join('')+(v.kd?KIND[v.kd]:'')).includes(q)),W=TERMS.map((t,j)=>j).filter(j=>kana(TERMS[j][0].join('')+TERMS[j][1]).includes(q));
  c.sort((a,b)=>kana(b.t+b.yo).includes(q)-kana(a.t+a.yo).includes(q));
  box.innerHTML=`<p class="hit">${c.length||W.length?`カード ${c.length}枚、ことば ${W.length}語`:'見つかりませんでした。短いことばで試してください。'}</p><div class="tls">${c.slice(0,60).map(tile).join('')}</div>${W.length?`<h3>ことば</h3><div class="wds">${words(W.slice(0,20))}</div>`:''}`;return}
 const op=k=>Z.open?.includes(k)?' open':'',W=TERMS.map((t,j)=>j).sort((a,b)=>TERMS[a][1].localeCompare(TERMS[b][1],'ja'));
 const sec=(k,t,h)=>`<details data-z="${k}"${op(k)}><summary>${t}</summary>${h}</details>`;
 box.innerHTML=`<h3>時代でさがす</h3>${ERAS.map(e=>sec('e'+e.n,`<b>${e.name}</b><small>${(y=>y?`まだ ${y}%`:'ぜんぶ見た')(yet(seenIn(e.ev),e.ev.length))}</small>`,`<div class="tls">${e.ev.map(tile).join('')}</div>`)).join('')}
<h3>そのほか</h3>${sec('w',`<b>ことばから引く</b><small>${W.length}語</small>`,`<div class="wds">${words(W)}</div>`)}${sec('r','<b>記録</b>',`<div class="stats"><p><b>${S.best}</b>最高の連続正解</p><p><b>${S.tr||0}</b>最長のつながり</p></div><p>記録は、この端末のブラウザにだけ残ります。</p>`)}${sec('s','<b>伝説と諸説のあつかい</b>',`<p>「伝説」の印は、物語や言い伝えの話。「諸説」の印は、答えがまだ決まっていない話。ほかのカードにも、見方の分かれる所があれば「諸説あり」と付けるか、本文に書いた。時代の区切り方は、「流れ」の各カードの「時代の区切り方」に書いた。</p>`)}${sec('d','<b>おもな資料</b>',`<p>年代や逸話は、下の資料と、コトバンク、日本語版ウィキペディアで確かめた。</p><ul>${SOURCES.map(([a,b,u])=>`<li>${a}: <a href="${encodeURI(decodeURI(u))}" target="_blank" rel="noopener">${b}</a></li>`).join('')}</ul><p>海岸線は Natural Earth(パブリックドメイン)、見出しの字は Dela Gothic One(SIL Open Font License)。絵と図は、このページのために描いた。</p>`)}`}

/* ---- ふりがな: どちらのモードでも、漢字すべてに ---- */
/* 辞書 kana.js は、使うときだけ読む。いちばん長く合う語からふりがなを付ける */
let KD=null;
window.KANA=s=>{KD={};s.split('\n').forEach(k=>{const g=[];let p=0,w='';for(const m of k.matchAll(/｜?([一-龥々ヶ]+)《(.+?)》/g)){w+=k.slice(p,m.index).replace('｜','');g.push([w.length,m[1].length,m[2]]);w+=m[1];p=m.index+m[0].length}w+=k.slice(p);(KD[w[0]]??=[]).push([w,g])});for(const c in KD)KD[c].sort((a,b)=>b[0].length-a[0].length);rubyAll()};
const spans=s=>{const o=[];for(let i=0;i<s.length;){const h=KD[s[i]]?.find(([w])=>s.startsWith(w,i));if(h){for(const [p,n,y] of h[1])o.push([i+p,n,y]);i+=h[0].length}else i++}return o};
const KJ=/[一-龥々]/;
/* カードがたくさんあるときは、見えている所の近くだけに付ける(data-r が目じるし) */
const near=c=>{if(!KD||!c||c.dataset.r)return;c.dataset.r=1;ruby(c);mo.takeRecords()};
function nears(){const cs=[...feed.children],h=feed.clientHeight,k=cur&&cs.indexOf(cur)>=0?cs.indexOf(cur):Math.round(feed.scrollTop/h);(cs.length<20||!h?cs:cs.slice(Math.max(0,k-2),k+4)).forEach(near)}
const NO='ruby,script,style,noscript,.gl,svg,#feed>:not([data-r])';
function ruby(root){
 if(!KD||!root.isConnected)return;
 const el=root.nodeType===3?root.parentElement:root;if(!el||el.closest('ruby,script,style,noscript,.gl'))return;
 const W=document.createTreeWalker(el,NodeFilter.SHOW_TEXT,{acceptNode:n=>n.parentElement.closest(NO)?NodeFilter.FILTER_REJECT:NodeFilter.FILTER_ACCEPT}),B=new Map;
 while(W.nextNode()){const n=W.currentNode,b=n.parentElement.closest(':not(.kw)');B.has(b)?B.get(b).push(n):B.set(b,[n])}
 /* 押せることばで切れていても、文としてつなげて読みを決める */
 for(const ns of B.values()){const all=ns.map(n=>n.data).join('');if(!KJ.test(all))continue;const G=spans(all);let a=0;
  for(const n of ns){const s=n.data,e=a+s.length;let g=G.filter(([i])=>i>=a&&i<e).map(([i,l,y])=>[i-a,l,y]);if(G.some(([i,l])=>i<e&&i+l>e||i<a&&i+l>a))g=spans(s);a=e;
   if(!g.length)continue;const f=document.createDocumentFragment();let p=0;for(const [i,len,y] of g){if(i>p)f.append(s.slice(p,i));const r=document.createElement('ruby'),t=document.createElement('rt');t.textContent=y;r.append(s.slice(i,i+len),t);f.append(r);p=i+len}if(p<s.length)f.append(s.slice(p));n.replaceWith(f)}}
 /* 図の中の字には付けられないので、図の下に読みをならべる */
 for(const v of el.querySelectorAll?.('.fig svg,.mo svg')||[]){if(v.nextElementSibling?.matches('.gl'))continue;const m=new Map;v.querySelectorAll('text,g[data-v]').forEach(x=>{const w=x.dataset.v||(x.closest('g[data-v]')?'':x.textContent);for(const [i,len,y] of spans(w))m.set(w.slice(i,i+len),y)});if(m.size)v.insertAdjacentHTML('afterend',`<p class="gl">図の字: ${[...m].map(([a,b])=>`${a}(${b})`).join('、')}</p>`)}}
const mo=new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(n.nodeType===1||n.nodeType===3)ruby(n);nears();mo.takeRecords()});
function rubyAll(){ruby(document.body);nears();mo.takeRecords();fit(cur)}
function setMode(){document.documentElement.classList.toggle('kid',!!S.kid);mo.disconnect();
 mo.observe(document.body,{childList:true,subtree:true});if(!KD&&!$('#kana')){const s=document.createElement('script');s.id='kana';s.src='kana.js';document.body.append(s)}}
function setKid(on){
 const same=!!S.kid===on;S.kid=on;save();try{localStorage.setItem(MODE,on?'1':'0')}catch{};setMode();if(same)return;
 if(mode==='trail'){const k=+cur?.dataset.k||0,st=Tr.st;feed.innerHTML=st.map((s,n)=>trailCard(n)).join('');toCard(k);watch()}
 else if(mode==='quiz')quiz(1);
 else show(mode,at(mode));
 rubyAll()}

/* ---- 操作 ---- */
let goal,goalAt=0; // 続けてめくったときは、向かっている先から数える
const step=d=>{const cs=[...feed.querySelectorAll('.c')],now=performance.now(),b=now-goalAt<500&&goal?.isConnected?goal:cur,n=cs[Math.max(0,Math.min(cs.length-1,cs.indexOf(b)+d))];if(!n)return;goal=n;goalAt=now;feed.scrollTo({top:n.offsetTop-feed.offsetTop,behavior:calm.matches?'auto':'smooth'})};
const shut=()=>{if(sheet.open)sheet.close();if(more.open)more.close()};
/* はみ出すカードは、中だけが動く。終わりまで読んで、もう一度めくると次へ進む */
const roomy=n=>n.scrollHeight-n.clientHeight;
function fit(c){const n=c?.querySelector('.in');if(!n||c.classList.contains('zk'))return;c.classList.remove('ov','tight');if(roomy(n)>8&&feed.clientWidth<860)c.classList.add('tight');const o=roomy(n)>8;c.classList.toggle('ov',o);
 let b=c.querySelector('.dn');if(o&&!b){n.insertAdjacentHTML('afterend','<button type="button" class="dn" data-dn>つづきがある</button>');b=n.nextElementSibling}if(b)end(c)}
feed.addEventListener('scroll',e=>{const c=e.target!==feed&&e.target.closest?.('.c');if(c)end(c)},{capture:true,passive:true});
const end=c=>{const n=c.querySelector('.in'),b=c.querySelector('.dn');if(b)b.hidden=roomy(n)-n.scrollTop<14};
/* 指が少しずれても、押したことにする。ブラウザは少しでも縦にずれるとめくる動きとみなすので、ボタンの上だけは自分で見分ける:
   32px までのずれは押した、44px より大きければめくった。中が動くカードでは、先に中を動かす */
let P=null,hit,hitAt=0,made=0,mine=false;const TAP=32,SWIPE=44;
const held=b=>{const c=b.closest('.c');return !!c&&(!c.classList.contains('ov')||!!b.closest('.hk,.mb,.dn'))};
feed.addEventListener('pointerdown',e=>{const b=e.target.closest('button')||e.target.closest('.c.ov>.hk');P=e.isPrimary&&e.pointerType!=='mouse'&&b&&held(b)?{b,id:e.pointerId,x:e.clientX,y:e.clientY,t:e.timeStamp,m:0}:null});
feed.addEventListener('pointermove',e=>{if(!P||e.pointerId!==P.id)return;const dx=e.clientX-P.x,dy=e.clientY-P.y;P.m=Math.max(P.m,Math.hypot(dx,dy));
 if(P.n){P.n.scrollTop=P.s-dy;return}
 if(P.m<=TAP||Math.abs(dy)<Math.abs(dx))return;
 const n=P.b.closest('.c').querySelector('.in');if(n&&(dy<0?roomy(n)-n.scrollTop>4:n.scrollTop>4)&&roomy(n)>8){P.n=n;P.s=n.scrollTop+dy;return}
 if(Math.abs(dy)>SWIPE){P=null;step(dy<0?1:-1)}});
feed.addEventListener('pointerup',e=>{const p=P;P=null;if(!p||e.pointerId!==p.id||p.n||p.m<4||p.m>TAP||e.timeStamp-p.t>900||!p.b.matches('button'))return;
 setTimeout(()=>{if(hit===p.b&&performance.now()-hitAt<400||!p.b.isConnected)return;made=performance.now();hit=p.b;hitAt=made;mine=true;p.b.click();mine=false},90)});
feed.addEventListener('pointercancel',()=>{P=null});
document.addEventListener('click',e=>{const b=e.target.closest?.('button');if(mine||!b)return;if(hit===b&&performance.now()-made<400){made=0;e.stopImmediatePropagation();e.preventDefault();return}hit=b;hitAt=performance.now()},true);
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button,[role=button]');if(!b)return;const d=b.dataset;
 if(d.wn){const v=BY[+wc.dataset.i];word.close();shut();travel(v,v.n[+d.wn],wc);return}
 if(d.t){openWord(+d.t,b.closest('#word')?undefined:b.closest('.c')||(b.closest('#more')?wc:cur));return}
 if(d.w){fromWord(d.w);return}
 if('wx' in d){word.close();return}
 if('mx' in d){more.close();return}
 if(d.more){openMore(b.closest('.c'),d.more);return}
 if(d.ml){openMore(wc,'mr',d.ml);return}
 if('dn' in d){const n=b.previousElementSibling;n.scrollTo({top:n.scrollTop+n.clientHeight*.8,behavior:calm.matches?'auto':'smooth'});return}
 if(b.closest('#more'))more.close();
 if(d.go)go(d.go);
 else if(d.play)play(d.play);
 else if(b.id==='home'){if(playing())pause();else if(mode==='menu')toTop();else toMenu()}
 else if('menu' in d){sheet.close();toMenu()}
 else if('repick' in d){sheet.close();if(history.state?.p==='pick')history.back();else go('pick','','#ffd21e')}
 else if(d.eraGo){sheet.close();jump(d.eraGo)}
 else if('lv' in d)ask1(null);
 else if('lx' in d)lv.close();
 else if(d.hk){const [i,j]=d.hk.split('.');follow(+i,+j,b)}
 else if('near' in d)openNear(b.closest('.c'));
 else if('ret' in d)goBack();
 else if(d.out){if(word.open)word.close();leaveFor(...d.out.split('.'))}
 else if(d.own)travel(null,[+d.own]);
 else if(d.eh){const x=ERAS[d.eh].hk;begin([{i:x[0],q:x[1],a:x[2],l:x[3]}],here())}
 else if('start' in d)begin([{i:rnd(START)}],here());
 else if('back' in d){if(sheet.open)sheet.close();back()}
 else if('tl' in d){if(sheet.open)sheet.close();show('all',`[data-i="${cur?.dataset.i||Tr.st.at(-1).i}"]`)}
 else if(d.k&&b.closest('.pth')){sheet.close();toCard(+d.k)}
 else if(d.into)into(+d.into);
 else if(d.from){sheet.close();begin([{i:+d.from}],Tr?Tr.from:here())}
 else if(b.id==='close')sheet.close();
 else if(b.id==='up')step(-1);else if(b.id==='down')step(1);
 else if(d.dig)go('all',`[data-i="${ERAS[d.dig].ev[0].i}"]`);
 else if(d.open)go('all',`[data-i="${d.open}"]`)
 else if('draw' in d){const p=feed.querySelector('.pack');if(p){p.classList.add('sh');buzz(20);setTimeout(()=>mode==='gacha'&&reveal(),calm.matches?0:420)}else reveal()}
 else if(d.a)answer(+d.a);else if('nextq' in d)quiz(1);
 else if(d.rc)travel(null,[+d.rc]);
 else if(d.kid!=null){const f=after;after=null;lv.close();setKid(d.kid==='1');if(f)f();else menu()}
 else if(d.l){const c=b.closest('.c'),v=BY[c.dataset.i];c.dataset.l=d.l;c.style.cssText=look(d.l);c.querySelector('.tx.ad').innerHTML=mark(v.x[d.l],v.i);fit(c);c.querySelectorAll('.ft [data-l]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));buzz(8)}
});
feed.addEventListener('input',e=>{if(e.target.id==='zq')zlist(e.target.value)});
lv.addEventListener('click',e=>{if(e.target===lv)lv.close()});
word.addEventListener('click',e=>{if(e.target===word)word.close()});
more.addEventListener('click',e=>{if(e.target===more)more.close()});
document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&e.target.matches('.kw')){e.preventDefault();e.stopImmediatePropagation();e.target.click()}});
sheet.addEventListener('click',e=>{if(e.target===sheet)sheet.close()});
document.addEventListener('keydown',e=>{if(sheet.open||word.open||more.open||lv.open||e.target.matches('input,a,summary')||e.metaKey||e.ctrlKey)return;
 if(['ArrowDown','PageDown','j'].includes(e.key)){e.preventDefault();step(1)}else if(['ArrowUp','PageUp','k'].includes(e.key)){e.preventDefault();step(-1)}});
const route=()=>Object.keys(HASH).find(k=>'#'+HASH[k]===location.hash);
/* 戻る操作 */
addEventListener('popstate',()=>{shut();if(word.open)word.close();if(location.hash==='#trail'||cardIn())return;const m=route()||'menu';if(mode==='trail'&&Tr?.from.mode===m)leave();else if(m!==mode)show(m,at(m))});
addEventListener('hashchange',()=>{const i=cardIn(),m=route();if(i&&mode!=='trail')openCard(i);if(m&&m!==mode&&mode!=='trail')show(m,at(m))});
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(cur){feed.scrollTop=cur.offsetTop-feed.offsetTop;fit(cur)}},120)});
setMode();if(!comeBack()){const i=cardIn();if(i)openCard(i);else show(route()||'menu',at(route()))}
/* はじめて開いたときだけ: いまから縄文まで、年表が一気に縮む。押せば飛ばせる */
function splash(){S.sp=1;save();const b=document.createElement('div');b.id='sp';b.innerHTML='<p><b></b></p><div class="st0"></div><strong></strong>';document.body.append(b);
 const E=ERAS.map((e,i)=>[e.a,ERAS[i+1]?.a??2027,ERAC[e.id][0],ERAC[e.id][1],e.name]),t0=performance.now(),D=1500,LONG=2027-ERAS[0].a;let gone=0;const box=b.querySelector('.st0'),y=b.querySelector('b');
 box.innerHTML=E.map(e=>`<i style="background:${e[2]};color:${e[3]}"><span>${e[4]}</span></i>`).join('');const I=[...box.children];
 const off=()=>{if(gone)return;gone=1;b.classList.add('out');setTimeout(()=>b.remove(),380)};b.addEventListener('click',off);
 const f=t=>{if(gone)return;const k=Math.min(1,(t-t0)/D),z=k<.5?4*k**3:1-(2-2*k)**3/2,span=30*((LONG/30)**z),a=2027-span;y.textContent=a<0?`紀元前${Math.round(-a)}年`:`${Math.round(a)}年`;
  E.forEach((e,j)=>{const x=Math.max(0,(e[0]-a)/span*100),w=Math.max(0,(e[1]-a)/span*100-x);I[j].style.cssText+=`;left:${x}%;width:${w}%`;I[j].firstChild.hidden=w<14});
  if(k<1)requestAnimationFrame(f);else{b.querySelector('strong').textContent=TITLE.splash;setTimeout(off,650)}};requestAnimationFrame(f)}
if(mode==='menu'&&!S.sp&&!calm.matches)splash();
}
