/* 编辑器「AI 调整与导出」页：生成给 AI 的上下文、导入 AI 返回的 config.js、一次导出全部文件
   依赖全局：pool plan KS AX TYPES PROTO Engine drawRound rawOf resolve AXK code() qIssues globalIssues EDCFG edCfgCode edTypesCode edTypesIssues */
(function(){
const root=document.getElementById('tab-ai');
const $=s=>root.querySelector(s);
const f2=v=>Math.round(v*100)/100;

root.innerHTML=`<div class="page">
  <div class="box wide">
    <h2>① 生成给 AI 的说明（复制后发给 AI，再补一句你想要的改法）</h2>
    <div class="row"><label>你的要求</label><input class="txt" id="want" placeholder="例如：平和占比太高，请只改 config.js，让每型都在 4%~9%"></div>
    <div class="row"><button id="gen" class="pri">生成并复制</button><span class="cnt" id="gst"></span></div>
    <pre class="code" id="prompt"></pre>
  </div>
  <div class="box wide">
    <h2>② 导入 AI 返回的 config.js</h2>
    <textarea id="inp" style="min-height:140px;font:12px ui-monospace,monospace" placeholder="把 AI 返回的 config.js 全文粘贴到这里"></textarea>
    <div class="row" style="margin-top:8px"><button id="apply" class="pri">应用到「平衡与计分」页</button><span class="cnt" id="ast"></span></div>
    <p class="hint">应用后会立即影响模拟与分布，但网站不会变，满意后到「平衡与计分」页下载 config.js 覆盖原文件。</p>
  </div>
  <div class="box wide">
    <h2>③ 导出全部</h2>
    <div class="row"><button id="all">逐个下载 questions.js / config.js / types.js / proto.js</button></div>
    <p class="hint">只有改过的部分需要覆盖；没改过的文件内容与原文件一致，覆盖也不会有影响。</p>
  </div>
</div>`;

function sim(N=4000){
  const cnt=new Array(16).fill(0);
  for(let n=0;n<N;n++){
    const r=drawRound(pool,plan), s={a:0,d:0,l:0,j:0,z:0,m:0}, mx={a:0,d:0,l:0,j:0,z:0,m:0};
    r.forEach(i=>{ const q=pool[i], o=q.o[Math.floor(Math.random()*4)][1];
      for(const k in o) s[k]+=o[k];
      for(const k in mx) mx[k]+=Math.max(0,...q.o.map(([,v])=>Math.abs(v[k]||0))); });
    cnt[resolve(rawOf(AXK.map(k=>mx[k]?Math.round(100*s[k]/mx[k]):0))).i]++;
  }
  return cnt.map((c,i)=>[TYPES[i].yaku,+(100*c/N).toFixed(1)]);
}
function axisStats(){
  return KS.map(k=>{
    const rate=ax=>{const c=pool.filter(q=>q.ax===ax).length;return c?Math.min(1,(plan[ax]||0)/c):0;};
    let mean=0,mx=0; pool.forEach(q=>{ const r=rate(q.ax); if(!r) return; const v=q.o.map(([,s])=>s[k]||0); mean+=r*v.reduce((a,b)=>a+b,0)/4; mx+=r*Math.max(...v.map(Math.abs)); });
    return `${AX[k][0]}(${k}${k==='z'||k==='m'?',隐藏':''})：满分≈${f2(mx)}，随机作答偏向 ${mx?(mean/mx*100).toFixed(1):0}%（正=${AX[k][1]}，负=${AX[k][2]}）`;
  });
}
function build(){
  const cfg=window.EDCFG, want=$('#want').value.trim();
  const res=sim(), srt=[...res].sort((a,b)=>b[1]-a[1]), top4=srt.slice(0,4).reduce((a,b)=>a+b[1],0);
  const qi=globalIssues().map(x=>x[1]), ti=(window.edTypesIssues?window.edTypesIssues():[]).map(x=>x[1]);
  return `你是日麻 16 型人格测试（MJTI）的计分调参助手。请根据下面的数据，只改我允许你改的部分，并返回完整的新文件。

【我的要求】
${want||'（没有特别要求：请让 16 型占比尽量均衡，单型在 3%~10%，最常见四型合计不超过 45%，且不要让任何型测不出来）'}

【系统如何判型】
- 六条轴：a 攻守(+攻) d 打速(+打) l 理玄(+理) j 竞娱(+竞) 为公开轴；z 正奇(+正) m 门副(+门) 为隐藏轴。
- 每轴原始分 ÷ 本轮满分 × GAIN[轴] − CENTER[轴]，截断到 [-1,1]，得到向量 x。
- 16 型各有 ±1 的六维原型 p。每型匹配分 = Σ W[轴] × x[轴] × p[轴] + B[役种名]，取最高者为结果。
- 公开轴 W 建议 1；隐藏轴 W 建议 0.1~0.35（越大越容易改写由公开轴决定的结果）。
- GAIN 建议 0.8~1.6；CENTER 为随机作答时该轴的平均偏向，建议 ±0.2 内；B 建议 ±0.15 内，默认空。
- 某型占比偏高：对应的 B 调负，或把 CENTER 往反方向移；偏低则相反。

【允许修改】只返回 config.js 全文（保持 const CONFIG = {W,GAIN,CENTER,B} 的格式，B 的键是役种名），不要改别的文件，不要改题库。

【当前 config.js】
${edCfgCode()}

【各轴题库平衡（当前抽题配额 ${JSON.stringify(plan)}）】
${axisStats().join('\n')}

【16 型占比（随机作答 4000 轮，只检查结构，不是真实玩家分布）】
${srt.map(([y,v])=>`${y} ${v}%`).join('，')}
最高 ${srt[0][1]}%，最低 ${srt[15][1]}%，最常见四型合计 ${top4.toFixed(1)}%

【题库检查】
${qi.join('；')}

【人格检查】
${ti.join('；')}

【回复格式】先用两三句话说明你改了哪些参数、为什么，然后给出完整的 config.js 代码块。注意：模拟只能检查结构，改完后请提醒我用真实答卷再复核。`;
}
$('#gen').onclick=async()=>{
  const t=build(); $('#prompt').textContent=t;
  try{ await navigator.clipboard.writeText(t); $('#gst').textContent='已复制，直接发给 AI 即可'; }catch(e){ $('#gst').textContent='复制失败，请在下方手动选中复制'; }
};

$('#apply').onclick=()=>{
  const raw=$('#inp').value.replace(/^```[a-z]*\s*|```\s*$/gmi,'');
  try{
    const r=new Function(raw+';return CONFIG;')();
    if(!r||typeof r!=='object') throw new Error('没有找到 CONFIG');
    const ks=['a','d','l','j','z','m'], c=window.EDCFG;
    ['W','GAIN','CENTER'].forEach(g=>{ if(r[g]) ks.forEach(k=>{ if(typeof r[g][k]==='number'&&isFinite(r[g][k])) c[g][k]=r[g][k]; }); });
    if(r.B){ const names=TYPES.map(t=>t.yaku), bad=Object.keys(r.B).filter(n=>!names.includes(n)); Object.keys(c.B).forEach(n=>delete c.B[n]); Object.entries(r.B).forEach(([n,v])=>{ if(names.includes(n)&&typeof v==='number') c.B[n]=v; }); if(bad.length) throw new Error('已应用，但这些役种名不存在已忽略：'+bad.join('、')); }
    Object.assign(Engine.W,c.W); Object.assign(Engine.GAIN,c.GAIN); Object.assign(Engine.CENTER,c.CENTER);
    Object.keys(Engine.B).forEach(n=>delete Engine.B[n]); Object.assign(Engine.B,c.B);
    $('#ast').textContent='已应用。到「平衡与计分」页可以看到新参数，并运行模拟复核。';
    const b=document.querySelector('#tabs button[data-t=score]'); if(b) b.click();
  }catch(e){ $('#ast').textContent='失败：'+e.message; }
};

$('#all').onclick=()=>{
  const files={'questions.js':code(),'config.js':edCfgCode(),'types.js':edTypesCode().types,'proto.js':edTypesCode().proto};
  let i=0; Object.entries(files).forEach(([n,s])=>setTimeout(()=>{ const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([s],{type:'text/javascript'})); a.download=n; a.click(); URL.revokeObjectURL(a.href); },i++*400));
};
})();
