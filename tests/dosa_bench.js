/* 피클 맞고 — 도사 승률·속도 벤치마크 (수정 전/후 비교용)
   사용: node tests/dosa_bench.js [--games=40] [--levels=1,2,3] [--opp=hard] [--json]
         node tests/dosa_bench.js [--games=500] --h2h=3:2     ← 도사 맞대결(앞 레벨 = 'ai' 좌석)
         node tests/dosa_bench.js [--games=500] --h2h=2:3 --swap  ← 좌석 교대(공정 비교)

   같은 시드·같은 대국 하네스로 Lv.1/Lv.2/Lv.3 vs 고수(hard)를 돌려
   승률(결착 기준)과 도사 수당 평균 응답시간(ms)을 낸다.
   --h2h=A:B 는 양쪽 모두 도사 — 'ai' 좌석은 Lv.A, 'me' 좌석은 Lv.B 로 둔다.
   수정 전 사본에 이 파일을 복사해 돌리면 그대로 비교 수치가 된다.

   · 턴 종료 규칙은 app.js gameLoop/applyTurn과 같다 — 뒤집기·국진 대기를 풀면
     그 턴이 끝난 것으로 보고 고/스톱을 묻고 차례를 넘긴다.
   · 응답시간은 hrtime 로 잰다. 평균·최대 외에 p50/p95/p99 와 50ms·100ms 초과 수를
     함께 내 체감 즉답성(프레임 끊김)을 본다.
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const DOSA = require(path.join(__dirname, '..', 'dosa-ai.js'));

const ARG = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const GAMES = +(ARG('games') || 40);
const FROM = +(ARG('from') || 1);          /* 판 번호 시작 — 긴 벤치를 여러 번에 나눠 돌릴 때 시드 유지 */
const OPP = ARG('opp') || 'hard';
const H2H = ARG('h2h');            /* "A:B" — 양쪽 도사 맞대결 */
const SWAP = process.argv.includes('--swap');
const LEVELS = (ARG('levels') || '1,2,3').split(',').map(Number);
const JSON_OUT = process.argv.includes('--json');
/* --tune=midMs=60,fullRemain=10 — Lv.3 예산만 바꿔 같은 시드로 재측정 */
const TUNE_ARG = (() => {
  const p = process.argv.find(x => x.startsWith('--tune='));
  return p ? p.slice('--tune='.length) : null;
})();
if (TUNE_ARG) {
  const tune = DOSA._internals && DOSA._internals.tune;
  if (!tune) throw new Error('DOSA._internals.tune 없음');
  TUNE_ARG.split(',').forEach(kv => {
    const [k, v] = kv.split('=');
    if (!(k in tune)) throw new Error('알 수 없는 tune 키: ' + k);
    tune[k] = Number(v);
  });
  if (!JSON_OUT) console.log('[tune] ' + JSON.stringify(tune));
}

function seedRng(seed) {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
const other = p => (p === 'me' ? 'ai' : 'me');
/* 수정 전 엔진(hasPlayable 없음)과 수정 후 엔진을 같은 하네스로 돌린다 */
const hasPlayable = (S, p) => MATGO.hasPlayable ? MATGO.hasPlayable(S, p)
  : (MATGO.realCount(S, p) > 0 || (S.hands[p].some(c => c.kind === 'bomb') && S.deck.length > 0));

/* 한 판. seats = { ai: 레벨|'hard'|'easy', me: ... } — 레벨 숫자면 도사 */
function playOne(seats, seed) {
  const rnd = seedRng(seed);
  const S = MATGO.createGame({ rng: rnd });
  const st = {
    ms: 0, moves: 0, maxMs: 0, winner: null, reason: null, illegal: 0, gos: 0,
    nodes: 0, lat: [], bySide: {}
  };
  const side = p => seats[p];
  const isDosa = p => typeof side(p) === 'number';
  const lvOf = p => side(p);
  const diffOf = p => (typeof side(p) === 'number' ? 'hard' : side(p));
  const noteLat = (p, dt) => {
    st.lat.push(dt);
    const b = st.bySide[p] || (st.bySide[p] = { ms: 0, moves: 0, max: 0 });
    b.ms += dt; b.moves++; b.max = Math.max(b.max, dt);
  };
  const askGoStop = p => {
    if (!S || S.over) return;
    const d = MATGO.scoreDetail(S.captured[p]);
    const canGo = !(S.go[p] > 0 && d.total <= S.scoreAtGo[p]);
    if (d.total < 7 || !canGo) return;
    const noCards = !hasPlayable(S, p);
    let choice;
    if (noCards) choice = 'stop';
    else if (isDosa(p)) choice = DOSA.chooseGoStop(S, p, lvOf(p));
    else choice = MATGO.aiGoStop(S, p, diffOf(p));
    if (choice === 'go') { S.go[p]++; S.scoreAtGo[p] = d.total; if (isDosa(p)) st.gos++; }
    else { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = MATGO.settle(S, p, 'stop', { nagariMult: 1 }); }
  };
  const endTurn = p => {
    askGoStop(p);
    if (!S.over) S.turn = other(p);
  };
  let guard = 0;
  while (!S.over && guard++ < 900) {
    if (S.pending) {
      const pend = S.pending, p = pend.p;
      if (pend.kind === 'chongtong') {
        const stc = MATGO.resolveChongtong(S, isDosa(p) ? DOSA.chooseChongtong(S, p, lvOf(p)) : MATGO.aiChongtong(S, p, diffOf(p)));
        if (S.over) break;
        if (stc.endTurn) endTurn(p);          /* take — 끝 / hold 면 같은 차례 계속 */
        continue;
      }
      if (pend.kind === 'gukjin') {
        MATGO.resolveGukjin(S, isDosa(p) ? DOSA.chooseGukjin(S, p, lvOf(p)) : MATGO.aiGukjinMode(S, p, diffOf(p)));
      } else {
        let c;
        if (isDosa(p)) { c = DOSA.choosePick(S, p, pend.cards, lvOf(p)); if (!c) st.illegal++; }
        else c = MATGO.aiPendingPick(S, p, pend.cards);
        MATGO.resolvePick(S, c ? c.id : undefined);
      }
      if (S.over) break;
      if (S.pending) continue;                /* 이어지는 대기(국진 등) 먼저 */
      endTurn(p);                             /* 이 대기는 끝난 턴 뒤에 왔다 */
      continue;
    }
    const p = S.turn;
    if (!hasPlayable(S, p)) {
      const o = other(p);
      if (!hasPlayable(S, o)) { S.over = true; S.overReason = 'exhaust'; break; }
      S.turn = o; continue;
    }
    let act = null;
    if (isDosa(p)) {
      const t0 = process.hrtime.bigint();
      const mv = DOSA.chooseAction(S, p, lvOf(p));
      const dt = Number(process.hrtime.bigint() - t0) / 1e6;
      st.ms += dt; st.moves++; st.maxMs = Math.max(st.maxMs, dt);
      noteLat(p, dt);
      if (!mv) { st.illegal++; break; }
      st.nodes += mv.nodes || 0;
      act = { type: mv.type, id: mv.id, month: mv.month, pick: mv.pick };
    } else {
      act = MATGO.aiAction(S, p, diffOf(p));
    }
    if (!act) { st.illegal++; break; }
    const res = MATGO.play(S, p, act, { autoPick: c => isDosa(p) ? DOSA.choosePick(S, p, c, lvOf(p)) : MATGO.aiPendingPick(S, p, c) });
    if (!res.events.length && !res.pending) { st.illegal++; break; }
    if (res.pending) continue;
    if (res.endTurn) endTurn(p);
  }
  if (!S.over) { S.over = true; S.overReason = 'guard'; }
  st.winner = S.winner || null;
  st.reason = S.overReason;
  return st;
}

function pct(arr, q) {
  if (!arr.length) return 0;
  const s = arr.slice().sort((a, b) => a - b);
  const i = Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1));
  return Math.round(s[i] * 100) / 100;
}
function summarize(rows) {
  const s = rows.reduce((a, r) => {
    a.w += r.winner === 'ai' ? 1 : 0; a.l += r.winner === 'me' ? 1 : 0; a.d += r.winner ? 0 : 1;
    a.ms += r.ms; a.moves += r.moves; a.maxMs = Math.max(a.maxMs, r.maxMs);
    a.illegal += r.illegal; a.gos += r.gos; a.nodes += r.nodes;
    r.lat.forEach(x => a.lat.push(x));
    return a;
  }, { w: 0, l: 0, d: 0, ms: 0, moves: 0, maxMs: 0, illegal: 0, gos: 0, nodes: 0, lat: [] });
  const dec = s.w + s.l;
  return {
    games: rows.length, wins: s.w, losses: s.l, draws: s.d,
    winRate: dec ? Math.round((s.w / dec) * 1000) / 10 : 0,
    avgMs: s.moves ? Math.round((s.ms / s.moves) * 100) / 100 : 0,
    p50: pct(s.lat, 0.50), p95: pct(s.lat, 0.95), p99: pct(s.lat, 0.99),
    maxMs: Math.round(s.maxMs * 10) / 10,
    over50: s.lat.filter(x => x > 50).length, over100: s.lat.filter(x => x > 100).length,
    nodesPerMove: s.moves ? Math.round(s.nodes / s.moves) : 0,
    moves: s.moves, illegal: s.illegal, gos: s.gos
  };
}
const fmt = (tag, r) => tag + ' — ' + r.wins + '승 ' + r.losses + '패 ' + r.draws + '무 · 승률 ' + r.winRate +
  '% · 평균 ' + r.avgMs + 'ms/수 · p95 ' + r.p95 + ' / p99 ' + r.p99 + ' · 최대 ' + r.maxMs +
  'ms · 50ms↑ ' + r.over50 + ' · 100ms↑ ' + r.over100 + ' · 고 ' + r.gos + '회 · 불법 ' + r.illegal;

const results = [];
if (H2H) {
  const [a, b] = H2H.split(':').map(Number);
  const rows = [];
  const seatLog = { aiFirst: 0, meFirst: 0 };
  for (let i = FROM; i < FROM + GAMES; i++) {
    const seed = 90000 + i * 991 + a * 13 + b * 7;
    /* --swap: 짝수 판은 좌석을 바꿔 같은 두 레벨이 양쪽 선을 모두 잡는다 */
    const flip = SWAP && (i % 2 === 0);
    const r = playOne(flip ? { ai: b, me: a } : { ai: a, me: b }, seed);
    /* 승자는 항상 'ai' 좌석 기준(a 레벨)으로 정규화 */
    if (flip && r.winner) r.winner = r.winner === 'ai' ? 'me' : 'ai';
    rows.push(r);
  }
  const sum = summarize(rows);
  const row = Object.assign({ mode: 'h2h', a: a, b: b, swap: SWAP }, sum);
  results.push(row);
  if (!JSON_OUT) console.log(fmt('Lv.' + a + ' vs Lv.' + b + (SWAP ? ' (좌석 교대)' : ''), sum));
} else {
  for (const lv of LEVELS) {
    const rows = [];
    for (let i = FROM; i < FROM + GAMES; i++) rows.push(playOne({ ai: lv, me: OPP }, 90000 + i * 991 + lv * 13));
    const sum = summarize(rows);
    results.push(Object.assign({ level: lv, opp: OPP }, sum));
    if (!JSON_OUT) console.log(fmt('Lv.' + lv + ' vs ' + OPP, sum));
  }
}
if (JSON_OUT) console.log(JSON.stringify(results));
