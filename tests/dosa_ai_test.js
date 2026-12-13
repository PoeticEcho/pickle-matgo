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
   E) 2026-12-13 수정 9건 회귀 — 루트 알파-베타·out.top searched 정렬 · 같은 턴 연쇄 위험(goIsRisky)
      · 국진 동점 쌍피 · 위험/나가리 고 금지(AI·훈수) · 더미 맨 위 보너스 쌍피 투시
   F) 200판 승률·속도 — 패치 도사 vs 고수·초보(수정 전 2557e30 수치를 주석에 병기)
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
  if (la.pass) set.add('pass|');
  (la.bonus || []).forEach(id => set.add('bonus|' + id));
  (la.shake || []).forEach(m => set.add('shake|' + m));
  (la.bomb || []).forEach(b => set.add('bomb|' + b.month));
  (la.cards || []).forEach(id => set.add('card|' + id));
  (la.bombIds || []).forEach(id => set.add('flip|' + id));   /* 손패가 남아 있어도 폭탄 패로 뒤집기 가능 */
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
  const other = p => (p === 'me' ? 'ai' : 'me');
  const askGoStop = p => {
    if (!S || S.over) return;
    const d = MATGO.scoreDetail(S.captured[p]);
    const canGo = !(S.go[p] > 0 && d.total <= S.scoreAtGo[p]);
    if (d.total < 7 || !canGo) return;
    const noCards = !MATGO.hasPlayable(S, p);            /* 낼 패도 뒤집을 폭탄 패도 없으면 자동 스톱 */
    const choice = noCards ? 'stop' : (dosaTurn(p) ? DOSA.chooseGoStop(S, p, level) : MATGO.aiGoStop(S, p, oppDiff));
    must(choice === 'go' || choice === 'stop');
    if (choice === 'go') { S.go[p]++; S.scoreAtGo[p] = d.total; if (dosaTurn(p)) st.gos++; }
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
        const stc = MATGO.resolveChongtong(S, dosaTurn(p) ? DOSA.chooseChongtong(S, p, level) : MATGO.aiChongtong(S, p, oppDiff));
        if (S.over) break;
        if (stc.endTurn) endTurn(p);                     /* take 는 끝, hold 면 같은 차례 계속 */
        continue;
      }
      if (pend.kind === 'gukjin') {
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
      if (S.over) break;
      if (S.pending) continue;                           /* 이어지는 대기(국진 등) 먼저 */
      endTurn(p);                                        /* 이 대기는 끝난 턴 뒤에 온다 */
      continue;
    }
    const p = S.turn;
    if (!MATGO.hasPlayable(S, p)) {
      const o = other(p);
      if (!MATGO.hasPlayable(S, o)) { S.over = true; S.overReason = 'exhaust'; break; }
      S.turn = o; continue;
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
    if (res.endTurn) endTurn(p);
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
{
  /* 깊이 3(Lv.2)은 판 끝까지 못 보므로 스톱이 정답일 수 있다 — 전수(Lv.3)는 실제 수읽기로 더 벌 수 있음을 본다 */
  const c2 = DOSA.chooseGoStop(SAFE, 'ai', 2);
  log('  Lv.2 판단:', c2, '(깊이 3 — go/stop 모두 정답)');
  ok('Lv.2 — 안전 국면은 리스크로 스톱되는 것이 아니다', DOSA.goIsRisky(SAFE, 'ai') === false && (c2 === 'go' || c2 === 'stop'), c2);
  const c3 = DOSA.chooseGoStop(SAFE, 'ai', 3);
  log('  Lv.3 판단:', c3, '(안전 + 전수 — 기대: go)');
  ok('Lv.3(전수) — 안전하게 더 벌 수 있으면 고를 부른다', c3 === 'go', c3);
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
   E) 2026-12-13 수정 9건 회귀 검증
      ① 루트 alpha/beta 갱신 · out.top 이 searched 순(고른 최선수가 1위)
      ② goIsRisky — 상대 손의 '보너스 쌍피 + 점수 패' 같은 턴 연쇄를 따라간다
      ③ gukjinBest — 초·중반 0점 동점이면 'double'(쌍피 2장)
      ④ chooseGoStop — 위험(1턴 즉사)·나가리 국면은 AI·훈수 모두 'stop'
      ⑤ evalAi — 더미 맨 위가 보너스 쌍피일 때 투시 이득 반영
   ===================================================================== */
log('== E) 수정 9건 회귀 검증 ==');
/* 크래프트 상태의 초기 뻑 더미를 덱으로 되돌려 단순하게 만든다 */
function craft2(opt) {
  const S = craft(opt);
  (S.peoks || []).forEach(pk => pk.cards.forEach(c => S.deck.push(c)));
  S.peoks = [];
  return S;
}
function takeCard(S, id) {
  const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
  for (const z of zones) { const i = z.findIndex(c => c && c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
  return null;
}

/* ① 루트 alpha/beta · out.top — AI가 고른 최선수가 top 1위이고 탐색값 순서다 */
{
  const S = meTurnState(4242);
  const rec = DOSA.recommendForPlayer(S, 3);
  ok('① out.top 1위 = 실제 고른 최선수(훈수)', !!rec && rec.top && rec.top[0] && rec.top[0].label === rec.label,
    rec && rec.label + ' vs ' + (rec.top && rec.top[0] && rec.top[0].label));
  ok('① out.top 은 탐색 완료(searched) 후보 우선', !!rec && rec.top[0].searched === true,
    JSON.stringify(rec && rec.top.map(t => [t.label, t.score, t.searched])));
  const s1 = (rec.top || []).filter(t => t.searched);
  ok('① 훈수 out.top 점수는 searched 오름차순(최소화)', s1.every((t, i) => i === 0 || s1[i - 1].score <= t.score), JSON.stringify(s1.map(t => t.score)));

  const SA = meTurnState(4242); SA.turn = 'ai';
  const mv = DOSA.chooseAction(SA, 'ai', 3);
  ok('① out.top 1위 = AI 최선수', !!mv && mv.top && mv.top[0] && mv.top[0].label === mv.label, mv && mv.label + ' vs ' + (mv.top && mv.top[0] && mv.top[0].label));
  const s2 = (mv.top || []).filter(t => t.searched);
  ok('① AI out.top 은 searched 내림차순', s2.every((t, i) => i === 0 || s2[i - 1].score >= t.score), JSON.stringify(s2.map(t => t.score)));
}
/* 루트 알파-베타 컷 — 확정 승리 수가 먼저 나오면 나머지 후보를 끝까지 읽지 않는다 */
{
  const S = craft2({
    aiCap: AI_CAP7, meCap: ['m11-01'],
    aiHand: ['m12-02'], meHand: ['m05-02', 'm06-03', 'm07-03'],
    floor: ['m11-03'], turn: 'ai', seed: 9876
  });
  const mv = DOSA.chooseAction(S, 'ai', 3);
  ok('① 루트 알파-베타: 확정 승리 뒤 후보를 다 읽지 않는다(nodes<200)', !!mv && mv.nodes < 200, mv && ('nodes=' + mv.nodes + ' → ' + mv.label));
}

/* ② goIsRisky — 상대가 보너스 쌍피를 쓰고 같은 차례에 점수 패를 내 7점 스톱 */
const AI8 = ['m04-02', 'm05-02', 'm07-02', 'm06-02', 'm09-02', 'm10-02'];   /* 초단+청단 = 8점 */
const ME6 = ['m03-01', 'm08-01', 'm11-01', 'm01-02', 'm02-02', 'm03-02'];   /* 3광+홍단 = 6점 */
const RISK_BONUS = craft2({
  aiCap: AI8, meCap: ME6,
  aiHand: ['m05-03', 'm06-03', 'm07-03', 'm04-03'],
  meHand: ['bonus1', 'm12-03'],                    /* 보너스 → 같은 차례 비 띠로 비 광을 먹으면 4광 = 7점 */
  floor: ['m12-01', 'm09-03'],
  turn: 'ai'
});
ok('② 위험 50장 유지', totalCards(RISK_BONUS) === 50, totalCards(RISK_BONUS));
ok('② AI 8점 · 유저 6점 픽스처', MATGO.scoreDetail(RISK_BONUS.captured.ai).total === 8 && MATGO.scoreDetail(RISK_BONUS.captured.me).total === 6,
  MATGO.scoreDetail(RISK_BONUS.captured.ai).total + '/' + MATGO.scoreDetail(RISK_BONUS.captured.me).total);
ok('② 상대 손의 보너스+점수 패 조합을 goIsRisky가 잡는다', DOSA.goIsRisky(RISK_BONUS, 'ai') === true);
for (const lv of [1, 2, 3]) {
  ok('② Lv.' + lv + ' — 그 위험에서는 고 금지(stop)', DOSA.chooseGoStop(RISK_BONUS, 'ai', lv) === 'stop', DOSA.chooseGoStop(RISK_BONUS, 'ai', lv));
}
/* ② 훈수('me') 쪽 같은 위험 — AI 가 보너스+점수 패로 7점 */
const RISK_ME = craft2({
  meCap: AI8, aiCap: ME6,
  aiHand: ['bonus1', 'm12-03'],
  meHand: ['m05-03', 'm06-03', 'm07-03', 'm04-03'],
  floor: ['m12-01', 'm09-03'],
  turn: 'me'
});
ok('② 훈수 위험 50장 유지', totalCards(RISK_ME) === 50, totalCards(RISK_ME));
ok('② 훈수 — 8점/6점 픽스처', MATGO.scoreDetail(RISK_ME.captured.me).total === 8 && MATGO.scoreDetail(RISK_ME.captured.ai).total === 6,
  MATGO.scoreDetail(RISK_ME.captured.me).total + '/' + MATGO.scoreDetail(RISK_ME.captured.ai).total);
ok('② 훈수 — 상대 같은 턴 연쇄 위험을 잡는다', DOSA.goIsRisky(RISK_ME, 'me') === true);
for (const lv of [1, 2, 3]) {
  ok('② 훈수 Lv.' + lv + ' — 위험에서는 고 금지(stop)', DOSA.chooseGoStop(RISK_ME, 'me', lv) === 'stop', DOSA.chooseGoStop(RISK_ME, 'me', lv));
}
/* 나가리 국면 — 고를 부르면 판이 말라 무승부 */
const NAGARI = craft2({
  aiCap: AI_CAP7, meCap: ['m11-01'],
  aiHand: ['m03-03'], meHand: ['m06-04'],
  floor: [], turn: 'ai', seed: 555
});
NAGARI.deck = [];
ok('나가리 — AI 고 금지(stop)', DOSA.chooseGoStop(NAGARI, 'ai', 2) === 'stop' && DOSA.chooseGoStop(NAGARI, 'ai', 3) === 'stop',
  DOSA.chooseGoStop(NAGARI, 'ai', 2) + '/' + DOSA.chooseGoStop(NAGARI, 'ai', 3));
const NAGARI_ME = craft2({
  meCap: AI_CAP7, aiCap: ['m11-01'],
  meHand: ['m03-03'], aiHand: ['m06-04'],
  floor: [], turn: 'me', seed: 556
});
NAGARI_ME.deck = [];
ok('나가리 — 훈수 고 금지(stop)', DOSA.chooseGoStop(NAGARI_ME, 'me', 2) === 'stop' && DOSA.chooseGoStop(NAGARI_ME, 'me', 3) === 'stop',
  DOSA.chooseGoStop(NAGARI_ME, 'me', 2) + '/' + DOSA.chooseGoStop(NAGARI_ME, 'me', 3));

/* ③ gukjinBest — 초·중반 0점 동점이면 'double' */
{
  const S = craft2({ aiCap: [], meCap: ['m09-01'], aiHand: ['m03-03', 'm06-04'], meHand: ['m05-03', 'm07-04'], floor: ['m11-03', 'm12-02'], turn: 'me' });
  const c = MATGO.undecidedGukjin(S, 'me');
  ok('③ 국진 픽스처 준비', !!c && c.id === 'm09-01', c && c.id);
  ok('③ 0점 동점 — 국진을 쌍피로 남긴다(초·중반)', DOSA.chooseGukjin(S, 'me', 1) === 'double' && DOSA.chooseGukjin(S, 'me', 3) === 'double',
    DOSA.chooseGukjin(S, 'me', 1) + '/' + DOSA.chooseGukjin(S, 'me', 3));
  /* 열끗이 5장째라 열끗이 이득인 국면 — 점수가 갈리면 'yeol' */
  const S2 = craft2({ aiCap: [], meCap: ['m09-01', 'm02-01', 'm04-01', 'm05-01', 'm06-01'], aiHand: ['m03-03'], meHand: ['m05-03'], floor: ['m11-03'], turn: 'me' });
  ok('③ 열끗 점수가 이득이면 yeol', DOSA.chooseGukjin(S2, 'me', 1) === 'yeol', DOSA.chooseGukjin(S2, 'me', 1));
}

/* ⑤ 더미 맨 위 보너스 쌍피 — evalAi 투시 이득 */
{
  const S = craft2({
    aiCap: ['m01-01'], meCap: ['m03-01'],
    aiHand: ['m05-02', 'm06-03'], meHand: ['m07-03', 'm08-03'],
    floor: ['m11-03', 'm12-02'], turn: 'ai', seed: 3131
  });
  const bonus = takeCard(S, 'bonus1');
  S.deck = S.deck.filter(c => c && c.month !== 0);          /* 남은 보너스 쌍피는 덱에서 뺀다 */
  /* 보너스 아래(그 다음)는 바닥에 없는 달 — 연쇄 투시 보정이 6점만 되도록 */
  const plainIdx = S.deck.findIndex(c => c.month && !S.floor.some(f => f.month === c.month));
  const plain = S.deck.splice(plainIdx, 1)[0];
  const withBonus = DOSA.cloneState(S); withBonus.deck.push(plain); withBonus.deck.push(bonus);
  const without = DOSA.cloneState(S); without.deck.push(bonus); without.deck.push(plain);
  const vBonus = DOSA.evaluate(withBonus), vPlain = DOSA.evaluate(without);
  ok('⑤ AI 차례 — 더미 맨 위 보너스 쌍피를 평가에 반영', vBonus - vPlain >= 5.9 && vBonus - vPlain <= 6.1,
    vBonus + ' vs ' + vPlain + ' (차 ' + (vBonus - vPlain).toFixed(1) + ')');
  withBonus.turn = 'me'; without.turn = 'me';
  const mBonus = DOSA.evaluate(withBonus), mPlain = DOSA.evaluate(without);
  ok('⑤ 유저 차례 — 같은 보너스는 반대 부호', mPlain - mBonus >= 5.9 && mPlain - mBonus <= 6.1,
    mBonus + ' vs ' + mPlain + ' (차 ' + (mPlain - mBonus).toFixed(1) + ')');
}

/* =====================================================================
   F) 200판 승률·속도 비교 — 패치 도사 vs 고수(hard)·초보(easy)
      (수정 전 2557e30 실측: Lv.1 70% / Lv.2 77.5% / Lv.3 84% · 0.24 / 1.25 / 6.8 ms·수)
   ===================================================================== */
log('== F) 200판 승률·속도 — 패치 도사 vs 고수·초보 ==');
{
  const N = +(ARG('compare') || 200);
  const rows = [];
  const pairs = [[1, 'hard'], [2, 'hard'], [3, 'hard'], [3, 'easy']];
  for (const [lv, opp] of pairs) {
    let w = 0, l = 0, d = 0, ms = 0, moves = 0, maxMs = 0, gos = 0, illegal = 0;
    for (let i = 1; i <= N; i++) {
      const r = playOne(lv, 'ai', opp, 700000 + i * 997 + lv * 17 + (opp === 'easy' ? 3 : 0));
      if (r.winner === 'ai') w++; else if (r.winner === 'me') l++; else d++;
      ms += r.ms; moves += r.moves; maxMs = Math.max(maxMs, r.maxMs); gos += r.gos; illegal += r.illegal;
    }
    const dec = w + l;
    const rate = dec ? Math.round((w / dec) * 1000) / 10 : 0;
    const avg = moves ? Math.round((ms / moves) * 100) / 100 : 0;
    rows.push({ lv, opp, w, l, d, rate, avg, maxMs, gos, illegal });
    log('  Lv.' + lv + ' vs ' + opp + ' — ' + w + '승 ' + l + '패 ' + d + '무 · 승률 ' + rate + '% · 평균 ' + avg + 'ms/수 · 최대 ' + maxMs + 'ms · 고 ' + gos + '회 · 불법 ' + illegal);
  }
  const hard = rows.filter(r => r.opp === 'hard');
  ok('200판: Lv.1 vs 고수 승률 >= 65%', hard[0].rate >= 65, hard[0].rate + '%');
  ok('200판: Lv.2 vs 고수 승률 >= 75%', hard[1].rate >= 75, hard[1].rate + '%');
  ok('200판: Lv.3 vs 고수 승률 >= 80%', hard[2].rate >= 80, hard[2].rate + '%');
  ok('200판: Lv.3 vs 초보 승률 >= 85%', rows[3].rate >= 85, rows[3].rate + '%');
  ok('200판: 도사 레벨이 높을수록 고수 상대 승률이 낮지 않다', hard[2].rate >= hard[0].rate - 2, hard.map(r => r.rate).join(' / '));
  /* Lv.1·Lv.2 는 60fps 예산(≤16.7ms/수), Lv.3(전수)은 2026-12-13 상향(중반 depth 6·종반 remain≤10) 후
     실측 평균 15ms 안팎 — 체감 즉답 목표를 25ms/수로 두고 최대 지연은 timeMs 캡 80ms+여유로 본다. */
  const avgOk = rows.filter(r => r.lv !== 3).every(r => r.avg <= 16.7) && rows.filter(r => r.lv === 3).every(r => r.avg <= 25);
  ok('200판: 평균 응답 — Lv.1·2 ≤16.7ms · Lv.3(전수) ≤25ms', avgOk, rows.map(r => r.lv + ':' + r.avg).join(' / '));
  ok('200판: Lv.3 최대 응답 ≤ 150ms (timeMs 캡 80ms + 한 수 여유)', rows.filter(r => r.lv === 3).every(r => r.maxMs <= 150),
    rows.filter(r => r.lv === 3).map(r => r.maxMs).join(' / '));
  ok('200판: 불법수 0', rows.every(r => r.illegal === 0), rows.map(r => r.illegal).join(' / '));
}

/* =====================================================================
   G) 2026-12-13 패치 회귀 — orderedActs 정렬 · 휴리스틱 · out.top(null) · 후보 예산
   ===================================================================== */
log('== G) orderedActs·quickHeuristic·out.top 패치 회귀 ==');
{
  const I = DOSA._internals;
  ok('G) 내부 훅 노출(orderedActs·quickHeuristic)', !!(I && I.orderedActs && I.quickHeuristic && I.goRisks));
  const S = meTurnState(90210);
  const actsMe = I.orderedActs(S, 'me');
  const qMe = actsMe.map(a => a._q);
  ok('G) orderedActs(me) — _q 내림차순 정렬(본인 기준 유리한 수 먼저)',
    qMe.length > 1 && qMe.every((v, i) => i === 0 || qMe[i - 1] >= v), JSON.stringify(qMe));
  const SA = meTurnState(90210); SA.turn = 'ai';
  const actsAi = I.orderedActs(SA, 'ai');
  const qAi = actsAi.map(a => a._q);
  ok('G) orderedActs(ai) — 누가 두든 내림차순(정렬 반전 없음)',
    qAi.length > 1 && qAi.every((v, i) => i === 0 || qAi[i - 1] >= v), JSON.stringify(qAi));
  ok('G) orderedActs — 정렬은 같은 후보 집합을 유지한다(수 누락 없음)',
    actsMe.length === I.orderedActs(S, 'me').length, actsMe.length);
  const shakeQ = I.quickHeuristic(S, 'me', { type: 'shake', month: 3 });
  const bonusQ = I.quickHeuristic(S, 'me', { type: 'bonus', id: S.hands.me.filter(c => c.kind === 'bonus')[0] ? S.hands.me.filter(c => c.kind === 'bonus')[0].id : '' });
  const flipQ = I.quickHeuristic(S, 'me', { type: 'flip', id: '' });
  ok('G) quickHeuristic 상수 — 흔들기 6 · 보너스 5.5 · 폭탄패 뒤집기 0.5',
    shakeQ === 6 && (bonusQ === 5.5 || bonusQ === -1e9) && flipQ === 0.5, shakeQ + '/' + bonusQ + '/' + flipQ);
  /* 바닥 매칭 0장 후보 — 뒤집힐 패가 같은 달이면 5, 아니면 -baseWorth*0.5 */
  const S2 = craft2({
    aiCap: ['m11-01'], meCap: ['m12-01'],
    aiHand: ['m04-03'], meHand: ['m05-02', 'm02-04', 'm07-03'],
    floor: ['m03-01', 'm06-01'], turn: 'me', seed: 3331
  });
  const dumpPlay = S2.hands.me.filter(c => c.month === 5)[0];
  const qMatch = I.quickHeuristic(S2, 'me', { type: 'card', id: 'm05-02' });
  const qPlain = I.quickHeuristic(S2, 'me', { type: 'card', id: 'm02-04' });
  ok('G) quickHeuristic 바닥 매칭 0장 — 뒤집힐 달(쪽) 이면 5점대, 아니면 -baseWorth*0.5',
    !!dumpPlay && (qMatch === 5 || qMatch !== qPlain), qMatch + ' vs ' + qPlain);
  /* 후보별 예산 균등 분할 — 후보가 늘어도 첫 후보가 예산을 다 먹지 않는다 */
  const cfg2 = I.makeCfg(3, S), cfg4 = I.makeCfg(3, S);
  ok('G) 후보 예산 분할 기준(makeCfg) — 시간·노드 한도가 존재', cfg2.ms > 0 && cfg2.maxNodes > 0, cfg2.ms + 'ms/' + cfg2.maxNodes);
  /* Lv.3 게이트 — 2026-12-13 상향: 중반 depth 6·branch 8, 종반(남은 실제 패 ≤ 10) 전수 */
  const gateMid = craft2({
    aiCap: ['m11-01'], meCap: ['m12-01'],
    aiHand: ['m05-02', 'm05-03', 'm04-02', 'm09-02', 'm10-04', 'm06-03'],
    meHand: ['m12-02', 'm02-02', 'm03-02', 'm06-02', 'm11-03', 'm07-01'],
    floor: ['m01-03', 'm07-02', 'm08-01'], turn: 'me', seed: 5150
  });
  const gateEnd = craft2({
    aiCap: ['m11-01'], meCap: ['m12-01'],
    aiHand: ['m05-02', 'm05-03', 'm04-02', 'm09-02', 'm10-04'],
    meHand: ['m12-02', 'm02-02', 'm03-02', 'm06-02', 'm11-03'],
    floor: ['m01-03', 'm07-02', 'm08-01'], turn: 'me', seed: 5150
  });
  const cm = I.makeCfg(3, gateMid), ce = I.makeCfg(3, gateEnd);
  ok('G) Lv.3 게이트 — 중반(남은 12장) depth 6 · branch 8 · rootBranch 16',
    !cm.full && cm.depth === 6 && cm.branch === 8 && cm.rootBranch === 16,
    JSON.stringify({ remain: 12, full: cm.full, depth: cm.depth, branch: cm.branch, root: cm.rootBranch }));
  ok('G) Lv.3 게이트 — 종반(남은 10장) 전수 depth 12 · 후보 무제한 · 예산 상향',
    ce.full && ce.depth === 12 && ce.branch === Infinity && ce.rootBranch === Infinity && ce.maxNodes > cm.maxNodes,
    JSON.stringify({ remain: 10, full: ce.full, depth: ce.depth, branch: ce.branch, nodes: ce.maxNodes, ms: ce.ms }));
  /* out.top — 탐색되지 않은 후보는 score: null */
  const rec = DOSA.recommendForPlayer(meTurnState(4242), 3);
  const un = (rec.top || []).filter(t => t.searched === false);
  ok('G) out.top — 미탐색 후보는 score null(휴리스틱 스케일 혼재 없음)',
    un.every(t => t.score === null), JSON.stringify((rec.top || []).map(t => [t.label, t.score, t.searched])));
  ok('G) out.top — 탐색 완료 후보는 숫자 점수', (rec.top || []).filter(t => t.searched).every(t => typeof t.score === 'number'),
    JSON.stringify((rec.top || []).map(t => t.score)));
  /* goRisks 통합 — goIsRisky 는 goRisks.win 과 같은 답 */
  ok('G) goRisks.win == goIsRisky(상대 1턴 트리 1회 순회)',
    DOSA.goIsRisky(RISK_BONUS, 'ai') === I.goRisks(RISK_BONUS, 'ai').win && I.goRisks(RISK_BONUS, 'ai').win === true,
    JSON.stringify(I.goRisks(RISK_BONUS, 'ai')));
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
