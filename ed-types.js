/* 编辑器「人格与役种」页：改名称/简介/人物映射/顺序/六维原型，导出 types.js 与 proto.js
   TYPES 与 PROTO 按下标一一对应，移动时成对移动。依赖全局：TYPES PROTO THEMES Tiles */
(function(){
const root=document.getElementById('tab-types');
const KEY='mj-types-draft';
const DIM=['a','d','l','j','z','m'], DL={a:['攻','守'],d:['打','速'],l:['理','玄'],j:['竞','娱'],z:['正','奇'],m:['门','副']};
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const chars=[]; TYPES.forEach(t=>{ if(!chars.some(c=>c.who===t.who)) chars.push({who:t.who,art:t.art,ax:t.ax}); });
try{ const d=JSON.parse(localStorage.getItem(KEY)); if(d&&d.types&&d.types.length===16&&d.proto&&d.proto.length===16){ TYPES.splice(0,16,...d.types); PROTO.splice(0,16,...d.proto); } }catch(e){}

const codeOf=p=>DIM.slice(0,4).map(k=>DL[k][p[k]>0?0:1]).join('');
function sync(){ TYPES.forEach((t,i)=>{ PROTO[i].yaku=t.yaku; t.c=codeOf(PROTO[i]); }); }
let st=0; function save(){ sync(); clearTimeout(st); st=setTimeout(()=>{ localStorage.setItem(KEY,JSON.stringify({types:TYPES,proto:PROTO})); if(window.edBalanceRefresh) window.edBalanceRefresh(); },250); }
const tiles=(s)=>{ try{ return Tiles.parse(s||'').map(c=>Tiles.svg(c,'')).join(''); }catch(e){ return ''; } };
const cnt=s=>Tiles.parse(s||'').length;
function total(t){ return cnt(t.hand)+(t.calls||[]).reduce((a,c)=>a+cnt(c),0)+(t.win?1:0); }

function issues(){
  const o=[], seen={};
  PROTO.forEach((p,i)=>{ const c=codeOf(p); (seen[c]=seen[c]||[]).push(TYPES[i].yaku); });
  Object.entries(seen).forEach(([c,v])=>{ if(v.length>1) o.push(['err',`公开编码 ${c} 重复：${v.join('、')}（会有型永远测不出来）`]); });
  Object.keys(seen).length<16&&o.push(['err',`只有 ${Object.keys(seen).length} 种公开编码，应为 16 种`]);
  DIM.forEach(k=>{ const s=PROTO.reduce((a,p)=>a+p[k],0); if(s) o.push(['warn',`${DL[k][0]}/${DL[k][1]} 不是 8:8（差 ${s/2}），会让一侧整体更容易被测出`]); });
  for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){ const c=PROTO.reduce((a,p)=>a+p[DIM[i]]*p[DIM[j]],0); if(c) o.push(['warn',`${DL[DIM[i]][0]} 与 ${DL[DIM[j]][0]} 相关（${c}），两轴部分重复测量`]); }
  TYPES.forEach(t=>{ const n=total(t); if(t.hand&&t.win&&n!==14&&!/^\s*$/.test(t.hand)&&(t.calls||[]).every(c=>cnt(c)===3)) o.push(['warn',`${t.yaku}：手牌+副露+和了牌共 ${n} 张（通常 14 张）`]); });
  if(!o.length) o.push(['ok','没有发现问题']);
  return o;
}
function draw(){
  const ch=chars.map(c=>`<option value="${esc(c.who)}">${esc(c.who)}</option>`).join('');
  root.innerHTML=`<div class="page"><div class="box wide"><h2>人格与役种检查</h2><ul class="issues" id="ti"></ul>
    <div class="row"><button id="texp" class="pri">下载 types.js</button><button id="pexp" class="pri">下载 proto.js</button><button id="trst" class="del">放弃修改</button></div>
    <p class="hint">改动自动存为草稿；导出的 types.js 和 proto.js 要一起覆盖网站文件夹里的同名文件。改役种名后，平衡页里按役种名存的校准系数 B 要重新填。人物只能从已有人物里选（立绘文件需放在 art 文件夹）。</p></div>`+
  TYPES.map((t,i)=>`<div class="box" data-i="${i}"><h2>No.${String(i+1).padStart(2,'0')} · <span class="cc">${t.c}</span> · ${esc(t.yaku)}
    <span style="float:right"><button data-m="-1">↑</button> <button data-m="1">↓</button></span></h2>
    <div class="row"><label>役种</label><input class="txt" data-f="yaku" value="${esc(t.yaku)}"><label>番数</label><input class="txt" style="max-width:70px;min-width:0" data-f="han" value="${esc(t.han)}"></div>
    <div class="row"><label>罗马音</label><input class="txt" data-f="roma" value="${esc(t.roma)}"><label>人称</label><input class="txt" data-f="name" value="${esc(t.name)}"></div>
    <div class="row"><label>人物</label><select data-f="who">${ch.replace(`value="${esc(t.who)}"`,`value="${esc(t.who)}" selected`)}</select><label>立绘</label><input class="txt" data-f="art" value="${esc(t.art)}"><label>居中比</label><input class="n" type="number" step="0.01" style="width:64px" data-f="ax" value="${t.ax}"></div>
    <label class="cnt">简介（&lt;em&gt;…&lt;/em&gt; 包住的部分会高亮）</label><textarea data-f="desc">${esc(t.desc)}</textarea>
    <div class="row" style="margin-top:8px"><label>手牌</label><input class="txt" data-f="hand" value="${esc(t.hand)}"><label>副露</label><input class="txt" data-f="calls" value="${esc((t.calls||[]).join(' '))}" placeholder="空格分隔，如 555z 666z"></div>
    <div class="row"><label>和了牌</label><input class="txt" style="max-width:90px;min-width:0" data-f="win" value="${esc(t.win)}"><label>标注</label><input class="txt" style="max-width:90px;min-width:0" data-f="wl" value="${esc(t.wl||'')}"><span class="cnt">共 ${total(t)} 张</span></div>
    <div class="hand">${tiles(t.hand)}${(t.calls||[]).map(c=>'<span style="margin-left:6px"></span>'+tiles(c)).join('')}${t.win?'<span style="margin-left:6px"></span>'+tiles(t.win):''}</div>
    <div class="row" style="margin-top:8px"><label>六维原型</label>${DIM.map(k=>`<button data-p="${k}" title="点击切换正负">${DL[k][PROTO[i][k]>0?0:1]}${k==='z'||k==='m'?'<small>隐</small>':''}</button>`).join('')}</div></div>`).join('')+'</div>';
  root.querySelectorAll('select[data-f=who]').forEach((s,i)=>{ s.value=TYPES[i].who; });
  upd();
}
function upd(){ root.querySelector('#ti').innerHTML=issues().map(([l,t])=>`<li class="${l}">${t}</li>`).join(''); }

root.addEventListener('input',e=>{
  const el=e.target, f=el.dataset.f, box=el.closest('[data-i]'); if(!f||!box) return;
  const t=TYPES[+box.dataset.i]; let v=el.value;
  if(f==='ax') t.ax=parseFloat(v)||0.5;
  else if(f==='calls') t.calls=v.split(/\s+/).filter(Boolean);
  else if(f==='wl'){ if(v) t.wl=v; else delete t.wl; }
  else t[f]=v;
  if(f==='calls'&&!t.calls.length) delete t.calls;
  save(); upd();
});
root.addEventListener('change',e=>{
  const el=e.target, f=el.dataset.f, box=el.closest('[data-i]'); if(!f||!box) return;
  const t=TYPES[+box.dataset.i];
  if(f==='who'){ const c=chars.find(c=>c.who===el.value); if(c){ t.who=c.who; t.art=c.art; t.ax=c.ax; } }
  save(); draw();
});
root.addEventListener('click',e=>{
  const b=e.target.closest('button'); if(!b) return;
  const box=b.closest('[data-i]'), i=box?+box.dataset.i:-1;
  if(b.dataset.m){ const j=i+(+b.dataset.m); if(j<0||j>15) return; [TYPES[i],TYPES[j]]=[TYPES[j],TYPES[i]]; [PROTO[i],PROTO[j]]=[PROTO[j],PROTO[i]]; save(); draw(); }
  else if(b.dataset.p){ PROTO[i][b.dataset.p]*=-1; save(); draw(); }
  else if(b.id==='trst'){ if(confirm('放弃对人格与役种的全部修改？页面将刷新。')){ localStorage.removeItem(KEY); location.reload(); } }
  else if(b.id==='texp') dl('types.js',typesCode());
  else if(b.id==='pexp') dl('proto.js',protoCode());
});
function dl(n,s){ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/javascript'})); a.download=n; a.click(); URL.revokeObjectURL(a.href); }
function typesCode(){ sync(); return `/* 16 型数据。顺序与 proto.js 的 PROTO 完全一致。由 editor.html「人格与役种」页导出。\n   编码顺序：攻守 打速 理玄 竞娱；hand 为 13 张（不含和了牌），calls 为副露组。 */\nconst TYPES = [\n`+TYPES.map(t=>'  '+JSON.stringify(t)+',').join('\n')+`\n];\n\n/* 主题色按「攻守×打速」分四组 */\nconst THEMES = ${JSON.stringify(THEMES)};\n`; }
function protoCode(){ sync(); return `/* 16 型六维原型。维度：a 攻守(+攻) d 打速(+打) l 理玄(+理) j 竞娱(+竞) z 正奇(+正，隐藏) m 门副(+门，隐藏)\n   前四维决定公开编码，后两维只参与匹配。由 editor.html 导出。 */\nconst PROTO = [\n`+PROTO.map(p=>`  {yaku:${JSON.stringify(p.yaku)}, ${DIM.map(k=>`${k}:${p[k]}`).join(',')}},`).join('\n')+`\n];\nconst DIMS = ["a","d","l","j","z","m"];\nif (typeof module !== "undefined") module.exports = { PROTO, DIMS };\n`; }
window.edTypesCode=()=>({types:typesCode(),proto:protoCode()}); window.edTypesIssues=issues;
sync(); draw();
})();
