/* MJ-SBTI 公共脚本：麻将牌、16 型数据、计分、分享卡渲染
   页面：index.html（首页→答题→结果→图鉴）、poster.html（分享卡预览） */

/* ---------- 麻将牌：参考原图裁出的牌面（tiles/*.png，78×131） ----------
   编码：1-9m 萬 / 1-9p 筒 / 1-9s 索 / 1-7z 東南西北白發中；原图无赤五，0m/0p/0s 显示为普通五 */
const Tiles = {
  svg(code,cls="t"){
    const c=code[0]==="0"?"5"+code[1]:code;
    return `<img class="${cls}" src="tiles/${c}.png" alt="${c}">`;
  },
  parse(str){
    const out=[]; let buf=[];
    for(const ch of str){ if(/\d/.test(ch)) buf.push(ch); else { buf.forEach(d=>out.push(d+ch)); buf=[]; } }
    return out;
  },
};

/* ---------- 16 型数据 ----------
   who 立绘人物，art 立绘路径，ax 人物中心在图宽中的比例（用于居中）
   hand 手牌，calls 副露，win 和了牌，wl 和了牌上方标注 */
const TYPES = [
  {who:"Claude娘",art:"art/01_Claude_chan.png",ax:0.485,c:"门正理守",yaku:"平和",han:"1番",roma:"PINFU",name:"人形 Mortal",
   desc:"活体牌效复盘器，两面听牌纪律拉满，立直来了<em>秒切现物</em>。",hand:"234m567p3456678s",win:"9s"},
  {who:"八木唯",art:"art/02_Yui_Yagi.png",ax:0.482,c:"门正理攻",yaku:"立直",han:"1番",roma:"RIICHI",name:"千点棒慈善家",
   desc:"不管手牌多素，听牌先拍根棒子宣示主权，<em>放铳是下巡的事</em>。",hand:"345m22p678p456s99s",win:"2p"},
  {who:"东横桃子",art:"art/03_Momoko_Toyoko.png",ax:0.488,c:"门正玄守",yaku:"门前清自摸和",han:"1番",roma:"MENZEN TSUMO",name:"东横桃子",
   desc:"存在感归零的默听老阴逼，悄无声息摸死，胡完还要发个<em>「失礼了」</em>。",hand:"123789m456p3356s",win:"7s",wl:"自摸"},
  {who:"片冈优希",art:"art/04_Yuki_Kataoka.png",ax:0.525,c:"门正玄攻",yaku:"天和",han:"役满",roma:"TENHOU",name:"发牌姬亲儿子",
   desc:"配牌直接和了，连立直棒和摸牌步骤都省了，<em>纯血统玄学天花板</em>。",hand:"111m234567p789s11z",win:"",sig:"1z"},
  {who:"一姬",art:"art/05_Ichihime.png",ax:0.502,c:"副正理守",yaku:"断幺九",han:"1番",roma:"TANYAO",name:"1000点速逃保安",
   desc:"闻到危险立刻吃碰速和过庄避险，别人做役满你恰 1000 点，<em>专毁梦想</em>。",hand:"345p456s6s",calls:["234m","567m"],win:"6s"},
  {who:"三上千织",art:"art/06_Chiori_Mikami.png",ax:0.512,c:"副正理攻",yaku:"清一色",han:"5番",roma:"CHINITSU",name:"听啥自己都算不清",
   desc:"副露一路染透多面听，算牌算到烧干 CPU，胡了才发现<em>差点振听</em>。",hand:"2345567p",calls:["888p","111p"],win:"8p"},
  {who:"天江衣",art:"art/07_Koromo_Amae.png",ax:0.48,c:"副正玄守",yaku:"海底摸月",han:"1番",roma:"HAITEI",name:"天江衣",
   desc:"整局都在苟，专等最后一巡<em>月圆之夜绝杀</em>，主打一个牌桌压迫感。",hand:"123m456m78p22s",calls:["777z"],win:"9p",wl:"海底"},
  {who:"北原莉莉",art:"art/08_Lily_Kitahara.png",ax:0.469,c:"副正玄攻",yaku:"大三元",han:"役满",roma:"DAISANGEN",name:"包牌判官",
   desc:"中发白明牌亮出，直接给全桌下达包牌警告，<em>谁敢切生张就送走谁</em>。",hand:"23m44p",calls:["555z","666z","777z"],win:"1m",sig:"7z"},
  {who:"竹井久",art:"art/09_Hisa_Takei.png",ax:0.427,c:"门奇理守",yaku:"七对子",han:"2番",roma:"CHIITOITSU",name:"地狱单骑艺术家",
   desc:"不走常规四面子，全手现物点不了炮，最后<em>单骑绝张白板</em>送走一家。",hand:"1199m2255p88s115z",win:"5z",wl:"单骑"},
  {who:"宫永照",art:"art/10_Teru_Miyanaga.png",ax:0.598,c:"门奇理攻",yaku:"九莲宝灯",han:"役满",roma:"CHUUREN POUTOU",name:"阳寿兑换商",
   desc:"把一门花色焊死在手里，宁可放铳三万六也要追九面听，<em>胡完先查阳寿</em>。",hand:"1112345678999m",win:"5m"},
  {who:"卡维",art:"art/11_Kavi.png",ax:0.387,c:"门奇玄守",yaku:"流局满贯",han:"满贯",roma:"NAGASHI MANGAN",name:"牌河画符大师",
   desc:"全程假装弃和切幺九，其实在牌河里偷偷布阵，<em>流局翻牌震惊三家</em>。",hand:"9m1p4z9s1m7z2z9p1s5z3z",win:"",sig:"9m"},
  {who:"赤木茂",art:"art/12_Akagi_Shigeru.png",ax:0.554,c:"门奇玄攻",yaku:"国士无双",han:"役满",roma:"KOKUSHI MUSOU",name:"九种九牌我偏不流",
   desc:"迎着三家立直狂切中张，再烂的起手都能看出<em>十三幺的浪漫</em>。",hand:"19m19p19s1234567z",win:"7z",wl:"十三面"},
  {who:"斋藤治",art:"art/13_Saito_Osamu.png",ax:0.559,c:"副奇理守",yaku:"混一色",han:"2番",roma:"HONITSU",name:"字牌防弹衣",
   desc:"边染手边留字牌兜底，进可满贯暴击、退可安牌弃和，<em>三家不敢动弹</em>。",hand:"123s567s99s11z",calls:["555z"],win:"1z"},
  {who:"二之宫花",art:"art/14_Hana_Ninomiya.png",ax:0.47,c:"副奇理攻",yaku:"绿一色",han:"役满",roma:"RYUUIISOU",name:"全桌最绿的男人",
   desc:"眼里只有 23468 索和发财，多一点红都嫌脏，<em>极度挑食的环保战神</em>。",hand:"223344s66s88s",calls:["666z"],win:"8s",sig:"6z"},
  {who:"宫永咲",art:"art/15_Saki_Miyanaga.png",ax:0.412,c:"副奇玄守",yaku:"岭上开花",han:"1番",roma:"RINSHAN KAIHOU",name:"宫永咲",
   desc:"表面稳健控分打正负零，背地里偷偷开杠，<em>摸出岭上牌精准收割</em>。",hand:"234m567m33s78s",calls:["4444p"],win:"6s",wl:"岭上"},
  {who:"福姬",art:"art/16_Fuki.png",ax:0.449,c:"副奇玄攻",yaku:"四杠子",han:"役满",roma:"SUUKANTSU",name:"开杠永动机",
   desc:"见杠就开、宝牌翻到桌布放不下，<em>不是胡出役满就是强行四杠散了</em>。",hand:"1z",calls:["1111m","5555p","9999s","7777z"],win:"1z",wl:"单骑"},
];

/* 主题色：按 门/副 × 正/奇 分四组 */
const THEMES = {
  "门正":["#e0344d","#6e1022"],  // 绯红
  "副正":["#e39a2f","#6a3a08"],  // 琥珀
  "门奇":["#9a5cf0","#3a1a6e"],  // 堇紫
  "副奇":["#22b58a","#0b4a3a"],  // 翡翠
};
const AXES = [["门清","副露"],["正统","奇手"],["理论","玄学"],["防守","进攻"]];
const AXC = [["门","副"],["正","奇"],["理","玄"],["守","攻"]];  // 类型代码用字


/* ---------- 计分 ----------
   每轴得分 s ∈ [-AXMAX, AXMAX]，正 = 左侧（门清/正统/理论/防守） */
const AXMAX = 12;
function codeOf(s){ return s.map((v,k)=>AXC[k][v>=0?0:1]).join(""); }
function typeIndex(s){ return TYPES.findIndex(d=>d.c===codeOf(s)); }
/* 与某型的相似度：用户各轴归一化值与该型 ±1 的平均距离 */
function similarity(s,i){
  const c=TYPES[i].c;
  const dist=s.reduce((a,v,k)=>a+Math.abs(v/AXMAX-(c[k]===AXC[k][0]?1:-1)),0)/4;
  return Math.round((1-dist/2)*100);
}
/* 命中侧百分比（50~100） */
function hitPct(s){ return s.map(v=>Math.round(50+50*Math.abs(v)/AXMAX)); }

/* ---------- 立绘适配 ----------
   data-ax 人物中心比例，data-cx 目标中心 x，data-w/data-h 最小宽高，最多放大 2 倍 */
function fitArt(img){
  const g=k=>+img.dataset[k];
  const k=Math.min(2,Math.max(g("w")/img.naturalWidth,g("h")/img.naturalHeight)), w=img.naturalWidth*k;
  img.style.width=w+"px"; img.style.left=(g("cx")-w*g("ax"))+"px"; img.style.visibility="visible";
}
function artImg(d,{cx=770,w=720,h=1150,cls="abs art"}={}){
  return `<img class="${cls}" src="${d.art}" alt="" data-ax="${d.ax||.5}" data-cx="${cx}" data-w="${w}" data-h="${h}" onload="fitArt(this)">`;
}
function applyTheme(el,d){
  const [ac,ac2]=THEMES[d.c.slice(0,2)];
  el.style.setProperty("--ac",ac); el.style.setProperty("--ac2",ac2);
}

function rnd(seed){ return ()=>((seed=(seed*16807)%2147483647)/2147483647); }
function handHTML(d){
  const T=Tiles.svg, hand=Tiles.parse(d.hand), calls=(d.calls||[]).map(Tiles.parse);
  return `<div class="grp">${hand.map(c=>T(c)).join("")}</div>`
    + calls.map(g=>`<div class="grp call">${g.map(c=>T(c)).join("")}</div>`).join("")
    + (d.win?`<div class="win" data-l="${d.wl||"和了"}">${T(d.win)}</div>`:"");
}
/* 二维码：指向测试首页（vendor/qrcode.js，MIT） */
const SITE_URL="https://sparks6164.github.io/MJTI/";
let qrCache="";
function qrHTML(){
  if(qrCache) return qrCache;
  if(typeof qrcode!=="function") return "";
  const q=qrcode(0,"M"); q.addData(SITE_URL); q.make();
  const n=q.getModuleCount(); let d="";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++) if(q.isDark(y,x)) d+=`M${x} ${y}h1v1h-1z`;
  return qrCache=`<svg viewBox="0 0 ${n} ${n}" width="100%" height="100%" shape-rendering="crispEdges"><path fill="#141116" d="${d}"/></svg>`;
}

/* ---------- 分享卡 ----------
   s 为四轴得分；不传则为图鉴模式（不显示契合度与分数，只显示编号与牌风） */
function posterHTML(i,s){
  const d=TYPES[i], no=String(i+1).padStart(2,"0"), T=Tiles.svg;
  const pct=s&&hitPct(s), top=pct&&pct.indexOf(Math.max(...pct));
  const stats=AXES.map(([l,r],k)=>{
    const hit=d.c[k]===AXC[k][0]?l:r, other=hit===l?r:l;
    return `<div class="st ${pct&&k===top?"hi":""}"><b>${pct?pct[k]:hit}</b><span>${pct?`<i>${hit}</i> / ${other}`:`vs ${other}`}</span></div>`;
  }).join("");
  const yakuSize=Math.min(160,Math.floor(780/[...d.yaku].length));
  const romaSize=Math.min(120,Math.floor(820/(d.roma.length*.66)));
  return `
  <div class="head">${T("7z")}<div class="brand">雀士人格 · <b>MJ-SBTI</b></div></div>
  <div class="abs no">No.<b>${no}</b> / 16</div>
  <div class="stick"></div>
  <div class="abs sub">${s?"我测出的雀士人格是":"雀士人格图鉴"}</div>
  <div class="abs hero">
    <div class="abs panel"></div>
    <div class="abs ring"></div>
    <div class="abs romaWm" style="font-size:${romaSize}px">${d.roma}</div>
    ${artImg(d)}
    <div class="abs fade"></div>
    ${s?`<div class="abs match">${similarity(s,i)}<small>%</small></div><div class="abs mlabel">契合度<span>MATCH</span></div>`
       :`<div class="abs match">${no}<small>/16</small></div><div class="abs mlabel">人格编号<span>TYPE</span></div>`}
    <div class="abs yaku" style="font-size:${yakuSize}px">${d.yaku}</div>
    <div class="abs meta"><span class="han ${/役满|满贯/.test(d.han)?"ym":""}">${d.han}</span>${d.roma}</div>
    <div class="abs meme"><span>人称</span><b>${d.name}</b></div>
  </div>
  <div class="abs desc">${d.desc}</div>
  <div class="abs hand">${handHTML(d)}</div>
  <div class="abs stats">${stats}</div>
  <div class="abs foot">
    <div class="txt"><b>${d.c.split("").join(" · ")}</b>MAHJONG · PERSONA · 2026</div>
    <div class="qr"><p>扫码测测<br>你是哪种雀士</p><div class="code">${qrHTML(i+7)}</div></div>
  </div>`;
}
/* 渲染进 .card 元素，并在手牌过宽时缩小 */
function renderPoster(el,i,s){
  applyTheme(el,TYPES[i]);
  el.innerHTML=posterHTML(i,s);
  const h=el.querySelector(".hand"), over=h.scrollWidth/952;
  h.style.transform=over>1?`scale(${1/over})`:"";
}

/* ---------- 分享卡动效：重放入场动画、数字滚动、手牌逐张落下 ---------- */
function countUp(el,to,ms=900,delay=0,suf=""){
  const t0=performance.now()+delay;
  const step=now=>{ const p=Math.min(1,Math.max(0,(now-t0)/ms)); el.textContent=Math.round(to*(1-Math.pow(1-p,3)))+suf;
    if(p<1) requestAnimationFrame(step); };
  el.textContent=0+suf; requestAnimationFrame(step);
}
function animatePoster(el){
  el.classList.remove("anim"); void el.offsetWidth; el.classList.add("anim");
  let n=0; el.querySelectorAll(".hand .t").forEach(t=>t.style.setProperty("--i",n++));
  const w=el.querySelector(".win"); if(w) w.style.setProperty("--i",n);
  el.querySelectorAll(".st").forEach((s,k)=>s.style.setProperty("--i",k));
  const m=el.querySelector(".match"), num=m&&m.firstChild;
  if(num&&num.nodeType===3&&/^\d+$/.test(num.textContent)){ const sp=document.createElement("span"); m.replaceChild(sp,num); countUp(sp,+num.textContent,1000,800); }
  el.querySelectorAll(".st b").forEach((b,k)=>{ if(/^\d+$/.test(b.textContent)) countUp(b,+b.textContent,700,2500+k*100); });
  if(!el.querySelector(".shine")) el.insertAdjacentHTML("beforeend",'<div class="shine"></div>');
  else { const s=el.querySelector(".shine"); s.replaceWith(s.cloneNode()); }
  const r=el.querySelector(".hero .ring"); r.classList.remove("spin"); setTimeout(()=>r.classList.add("spin"),1500);
}
