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

/* ---------- 六轴计分（数据见 proto.js / types.js，引擎见 engine.js）----------
   公开四轴：攻守 打速 理玄 竞娱；隐藏两轴：正奇 门副。正数 = 攻/打/理/竞/正/门。 */
const AXES = [["进攻","防守"],["打点","速度"],["理论","玄学"],["竞技","娱乐"]];
const AXN = [["攻击","防守"],["打点","速度"],["理论","玄学"],["竞技","娱乐"]];
const AXK = ["a","d","l","j","z","m"];
function rawOf(arr){ const o={}; AXK.forEach((k,n)=>o[k]=+arr[n]||0); return o; }
/* raw：{a,d,l,j,z,m} 原始分；返回 {x 归一化六维, rank 排序, i 最终类型, disp 融合展示分} */
function resolve(raw){
  const x=Engine.norm(raw,{a:100,d:100,l:100,j:100,z:100,m:100}), rank=Engine.rank(x);
  return {x, rank, i:rank[0].i, disp:Engine.display(x,rank[0].i)};
}
/* 与第 j 型的契合度：6 维加权平均距离 */
function similarity(r,j){
  const p=PROTO[j]; let d=0,w=0;
  AXK.forEach((k,n)=>{ const wt=Engine.W[k]; d+=wt*Math.abs(r.x[n]-p[k]); w+=wt; });
  return Math.round((1-d/w/2)*100);
}
/* 六轴全称（前四公开，后二隐藏） */
const AXALL = [...AXES,["正统","奇手"],["门清","副露"]];
/* 每轴倾向，分享卡与牌风解析共用同一套数字：
   pos 命中左侧（攻/打/理/竞/正/门）；公开轴跟随最终人格，隐藏轴跟随本人得分
   pct 命中侧百分比 51~100 = 50 + 50 × 该轴归一化得分在命中侧的投影 */
function axisLean(r){
  return AXK.map((k,n)=>{
    const pos=n<4?PROTO[r.i][k]>0:r.x[n]>=0, v=(pos?1:-1)*r.x[n];
    return {pos, pct:Math.round(50+50*Math.max(0.02,Math.min(1,v)))};
  });
}

/* ---------- 抽题：按 plan 每轴随机抽题，按出场段 t 排序（1 开场 → 2 中段 → 3 收尾），
   同段内随机；同一主轴不连续出现 3 次。返回 pool 下标数组 ---------- */
function shuf(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; }
function drawRound(pool,plan){
  const by={}; pool.forEach((q,i)=>(by[q.ax]=by[q.ax]||[]).push(i));
  const pick=[]; for(const k in plan) pick.push(...shuf(by[k]||[]).slice(0,plan[k]));
  const tier=i=>pool[i].t||2;
  let o=pick;
  for(let t=0;t<300;t++){
    o=[1,2,3].flatMap(v=>shuf(pick.filter(i=>tier(i)===v)));
    if(!o.some((v,n)=>n>1&&pool[v].ax===pool[o[n-1]].ax&&pool[v].ax===pool[o[n-2]].ax)) break;
  }
  return o;
}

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
  const res=s&&resolve(rawOf(s)), pct=res&&axisLean(res).slice(0,4).map(o=>o.pct), top=pct&&pct.indexOf(Math.max(...pct));
  const stats=AXES.map(([l,r],k)=>{
    const pos=PROTO[i][AXK[k]]>0, hit=pos?l:r, other=pos?r:l;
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
    ${s?`<div class="abs match">${similarity(res,i)}<small>%</small></div><div class="abs mlabel">契合度<span>MATCH</span></div>`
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
  /* 简介过长时缩小字号，避免压到手牌上方的「和了」标注（按字数估算，隐藏状态下也可用） */
  const d=el.querySelector(".desc"), len=[...d.textContent].length;
  let f=38; while(f>26 && Math.ceil(len*f/950)*f*1.6>156) f--;
  d.style.fontSize=f+"px"; d.style.lineHeight=1.6;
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
