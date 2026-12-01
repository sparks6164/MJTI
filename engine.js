/* 六轴计分引擎：归一化 → 原型匹配 → 融合展示分。浏览器与 node 通用。
   维度顺序：a 攻守 d 打速 l 理玄 j 竞娱（公开） z 正奇 m 门副（隐藏）；正数 = 攻/打/理/竞/正/门 */
(function(root){
  const P = (typeof PROTO !== 'undefined') ? PROTO : require('./proto.js').PROTO;
  const DIMS = ['a','d','l','j','z','m'];
  const CFG = (typeof CONFIG !== 'undefined') ? CONFIG : {};
  const W = Object.assign({a:1, d:1, l:1, j:1, z:0.2, m:0.2}, CFG.W);   // 各轴权重，见 config.js
  const GAIN = Object.assign({a:1, d:1, l:1, j:1, z:1, m:1}, CFG.GAIN);   // 各轴放大系数
  const B = Object.assign({}, CFG.B);   // 各型校准系数（按役种名）
  /* 各轴居中偏移（归一化单位）：取随机作答中位数，抵消题库正负分不对称；有真实样本后换成人群各轴中位数 */
  const CENTER = Object.assign({a:0, d:0, l:0, j:0, z:0, m:0}, CFG.CENTER);   // 各轴居中偏移
  /* raw/max：各轴原始分与本轮满分；返回 6 维归一化向量 [-1,1]（已减去居中偏移） */
  function norm(raw, max){
    return DIMS.map(k => max[k] ? Math.max(-1, Math.min(1, raw[k] / max[k] * GAIN[k] - CENTER[k])) : 0);
  }
  function match(x){
    return P.map((p, i) => ({i, s: DIMS.reduce((a, k, n) => a + W[k] * x[n] * p[k], 0) + (B[p.yaku] || 0)}));
  }
  /* 取最高匹配分；同分按 PROTO 顺序决胜（顺序即攻>打>理>竞 的字典序，正侧优先） */
  function rank(x){
    return match(x).sort((u, v) => (v.s - u.s) || (u.i - v.i));
  }
  /* 融合展示分：第 j 轴取正的型里最高匹配分 − 取负的型里最高匹配分，方向与最终人格一致。
     wi：胜者索引；两侧打平时（匹配分同分）向胜者符号偏移，避免 0 被误判为正侧 */
  function display(x, wi){
    const m = match(x), w = (wi == null) ? -1 : wi;
    return DIMS.slice(0, 4).map(k => {
      const pos = Math.max(...m.filter(o => P[o.i][k] > 0).map(o => o.s));
      const neg = Math.max(...m.filter(o => P[o.i][k] < 0).map(o => o.s));
      const d = pos - neg;
      if (d === 0 && w >= 0) return P[w][k] > 0 ? 0.02 : -0.02;
      return d;
    });
  }
  function setHidden(w){ W.z = w; W.m = w; }
  const api = {DIMS, W, GAIN, CENTER, B, norm, match, rank, display, setHidden};
  root.Engine = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
