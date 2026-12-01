/* 编辑器「平衡与计分」页：改计分参数，看抽题分值平衡与 16 型占比，导出 config.js
   依赖 editor.html 里的全局：pool plan KS AX TYPES PROTO Engine drawRound rawOf resolve AXK */
(function(){
const root=document.getElementById('tab-score');
const cfg={W:Object.assign({},Engine.W),GAIN:Object.assign({},Engine.GAIN),CENTER:Object.assign({},Engine.CENTER),B:Object.assign({},Engine.B)};
const $=s=>root.querySelector(s);
const f2=v=>(Math.round(v*100)/100);

root.innerHTML=`
<div class="page">
  <div class="box">
    <h2>计分参数（改完立刻生效于下面的模拟与分布）</h2>
    <div class="kv" id="kv"></div>
    <p class="hint">权重：公开四轴建议 1，隐藏两轴 0.1~0.35，越大越影响判型。放大系数：某轴得分普遍偏小、两侧拉不开时调大（1~1.6）。居中偏移：该轴随机作答时总偏向一侧，就把偏向值填进来；正数把整体往右侧（守/速/玄/娱/奇/副）拉。</p>
    <div class="row"><button id="auto" class="pri">一键居中（按当前题库估算）</button><button id="rst">恢复为 config.js 原值</button></div>
  </div>
  <div class="box">
    <h2>抽题分值平衡（按当前题池与抽题配额，随机作答）</h2>
    <div id="bal"></div>
    <p class="hint">偏向 = 随机作答时该轴平均得分 ÷ 本轮满分（已含放大、未含居中）。绝对值超过 8% 标黄：随机作答的人会整体往那一侧倒，可靠居中偏移或调选项分值修正。离散 = 随机作答时该轴得分标准差，越大越容易拉开两侧。</p>
  </div>
  <div class="box wide">
    <h2>16 型占比模拟</h2>
    <div class="row"><label>轮数</label><select id="nn"><option>2000</option><option selected>5000</option><option>20000</option></select>
      <label>人群偏向</label><select id="bias"><option value="0">随机作答</option><option value="0.3">偏稳人群（稳选项权重大）</option><option value="0.6">很偏稳人群</option></select>
      <button id="run" class="pri">运行模拟</button></div>
    <div class="dist" id="sd"></div>
    <p class="hint">偏稳人群：选项总分越偏防守/速度/理论/娱乐的越容易被选，用来检查扎堆。模拟只检查结构，不代表真实人群。目标：单型 3%~10%，最常见四型合计 ≤ 45%。</p>
  </div>
  <div class="box wide">
    <h2>各型校准系数 B（加在该型匹配分上；某型占比偏高调负，偏低调正，建议 ±0.15 内）</h2>
    <div class="kv" id="bkv" style="grid-template-columns:repeat(4,1fr 80px)"></div>
  </div>
  <div class="box wide">
    <h2>导出 config.js</h2>
    <div class="row"><button id="exp">下载 config.js</button><button id="cp">复制代码</button></div>
    <pre class="code" id="cfgcode"></pre>
    <p class="hint">用导出的文件覆盖网站文件夹里的 config.js 即可生效。</p>
  </div>
</div>`;

function drawKV(){
  const ks=['a','d','l','j','z','m'];
  const hd='<b></b>'+ks.map(k=>`<b style="font-size:12px;color:var(--mute)">${AX[k][0]}</b>`).join('');
  const row=(name,key)=>`<span>${name}</span>`+ks.map(k=>`<input type="number" step="0.01" data-g="${key}" data-k="${k}" value="${f2(cfg[key][k])}">`).join('');
  $('#kv').innerHTML=hd+row('权重 W','W')+row('放大 GAIN','GAIN')+row('居中 CENTER','CENTER');
  $('#bkv').innerHTML=TYPES.map(t=>`<span style="font-size:12px">${t.yaku}</span><input type="number" step="0.01" data-b="${t.yaku}" value="${f2(cfg.B[t.yaku]||0)}">`).join('');
}
function apply(){
  Object.assign(Engine.W,cfg.W);Object.assign(Engine.GAIN,cfg.GAIN);Object.assign(Engine.CENTER,cfg.CENTER);
  Object.keys(Engine.B).forEach(k=>delete Engine.B[k]);Object.assign(Engine.B,cfg.B);
  code();
}
function code(){
  const B=Object.fromEntries(Object.entries(cfg.B).filter(([,v])=>v));
  const o=(m)=>'{'+['a','d','l','j','z','m'].map(k=>`${k}:${f2(m[k])}`).join(', ')+'}';
  $('#cfgcode').textContent=`/* 计分配置（由 editor.html「平衡与计分」页导出，覆盖本文件即可）\n   W：各轴权重；GAIN：各轴放大系数；CENTER：各轴居中偏移；B：各型校准系数（按役种名） */\nconst CONFIG = {\n  W:${o(cfg.W)},\n  GAIN:${o(cfg.GAIN)},\n  CENTER:${o(cfg.CENTER)},\n  B:${JSON.stringify(B)}\n};\n`;
}
root.addEventListener('input',e=>{
  const t=e.target, v=parseFloat(t.value)||0;
  if(t.dataset.g){cfg[t.dataset.g][t.dataset.k]=v;}
  else if(t.dataset.b){ if(v) cfg.B[t.dataset.b]=v; else delete cfg.B[t.dataset.b]; }
  else return;
  apply(); balance();
});

/* 当前抽题配额下，每轴满分、随机作答的均值与标准差（精确期望，不用抽样） */
function stats(){
  const out={};
  KS.forEach(k=>{
    const qs=pool.filter(q=>q.ax===k);
    const n=Math.min(plan[k]||0,qs.length);
    /* 主轴题按配额抽取：期望按题池平均；其余轴的副分来自全题池，按抽中概率折算 */
    out[k]={mean:0,varr:0,max:0,pos:0,neg:0};
  });
  KS.forEach(k=>{
    const rate=ax=>{const c=pool.filter(q=>q.ax===ax).length;return c?Math.min(1,(plan[ax]||0)/c):0;};
    pool.forEach(q=>{
      const r=rate(q.ax); if(!r) return;
      const v=q.o.map(([,s])=>s[k]||0), m=v.reduce((a,b)=>a+b,0)/4, va=v.reduce((a,b)=>a+(b-m)**2,0)/4;
      out[k].mean+=r*m; out[k].varr+=r*va; out[k].max+=r*Math.max(...v.map(Math.abs));
      v.forEach(x=>{ if(x>0) out[k].pos+=r*x/4; if(x<0) out[k].neg+=r*x/4; });
    });
  });
  return out;
}
function balance(){
  const s=stats();
  $('#bal').innerHTML='<table><tr><th>轴</th><th>满分(期望)</th><th>正侧总分</th><th>负侧总分</th><th>偏向</th><th>离散</th><th></th></tr>'+KS.map(k=>{
    const x=s[k], g=cfg.GAIN[k]||1, bias=x.max?x.mean/x.max*g:0, sd=x.max?Math.sqrt(x.varr)/x.max*g:0, net=bias-(cfg.CENTER[k]||0);
    const w=Math.min(50,Math.abs(net)*250);
    return `<tr><td>${AX[k][0]}${k==='z'||k==='m'?'（隐藏）':''}</td><td>${f2(x.max)}</td><td>+${f2(x.pos)}</td><td>${f2(x.neg)}</td><td style="color:${Math.abs(net)>0.08?'var(--warn)':'inherit'}">${(bias*100).toFixed(1)}%${cfg.CENTER[k]?` → 居中后 ${(net*100).toFixed(1)}%`:''}</td><td>${(sd*100).toFixed(0)}%</td><td style="width:120px"><div class="meter"><i style="left:${net>=0?50:50-w}%;width:${w}%;background:${Math.abs(net)>0.08?'var(--warn)':'var(--ok)'}"></i></div></td></tr>`;
  }).join('')+'</table>';
}

function simulate(){
  const N=+$('#nn').value, bias=+$('#bias').value, cnt=new Array(16).fill(0);
  for(let n=0;n<N;n++){
    const r=drawRound(pool,plan), s={a:0,d:0,l:0,j:0,z:0,m:0}, mx={a:0,d:0,l:0,j:0,z:0,m:0};
    r.forEach(i=>{
      /* 偏稳：选项里 守/速/理/娱 一侧（符号取反）越多越容易被选，这里用 主轴分的负号近似 */
      const q=pool[i];
      const ww=q.o.map(([,sc])=>Math.max(0.05,1-bias*(sc[q.ax]||0)/3*(q.ax==='a'||q.ax==='d'||q.ax==='j'?1:-1)));
      let t=ww.reduce((a,b)=>a+b,0)*Math.random(), pick=0; for(;pick<3;pick++){ t-=ww[pick]; if(t<=0) break; }
      const o=q.o[pick][1];
      for(const k in o) s[k]+=o[k];
      for(const k in mx) mx[k]+=Math.max(0,...q.o.map(([,v])=>Math.abs(v[k]||0)));
    });
    cnt[resolve(rawOf(AXK.map(k=>mx[k]?Math.round(100*s[k]/mx[k]):0))).i]++;
  }
  const p=cnt.map(c=>100*c/N), top=Math.max(...p), srt=[...p].sort((a,b)=>b-a);
  $('#sd').innerHTML=p.map((v,i)=>[v,i]).sort((a,b)=>b[0]-a[0]).map(([v,i])=>`<div class="r ${v>10?'hi':v<3?'lo':''}"><b>${TYPES[i].yaku}</b><i style="width:${v/top*220}px"></i>${v.toFixed(1)}%</div>`).join('')+`<p class="hint">最高 ${srt[0].toFixed(1)}% · 最低 ${srt[15].toFixed(1)}% · 最常见四型合计 ${(srt[0]+srt[1]+srt[2]+srt[3]).toFixed(1)}%（黄 = 高于 10%，红 = 低于 3%）</p>`;
}

/* 一键居中：用随机作答的轴偏向作为居中偏移 */
$('#auto').onclick=()=>{
  const s=stats();
  KS.forEach(k=>{ const x=s[k]; cfg.CENTER[k]=x.max?f2(x.mean/x.max*(cfg.GAIN[k]||1)):0; });
  drawKV(); apply(); balance();
};
$('#rst').onclick=()=>{
  const d=typeof CONFIG!=='undefined'?CONFIG:{};
  ['W','GAIN','CENTER'].forEach(g=>Object.assign(cfg[g],d[g]||{}));
  cfg.B=Object.assign({},d.B||{}); drawKV(); apply(); balance();
};
$('#run').onclick=simulate;
$('#exp').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([$('#cfgcode').textContent],{type:'text/javascript'}));a.download='config.js';a.click();URL.revokeObjectURL(a.href);};
$('#cp').onclick=async()=>{try{await navigator.clipboard.writeText($('#cfgcode').textContent);$('#cp').textContent='已复制';setTimeout(()=>$('#cp').textContent='复制代码',1200);}catch(e){alert('复制失败，请手动选中复制');}};
window.addEventListener('tab',e=>{ if(e.detail==='score'){ balance(); } });
window.EDCFG=cfg; window.edCfgCode=()=>$('#cfgcode').textContent; window.edBalanceRefresh=balance;
drawKV(); apply(); balance();
})();
