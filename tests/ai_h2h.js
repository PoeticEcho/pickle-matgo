/* 피클 맞고 — 난이도별 실측 승률 (좌석·선공 교대 대국)
   사용: node tests/ai_h2h.js [대진당 판수] [시드]
     · 한 대진마다 좌석(me/ai)과 선공을 모두 바꿔 4조합을 돌린다
     · 나가리는 승패에서 빼고 따로 센다
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;

/* easy·normal의 실수 확률은 Math.random()을 쓰므로 고정 시드로 재현 가능하게 한다 */
let mr = parseInt(process.argv[4] || '987654321', 10);
Math.random = () => { mr = (mr * 1664525 + 1013904223) >>> 0; return mr / 4294967296; };

const N = parseInt(process.argv[2] || '2400', 10);
let seed = parseInt(process.argv[3] || '20261213', 10);
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

function match(a, b, n) {
  const out = { a: a, b: b, games: 0, winA: 0, winB: 0, draw: 0, reasons: {}, ptsA: 0, ptsB: 0, goA: 0, goB: 0 };
  for (let g = 0; g < n; g++) {
    const combo = g % 4;
    const diff = combo < 2 ? { me: a, ai: b } : { me: b, ai: a };
    const first = (combo % 2 === 0) ? 'me' : 'ai';
    let res;
    try { res = MATGO.selfPlay({ diff: diff, first: first, bonus: (g % 2 === 0), rng: rng }); }
    catch (e) { out.reasons['exception:' + e.message] = (out.reasons['exception:' + e.message] || 0) + 1; continue; }
    const S = res.S;
    out.games++;
    out.reasons[S.overReason] = (out.reasons[S.overReason] || 0) + 1;
    if (S.overReason === 'exhaust' || S.overReason === 'guard' || S.overReason === 'stuck') { out.draw++; continue; }
    const winner = S.winner || (S.result && S.result.winner);
    if (!winner) { out.draw++; continue; }
    if (winner === 'me') { if (combo < 2) out.winA++; else out.winB++; }
    else { if (combo < 2) out.winB++; else out.winA++; }
    if (S.result && S.result.pts) {
      const mePts = S.result.pts;
      if (winner === 'me') { if (combo < 2) out.ptsA += mePts; else out.ptsB += mePts; }
      else { if (combo < 2) out.ptsB += mePts; else out.ptsA += mePts; }
    }
    if (combo < 2) { out.goA += S.go.me; out.goB += S.go.ai; } else { out.goA += S.go.ai; out.goB += S.go.me; }
  }
  const decisive = out.winA + out.winB;
  out.rateA = decisive ? +(out.winA / decisive * 100).toFixed(1) : 0;
  out.rateB = decisive ? +(out.winB / decisive * 100).toFixed(1) : 0;
  out.avgPtsA = decisive ? +(out.ptsA / Math.max(1, out.winA)).toFixed(1) : 0;
  out.avgPtsB = decisive ? +(out.ptsB / Math.max(1, out.winB)).toFixed(1) : 0;
  out.goPerGameA = +(out.goA / Math.max(1, out.games)).toFixed(2);
  out.goPerGameB = +(out.goB / Math.max(1, out.games)).toFixed(2);
  return out;
}

const deck = ['easy', 'normal', 'hard'];
const rows = [];
for (let i = 0; i < deck.length; i++) {
  for (let j = i + 1; j < deck.length; j++) rows.push(match(deck[i], deck[j], N));
}

const show = r => `${r.a} vs ${r.b}: ${r.a} ${r.rateA}% (${r.winA}) · ${r.b} ${r.rateB}% (${r.winB}) · 나가리 ${r.draw}` +
  ` · 평균승리점수 ${r.a} ${r.avgPtsA} / ${r.b} ${r.avgPtsB} · 고/판 ${r.a} ${r.goPerGameA} / ${r.b} ${r.goPerGameB}` +
  ` · 종료 ${JSON.stringify(r.reasons)}`;
rows.forEach(r => console.log(show(r)));

const hvn = rows.find(r => r.a === 'normal' && r.b === 'hard');
const evn = rows.find(r => r.a === 'easy' && r.b === 'normal');
const evh = rows.find(r => r.a === 'easy' && r.b === 'hard');
let ok = true;
if (hvn) {
  console.log(`\n검증 hard vs normal: hard ${hvn.rateB}% (기준 >= 55%)`);
  if (hvn.rateB < 55) ok = false;
}
if (evn) {
  console.log(`검증 normal vs easy: normal ${evn.rateB}% (기준 > 50%)`);
  if (evn.rateB <= 50) ok = false;
}
if (evh) {
  console.log(`검증 hard vs easy: hard ${evh.rateB}% (기준 > 55%)`);
  if (evh.rateB <= 55) ok = false;
}
console.log('\n==== 승률 검증', ok ? 'PASS' : 'FAIL');
process.exit(ok ? 0 : 1);
