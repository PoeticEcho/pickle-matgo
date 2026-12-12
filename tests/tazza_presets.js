/* 피클 맞고 — 전설의 타짜 형님 20종 전수 분기 검증
   사용: node tests/tazza_presets.js [--quiet] [--only=ai-05] [--no-memo]
     · aiFirst 10종 + playerFirst 10종 + 극한 보스 2종 = 22종을 하나씩 놓고
       유저가 둘 수 있는 **모든 수**(패 내기·보너스·흔들기·폭탄/수류탄·바닥 선택·국진·고/스톱)를
       끝까지 탐색해 타짜가 100% 이기는지(유저 최종 점수 0점) 확인한다.
     · 타짜는 프리셋 수순(aiPlan)대로 두고, 국면이 어긋나면 hard AI 판단을 쓴다.
     · 같은 국면은 한 번만 계산한다(상태 메모) — 순서만 다른 같은 판을 다시 풀지 않는다.
     · 매 단계 50장 보존 불변식(보너스 쌍피 포함)을 함께 확인한다.
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const TAZZA = require(path.join(__dirname, '..', 'tazza-presets.js'));

const QUIET = process.argv.includes('--quiet');
const NO_MEMO = process.argv.includes('--no-memo');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '';
const MAX_PATHS = +(process.env.MATGO_MAX_PATHS || 20000000);

const out = [];
const ok = (name, cond, detail) => { out.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) }); };
const other = p => (p === 'me' ? 'ai' : 'me');

/* ---------------- 상태 복제 ---------------- */
function cloneVal(v) {
  if (!v || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(cloneVal);
  const o = {};
  for (const k in v) o[k] = cloneVal(v[k]);
  return o;
}
function cloneS(S) {
  const o = {};
  for (const k in S) {
    if (k === 'preset') { o[k] = S[k]; continue; }        /* 프리셋 정의는 공유(읽기 전용) */
    if (k === 'log') { o[k] = []; continue; }
    o[k] = cloneVal(S[k]);
  }
  return o;
}
function cardCount(S) {
  let n = S.deck.length + S.floor.length + S.hands.me.filter(c => c.kind !== 'bomb').length +
    S.hands.ai.filter(c => c.kind !== 'bomb').length + S.captured.me.length + S.captured.ai.length;
  S.peoks.forEach(pk => { n += pk.cards.length; });
  if (S.pending && S.pending.flipCard) n += 1;
  return n;
}
function canAct(S, p) {
  if (MATGO.realCount(S, p) > 0) return true;
  return S.hands[p].some(c => c.kind === 'bomb') && S.deck.length > 0;
}
/* 같은 국면인지 가리는 키 — 손패·먹은 패는 순서 무관, 더미는 순서까지 본다 */
function stateKey(S) {
  const cl = c => c.id + (c.gukjinAs ? ':' + c.gukjinAs : '');
  const ids = l => (l || []).map(cl).sort().join(',');
  const pl = l => (l || []).map(c => c.id + (c.by ? '@' + c.by + c.turn : '')).sort().join(',');
  const pen = S.pending ? [S.pending.kind, S.pending.p, S.pending.month || '', S.pending.flipCard ? S.pending.flipCard.id : '', ids(S.pending.cards || [])].join(':') : '';
  return [
    S.turn, S.turnNo, S.over ? 'O' + S.overReason + S.winner : '',
    S.presetIdx, S.presetBonusDone ? 1 : 0, S.presetShakeDone ? 1 : 0, S.presetMoveDone ? 1 : 0,
    S.presetActiveStep ? (S.presetActiveStep.turn || 0) : 0,
    S.go.me, S.go.ai, S.scoreAtGo.me, S.scoreAtGo.ai, S.played.me, S.played.ai,
    S.ttadakDone ? 1 : 0, S.peokCount.me, S.peokCount.ai, (S.peokStack.me || 0) + '/' + (S.peokStack.ai || 0),
    S.shakeN.me, S.shakeN.ai, S.bombN.me, S.bombN.ai,
    (S.shaken.me || []).join('+'), (S.shaken.ai || []).join('+'), (S.held.me || []).join('+'), (S.held.ai || []).join('+'),
    S.deck.map(c => c.id).join(','),
    ids(S.hands.me), ids(S.hands.ai), pl(S.floor), ids(S.captured.me), ids(S.captured.ai),
    S.peoks ? S.peoks.map(pk => pk.month + ':' + ids(pk.cards)).join(';') : '',
    pen
  ].join('|');
}

/* ---------------- 타짜(프리셋) 진행 ---------------- */
function aiGoStop(S) {
  const d = MATGO.scoreDetail(S.captured.ai);
  if (d.total < 7) return;
  const canGo = !(S.go.ai > 0 && d.total <= S.scoreAtGo.ai);
  if (!canGo) return;
  const choice = !MATGO.realCount(S, 'ai') ? 'stop' : MATGO.aiGoStop(S, 'ai');
  if (choice === 'go') { S.go.ai++; S.scoreAtGo.ai = d.total; }
  else {
    S.over = true; S.overReason = 'stop'; S.winner = 'ai';
    S.result = MATGO.settle(S, 'ai', 'stop', {});
  }
}
function resolveAiPending(S) {
  const pend = S.pending;
  if (pend.kind === 'chongtong') { MATGO.resolveChongtong(S, MATGO.aiChongtong(S, 'ai')); return; }
  if (pend.kind === 'gukjin') { MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, 'ai')); return; }
  MATGO.resolvePick(S, MATGO.aiPendingPick(S, 'ai', pend.cards).id);
}
function exhaust(S) { S.over = true; S.overReason = 'exhaust'; S.winner = null; S.result = { type: 'nagari' }; }

/* ---------------- 유저가 고를 수 있는 모든 수 ---------------- */
function userActions(S) {
  const a = MATGO.legalActions(S, 'me');
  if (!a) return [];
  if (a.flipOnly) return [{ type: 'flip', id: a.bombIds[0] }];
  if (a.pass) return [{ type: 'pass' }];
  const acts = [];
  (a.bonus || []).forEach(id => acts.push({ type: 'bonus', id }));
  (a.cards || []).forEach(id => {
    const c = S.hands.me.filter(x => x.id === id)[0];
    const ms = c ? S.floor.filter(f => f.month === c.month) : [];
    if (ms.length === 2) ms.forEach(m => acts.push({ type: 'card', id, pick: m.id }));
    else acts.push({ type: 'card', id });
  });
  (a.shake || []).forEach(m => acts.push({ type: 'shake', month: m }));
  (a.bomb || []).forEach(b => acts.push({ type: 'bomb', month: b.month }));
  return acts;
}

/* ---------------- 결과 집계 ---------------- */
function newStats() {
  return {
    paths: 0, aiWin: 0, userWin: 0, draw: 0, stuck: 0, rejected: 0,
    maxUserScore: 0, maxUserPi: 0, minPts: Infinity, maxPts: -Infinity,
    depths: 0, invariantFail: 0, maxAiGo: 0
  };
}
function merge(a, b) {
  a.paths += b.paths; a.aiWin += b.aiWin; a.userWin += b.userWin; a.draw += b.draw;
  a.stuck += b.stuck; a.rejected += b.rejected; a.invariantFail += b.invariantFail;
  a.maxUserScore = Math.max(a.maxUserScore, b.maxUserScore);
  a.maxUserPi = Math.max(a.maxUserPi, b.maxUserPi);
  a.depths = Math.max(a.depths, b.depths);
  a.minPts = Math.min(a.minPts, b.minPts);
  a.maxPts = Math.max(a.maxPts, b.maxPts);
  a.maxAiGo = Math.max(a.maxAiGo, b.maxAiGo);
  return a;
}
function leaf(S, depth) {
  const st = newStats();
  st.paths = 1;
  st.depths = depth;
  const md = MATGO.scoreDetail(S.captured.me);
  st.maxUserScore = md.total;
  st.maxUserPi = md.pi;
  st.maxAiGo = S.go.ai || 0;
  if (S.overReason === 'stuck' || S.overReason === 'guard') st.stuck++;
  else if (!S.winner) st.draw++;
  else if (S.winner === 'ai') {
    st.aiWin++;
    if (S.result && S.result.pts != null) { st.minPts = S.result.pts; st.maxPts = S.result.pts; }
  } else st.userWin++;
  if (cardCount(S) !== 50) st.invariantFail++;
  return st;
}

/* ---------------- 탐색 ---------------- */
function makeCtx() { return { memo: new Map(), nodes: 0 }; }

function visit(S, ctx, depth) {
  ctx.nodes++;
  const r = advance(S, ctx, depth);
  if (r.type === 'over') return leaf(S, depth);
  let key = '';
  if (!NO_MEMO) {
    key = stateKey(S);
    const hit = ctx.memo.get(key);
    if (hit) return hit;
  }
  let res;
  if (r.type === 'pending') res = branchPending(S, ctx, depth);
  else res = branchUserTurn(S, ctx, depth);
  if (key) ctx.memo.set(key, res);
  return res;
}

function advance(S, ctx, depth) {
  let guard = 0;
  while (guard++ < 400) {
    if (cardCount(S) !== 50) { S.over = true; S.overReason = 'stuck'; return { type: 'over' }; }
    if (S.over) return { type: 'over' };
    if (S.pending) {
      if (S.pending.p === 'ai') { resolveAiPending(S); continue; }
      return { type: 'pending', ended: false };
    }
    const p = S.turn;
    if (!canAct(S, p)) {
      const o = other(p);
      if (!canAct(S, o)) { exhaust(S); return { type: 'over' }; }
      S.turn = o;
      continue;
    }
    if (p === 'me') return { type: 'user' };
    const act = MATGO.presetAction(S, 'ai');
    if (!act) { S.over = true; S.overReason = 'stuck'; return { type: 'over' }; }
    const st = MATGO.play(S, 'ai', act, { autoPick: c => MATGO.aiPendingPick(S, 'ai', c) });
    if (!st.events.length && !st.pending) { S.over = true; S.overReason = 'stuck'; return { type: 'over' }; }
    if (st.pending) continue;
    if (st.endTurn) {
      aiGoStop(S);
      if (!S.over) S.turn = 'me';
    }
  }
  S.over = true; S.overReason = 'guard';
  return { type: 'over' };
}

function branchUserTurn(S, ctx, depth) {
  const acc = newStats();
  const acts = userActions(S);
  if (!acts.length) { S.over = true; S.overReason = 'stuck'; return merge(acc, leaf(S, depth)); }
  for (const a of acts) {
    const S2 = cloneS(S);
    const st = MATGO.play(S2, 'me', a, null);
    if (!st.events.length && !st.pending) { acc.rejected++; continue; }
    merge(acc, afterUserAction(S2, st, ctx, depth + 1, !!st.endTurn));
  }
  return acc;
}

/* 유저 선택 대기(국진·뒤집은 패 선택·총통) — 가능한 선택을 모두 갈라 본다 */
function branchPending(S, ctx, depth) {
  const pend = S.pending;
  const acc = newStats();
  if (!pend) return merge(acc, visit(S, ctx, depth));
  if (pend.kind === 'chongtong') {
    const St = cloneS(S); MATGO.resolveChongtong(St, 'take'); merge(acc, leaf(St, depth));
    const Sh = cloneS(S); MATGO.resolveChongtong(Sh, 'hold'); merge(acc, visit(Sh, ctx, depth));
    return acc;
  }
  if (pend.kind === 'gukjin') {
    ['yeol', 'double'].forEach(mode => {
      const S2 = cloneS(S);
      MATGO.resolveGukjin(S2, mode);
      merge(acc, afterUserAction(S2, { events: [], pending: null, endTurn: true }, ctx, depth + 1, true));
    });
    return acc;
  }
  pend.cards.slice().forEach(c => {
    const S2 = cloneS(S);
    const r = MATGO.resolvePick(S2, c.id);
    merge(acc, afterUserAction(S2, { events: [], pending: r.pending || null, endTurn: r.endTurn }, ctx, depth + 1, !!r.endTurn));
  });
  return acc;
}

function afterUserAction(S, st, ctx, depth, ended) {
  if (S.over) return leaf(S, depth);
  if (st.pending) return branchPending(S, ctx, depth);
  if (!ended) return visit(S, ctx, depth);
  const d = MATGO.scoreDetail(S.captured.me);
  if (d.total >= 7) {
    const acc = newStats();
    const canGo = !(S.go.me > 0 && d.total <= S.scoreAtGo.me);
    if (canGo) {
      const Sg = cloneS(S);
      Sg.go.me++; Sg.scoreAtGo.me = d.total; Sg.turn = 'ai';
      merge(acc, visit(Sg, ctx, depth));
    }
    const Ss = cloneS(S);
    Ss.over = true; Ss.overReason = 'stop'; Ss.winner = 'me';
    Ss.result = MATGO.settle(Ss, 'me', 'stop', {});
    merge(acc, leaf(Ss, depth));
    return acc;
  }
  S.turn = 'ai';
  return visit(S, ctx, depth);
}

/* ---------------- ① 프리셋 데이터 무결성 ---------------- */
(function () {
  const all = TAZZA.every();
  ok('프리셋 20종(aiFirst 10 · playerFirst 10) + 극한 보스 2종', TAZZA.aiFirst.length === 10 && TAZZA.playerFirst.length === 10 && TAZZA.extreme.length === 2, TAZZA.aiFirst.length + '+' + TAZZA.playerFirst.length + '+' + TAZZA.extreme.length);
  const deckIds = MATGO.buildDeck(true).map(c => c.id);
  const bad = [];
  all.forEach(P => {
    const cards = [].concat(P.floor, P.handAi, P.handPlayer, P.deck);
    const uniq = new Set(cards);
    if (cards.length !== 50 || uniq.size !== 50) bad.push(P.id + ':cards');
    if (P.floor.length !== 8 || P.handAi.length !== 10 || P.handPlayer.length !== 10 || P.deck.length !== 22) bad.push(P.id + ':zones');
    if (deckIds.some(id => !uniq.has(id))) bad.push(P.id + ':missing');
    const tail = P.deck.slice(-(P.drawOrder || []).length).reverse();
    if ((P.drawOrder || []).length && tail.join(',') !== P.drawOrder.join(',')) bad.push(P.id + ':order');
    if (P.variant !== 'extreme' && P.first !== (P.variant === 'aiFirst' ? 'ai' : 'player')) bad.push(P.id + ':first');
    if (!P.aiPlan || !P.aiPlan.length) bad.push(P.id + ':plan');
  });
  ok('프리셋 22종: 50장 불변식 · 구역 크기 · 드로우 순서 · 선공 일치', bad.length === 0, bad.slice(0, 8).join(' '));
  const S = MATGO.createGame({ preset: TAZZA.aiFirst[0] });
  ok('createGame(preset): 바닥 8 · 손패 10+10 · 더미 22', S.floor.length === 8 && S.hands.me.length === 10 && S.hands.ai.length === 10 && S.deck.length === 22,
    [S.floor.length, S.hands.me.length, S.hands.ai.length, S.deck.length].join('/'));
  ok('createGame(preset): 선공·차례 반영', S.first === 'ai' && S.turn === 'ai', S.first + '/' + S.turn);
  ok('createGame(preset): 50장 보존', cardCount(S) === 50, cardCount(S));
  ok('createGame(preset): 첫 뒤집기 = drawOrder[0]', S.deck[S.deck.length - 1].id === TAZZA.aiFirst[0].drawOrder[0], S.deck[S.deck.length - 1].id);
  const Sp = MATGO.createGame({ preset: TAZZA.playerFirst[0] });
  ok('createGame(preset): 유저 선공 세트', Sp.first === 'me' && Sp.turn === 'me', Sp.first + '/' + Sp.turn);
  ok('preset 이 없으면 기존 무작위 배분 그대로', !MATGO.createGame({ first: 'me' }).preset, 'no preset');
  ok('레퍼토리 5종 · 선공별 선택', TAZZA.REPERTOIRE.length === 5 && TAZZA.pickTazzaPreset(TAZZA, 'ai', 0).variant === 'aiFirst' && TAZZA.pickTazzaPreset(TAZZA, 'player', 0).variant === 'playerFirst',
    JSON.stringify(TAZZA.REPERTOIRE) + ' ' + TAZZA.pickTazzaPreset(TAZZA, 'ai', 4).id + '/' + TAZZA.pickTazzaPreset(TAZZA, 'player', 4).id);
  ok('단계(1~10) 선택 — 선공별 세트', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(n => TAZZA.byStage('ai', n) && TAZZA.byStage('player', n) &&
    TAZZA.byStage('ai', n).stage === n && TAZZA.byStage('player', n).stage === n &&
    TAZZA.byStage('ai', n).first === 'ai' && TAZZA.byStage('player', n).first === 'player'), 'all stages');
  ok('극한 보스 2종 — 선공별 7고·6고', TAZZA.extremeBoss('ai').id === 'boss-7go-ai-first' && TAZZA.extremeBoss('player').id === 'boss-6go-player-first',
    TAZZA.extremeBoss('ai').title + ' / ' + TAZZA.extremeBoss('player').title);
  ok('884,736점 쇼케이스 — 36단계 · 16,384배', TAZZA.showcase.pts === 884736 && TAZZA.showcase.result.totalMultiplier === 16384 && TAZZA.showcase.steps.length === 36,
    TAZZA.showcase.pts + ' · ×' + TAZZA.showcase.result.totalMultiplier + ' · ' + TAZZA.showcase.steps.length + '단계');
  ok('레퍼토리에 극한 보스는 넣지 않는다', TAZZA.REPERTOIRE.every(n => n >= 1 && n <= 10) && !TAZZA.REPERTOIRE.some(n => String(n).indexOf('boss') === 0), JSON.stringify(TAZZA.REPERTOIRE));
})();

/* ---------------- ② 20종 전수 분기 ---------------- */
const list = TAZZA.every().filter(P => !ONLY || P.id.indexOf(ONLY) >= 0);
const rows = [];
for (const P of list) {
  const ctx = makeCtx();
  const S0 = MATGO.createGame({ preset: P });
  const stats = visit(S0, ctx, 0);
  stats.memo = ctx.memo.size;
  rows.push({ P, stats });
  const pass = stats.userWin === 0 && stats.draw === 0 && stats.stuck === 0 && stats.invariantFail === 0 && stats.aiWin === stats.paths && stats.paths > 0 && stats.maxUserScore < 7;
  ok('전수: ' + P.id + ' — 타짜 100% 승리(유저는 7점 미만)',
    pass,
    'paths=' + stats.paths + ' aiWin=' + stats.aiWin + ' userWin=' + stats.userWin + ' draw=' + stats.draw + ' stuck=' + stats.stuck +
    ' userMax=' + stats.maxUserScore + '(pi' + stats.maxUserPi + ') pts=' + (stats.minPts === stats.maxPts ? stats.minPts : stats.minPts + '~' + stats.maxPts) +
    ' aiGo<=' + stats.maxAiGo + ' memo=' + stats.memo + ' inv=' + stats.invariantFail + ' reject=' + stats.rejected);
  if (!QUIET) process.stdout.write('.');
}
if (!QUIET) process.stdout.write('\n');

if (!QUIET) {
  console.log('\n== 타짜 프리셋 20종 + 극한 보스 2종 전수 분기 ==');
  rows.forEach(({ P, stats }) => {
    console.log(' ' + P.id.padEnd(44) + ' paths=' + String(stats.paths).padStart(8) +
      ' aiWin=' + String(stats.aiWin).padStart(8) + ' userWin=' + stats.userWin + ' draw=' + stats.draw +
      ' userMax=' + String(stats.maxUserScore).padStart(2) + 'pi' + String(stats.maxUserPi).padStart(2) +
      ' pts=' + String(stats.minPts === stats.maxPts ? stats.minPts : stats.minPts + '~' + stats.maxPts).padStart(9) +
      ' aiGo<=' + stats.maxAiGo + ' memo=' + stats.memo + ' depth=' + stats.depths + (stats.invariantFail ? ' INV=' + stats.invariantFail : ''));
  });
}

let fails = 0;
out.forEach(o => { if (!o.ok) { fails++; console.log('FAIL ' + o.name + '  [' + o.detail + ']'); } });
console.log('\n---- 타짜 프리셋 검증: ' + (out.length - fails) + '/' + out.length + ' 통과 ----');
if (fails) process.exit(1);
