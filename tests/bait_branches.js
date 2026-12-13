/* 피클 맞고 — 5광 미끼 프리셋 '7점 미끼 국면' 전수 분기 검증
   사용: node tests/bait_branches.js [--state=../downloads/bait-moment-state.json]

   tests/bait_actual.py(Playwright 실제 화면)가 저장한 미끼 국면(유저 7점 프롬프트 직전) 상태를 그대로 받아
     (a) 스톱 — 지금 정산 그대로
     (b) 1고 — 유저가 둘 수 있는 모든 수(패 내기·보너스·흔들기·폭탄·바닥 선택·국진·고/스톱)를 끝까지 갈라
         타짜(공정 대전: 각본 + 일반 고수)의 승률과 최종 점수·배수를 센다.
   · 카드 50장 불변식 · stuck 0 을 함께 확인한다.
*/
const fs = require('fs');
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const TAZZA = require(path.join(__dirname, '..', 'tazza-presets.js'));

const arg = (process.argv.find(a => a.startsWith('--state=')) || '').split('=')[1];
const STATE_PATH = arg ? path.resolve(__dirname, arg) : path.resolve(__dirname, '..', '..', '..', 'downloads', 'bait-moment-state.json');

const other = p => (p === 'me' ? 'ai' : 'me');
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
    if (k === 'preset') { o[k] = S[k]; continue; }
    if (k === 'log') { o[k] = []; continue; }
    o[k] = cloneVal(S[k]);
  }
  return o;
}
function cardCount(S) {
  let n = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
    S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
  S.peoks.forEach(pk => { n += pk.cards.length; });
  if (S.pending && S.pending.flipCard) n += 1;
  return n;
}
function canAct(S, p) {
  if (MATGO.realCount(S, p) > 0) return true;
  return S.hands[p].some(c => c.kind === 'bomb') && S.deck.length > 0;
}
function stateKey(S) {
  const cl = c => c.id + (c.gukjinAs ? ':' + c.gukjinAs : '');
  const ids = l => (l || []).map(cl).sort().join(',');
  const pl = l => (l || []).map(c => c.id + (c.by ? '@' + c.by + c.turn : '')).sort().join(',');
  const pen = S.pending ? [S.pending.kind, S.pending.p, S.pending.month || '', S.pending.flipCard ? S.pending.flipCard.id : '', ids(S.pending.cards || [])].join(':') : '';
  return [S.turn, S.turnNo, S.over ? 'O' + S.overReason + S.winner : '',
    S.presetIdx, S.presetActiveStep ? (S.presetActiveStep.turn || 0) : 0,
    S.go.me, S.go.ai, S.scoreAtGo.me, S.scoreAtGo.ai,
    S.shakeN.me, S.shakeN.ai, S.bombN.me, S.bombN.ai,
    S.deck.map(c => c.id).join(','), ids(S.hands.me), ids(S.hands.ai), pl(S.floor), ids(S.captured.me), ids(S.captured.ai),
    S.peoks.map(pk => pk.month + ':' + ids(pk.cards)).join(';'), pen].join('|');
}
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
function fresh() {
  return { paths: 0, aiWin: 0, userWin: 0, draw: 0, stuck: 0, reject: 0, inv: 0, maxUser: 0,
    aiPts: new Map(), mults: new Map(), maxGo: 0, maxUserPi: 0 };
}
function leaf(st, S) {
  st.paths++;
  const md = MATGO.scoreDetail(S.captured.me);
  st.maxUser = Math.max(st.maxUser, md.total);
  st.maxUserPi = Math.max(st.maxUserPi, md.pi);
  st.maxGo = Math.max(st.maxGo, S.go.ai || 0);
  if (S.overReason === 'stuck' || S.overReason === 'guard') st.stuck++;
  else if (!S.winner) st.draw++;
  else if (S.winner === 'ai') {
    st.aiWin++;
    const r = S.result || {};
    const k = r.pts + '점(' + (r.mults || []).map(m => m[0] + '×' + m[1]).join('·') + ')';
    st.aiPts.set(k, (st.aiPts.get(k) || 0) + 1);
    (r.mults || []).forEach(m => st.mults.set(m[0], (st.mults.get(m[0]) || 0) + 1));
  } else st.userWin++;
  if (cardCount(S) !== 50) st.inv++;
}
function merge(a, b) {
  a.paths += b.paths; a.aiWin += b.aiWin; a.userWin += b.userWin; a.draw += b.draw;
  a.stuck += b.stuck; a.reject += b.reject; a.inv += b.inv;
  a.maxUser = Math.max(a.maxUser, b.maxUser); a.maxUserPi = Math.max(a.maxUserPi, b.maxUserPi);
  a.maxGo = Math.max(a.maxGo, b.maxGo);
  b.aiPts.forEach((v, k) => a.aiPts.set(k, (a.aiPts.get(k) || 0) + v));
  b.mults.forEach((v, k) => a.mults.set(k, (a.mults.get(k) || 0) + v));
  return a;
}

function aiGoStopVIAScript(S) {
  const d = MATGO.scoreDetail(S.captured.ai);
  if (d.total < 7) return;
  if (!MATGO.realCount(S, 'ai')) {                       /* 낼 패가 없다 — 자동 스톱 */
    S.over = true; S.overReason = 'stop'; S.winner = 'ai'; S.result = MATGO.settle(S, 'ai', 'stop', {});
    return;
  }
  if (S.go.ai > 0 && d.total <= S.scoreAtGo.ai) return;   /* 고 후 미증가 — 턴 넘김 */
  if (MATGO.aiGoStop(S, 'ai') === 'go') { S.go.ai++; S.scoreAtGo.ai = d.total; }
  else { S.over = true; S.overReason = 'stop'; S.winner = 'ai'; S.result = MATGO.settle(S, 'ai', 'stop', {}); }
}

const NO_MEMO = process.argv.includes('--memo') ? false : true;   /* 기본은 메모 없이 — 프리셋 고 카운터까지 정확히 갈라 본다 */
const memo = new Map();
let nodes = 0;
/* 타짜 차례 한 번 — app.js applyTurn+gameLoop 과 같은 순서:
   수 두기 → 선택 대기(총통·국진·바닥패) 해소 → 차례가 끝났으면 고/스톱 → 상대 턴 */
function advance(S) {
  let guard = 0, ended = false;
  while (guard++ < 400) {
    if (S.over) return 'over';
    if (S.pending) {
      const pend = S.pending;
      if (pend.p !== 'ai') return 'pending';
      let r;
      if (pend.kind === 'chongtong') r = MATGO.resolveChongtong(S, MATGO.aiChongtong(S, 'ai'));
      else if (pend.kind === 'gukjin') r = MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, 'ai'));
      else r = MATGO.resolvePick(S, MATGO.aiPendingPick(S, 'ai', pend.cards).id);
      ended = !!r.endTurn || ended;
      continue;
    }
    if (ended) {                                   /* 고/스톱은 차례가 끝난 뒤 한 번만 */
      ended = false;
      aiGoStopVIAScript(S);
      if (S.over) return 'over';
      S.turn = 'me';
      continue;
    }
    const p = S.turn;
    if (p === 'me') return 'user';
    if (!canAct(S, p)) {
      const o = other(p);
      if (!canAct(S, o)) { S.over = true; S.overReason = 'exhaust'; return 'over'; }
      S.turn = o; continue;
    }
    const act = MATGO.presetAction(S, 'ai');
    if (!act) { S.over = true; S.overReason = 'stuck'; return 'over'; }
    const st = MATGO.play(S, 'ai', act, { autoPick: c => MATGO.aiPendingPick(S, 'ai', c) });
    if (!st.events.length && !st.pending) { S.over = true; S.overReason = 'stuck'; return 'over'; }
    ended = !!st.endTurn;
  }
  S.over = true; S.overReason = 'guard';
  return 'over';
}

function visit(S) {
  nodes++;
  const r = advance(S);
  const key = (NO_MEMO || r === 'over') ? '' : stateKey(S);
  if (key && memo.has(key)) return memo.get(key);
  let res;
  if (r === 'over') { res = fresh(); leaf(res, S); }
  else if (r === 'pending') res = branchPending(S);
  else res = branchUser(S);
  if (key) memo.set(key, res);
  return res;
}
function afterUser(S, st) {
  if (S.over) { const o = fresh(); leaf(o, S); return o; }
  if (st.pending) return branchPending(S);
  if (st.endTurn) {
    const d = MATGO.scoreDetail(S.captured.me);
    if (d.total >= 7) {
      const canGo = !(S.go.me > 0 && d.total <= S.scoreAtGo.me);
      if (!canGo) {                       /* 고 뒤 점수 그대로 — 고도 스톱도 못 하고 턴이 넘어간다 */
        S.turn = 'ai';
        return visit(S);
      }
      const acc = fresh();
      const Sg = cloneS(S); Sg.go.me++; Sg.scoreAtGo.me = d.total; Sg.turn = 'ai'; merge(acc, visit(Sg));
      const Ss = cloneS(S);
      Ss.over = true; Ss.overReason = 'stop'; Ss.winner = 'me'; Ss.result = MATGO.settle(Ss, 'me', 'stop', {});
      const o = fresh(); leaf(o, Ss); merge(acc, o);
      return acc;
    }
    S.turn = 'ai';
    return visit(S);
  }
  return visit(S);
}
function branchUser(S) {
  const acc = fresh();
  const acts = userActions(S);
  if (!acts.length) { S.over = true; S.overReason = 'stuck'; const o = fresh(); leaf(o, S); return o; }
  for (const a of acts) {
    const S2 = cloneS(S);
    const st = MATGO.play(S2, 'me', a, null);
    if (!st.events.length && !st.pending) { acc.reject++; continue; }
    merge(acc, afterUser(S2, st));
  }
  return acc;
}
function branchPending(S) {
  const acc = fresh();
  const pend = S.pending;
  if (!pend) return visit(S);
  if (pend.kind === 'chongtong') {
    const St = cloneS(S); MATGO.resolveChongtong(St, 'take'); const o1 = fresh(); leaf(o1, St); merge(acc, o1);
    const Sh = cloneS(S); MATGO.resolveChongtong(Sh, 'hold'); merge(acc, visit(Sh));
    return acc;
  }
  if (pend.kind === 'gukjin') {
    ['yeol', 'double'].forEach(mode => {
      const S2 = cloneS(S); MATGO.resolveGukjin(S2, mode);
      merge(acc, afterUser(S2, { pending: null, endTurn: true }));
    });
    return acc;
  }
  pend.cards.slice().forEach(c => {
    const S2 = cloneS(S);
    const r = MATGO.resolvePick(S2, c.id);
    merge(acc, afterUser(S2, { pending: r.pending || null, endTurn: r.endTurn }));
  });
  return acc;
}

/* ---------------- 실행 ---------------- */
const raw = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
const base = raw;
base.preset = TAZZA.bait;
base.presetPlan = (TAZZA.bait.aiPlan || []).slice();
base.over = false; base.result = null; base.winner = null;

const md = MATGO.scoreDetail(base.captured.me);
const ad = MATGO.scoreDetail(base.captured.ai);

console.log('== 미끼 국면 상태 (' + path.basename(STATE_PATH) + ') ==');
console.log(' 턴 ' + base.turnNo + ' · 유저 ' + md.total + '점(광' + md.gwang.length + '·열끗' + md.yeol.length + '·띠' + md.tti.length + '·피' + md.pi + ') · 타짜 ' + ad.total + '점 · 더미 ' + base.deck.length + '장 · 유저 손패 ' + MATGO.realCount(base, 'me') + '장 · 50장 ' + cardCount(base));

/* (a) 스톱 */
const aStop = cloneS(base);
aStop.over = true; aStop.overReason = 'stop'; aStop.winner = 'me';
aStop.result = MATGO.settle(aStop, 'me', 'stop', {});
const rStop = aStop.result;
console.log('\n== (a) 7점에서 스톱 ==');
console.log(' 유저 승리 ' + rStop.pts + '점 · 기본 ' + rStop.base + ' · 배수 ' + rStop.mults.map(m => m[0] + '×' + m[1]).join('·') +
  ' = ×' + rStop.mult + ' · 판돈 100원이면 ' + rStop.pts * 100 + '원');

/* (b) 1고 — 전수 분기 */
const bGo = cloneS(base);
bGo.go.me = 1; bGo.scoreAtGo.me = md.total; bGo.turn = 'ai'; bGo.pending = null; bGo.over = false;
bGo.result = null; bGo.winner = null;
const st = visit(bGo);
const aiPts = [...st.aiPts.entries()].sort((a, b) => b[1] - a[1]);
const mults = [...st.mults.entries()].sort((a, b) => b[1] - a[1]);
console.log('\n== (b) 7점에서 1고 — 이후 전수 분기 ==');
console.log(' 분기 ' + st.paths + ' · 타짜 승 ' + st.aiWin + ' (' + (100 * st.aiWin / Math.max(1, st.paths)).toFixed(1) + '%) · 유저 승 ' + st.userWin +
  ' · 나가리 ' + st.draw + ' · stuck ' + st.stuck + ' · reject ' + st.reject + ' · 불변식 위반 ' + st.inv + ' · memo ' + memo.size + ' · nodes ' + nodes);
console.log(' 유저 최고 ' + st.maxUser + '점(피' + st.maxUserPi + ') · 타짜 최고 고 ' + st.maxGo + '고');
console.log(' 타짜 최종 점수 분포: ' + aiPts.slice(0, 12).map(([k, v]) => k + '=' + v).join(' | ') + (aiPts.length > 12 ? ' …' : ''));
console.log(' 배수 등장: ' + mults.map(([k, v]) => k + '×2(' + v + ')').join(' '));

const fail = [];
if (cardCount(base) !== 50) fail.push('50장 아님');
if (st.stuck || st.guard || st.inv || st.reject) fail.push('stuck/guard/inv/reject');
if (!st.paths) fail.push('분기 0');
console.log('\n---- 5광 미끼 전수 분기: ' + (fail.length ? 'FAIL ' + fail.join(',') : 'OK') + ' ----');
if (fail.length) process.exit(1);
