/* 피클 맞고 — 전설의 타짜 형님 43종(20종 + 극한 보스 2종 + 5광 미끼 + 20탄) 전수 분기 검증
   사용: node tests/tazza_presets.js [--quiet] [--only=ai-05] [--only=tan-] [--no-memo]
     · aiFirst 10종 + playerFirst 10종 + 극한 보스 2종 + 5광 미끼 1종 + 타짜의 10대 필승 탄 20종
       (시즌1 tan-01~10 · 시즌2 tan-11~20)을 하나씩 놓고
       유저가 둘 수 있는 **모든 수**(패 내기·보너스·흔들기·폭탄/수류탄·바닥 선택·국진·고/스톱)를
       끝까지 탐색한다. 타짜는 프리셋 수순(aiPlan)대로 두고, 국면이 어긋나면 hard AI 판단을 쓴다.
     · 타짜는 이제 칼스톱하지 않고 수순이 부른 만큼 고를 밟는다(시나리오 고 사다리).
       그래서 '타짜 100% 승리'가 아니라 '엔진 무결성 + 시나리오 고 준수'를 검증하고 승률은 함께 출력한다.
       (보스 2종은 고 사다리까지 밟는 설계상 유저가 끊는 라인이 있을 수 있다 — 수치로 보고)
     · 20탄은 각본을 접지 않고(lockScript) 원본 aiGoPolicy(goCall:'peak')로 끝까지 밟은 뒤의
       전수 DFS 실측치를 각 프리셋의 engineProof 에 기록해 두었다 — 이 파일은 그 수치를 그대로
       재현하는지 대조한다(리프 수·유저 승·무·유저 최고점). 2026-12-13 재잠금(B안) 이후 **20종 전부
       유저 승 0 · 무 0(필승)** 이다 — 3뻑 즉시 승리·자뻑 2장 강탈·수류탄 2+2·보너스 피 강탈·
       보너스/폭탄/국진 분기를 모두 포함한 전수 탐색이다.
     · 20탄 전체는 무거우므로 300초 제한 안에서 --only= 로 나눠 돌린다(예: --only=tan-0 / --only=tan-1).
     · 같은 국면은 한 번만 계산한다(상태 메모) — 순서만 다른 같은 판을 다시 풀지 않는다.
     · 매 단계 50장 보존 불변식(보너스 쌍피 포함)을 함께 확인한다.
     · 쇼케이스(868,352점)는 36단계 로그를 엔진으로 그대로 재생해 점수·불변식을 검증하고,
       초기 바닥의 3장 묶음 뻑 2개(peoks 2)가 실제로 만들어지는지 확인한다.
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

/* ---------------- 상태 복제 --------------
   카드 객체의 동일성을 지키는 Map 복제(dosa-ai.js 와 같은 방식).
   JSON 복제처럼 카드를 새 객체로 복사하면 pending.cards 와 바닥이 다른 객체가 되어
   resolvePick/resolveGukjin 이 엉뚱한 패를 움직인다(그래서 엔진도 id 로 찾게 고쳤다). */
function cloneS(S) {
  const cm = new Map();
  function cc(c) {
    if (!c || typeof c !== 'object') return c;
    const x = cm.get(c);
    if (x) return x;
    const y = {};
    for (const k in c) y[k] = c[k];
    cm.set(c, y);
    return y;
  }
  function cs(list) { return (list || []).map(cc); }
  const o = {};
  for (const k in S) {
    const v = S[k];
    if (k === 'preset') { o[k] = v; continue; }        /* 프리셋 정의는 공유(읽기 전용) */
    if (k === 'log') { o[k] = []; continue; }
    if (k === 'deck' || k === 'floor') { o[k] = cs(v); continue; }
    if (k === 'hands' || k === 'captured') { o[k] = { me: cs(v && v.me), ai: cs(v && v.ai) }; continue; }
    if (k === 'peoks') { o[k] = (v || []).map(pk => Object.assign({}, pk, { cards: cs(pk.cards) })); continue; }
    if (k === 'pending') {
      o[k] = v ? Object.assign({}, v, { cards: cs(v.cards), flipCard: cc(v.flipCard) }) : v;
      continue;
    }
    if (Array.isArray(v)) { o[k] = v.slice(); continue; }
    if (v && typeof v === 'object') { o[k] = Object.assign({}, v); continue; }
    o[k] = v;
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
    S.presetOffScript ? 1 : 0, S.presetGoDue || 0, S.presetGoMark || 0,
    S.presetLastStep ? (S.presetLastStep.turn || 0) : 0,
    S.presetActiveStep ? (S.presetActiveStep.turn || 0) : 0,
    S.go.me, S.go.ai, S.scoreAtGo.me, S.scoreAtGo.ai, S.played.me, S.played.ai,
    S.peokPts.me, S.peokPts.ai, S.ttadakPts.me, S.ttadakPts.ai,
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
  const choice = !MATGO.hasPlayable(S, 'ai') ? 'stop' : MATGO.aiGoStop(S, 'ai');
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
  /* 손패가 남아 있어도 폭탄 패로 더미를 뒤집는 수가 열려 있다 — 후보에서 빠지면 안 된다 */
  if (a.bombIds && a.bombIds.length) acts.push({ type: 'flip', id: a.bombIds[0] });
  return acts;
}

/* ---------------- 결과 집계 ---------------- */
function newStats() {
  return {
    paths: 0, aiWin: 0, userWin: 0, draw: 0, stuck: 0, rejected: 0,
    maxUserScore: 0, maxUserPi: 0, minPts: Infinity, maxPts: -Infinity,
    minBase: Infinity, maxBase: -Infinity,
    depths: 0, invariantFail: 0, maxAiGo: 0
  };
}
/* 20탄 engineProof 재생성용 — MATGO_UPDATE_PROOF=1 이면 실측치를 tests/tan_proof.json 으로 낸다 */
const PROOF_OUT = [];
function merge(a, b) {
  a.paths += b.paths; a.aiWin += b.aiWin; a.userWin += b.userWin; a.draw += b.draw;
  a.stuck += b.stuck; a.rejected += b.rejected; a.invariantFail += b.invariantFail;
  a.maxUserScore = Math.max(a.maxUserScore, b.maxUserScore);
  a.maxUserPi = Math.max(a.maxUserPi, b.maxUserPi);
  a.depths = Math.max(a.depths, b.depths);
  a.minPts = Math.min(a.minPts, b.minPts);
  a.maxPts = Math.max(a.maxPts, b.maxPts);
  a.maxAiGo = Math.max(a.maxAiGo, b.maxAiGo);
  a.minBase = Math.min(a.minBase, b.minBase);
  a.maxBase = Math.max(a.maxBase, b.maxBase);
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
    if (S.result && S.result.base != null) { st.minBase = S.result.base; st.maxBase = S.result.base; }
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
  let guard = 0, ended = false;
  while (guard++ < 400) {
    if (cardCount(S) !== 50) { S.over = true; S.overReason = 'stuck'; return { type: 'over' }; }
    if (S.over) return { type: 'over' };
    if (S.pending) {
      if (S.pending.p === 'ai') {
        /* 선택 대기(총통·국진·바닥패) 해소 — 차례가 끝났는지 함께 기억한다 */
        const pend = S.pending;
        if (pend.kind === 'chongtong') ended = !!MATGO.resolveChongtong(S, MATGO.aiChongtong(S, 'ai')).endTurn || ended;
        else if (pend.kind === 'gukjin') ended = !!MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, 'ai')).endTurn || ended;
        else ended = !!MATGO.resolvePick(S, MATGO.aiPendingPick(S, 'ai', pend.cards).id).endTurn || ended;
        continue;
      }
      return { type: 'pending', ended: false };
    }
    if (ended) {                                  /* 차례가 끝난 뒤에야 고/스톱 — 한 차례에 한 번 */
      ended = false;
      aiGoStop(S);
      if (S.over) return { type: 'over' };
      S.turn = 'me';
      continue;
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
    ended = !!st.endTurn;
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
  /* 고를 부른 뒤 점수가 그대로면 스톱할 수 없다(불법 스톱) — 그때는 차례만 넘긴다.
     마지막 손패(낼 패·뒤집을 폭탄 패 없음)도 고를 부를 수 없다(자동 스톱). */
  const goBlocked = S.go.me > 0 && d.total <= S.scoreAtGo.me;
  if (d.total >= 7 && !goBlocked) {
    const acc = newStats();
    const canGo = canAct(S, 'me');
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
  ok('프리셋 20종(aiFirst 10 · playerFirst 10) + 극한 보스 2종 + 5광 미끼 1종 + 20탄 20종', TAZZA.aiFirst.length === 10 && TAZZA.playerFirst.length === 10 && TAZZA.extreme.length === 2 && !!TAZZA.bait &&
    TAZZA.tans.length === 20 && TAZZA.tansOf('player').length === 15 && TAZZA.tansOf('ai').length === 5 && TAZZA.every().length === 43,
    TAZZA.aiFirst.length + '+' + TAZZA.playerFirst.length + '+' + TAZZA.extreme.length + '+bait+' + TAZZA.tans.length + '=' + TAZZA.every().length);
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
    if (P.variant !== 'extreme' && P.variant !== 'bait' && P.variant !== 'tan' && P.first !== (P.variant === 'aiFirst' ? 'ai' : 'player')) bad.push(P.id + ':first');
    if (!P.aiPlan || !P.aiPlan.length) bad.push(P.id + ':plan');
    if (P.variant === 'tan') {
      if (P.first !== 'player' && P.first !== 'ai') bad.push(P.id + ':tanfirst');
      if (!P.lockScript || P.goCall !== 'peak') bad.push(P.id + ':tanscript');
      if (!P.tanName || !P.tier || !P.narrative || !P.tauntLines) bad.push(P.id + ':tantext');
      if (!P.sourceProof || !P.engineProof) bad.push(P.id + ':proof');
      const e = P.engineProof || {};
      const want = (e.userWin === 0 && e.draw === 0) ? '필승' : '반격 라인';
      if (e.verdict !== want) bad.push(P.id + ':verdict');
      if (!(e.leaves > 0) || e.aiWin + e.userWin + e.draw !== e.leaves) bad.push(P.id + ':leaves');
    }
  });
  ok('프리셋 43종: 50장 불변식 · 구역 크기 · 드로우 순서 · 선공 일치 · 20탄 각본/증빙', bad.length === 0, bad.slice(0, 8).join(' '));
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
  const b7 = TAZZA.extremeBoss('ai'), b6 = TAZZA.extremeBoss('player');
  ok('극한 보스 2종: v2 전수 DP 증명 수치·goGrow·엔진 준수 반영', b7.exhaustiveProof && b7.exhaustiveProof.uniqueReachableStates === 24241 && b7.exhaustiveProof.playerExactMaxScore === 6 &&
    b6.exhaustiveProof.uniqueReachableStates === 20051 && b6.exhaustiveProof.playerExactMaxScore === 5 &&
    b7.goGrow === true && b6.goGrow === true && b7.exhaustiveProof.engineLastHandNoGoCompliant === true && b6.exhaustiveProof.engineLastHandNoGoCompliant === true &&
    /call_go_whenever/.test(b7.goPolicy || '') && b7.title.indexOf('전수 증명') > 0,
    JSON.stringify([b7.exhaustiveProof.uniqueReachableStates, b6.exhaustiveProof.uniqueReachableStates, b7.exhaustiveProof.playerExactMaxScore, b6.exhaustiveProof.playerExactMaxScore]));
  const bt = TAZZA.bait;
  ok('5광 미끼 프리셋: 카테고리·미끼 순간·고박 증명·초기 뻑 0개', bt.id === 'bait-gobak-5gwang-trap' && bt.category === 'psychological_bait_gobak' &&
    !!bt.disclaimer && bt.baitMoment && bt.baitMoment.turn === 3 && bt.baitMoment.playerScore === 7 && bt.baitMoment.aiScoreAtBaitMoment === 0 &&
    bt.postBaitExhaustiveProof && bt.postBaitExhaustiveProof.verifiedBranches === 210 && bt.postBaitExhaustiveProof.totalMultiplier === 16 &&
    bt.postBaitExhaustiveProof.aiExactFinalPts === 336 && bt.postBaitExhaustiveProof.aiFinalPtsRange.join(',') === '336,336' &&
    bt.postBaitExhaustiveProof.playerWins === 0 && bt.postBaitExhaustiveProof.playerMaxScoreAfter1Go === 7 && bt.first === 'player',
    JSON.stringify([bt.category, bt.baitMoment && bt.baitMoment.turn, bt.postBaitExhaustiveProof && bt.postBaitExhaustiveProof.verifiedBranches]));
  /* 2026-12-13 실플레이: 유저 1고 뒤 각본이 접혀(bonus1 만 사용 → m06-01) 9월 폭탄이 사라지고,
     각본을 접은 뒤에도 남은 call_go 사다리를 밟아 3고 자폭했다. 미끼는 각본을 접지 않고(lockScript)
     역전 뒤에는 스톱한다(고는 4턴 한 번). */
  ok('5광 미끼: 각본 잠금(lockScript) · 고는 4턴 한 번뿐(역전 뒤 스톱) · 3턴 보너스 2장+9월 폭탄',
    bt.lockScript === true && bt.goPolicy === 'reverse_stop' &&
    (bt.aiPlan || []).filter(st => st.call_go).map(st => st.turn).join(',') === '4' &&
    (bt.aiPlan[2].play_bonuses || []).join('+') === 'bonus1+bonus2' && bt.aiPlan[2].type === 'bomb' && +bt.aiPlan[2].month === 9,
    JSON.stringify([bt.lockScript, bt.goPolicy, (bt.aiPlan || []).filter(st => st.call_go).map(st => st.turn)]));
  const btPeok = {};
  bt.floor.forEach(id => { const c = MATGO.buildDeck(true).find(x => x.id === id); if (c) btPeok[c.month] = (btPeok[c.month] || 0) + 1; });
  ok('5광 미끼: 초기 바닥 월 3장(뻑) 없음 — 바로 투입 가능', !Object.keys(btPeok).some(m => btPeok[m] >= 3), JSON.stringify(btPeok));
  const btS = MATGO.createGame({ preset: bt });
  ok('5광 미끼: 대국 생성 · 바닥 8 · 뻑 0 · 50장', btS.floor.length === 8 && btS.peoks.length === 0 && cardCount(btS) === 50,
    [btS.floor.length, btS.peoks.length, cardCount(btS)].join('/'));
  /* 20탄 — 우리 engine.js 로 대국을 깔아 초기 상태를 확인한다(초기 바닥 뻑 0개) */
  const tanBad = [];
  TAZZA.tans.forEach(P => {
    const St = MATGO.createGame({ preset: P });
    if (St.floor.length !== 8 || St.hands.me.length !== 10 || St.hands.ai.length !== 10 || St.deck.length !== 22) tanBad.push(P.id + ':zones');
    if (St.peoks.length !== 0) tanBad.push(P.id + ':peok' + St.peoks.length);
    if (cardCount(St) !== 50) tanBad.push(P.id + ':cards');
    if (St.deck[St.deck.length - 1].id !== P.drawOrder[0]) tanBad.push(P.id + ':flip');
    const want = P.first === 'player' ? 'me' : 'ai';
    if (St.first !== want || St.turn !== want) tanBad.push(P.id + ':turn');
    if (!St.presetPlan || St.presetPlan.length !== P.aiPlan.length) tanBad.push(P.id + ':plan');
    if (St.presetPlan[St.presetPlan.length - 1].is_final !== true) tanBad.push(P.id + ':final');
    if (St.presetGukjin !== (P.gukjin === 'double' ? 'double' : 'yeol')) tanBad.push(P.id + ':gukjin');
  });
  ok('20탄: 초기 바닥 뻑 0개 · 8/10/10/22 · 50장 · 첫 뒤집기 = drawOrder[0] · 선공·국진 모드', tanBad.length === 0, tanBad.slice(0, 8).join(' '));
  const proven = TAZZA.tansProven();
  ok('20탄: 전수 DFS 실측 판정 — 20종 전부 필승(유저 승 0 · 무 0)', proven.length === 20 &&
    TAZZA.tans.every(P => P.engineProof.verdict === '필승') &&
    TAZZA.tans.every(P => P.engineProof.userWin === 0 && P.engineProof.draw === 0) &&
    TAZZA.tans.every(P => P.engineProof.method === 'scriptlocked_exhaustive_dfs'),
    proven.length + ' / ' + TAZZA.tans.map(P => P.engineProof.userWin).join(','));
  ok('20탄: 원본 sourceProof 보존 · 시즌1 10종 + 시즌2 10종 · 제N탄 번호', TAZZA.tans.filter(P => P.season === 's1').length === 10 &&
    TAZZA.tans.filter(P => P.season === 's2').length === 10 &&
    TAZZA.tans.every(P => P.sourceProof && P.sourceProof.method === 'exhaustive_state_space_dfs') &&
    TAZZA.tans.map(P => P.no).join(',') === '1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20',
    TAZZA.tans.map(P => P.no + ':' + P.season).join(' '));
  ok('868,352점 쇼케이스 — 36단계 · 16,384배 · 기본 44점 · 9고', TAZZA.showcase.pts === 868352 && TAZZA.showcase.result.totalMultiplier === 16384 && TAZZA.showcase.steps.length === 36 &&
    TAZZA.showcase.result.base === 44 && TAZZA.showcase.result.goN === 9 && TAZZA.showcase.result.mults.length === 7,
    TAZZA.showcase.pts + ' · ×' + TAZZA.showcase.result.totalMultiplier + ' · ' + TAZZA.showcase.steps.length + '단계 · 기본 ' + TAZZA.showcase.result.base);
  const scB = TAZZA.showcase.board || {};
  ok('쇼케이스 초기 배분: 바닥 2장 + 3장 묶음 뻑 2개(9·10월)', (scB.floor || []).length === 2 && (scB.peoks || []).length === 2 &&
    scB.peoks.every(pk => pk.cards.length === 3) && scB.peoks.map(pk => +pk.month).sort((a, b) => a - b).join(',') === '9,10',
    'floor=' + (scB.floor || []).length + ' peoks=' + (scB.peoks || []).map(pk => pk.month + ':' + pk.cards.length).join(','));
  const scSetup = TAZZA.showcase.setup || {};
  ok('쇼케이스 셋업 50장 · 엔진이 초기 뻑 2묶음을 만든다(createGame)', (scSetup.floor || []).length + (scSetup.handPlayer || []).length + (scSetup.handAi || []).length + (scSetup.deck || []).length === 50 &&
    (() => {
      const S = MATGO.createGame({ preset: { id: 'sc', first: 'player', floor: scSetup.floor, handPlayer: scSetup.handPlayer, handAi: scSetup.handAi, deck: scSetup.deck } });
      return S.floor.length === 2 && S.peoks.length === 2 && S.peoks.every(pk => pk.cards.length === 3) && cardCount(S) === 50;
    })(),
    'floor=' + (scSetup.floor || []).length);
  ok('레퍼토리에 극한 보스·5광 미끼는 넣지 않는다', TAZZA.REPERTOIRE.every(n => n >= 1 && n <= 10) && !TAZZA.REPERTOIRE.some(n => String(n).indexOf('boss') === 0), JSON.stringify(TAZZA.REPERTOIRE));
  ok('대국하기 무작위 풀 = 43종(5광 미끼·20탄 포함 · 쇼케이스 제외)', TAZZA.every().length === 43 && TAZZA.every().indexOf(TAZZA.bait) >= 0 &&
    TAZZA.every().indexOf(TAZZA.tans[0]) >= 0 && TAZZA.every().indexOf(TAZZA.tans[19]) >= 0 &&
    TAZZA.randomPreset(() => 0) === TAZZA.every()[0] && TAZZA.randomPreset(() => 0.999) === TAZZA.every()[42],
    TAZZA.every().length + ' · ' + TAZZA.randomPreset(() => 0.5).id);
})();

/* ---------------- ② 23종 전수 분기 ---------------- */
const list = TAZZA.every().filter(P => !ONLY || P.id.indexOf(ONLY) >= 0);
const rows = [];
for (const P of list) {
  const ctx = makeCtx();
  const S0 = MATGO.createGame({ preset: P });
  const stats = visit(S0, ctx, 0);
  stats.memo = ctx.memo.size;
  rows.push({ P, stats });
  if (process.env.MATGO_UPDATE_PROOF && P.variant === 'tan') {
    PROOF_OUT.push({
      id: P.id, leaves: stats.paths, uniqueStates: stats.memo,
      aiWin: stats.aiWin, userWin: stats.userWin, draw: stats.draw,
      playerPeakScore: stats.maxUserScore, playerPeakPi: stats.maxUserPi,
      aiBaseRange: [stats.minBase === Infinity ? 0 : stats.minBase, stats.maxBase === -Infinity ? 0 : stats.maxBase],
      aiFinalPtsRange: [stats.minPts === Infinity ? 0 : stats.minPts, stats.maxPts === -Infinity ? 0 : stats.maxPts],
      aiGoRange: [0, stats.maxAiGo],
      verdict: (stats.userWin === 0 && stats.draw === 0) ? '필승' : '반격 라인'
    });
  }
  const plannedGo = (P.aiPlan || []).filter(s => s.call_go).length;
  /* 고 사다리 프리셋(수순 call_go·goGrow·미끼)은 유저가 끊는 라인이 있을 수 있다 —
     승률은 수치로 보고하고, 엔진 무결성과 '시나리오 고를 밟았는지'를 검증한다. */
  const goScenario = plannedGo > 0 || !!P.goGrow || P.variant === 'bait';
  const clean = stats.stuck === 0 && stats.rejected === 0 && stats.invariantFail === 0 && stats.paths > 0;
  const bossOk = !P.goGrow || stats.maxAiGo >= 4;                       /* 보스 — 4~7고 사다리 */
  /* 미끼: 전체 판 분기에는 '7점에서 스톱한 유저 승'(설계된 탈출구)이 섞여 있다 —
     고박 보장은 tests/bait_trap.js 가 '1고 국면'에서 전수 분기해 잰다(유저 승 0). */
  const baitOk = P.variant !== 'bait' || (stats.maxAiGo >= 1 && stats.aiWin > 0 && stats.userWin > 0);
  /* 20탄 — 각본 고정·원본 고 정책으로 돌린 실측 engineProof 를 그대로 재현하는지 대조(회귀) */
  const e = P.engineProof || {};
  const isTan = P.variant === 'tan';
  const tanOk = !isTan || (stats.paths === e.leaves && stats.userWin === e.userWin && stats.draw === e.draw &&
    stats.minPts === e.aiFinalPtsRange[0] && stats.maxPts === e.aiFinalPtsRange[1] && stats.maxAiGo === e.aiGoRange[1]);
  const winOk = isTan ? (e.userWin > 0 || stats.aiWin === stats.paths) : (goScenario ? (stats.aiWin > 0) : (stats.aiWin === stats.paths));
  const pass = clean && bossOk && baitOk && winOk && tanOk;
  ok('전수: ' + P.id + (isTan ? ' — 20탄 실측 engineProof 재현' + (e.userWin === 0 ? ' · 유저 승 0(필승)' : ' · 반격 ' + e.userWin + '경로')
    : (goScenario ? ' — 고 사다리 시나리오 · 엔진 무결성' : ' — 타짜 100% 승리(유저는 7점 미만)')),
    pass,
    'paths=' + stats.paths + ' aiWin=' + stats.aiWin + ' userWin=' + stats.userWin + ' draw=' + stats.draw + ' stuck=' + stats.stuck +
    ' userMax=' + stats.maxUserScore + '(pi' + stats.maxUserPi + ') pts=' + (stats.minPts === stats.maxPts ? stats.minPts : stats.minPts + '~' + stats.maxPts) +
    ' aiGo<=' + stats.maxAiGo + '/plan' + plannedGo + ' memo=' + stats.memo + ' inv=' + stats.invariantFail + ' reject=' + stats.rejected);
  if (!QUIET) process.stdout.write('.');
}
if (!QUIET) process.stdout.write('\n');

/* 시나리오 고 집계 — 수순이 call_go 를 부른 프리셋들이 실제로 고를 밟는가 */
(function goAggregate() {
  /* --only= 샤딩 실행에서는 부분집합만 돌므로 집계 검사는 건너뛴다(전체 실행에서만 판정) */
  if (ONLY) { if (!QUIET) console.log('(--only=' + ONLY + ' 샤딩 — 집계 검사 생략)'); return; }
  const withGo = rows.filter(r => (r.P.aiPlan || []).some(s => s.call_go));
  const reached = withGo.filter(r => r.stats.maxAiGo >= 1);
  ok('시나리오 고 집계: call_go 프리셋 ' + withGo.length + '종 중 ' + reached.length + '종이 실제로 고를 밟았다(무작위 ' + rows.filter(r => !r.P.goGrow).length + '종)',
    withGo.length >= 9 && reached.length >= 5,
    reached.map(r => r.P.id + '=' + r.stats.maxAiGo + '고').join(' '));
  const bossRows = rows.filter(r => r.P.goGrow);
  ok('극한 보스 2종: 전 분기에서 4~7고 사다리를 밟는다', bossRows.length === 2 && bossRows.every(r => r.stats.maxAiGo >= 4 && r.stats.maxAiGo <= 7),
    bossRows.map(r => r.P.id + '=' + r.stats.maxAiGo + '고').join(' '));
})();

if (!QUIET) {
  console.log('\n== 타짜 프리셋 43종(20종 + 보스 2 + 미끼 + 20탄) 전수 분기 ==');
  rows.forEach(({ P, stats }) => {
    console.log(' ' + P.id.padEnd(44) + ' paths=' + String(stats.paths).padStart(8) +
      ' aiWin=' + String(stats.aiWin).padStart(8) + ' userWin=' + stats.userWin + ' draw=' + stats.draw +
      ' userMax=' + String(stats.maxUserScore).padStart(2) + 'pi' + String(stats.maxUserPi).padStart(2) +
      ' pts=' + String(stats.minPts === stats.maxPts ? stats.minPts : stats.minPts + '~' + stats.maxPts).padStart(9) +
      ' aiGo<=' + stats.maxAiGo + ' memo=' + stats.memo + ' depth=' + stats.depths + (stats.invariantFail ? ' INV=' + stats.invariantFail : ''));
  });
}

/* ---------------- ③ 쇼케이스 868,352점 수순을 엔진으로 재생 (실행 무결성) ---------------- */
(function showcaseReplay() {
  const d = TAZZA.showcase;
  const S = MATGO.createGame({ preset: { id: d.id, first: d.first, floor: d.setup.floor, handPlayer: d.setup.handPlayer, handAi: d.setup.handAi, deck: d.setup.deck } });
  const problems = [];
  const opp = p => (p === 'me' ? 'ai' : 'me');
  const realCards = S0 => {
    let n = 0;
    [S0.deck, S0.floor, S0.hands.me, S0.hands.ai, S0.captured.me, S0.captured.ai].forEach(z => z.forEach(c => { if (!/^bx\d+$/.test(c.id)) n++; }));
    S0.peoks.forEach(pk => pk.cards.forEach(c => { if (!/^bx\d+$/.test(c.id)) n++; }));
    return n;
  };
  const goScore = () => ({ p: MATGO.scoreDetail(S.captured.me).total, a: MATGO.scoreDetail(S.captured.ai).total });
  ok('쇼케이스 초기 상태: 바닥 2장 + 뻑 2묶음(3장씩) · 손패 10+10 · 더미 22', S.floor.length === 2 && S.peoks.length === 2 &&
    S.peoks.every(pk => pk.cards.length === 3) && S.hands.me.length === 10 && S.hands.ai.length === 10 && S.deck.length === 22 && realCards(S) === 50,
    [S.floor.length, S.peoks.length, S.hands.me.length, S.hands.ai.length, S.deck.length].join('/'));
  for (const r of d.replay) {
    const p = r.player === 'player' ? 'me' : 'ai';
    if (S.turn !== p) S.turn = p;                       /* 로그가 차례를 지정한다(고/스톱 단계 포함) */
    let act = null;
    if (r.type === 'card') act = { type: 'card', id: r.id };
    else if (r.type === 'bonus') act = { type: 'bonus', id: r.id };
    else if (r.type === 'bomb') act = { type: 'bomb', month: r.month };
    else if (r.type === 'pass') act = { type: 'pass' };
    else if (r.type === 'shake') { MATGO.play(S, p, { type: 'shake', month: r.month }, null); act = { type: 'card', id: r.id }; }
    else if (r.type === 'gukjin') MATGO.resolveGukjin(S, r.mode || 'yeol');
    else if (r.type === 'go') { const s0 = goScore(); S.go[p]++; S.scoreAtGo[p] = s0[p === 'me' ? 'p' : 'a']; }
    else if (r.type === 'stop') { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = MATGO.settle(S, p, 'stop', {}); }
    else problems.push('unknown ' + r.type + '@' + r.i);
    if (act) {
      const st = MATGO.play(S, p, act, { autoPick: c => MATGO.aiPendingPick(S, p, c) });
      if (!st.events.length && !st.pending) problems.push('rejected ' + r.type + '@' + r.i);
      let ended = !!st.endTurn, guard = 0;
      while (S.pending && guard++ < 6) {
        const pend = S.pending;
        if (pend.kind === 'chongtong') { MATGO.resolveChongtong(S, 'take'); continue; }
        if (pend.kind === 'gukjin') break;   /* 다음 수순(gukjin)이 선택을 들고 있다 */
        const cand = pend.cards.find(c => c.id === r.pick) || MATGO.aiPendingPick(S, p, pend.cards);
        const rr = MATGO.resolvePick(S, cand.id);
        ended = ended || !!rr.endTurn;
      }
      if (!S.over && ended) S.turn = opp(p);
    }
    const sc = goScore();
    if (sc.p !== r.p || sc.a !== r.a) problems.push('score@' + r.i + ' ' + sc.p + ':' + sc.a + ' != ' + r.p + ':' + r.a);
    if (S.go.me !== r.goMe || S.go.ai !== r.goAi) problems.push('go@' + r.i + ' ' + S.go.me + '/' + S.go.ai);
    if (realCards(S) !== 50) problems.push('inv@' + r.i + ' ' + realCards(S));
  }
  const res = S.result || {};
  ok('쇼케이스 재생: 34수 전 단계 점수·고 일치 · 매 단계 50장 불변식', problems.length === 0, problems.slice(0, 6).join(' | '));
  ok('쇼케이스 재생 결과: AI 9고 ×128 · 폭탄×2·흔들기·광박·피박·멍따·독박 = 16,384배 = 868,352점', res.pts === 868352 && (res.goMult || 1) * (res.mult || 1) === 16384 && res.goN === 9 && res.base === 44 &&
    res.mults.length === 6 && res.mults.map(m => m[0]).join(',') === '멍따,흔들기,폭탄×2,광박,피박,독박',
    [res.pts, res.base, res.goN, (res.goMult || 0) * (res.mult || 0), res.mults.map(m => m[0]).join('+')].join('/'));
  ok('쇼케이스: 마지막 손패 자동 스톱 미발동 — 유저 T9 1고 후 T10 점수 무변동', (() => {
    const pGo = d.replay.filter(r => r.player === 'player' && r.type === 'go');
    const t9 = pGo.length === 1;
    const tail = d.replay.slice(-3);
    return t9 && tail.length === 3 && tail[0].p === 7 && tail[2].a === 44 && /합법/.test(d.steps[29].note || '');
  })(), JSON.stringify(d.replay.filter(r => r.type === 'go').map(r => [r.i, r.player, r.goMe, r.goAi])));
})();

if (process.env.MATGO_UPDATE_PROOF) {
  require('fs').writeFileSync(path.join(__dirname, 'tan_proof.json'), JSON.stringify(PROOF_OUT, null, 1));
  console.log('  · 20탄 실측 engineProof ' + PROOF_OUT.length + '건 → tests/tan_proof.json');
}

let fails = 0;
out.forEach(o => { if (!o.ok) { fails++; console.log('FAIL ' + o.name + '  [' + o.detail + ']'); } });
console.log('\n---- 타짜 프리셋 검증: ' + (out.length - fails) + '/' + out.length + ' 통과 ----');
if (fails) process.exit(1);
