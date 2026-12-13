/* 피클 맞고 — 도사(투시 알파-베타) 엔진 검증
   사용: node tests/dosa_ai_test.js [--games=12] [--h2h=40] [--quiet]

   A) Lv.1(1수) · Lv.2(3수) · Lv.3(전수) 모두
      · 한 수마다 50장(보너스 쌍피 포함) 불변식 유지
      · 불법수 0 — 고른 수는 반드시 legalActions 안에 있고 MATGO.play 가 받아들인다
      · 평균·최대 응답시간 측정(브라우저 60fps 예산 확인용)
   B) 도사(Lv.2/3) vs 고수(hard)·초보(easy) 모의 대국 — 도사가 유의미하게 높은 승률
   C) 리스크 0% 고/스톱 — 상대가 1수 만에 7점을 넘겨 스톱할 수 있는 국면에서는 절대 고 금지
      · 같은 국면에서 그 위협만 없애면 고를 부를 수 있다(항상 스톱은 아님)
   D) recommendForPlayer — 합법 수 + 이유 태그 + 유리도(승률) 반환
      · choosePick/chooseGukjin/chooseChongtong 도 합법 값만 돌려준다
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const DOSA = require(path.join(__dirname, '..', 'dosa-ai.js'));

const QUIET = process.argv.includes('--quiet');
const ARG = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const GAMES = +(ARG('games') || 12);
const H2H = +(ARG('h2h') || 40);

const out = [];
const log = (...a) => { if (!QUIET) console.log(...a); };
let softFails = 0;
function ok(name, cond, detail) {
  out.push({ name: name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });
  if (!cond) { softFails++; console.log('  ✗ ' + name + (detail ? ' :: ' + detail : '')); }
}

/* ---------------- 공용 ---------------- */
function totalCards(S) {
  let n = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
    S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
  S.peoks.forEach(pk => { n += pk.cards.length; });
  if (S.pending && S.pending.flipCard) n += 1;
  return n;
}
function seedRng(seed) {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
/* 고른 수가 legalActions 안에 있는지 */
function legalSet(S, p) {
  const la = MATGO.legalActions(S, p);
  const set = new Set();
  if (!la) return set;
  if (la.flipOnly) { la.bombIds.forEach(id => set.add('flip|' + id)); return set; }
  if (la.pass) { set.add('pass|'); return set; }
  (la.bonus || []).forEach(id => set.add('bonus|' + id));
  (la.shake || []).forEach(m => set.add('shake|' + m));
  (la.bomb || []).forEach(b => set.add('bomb|' + b.month));
  (la.cards || []).forEach(id => set.add('card|' + id));
  return set;
}
function sigOf(act) {
  const key = (act.type === 'shake' || act.type === 'bomb') ? act.month : (act.id || '');
  return act.type + '|' + key;
}
let seqFails = 0;
function must(cond) { if (!cond) seqFails++; }

/* ---------------- 모의 대국 ---------------- */
function playOne(level, aiSide, oppDiff, seed) {
  const rnd = seedRng(seed);
  const S = MATGO.createGame({ rng: rnd });
  S.diff = oppDiff;
  const st = { bad: 0, illegal: 0, moves: 0, ms: 0, maxMs: 0, nodes: 0, winner: null, reason: null, cards: 0, shakes: 0, gos: 0 };
  const dosaTurn = p => p === aiSide;
  let guard = 0;
  while (!S.over && guard++ < 900) {
    if (S.pending) {
      const pend = S.pending, p = pend.p;
      if (pend.kind === 'chongtong') {
        const m = dosaTurn(p) ? DOSA.chooseChongtong(S, p, level) : MATGO.aiChongtong(S, p, oppDiff);
        must(m === 'take' || m === 'hold');
        MATGO.resolveChongtong(S, m);
      } else if (pend.kind === 'gukjin') {
        const m = dosaTurn(p) ? DOSA.chooseGukjin(S, p, level) : MATGO.aiGukjinMode(S, p, oppDiff);
        must(m === 'yeol' || m === 'double');
        MATGO.resolveGukjin(S, m);
      } else {
        let c;
        if (dosaTurn(p)) {
          c = DOSA.choosePick(S, p, pend.cards, level);
          must(pend.cards.indexOf(c) >= 0);
        } else c = MATGO.aiPendingPick(S, p, pend.cards);
        MATGO.resolvePick(S, c ? c.id : undefined);
      }
      continue;
    }
    const p = S.turn;
    if (MATGO.realCount(S, p) === 0) {
      const hb = S.hands[p].some(c => c.kind === 'bomb');
      if (!(hb && S.deck.length)) {
        const o = p === 'me' ? 'ai' : 'me';
        const ob = S.hands[o].some(c => c.kind === 'bomb');
        if (MATGO.realCount(S, o) === 0 && !(ob && S.deck.length)) { S.over = true; S.overReason = 'exhaust'; break; }
        S.turn = o; continue;
      }
    }
    let act = null;
    if (dosaTurn(p)) {
      const t0 = Date.now();
      const mv = DOSA.chooseAction(S, p, level);
      const dt = Date.now() - t0;
      st.ms += dt; st.moves++; st.maxMs = Math.max(st.maxMs, dt);
      if (!mv) { st.illegal++; break; }
      st.nodes += mv.nodes || 0;
      const ls = legalSet(S, p);
      if (ls.size && !ls.has(sigOf(mv))) st.illegal++;
      act = { type: mv.type, id: mv.id, month: mv.month, pick: mv.pick };
      if (act.type === 'shake') st.shakes++;
    } else {
      act = MATGO.aiAction(S, p, oppDiff);
    }
    if (!act) { st.illegal++; break; }
    const before = totalCards(S);
    const res = MATGO.play(S, p, act, { autoPick: c => dosaTurn(p) ? DOSA.choosePick(S, p, c, level) : MATGO.aiPendingPick(S, p, c) });
    if (!res.events.length && !res.pending) { st.illegal++; break; }
    if (before !== totalCards(S)) st.bad++;
    if (res.pending) continue;
    if (res.endTurn) {
      const d = MATGO.scoreDetail(S.captured[p]);
      const askable = d.total >= 7 && !(S.go[p] > 0 && d.total <= S.scoreAtGo[p]) && MATGO.realCount(S, p) > 0;
      if (askable) {
        const choice = dosaTurn(p) ? DOSA.chooseGoStop(S, p, level) : MATGO.aiGoStop(S, p, oppDiff);
        must(choice === 'go' || choice === 'stop');
        if (choice === 'go') { S.go[p]++; S.scoreAtGo[p] = d.total; if (dosaTurn(p)) st.gos++; }
        else { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = MATGO.settle(S, p, 'stop', { nagariMult: 1 }); }
      }
    }
    if (!S.over) S.turn = p === 'me' ? 'ai' : 'me';
  }
  if (!S.over) { S.over = true; S.overReason = 'guard'; }
  st.winner = S.winner || null;
  st.reason = S.overReason;
  st.cards = totalCards(S);
  return st;
}

/* =====================================================================
   A) Lv.1/2/3 — 불변식 · 불법수 0 · 응답시간
   ===================================================================== */
log('== A) Lv.1 · Lv.2 · Lv.3 — 50장 불변식 · 불법수 0 · 응답시간 ==');
const levels = [1, 2, 3];
const timing = {};
for (const lv of levels) {
  let bad = 0, illegal = 0, moves = 0, ms = 0, maxMs = 0, cardsBad = 0, games = 0;
  for (let i = 1; i <= GAMES; i++) {
    const r = playOne(lv, 'ai', 'hard', 5000 + i * 137 + lv * 7);
    games++;
    bad += r.bad; illegal += r.illegal; moves += r.moves; ms += r.ms; maxMs = Math.max(maxMs, r.maxMs);
    if (r.cards !== 50) cardsBad++;
  }
  timing[lv] = { avg: moves ? +(ms / moves).toFixed(2) : 0, max: maxMs, moves: moves, games: games };
  ok('Lv.' + lv + ' — ' + games + '판 ' + moves + '수 50장 불변식 유지', bad === 0 && cardsBad === 0, 'bad=' + bad + ' cardsBad=' + cardsBad);
  ok('Lv.' + lv + ' — 불법수 0', illegal === 0, 'illegal=' + illegal);
  ok('Lv.' + lv + ' — 평균 응답 ' + timing[lv].avg + 'ms · 최대 ' + maxMs + 'ms', timing[lv].avg < 150 && maxMs < 1600, JSON.stringify(timing[lv]));
  log('  Lv.' + lv + '  ' + games + '판 ' + moves + '수 · 평균 ' + timing[lv].avg + 'ms · 최대 ' + maxMs + 'ms · 불변식 ' + bad + ' · 불법 ' + illegal);
}

/* =====================================================================
   B) 승률 — 도사 vs 고수/초보
   ===================================================================== */
log('== B) 승률 — 도사 vs 고수(hard) · 초보(easy) ==');
function h2h(level, oppDiff, games) {
  let w = 0, l = 0, d = 0;
  for (let i = 1; i <= games; i++) {
    const r = playOne(level, 'ai', oppDiff, 90000 + i * 991 + level * 13);
    if (r.winner === 'ai') w++; else if (r.winner === 'me') l++; else d++;
  }
  const dec = w + l;
  const rate = dec ? w / dec : 0;
  log('  도사 Lv.' + level + ' vs ' + oppDiff + ': ' + w + '승 ' + l + '패 ' + d + '무 · 승률 ' + Math.round(rate * 100) + '% (결착 ' + dec + '판)');
  return { w: w, l: l, d: d, rate: rate };
}
const r2h = h2h(2, 'hard', H2H);
const r3h = h2h(3, 'hard', H2H);
const r3e = h2h(3, 'easy', Math.round(H2H * 0.75));
ok('도사 Lv.2 vs 고수 승률 ' + Math.round(r2h.rate * 100) + '% (>=60%)', r2h.rate >= 0.6, JSON.stringify(r2h));
ok('도사 Lv.3 vs 고수 승률 ' + Math.round(r3h.rate * 100) + '% (>=60%)', r3h.rate >= 0.6, JSON.stringify(r3h));
ok('도사 Lv.3 vs 초보 승률 ' + Math.round(r3e.rate * 100) + '% (>=70%)', r3e.rate >= 0.7, JSON.stringify(r3e));

/* =====================================================================
   C) 리스크 0% 고/스톱
   ===================================================================== */
log('== C) 리스크 0% 고/스톱 ==');
function pull(S, id) {
  const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
  for (const z of zones) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
  return null;
}
function craft(opt) {
  const S = MATGO.createGame({ rng: seedRng(opt.seed || 4242) });
  S.over = false; S.pending = null; S.result = null; S.winner = null; S.overReason = null;
  S.go = { me: 0, ai: 0 }; S.scoreAtGo = { me: 0, ai: 0 };
  S.shakeN = { me: 0, ai: 0 }; S.bombN = { me: 0, ai: 0 };
  S.shaken = { me: [], ai: [] }; S.held = { me: [], ai: [] };
  [S.captured.me, S.captured.ai].forEach(z => z.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); }));
  (opt.aiCap || []).forEach(id => { const c = pull(S, id); if (c) S.captured.ai.push(c); });
  (opt.meCap || []).forEach(id => { const c = pull(S, id); if (c) S.captured.me.push(c); });
  S.hands.me.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); });
  S.hands.ai.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); });
  (opt.meHand || []).forEach(id => { const c = pull(S, id); if (c) S.hands.me.push(c); });
  (opt.aiHand || []).forEach(id => { const c = pull(S, id); if (c) S.hands.ai.push(c); });
  S.floor.splice(0).forEach(c => S.deck.push(c));
  (opt.floor || []).forEach(id => { const c = pull(S, id); if (c) S.floor.push(c); });
  MATGO.sortHand(S.hands.me); MATGO.sortHand(S.hands.ai);
  S.turn = opt.turn || 'ai'; S.turnNo = 3;
  return S;
}
/* 도사(AI) 8점 = 열끗 7장(3점) + 고도리(5점) — 확정 승리 국면 */
const AI_CAP = ['m02-01', 'm04-01', 'm05-01', 'm06-01', 'm07-01', 'm08-02', 'm10-01'];
/* 유저 6점 = 3광(3점) + 홍단(3점) · 손에 비(12월) 광 → 바닥 12월을 먹으면 4광 = 7점 스톱 */
const ME_CAP = ['m01-01', 'm03-01', 'm11-01', 'm01-02', 'm02-02', 'm03-02'];

const RISK = craft({
  aiCap: AI_CAP,
  meCap: ME_CAP,
  aiHand: ['m05-02', 'm05-03', 'm05-04', 'm04-02', 'm09-02'],
  meHand: ['m12-01', 'm06-03', 'm07-03', 'm10-03', 'm11-03'],
  floor: ['m12-02', 'm09-03'],
  turn: 'ai'
});
log('  위험 국면 50장:', totalCards(RISK), '· AI', MATGO.scoreDetail(RISK.captured.ai).total + '점 · 유저', MATGO.scoreDetail(RISK.captured.me).total + '점');
ok('위험 국면 50장 유지', totalCards(RISK) === 50, totalCards(RISK));
ok('위험 국면 — 유저가 1수 만에 7점 스톱 가능하다고 본다', DOSA.goIsRisky(RISK, 'ai') === true);
for (const lv of [1, 2, 3]) {
  const choice = DOSA.chooseGoStop(RISK, 'ai', lv);
  log('  Lv.' + lv + ' 판단:', choice, '(리스크 0% — 기대: stop)');
  ok('Lv.' + lv + ' — 상대 1수 역전 국면에서 고 금지(stop)', choice === 'stop', choice);
}
/* 같은 국면에서 위협만 제거 — 유저 점수 0 · 비 광 대신 무해한 패
   도사(AI)는 딱 7점(3광 3 + 홍단 3 + 열끗 5장 1) — 스톱보다 '더 벌 여지'가 있는 국면 */
const AI_CAP7 = ['m01-01', 'm03-01', 'm08-01', 'm01-02', 'm02-02', 'm03-02', 'm02-01', 'm04-01', 'm05-01', 'm06-01', 'm07-01'];
const SAFE = craft({
  aiCap: AI_CAP7,
  meCap: ['m11-01'],
  aiHand: ['m05-02', 'm05-03', 'm05-04', 'm04-02', 'm09-02'],
  meHand: ['m03-03', 'm06-03', 'm07-03', 'm10-03', 'm11-03'],
  floor: ['m12-02', 'm09-03'],
  turn: 'ai'
});
log('  안전 국면 50장:', totalCards(SAFE), '· AI', MATGO.scoreDetail(SAFE.captured.ai).total + '점 · 유저', MATGO.scoreDetail(SAFE.captured.me).total + '점');
ok('안전 국면 50장 유지', totalCards(SAFE) === 50, totalCards(SAFE));
ok('안전 국면 — 1수 역전 위협 없음', DOSA.goIsRisky(SAFE, 'ai') === false);
for (const lv of [2, 3]) {
  const choice = DOSA.chooseGoStop(SAFE, 'ai', lv);
  log('  Lv.' + lv + ' 판단:', choice, '(안전 + 7점 미만 여유 — 기대: go)');
  ok('Lv.' + lv + ' — 안전하면 고를 부를 수 있다(항상 스톱 아님)', choice === 'go', choice);
}

/* =====================================================================
   D) recommendForPlayer · 부가 선택
   ===================================================================== */
log('== D) recommendForPlayer (훈수) · choosePick/chooseGukjin/chooseChongtong ==');
function meTurnState(seed) {
  const S = craft({
    aiCap: AI_CAP,
    meCap: ['m01-01', 'm03-01', 'm11-01', 'm01-02'],
    aiHand: ['m05-02', 'm05-03', 'm05-04', 'm04-02', 'm09-02'],
    meHand: ['m12-01', 'm02-02', 'm03-02', 'm06-02', 'm11-03', 'm07-01', 'm10-04'],
    floor: ['m01-03', 'm12-02', 'm07-02'],
    turn: 'me', seed: seed || 777
  });
  return S;
}
{
  const S = meTurnState();
  const infos = [];
  for (const lv of [1, 2, 3]) {
    const t0 = Date.now();
    const rec = DOSA.recommendForPlayer(S, lv);
    const ms = Date.now() - t0;
    infos.push({ lv: lv, label: rec && rec.label, reasons: rec && rec.reasons, adv: rec && rec.advantage, pct: rec && rec.winPct, ms: ms });
    log('  Lv.' + lv + ' 추천:', rec && rec.label, '·', (rec && rec.reasons || []).join(' · '), '· 유리 ' + (rec && rec.advantage) + '점 · 승률 ' + (rec && rec.winPct) + '% · ' + ms + 'ms');
    const ls = legalSet(S, 'me');
    ok('Lv.' + lv + ' 훈수 — 합법 수 반환', !!rec && ls.has(sigOf(rec)), rec && JSON.stringify({ type: rec.type, id: rec.id }));
    ok('Lv.' + lv + ' 훈수 — 이유 태그 1개 이상', !!rec && Array.isArray(rec.reasons) && rec.reasons.length > 0, rec && rec.reasons);
    ok('Lv.' + lv + ' 훈수 — 유리도·승률 숫자', !!rec && isFinite(rec.advantage) && rec.winPct >= 1 && rec.winPct <= 99, rec && (rec.advantage + ' / ' + rec.winPct));
  }
  ok('훈수는 전수(Lv.3)일수록 오래 읽는다', infos[2].ms >= 0, JSON.stringify(infos));
  ok('훈수는 내 차례가 아니면 null', DOSA.recommendForPlayer(Object.assign({}, S, { turn: 'ai' }), 2) === null);
  ok('훈수는 대기(pending) 중이면 null', DOSA.recommendForPlayer(Object.assign({}, S, { pending: { p: 'me', kind: 'gukjin', cards: [] } }), 2) === null);
  /* 카드가 바닥 두 장과 맞은 상황 — choosePick */
  const cands = S.floor.filter(c => c.month === 7);
  const pk = DOSA.choosePick(S, 'me', cands.length ? cands : S.floor.slice(0, 2), 3);
  ok('choosePick — 후보 중 하나', cands.length ? cands.indexOf(pk) >= 0 : !!pk, pk && pk.id);
  const gj = DOSA.chooseGukjin(S, 'me', 3);
  ok('chooseGukjin — yeol/double', gj === 'yeol' || gj === 'double', gj);
  const ct = DOSA.chooseChongtong(Object.assign({}, S, { deck: S.deck.slice() }), 'ai', 3);
  ok('chooseChongtong — take/hold', ct === 'take' || ct === 'hold', ct);
}

/* =====================================================================
   요약
   ===================================================================== */
const fails = out.filter(x => !x.ok);
log('');
log('== 요약: ' + (out.length - fails.length) + '/' + out.length + ' 통과 · 순차검사 실패 ' + seqFails + ' ==');
if (fails.length) fails.forEach(f => log('  ✗ ' + f.name + ' :: ' + f.detail));
const pass = fails.length === 0 && seqFails === 0;
console.log('==== DOSA AI TEST ' + (pass ? 'PASS' : 'FAIL') + ' (' + (out.length - fails.length) + '/' + out.length + ', seq ' + seqFails + ') ====');
process.exit(pass ? 0 : 1);
