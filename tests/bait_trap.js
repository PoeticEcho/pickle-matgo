/* 피클 맞고 — 5광 미끼(bait-gobak-5gwang-trap) 함정 잠금 검증
   사용: node tests/bait_trap.js [--quiet]

 성보 님 실플레이 로그(2026-12-13 23:14 · pickle-matgo-log-…d6ff77a1.json)에서 잡힌 두 구멍의 회귀 검증:
   ① 3턴 각본 이탈 — 유저가 3턴(4광+홍단 7점)에 1고를 누르면 presetRescue 가 각본을 접어
     bonus1 만 쓰고 m06-01 을 내버렸다(9월 폭탄·미끼 회수 실패).
   ② 각본을 접은 뒤에도 presetGoStop 이 예전 수순의 call_go 를 보고 13점 3고까지 불러
     다음 수에 유저 5광(19점)을 허용했다.
 이 파일은 두 가지를 함께 잠근다:
   A) 로그와 같은 수순(m08-01 → m03-01 → m01-01 + 1고)을 그대로 둬, 타짜가 3턴에
      bonus1 → bonus2 → 9월 폭탄을 100% 실행하고 미끼(바닥 12비열·비 쌍피)를 회수하는지
   B) 그 1고 국면에서 유저가 둘 수 있는 **모든 수**를 끝까지 갈라, 어느 분기에서도
      유저가 이기지 못하는지(타짜 100% 승리 · 나가리 0)
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const TAZZA = require(path.join(__dirname, '..', 'tazza-presets.js'));

const QUIET = process.argv.includes('--quiet');
const P = TAZZA.bait;
const other = p => (p === 'me' ? 'ai' : 'me');
const out = [];
const ok = (name, cond, detail) => {
  out.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });
};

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
  if (a.bombIds && a.bombIds.length) acts.push({ type: 'flip', id: a.bombIds[0] });
  return acts;
}

/* ---------------- A) 실플레이 로그 수순 재생 ---------------- */
const S = MATGO.createGame({ preset: P });
const LOG_USER = ['m08-01', 'm03-01', 'm01-01'];
const trace = [];
function aiTurn(S) {
  /* 타짜 차례를 끝까지 — 보너스는 같은 차례에 이어지고, 차례가 끝나면 고/스톱 */
  let guard = 0;
  while (!S.over && guard++ < 80) {
    if (S.pending) {
      const pd = S.pending;
      if (pd.kind === 'chongtong') { MATGO.resolveChongtong(S, MATGO.aiChongtong(S, 'ai')); continue; }
      if (pd.kind === 'gukjin') { MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, 'ai')); continue; }
      MATGO.resolvePick(S, MATGO.aiPendingPick(S, 'ai', pd.cards).id); continue;
    }
    if (S.turn !== 'ai') break;
    const act = MATGO.presetAction(S, 'ai');
    if (!act) break;
    const st = MATGO.play(S, 'ai', act, { autoPick: c => MATGO.aiPendingPick(S, 'ai', c) });
    if (!st.events.length && !st.pending) break;
    trace.push({ act, events: st.events.map(e => e.k + ':' + (e.card ? e.card.id : '')).join(' '), idx: S.presetIdx });
    if (st.endTurn) {
      const d = MATGO.scoreDetail(S.captured.ai);
      if (d.total >= 7) {
        const canGo = !(S.go.ai > 0 && d.total <= S.scoreAtGo.ai);
        const choice = !MATGO.hasPlayable(S, 'ai') ? 'stop' : (canGo ? MATGO.aiGoStop(S, 'ai') : 'stop');
        trace.push({ act: { type: 'gostop', choice }, events: '@' + d.total });
        if (choice === 'go') { S.go.ai++; S.scoreAtGo.ai = d.total; }
        else { S.over = true; S.overReason = 'stop'; S.winner = 'ai'; S.result = MATGO.settle(S, 'ai', 'stop', {}); }
      }
      if (!S.over) S.turn = 'me';
      break;
    }
  }
}
/* 유저 3턴 — 로그와 같은 패 · 3턴 끝에 로그대로 1고 */
function userPlay(id) {
  const c = S.hands.me.filter(x => x.id === id)[0];
  const ms = c ? S.floor.filter(f => f.month === c.month) : [];
  const act = { type: 'card', id };
  if (ms.length === 2) act.pick = MATGO.aiPendingPick(S, 'me', ms).id;
  const st = MATGO.play(S, 'me', act, { autoPick: x => MATGO.aiPendingPick(S, 'me', x) });
  if (!QUIET) console.log('  [재생] U ' + id + ' → ' + st.events.map(e => e.k + ':' + (e.card ? e.card.id : '') + (e.to ? '>' + e.to : '')).join(' ') +
    ' | P' + MATGO.scoreDetail(S.captured.me).total + ' A' + MATGO.scoreDetail(S.captured.ai).total);
  return st;
}
LOG_USER.slice(0, 2).forEach(id => { const st = userPlay(id); if (st.endTurn) { S.turn = 'ai'; aiTurn(S); } });
userPlay(LOG_USER[2]);
const meScore = MATGO.scoreDetail(S.captured.me).total;
/* 3턴에 4광+홍단 7점 — 로그와 같은 미끼 국면인지 */
ok('재생: 유저 3턴 7점(4광+홍단) · 타짜 0점 · 1고 직전', meScore === 7 && MATGO.scoreDetail(S.captured.ai).total === 0,
  'user=' + meScore + ' ai=' + MATGO.scoreDetail(S.captured.ai).total);
const dis4 = MATGO.scoreDetail(S.captured.me);
ok('재생: 유저가 잡은 패 = 광4(m01-01·m03-01·m08-01·m11-01) + 홍단', dis4.gwang.length === 4 && dis4.danPts === 3,
  'gwang=' + dis4.gwang.map(c => c.id).join(',') + ' dan=' + dis4.danPts);

/* 1고 — 로그 그대로 */
S.go.me = 1; S.scoreAtGo.me = meScore;
S.turn = 'ai';
const BAIT_STATE = cloneS(S);                    /* 1고 직후(타짜 3턴 전) 국면 */
trace.length = 0;
aiTurn(S);
const acts = trace.map(t => t.act.type === 'bonus' ? 'bonus:' + t.act.id : t.act.type === 'bomb' ? 'bomb:' + t.act.month : t.act.type).join(' → ');
const bt = S.captured.ai.map(c => c.id);
ok('① 3턴 각본: bonus1 → bonus2 → 9월 폭탄을 그대로 실행', trace.length >= 3 &&
  trace[0].act.type === 'bonus' && trace[0].act.id === 'bonus1' &&
  trace[1].act.type === 'bonus' && trace[1].act.id === 'bonus2' &&
  trace[2].act.type === 'bomb' && +trace[2].act.month === 9,
  acts);
ok('① 3턴 각본: 각본 유지(presetOffScript 없음) · 수순 인덱스 3턴 통과', !S.presetOffScript && S.presetIdx >= 3,
  'off=' + !!S.presetOffScript + ' idx=' + S.presetIdx);
ok('① 미끼 회수: 타짜가 바닥 12비열(m12-02)·비 쌍피(m12-04)를 가져감 — 유저 5광 차단',
  bt.indexOf('m12-02') >= 0 && bt.indexOf('m12-04') >= 0, 'aiCap12=' + bt.filter(x => x.slice(0, 3) === 'm12').join(','));
const midScore = MATGO.scoreDetail(S.captured.me).total;
ok('재생: 3턴 뒤에도 유저 7점(추가 득점 0) · 유저 손에 12비광', midScore === 7 && S.hands.me.some(c => c.id === 'm12-01'),
  'user=' + midScore);

/* ---------------- B) 1고 국면에서 전수 분기 ---------------- */
const stats = { paths: 0, aiWin: 0, userWin: 0, draw: 0, stuck: 0, reject: 0, inv: 0, maxUser: 0, maxAiGo: 0,
  userWinSamples: [] };
const NO_MEMO = process.argv.includes('--memo') ? false : true;
const memo = new Map();
const seenKey = S0 => [
  S0.turn, S0.turnNo, S0.over ? 'O' + S0.overReason + S0.winner : '', S0.go.me, S0.go.ai, S0.scoreAtGo.me, S0.scoreAtGo.ai,
  S0.presetIdx, S0.presetBonusDone || 0, S0.presetOffScript ? 1 : 0, S0.presetGoDue || 0,
  S0.deck.map(c => c.id).join(','), S0.hands.me.map(c => c.id).sort().join(','), S0.hands.ai.map(c => c.id).sort().join(','),
  S0.floor.map(c => c.id + '@' + (c.by || '')).sort().join(','), S0.captured.me.map(c => c.id).sort().join(','),
  S0.captured.ai.map(c => c.id).sort().join(','),
  S0.peoks.map(pk => pk.month + ':' + pk.cards.map(c => c.id).join('+')).join(';'),
  S0.pending ? S0.pending.kind + S0.pending.p : '',
  S0.shakeN.me + '/' + S0.shakeN.ai, S0.bombN.me + '/' + S0.bombN.ai, (S0.held.me || []).join('+'), (S0.held.ai || []).join('+')
].join('|');
function aiGoStop(S) {
  const d = MATGO.scoreDetail(S.captured.ai);
  if (d.total < 7) return;
  if (!MATGO.hasPlayable(S, 'ai')) { S.over = true; S.overReason = 'stop'; S.winner = 'ai'; S.result = MATGO.settle(S, 'ai', 'stop', {}); return; }
  if (S.go.ai > 0 && d.total <= S.scoreAtGo.ai) return;
  if (MATGO.aiGoStop(S, 'ai') === 'go') { S.go.ai++; S.scoreAtGo.ai = d.total; }
  else { S.over = true; S.overReason = 'stop'; S.winner = 'ai'; S.result = MATGO.settle(S, 'ai', 'stop', {}); }
}
const PTS = new Map();
let AI_RESULT = null;
function settleLeaf(S) {
  stats.paths++;
  const md = MATGO.scoreDetail(S.captured.me);
  stats.maxUser = Math.max(stats.maxUser, md.total);
  stats.maxAiGo = Math.max(stats.maxAiGo, S.go.ai || 0);
  if (S.overReason === 'stuck' || S.overReason === 'guard') stats.stuck++;
  else if (!S.winner) stats.draw++;
  else if (S.winner === 'ai') { stats.aiWin++; const r = S.result || {}; if (!AI_RESULT) AI_RESULT = r; if (r.pts) PTS.set(r.pts, (PTS.get(r.pts) || 0) + 1); }
  else {
    stats.userWin++;
    if (stats.userWinSamples.length < 3) stats.userWinSamples.push(md.total + '점 · ai ' + MATGO.scoreDetail(S.captured.ai).total + ' · go' + S.go.me + '/' + S.go.ai);
  }
  if (cardCount(S) !== 50) stats.inv++;
}
function advance(S) {
  let guard = 0, ended = false;
  while (guard++ < 400) {
    if (S.over) return 'over';
    if (S.pending) {
      const pd = S.pending;
      if (pd.p !== 'ai') return 'pending';
      let r;
      if (pd.kind === 'chongtong') r = MATGO.resolveChongtong(S, MATGO.aiChongtong(S, 'ai'));
      else if (pd.kind === 'gukjin') r = MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, 'ai'));
      else r = MATGO.resolvePick(S, MATGO.aiPendingPick(S, 'ai', pd.cards).id);
      ended = !!r.endTurn || ended;
      continue;
    }
    if (ended) {
      ended = false;
      aiGoStop(S);
      if (S.over) return 'over';
      S.turn = 'me';
      continue;
    }
    const p = S.turn;
    if (p === 'me') return 'user';
    if (!canAct(S, p)) { S.turn = other(p); continue; }
    const act = MATGO.presetAction(S, 'ai');
    if (!act) { S.over = true; S.overReason = 'stuck'; return 'over'; }
    const st = MATGO.play(S, 'ai', act, { autoPick: c => MATGO.aiPendingPick(S, 'ai', c) });
    if (!st.events.length && !st.pending) { S.over = true; S.overReason = 'stuck'; return 'over'; }
    ended = !!st.endTurn;
  }
  S.over = true; S.overReason = 'guard';
  return 'over';
}
function afterUser(S, st, dep, tag) {
  if (S.over) { settleLeaf(S); return; }
  if (st.pending) { visit(S, dep + 1); return; }
  if (st.endTurn) {
    const d = MATGO.scoreDetail(S.captured.me);
    const goBlocked = S.go.me > 0 && d.total <= S.scoreAtGo.me;
    if (d.total >= 7 && !goBlocked) {
      if (canAct(S, 'me')) {
        const Sg = cloneS(S);
        Sg.go.me++; Sg.scoreAtGo.me = d.total; Sg.turn = 'ai';
        visit(Sg, dep + 1);
      }
      const Ss = cloneS(S);
      Ss.over = true; Ss.overReason = 'stop'; Ss.winner = 'me';
      Ss.result = MATGO.settle(Ss, 'me', 'stop', {});
      settleLeaf(Ss);
      return;
    }
    S.turn = 'ai';
    visit(S, dep + 1);
    return;
  }
  visit(S, dep + 1);
}
function visit(S, d) {
  d = d || 0;
  if (d > 60) { S.over = true; S.overReason = 'guard'; settleLeaf(S); return; }
  const r = advance(S);
  if (r === 'over') { settleLeaf(S); return; }
  const key = NO_MEMO ? '' : seenKey(S);
  if (key && memo.has(key)) return;
  if (r === 'pending') {
    const pd = S.pending;
    if (pd.kind === 'chongtong') {
      const St = cloneS(S); MATGO.resolveChongtong(St, 'take'); settleLeaf(St);
      const Sh = cloneS(S); MATGO.resolveChongtong(Sh, 'hold'); visit(Sh, d + 1);
    } else if (pd.kind === 'gukjin') {
      ['yeol', 'double'].forEach(mode => {
        const S2 = cloneS(S); MATGO.resolveGukjin(S2, mode);
        afterUser(S2, { pending: null, endTurn: true }, d, 'gukjin');
      });
    } else {
      pd.cards.slice().forEach(c => {
        const S2 = cloneS(S);
        const rr = MATGO.resolvePick(S2, c.id);
        afterUser(S2, { pending: rr.pending || null, endTurn: rr.endTurn }, d, { pick: c.id });
      });
    }
  } else {
    const acts = userActions(S);
    if (!acts.length) { S.over = true; S.overReason = 'stuck'; settleLeaf(S); return; }
    for (const a of acts) {
      const S2 = cloneS(S);
      const st = MATGO.play(S2, 'me', a, null);
      if (!st.events.length && !st.pending) { stats.reject++; continue; }
      afterUser(S2, st, d, a);
    }
  }
  if (key) memo.set(key, 1);
}

const base = cloneS(BAIT_STATE);
base.preset = P;                                  /* 프리셋 정의는 공유(읽기 전용) */
base.over = false; base.result = null; base.winner = null;
visit(base, 0);

ok('② 1고 이후 전수 분기: 타짜 100% 승리 — 유저 승 0', stats.userWin === 0,
  '유저승=' + stats.userWin + (stats.userWinSamples.length ? ' [' + stats.userWinSamples.join(' / ') + ']' : ''));
ok('② 1고 이후 전수 분기: 나가리 0 · stuck 0 · 불법수 0 · 50장 불변식',
  stats.draw === 0 && stats.stuck === 0 && stats.reject === 0 && stats.inv === 0,
  'draw=' + stats.draw + ' stuck=' + stats.stuck + ' reject=' + stats.reject + ' inv=' + stats.inv);
ok('② 1고 이후 전수 분기: 유저 최고 7점(8점 미만 — 스톱 자격 자체가 없다)', stats.maxUser <= 7, 'userMax=' + stats.maxUser);
ok('② 1고 이후 분기 수 · 타짜 고 사다리', stats.paths > 0 && stats.aiWin === stats.paths,
  'paths=' + stats.paths + ' aiWin=' + stats.aiWin + ' aiGo<=' + stats.maxAiGo);

if (!QUIET) {
  console.log('\n== 5광 미끼 함정 잠금 ==');
  console.log(' 3턴 각본: ' + acts);
  trace.forEach(t => console.log('   · ' + JSON.stringify(t.act) + '  ' + t.events + '  idx' + t.idx));
  console.log(' AI 정산 예시: ' + JSON.stringify({ pts: AI_RESULT && AI_RESULT.pts, base: AI_RESULT && AI_RESULT.base, goN: AI_RESULT && AI_RESULT.goN, goAdd: AI_RESULT && AI_RESULT.goAdd, mults: AI_RESULT && AI_RESULT.mults }));
  console.log(' AI 승리 점수 분포: ' + [...PTS.entries()].sort((a, b) => a[0] - b[0]).map(([k, v]) => k + '점(' + v + ')').join(' '));
  console.log(' 1고 이후 전수: paths=' + stats.paths + ' aiWin=' + stats.aiWin + ' userWin=' + stats.userWin +
    ' draw=' + stats.draw + ' userMax=' + stats.maxUser + ' aiGo<=' + stats.maxAiGo);
}
let fails = 0;
out.forEach(o => { if (!o.ok) { fails++; console.log('FAIL ' + o.name + '  [' + o.detail + ']'); } });
console.log('\n---- 5광 미끼 함정 잠금: ' + (out.length - fails) + '/' + out.length + ' 통과 ----');
if (fails) process.exit(1);
