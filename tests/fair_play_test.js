/* 피클 맞고 — 타짜 공정 대전(숨은 더미 분리) 검증
   사용: node tests/fair_play_test.js [--cases=400] [--quiet]

   A) 각본(aiPlan)을 벗어난 판단은 일반 고수(aiAction hard · 공개 정보만)와 100% 같다
      — 각본 소진 · 국면 불일치 · 기세 회복(유저 1점 이상) · 보스 세트에서 타짜가 쓰는 수는
        aiAction(S, 'ai', 'hard', true) 그대로여야 한다.
   B) 같은 국면에서 '뒤집힐 2장의 순서'만 바꿔도 타짜의 수가 같다 (기본 400케이스 이상 · 0건 차이)
   C) 같은 국면에서 남은 더미 22장을 통째로 섞어도 타짜의 수가 같다 (내용까지 보지 않는지 확인)
   D) 하네스 무결성: 50장 보존 · stuck/guard 없이 끝난다

   상태 모집 두 갈래
     ① 실전: 23종 프리셋마다 유저를 무작위(시드 고정)로 두어 여러 판을 진행하며 타짜 차례마다 비교
     ② 강제: 프리셋마다 (a) 각본 소진(presetIdx = aiPlan 끝) (b) 유저가 1점 이상 낸 상태
        (c) 각본이 지정한 패가 손에 없는 상태 — 세 갈래로 '각본 이탈' 국면을 일부러 만들어 비교
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const TAZZA = require(path.join(__dirname, '..', 'tazza-presets.js'));

const QUIET = process.argv.includes('--quiet');
const CASE_ARG = (process.argv.find(a => a.startsWith('--cases=')) || '').split('=')[1];
const MIN_CASES = +(CASE_ARG || 400);
const GAMES_PER_PRESET = +(process.env.MATGO_GAMES || 40);
const CRAFT_PER_PRESET = +(process.env.MATGO_CRAFT || 12);

const out = [];
const ok = (name, cond, detail) => { out.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) }); };

/* ---------------- 상태 복제(더미 순서까지 그대로) ---------------- */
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
function cardTotal(S) {
  let n = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
    S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
  S.peoks.forEach(pk => { n += pk.cards.length; });
  if (S.pending && S.pending.flipCard) n += 1;
  return n;
}
function rngOf(seed) {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
function sig(a) { return a ? JSON.stringify([a.type, a.id || '', a.month == null ? '' : a.month, a.pick || '']) : 'null'; }

/* 각본을 접는 상태인가 — 공개 정보만으로 판정(엔진 presetRescue 와 같은 식) */
function onFairPath(S) {
  if (!S || !S.preset) return true;
  if (S.preset.goGrow) return !MATGO.presetStep(S);      /* 보스: 수순이 끝나야 공정 대전 */
  if (S.preset.boss) return true;                        /* 보스 세트 — 처음부터 공정 대전 */
  if (!MATGO.presetStep(S)) return true;                 /* 수순 소진 */
  return MATGO.scoreDetail(S.captured.me).total >= 1;    /* 유저가 1점이라도 냈다(구제 발동) */
}

/* ---------------- ① 실전 대국 진행(유저 무작위 · 타짜 프리셋) ---------------- */
function userRandom(S, rnd) {
  const a = MATGO.legalActions(S, 'me');
  if (!a) return null;
  if (a.flipOnly) return { type: 'flip', id: a.bombIds[0] };
  if (a.pass) return { type: 'pass' };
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
  if (!acts.length) return null;
  return acts[Math.floor(rnd() * acts.length)];
}

const stat = {
  cases: 0, fairCases: 0, swapDiff: 0, shufDiff: 0, fairDiff: 0,
  swapEx: [], shufEx: [], fairEx: [], games: 0, stuck: 0, guard: 0, invariantFail: 0, byPreset: {}
};

/* 타짜 차례 — 복제본 4개로 A(공정 대전 일치) · B(2장 순서 교환) · C(전체 셔플) 비교 */
function probe(S, ps, seed, forceFair) {
  const a0 = MATGO.presetAction(cloneS(S), 'ai');

  const sSwap = cloneS(S);
  if (sSwap.deck.length >= 2) {
    const n = sSwap.deck.length, t = sSwap.deck[n - 1];
    sSwap.deck[n - 1] = sSwap.deck[n - 2]; sSwap.deck[n - 2] = t;
  }
  const aSwap = MATGO.presetAction(sSwap, 'ai');

  const sShuf = cloneS(S);
  const rnd = rngOf(seed >>> 0);
  for (let i = sShuf.deck.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const t = sShuf.deck[i]; sShuf.deck[i] = sShuf.deck[j]; sShuf.deck[j] = t;
  }
  const aShuf = MATGO.presetAction(sShuf, 'ai');

  const fair = !!forceFair || onFairPath(S);
  stat.cases++; ps.cases++;
  if (fair) { stat.fairCases++; ps.fairCases++; }
  const tag = S.presetId + '@t' + S.turnNo;
  if (sig(a0) !== sig(aSwap)) { stat.swapDiff++; if (stat.swapEx.length < 5) stat.swapEx.push(tag + ' ' + sig(a0) + ' vs ' + sig(aSwap)); }
  if (sig(a0) !== sig(aShuf)) { stat.shufDiff++; if (stat.shufEx.length < 5) stat.shufEx.push(tag + ' ' + sig(a0) + ' vs ' + sig(aShuf)); }
  if (fair) {
    const want = MATGO.aiAction(cloneS(S), 'ai', 'hard', true);
    if (sig(a0) !== sig(want)) { stat.fairDiff++; if (stat.fairEx.length < 5) stat.fairEx.push(tag + ' ' + sig(a0) + ' vs 고수 ' + sig(want)); }
  }
  return a0;
}

function playOne(P, seed, ps) {
  const rnd = rngOf(seed);
  const S = MATGO.createGame({ preset: P });
  let guard = 0;
  while (!S.over && guard++ < 900) {
    if (S.pending) {
      const pend = S.pending, p = pend.p;
      if (pend.kind === 'chongtong') MATGO.resolveChongtong(S, MATGO.aiChongtong(S, p));
      else if (pend.kind === 'gukjin') MATGO.resolveGukjin(S, MATGO.aiGukjinMode(S, p));
      else MATGO.resolvePick(S, MATGO.aiPendingPick(S, p, pend.cards).id);
      continue;
    }
    if (S.turn === 'me') {
      const act = userRandom(S, rnd);
      if (!act) { S.over = true; S.overReason = 'stuck'; break; }
      const st = MATGO.play(S, 'me', act, null);
      if (!st.events.length && !st.pending) { S.over = true; S.overReason = 'stuck'; break; }
      if (st.endTurn && !S.pending) {
        const d = MATGO.scoreDetail(S.captured.me);
        if (d.total >= 7) {
          const canGo = !(S.go.me > 0 && d.total <= S.scoreAtGo.me);
          if (canGo && rnd() < 0.3) { S.go.me++; S.scoreAtGo.me = d.total; S.turn = 'ai'; continue; }
          S.over = true; S.overReason = 'stop'; S.winner = 'me';
          S.result = MATGO.settle(S, 'me', 'stop', {});
          break;
        }
        S.turn = 'ai';
      }
      continue;
    }
    if (cardTotal(S) !== 50) { stat.invariantFail++; S.over = true; S.overReason = 'stuck'; break; }
    const act = probe(S, ps, seed + guard);
    if (!act) { S.over = true; S.overReason = 'stuck'; break; }
    const st = MATGO.play(S, 'ai', act, { autoPick: c => MATGO.aiPendingPick(S, 'ai', c) });
    if (!st.events.length && !st.pending) { S.over = true; S.overReason = 'stuck'; break; }
    if (st.endTurn && !S.pending) {
      const d = MATGO.scoreDetail(S.captured.ai);
      if (d.total >= 7) {
        const canGo = !(S.go.ai > 0 && d.total <= S.scoreAtGo.ai);
        if (canGo && MATGO.aiGoStop(S, 'ai') === 'go') { S.go.ai++; S.scoreAtGo.ai = d.total; S.turn = 'me'; continue; }
        S.over = true; S.overReason = 'stop'; S.winner = 'ai';
        S.result = MATGO.settle(S, 'ai', 'stop', {});
        break;
      }
      S.turn = 'me';
    }
  }
  if (!S.over) S.overReason = 'guard';
  if (S.overReason === 'stuck') stat.stuck++;
  if (S.overReason === 'guard') stat.guard++;
  stat.games++;
}

/* ---------------- ② 강제 각본 이탈 국면 ---------------- */
function takeFromDeck(S, want, n) {
  /* 더미에서 조건에 맞는 패를 꺼내 원하는 구역에 넣는다(결정 비교용 — 판 자체는 쓰지 않는다) */
  let got = 0;
  for (let i = S.deck.length - 1; i >= 0 && got < n; i--) {
    if (!want(S.deck[i])) continue;
    S.captured.me.push(S.deck.splice(i, 1)[0]); got++;
  }
  return got;
}
function craftStates(P) {
  const list = [];
  /* (a) 각본 소진 — 수순을 다 밟은 뒤 */
  {
    const S = MATGO.createGame({ preset: P });
    S.presetIdx = (P.aiPlan || []).length;
    S.presetActiveStep = null; S.presetLastStep = null;
    S.turn = 'ai';
    list.push({ S, fair: true, why: 'plan-end' });
  }
  /* (b) 유저가 1점 이상 냈다 — 타짜 구제 발동 */
  {
    const S = MATGO.createGame({ preset: P });
    takeFromDeck(S, c => c.kind === 'yeol' || c.kind === 'tti', 1);
    takeFromDeck(S, c => c.kind === 'pi' && !S.floor.some(f => f.month === c.month), 1);
    S.turn = 'ai';
    list.push({ S, fair: !P.goGrow && MATGO.scoreDetail(S.captured.me).total >= 1, why: 'user-scored' });
  }
  /* (c) 각본이 지정한 패가 손에 없다 — 수순과 국면이 어긋남
        (앞선 보너스·흔들기 수순은 소진시켜 '본수 불일치'가 곧 각본 이탈이 되게 만든다) */
  {
    const S = MATGO.createGame({ preset: P });
    S.hands.ai.filter(c => MATGO.isBonus(c)).forEach(c => S.floor.push(c));
    S.hands.ai = S.hands.ai.filter(c => !MATGO.isBonus(c));
    const plan = P.aiPlan || [];
    const idx = plan.findIndex(s => s.type === 'card' || s.type === 'bomb' || s.type === 'nade');
    const step = plan[idx >= 0 ? idx : 0];
    if (idx >= 0) S.presetIdx = idx;
    S.presetBonusDone = 99; S.presetShakeDone = true;
    const id = step && (step.type === 'card' ? step.id : (step.ids && step.ids[0]));
    if (id) {
      const i = S.hands.ai.findIndex(c => c.id === id);
      if (i >= 0) S.floor.push(S.hands.ai.splice(i, 1)[0]);
    }
    S.turn = 'ai';
    list.push({ S, fair: !!id, why: 'plan-mismatch' });
  }
  return list;
}

/* ---------------- 실행 ---------------- */
const presets = TAZZA.every();
presets.forEach((P, pi) => {
  const ps = { cases: 0, fairCases: 0, craft: 0, craftFair: 0 };
  stat.byPreset[P.id] = ps;
  for (let g = 0; g < GAMES_PER_PRESET; g++) playOne(P, 1234567 + pi * 7919 + g * 104729, ps);
  if (CRAFT_PER_PRESET > 0) {
    craftStates(P).forEach(c => {
      for (let r = 0; r < CRAFT_PER_PRESET; r++) {
        const S = cloneS(c.S);                 /* 매번 새로 복제 — 원본을 건드리지 않는다 */
        S.turnNo = (S.turnNo || 0) + r;
        probe(S, ps, 777 + pi * 31 + r, c.why !== 'user-scored' || c.fair);
        ps.craft++;
        if (c.fair) ps.craftFair++;
      }
    });
  }
  if (!QUIET) process.stdout.write('.');
});
if (!QUIET) process.stdout.write('\n');

ok('공정 대전: 각본을 벗어난 판단이 일반 고수(aiAction hard)와 100% 같다',
  stat.fairDiff === 0 && stat.fairCases >= MIN_CASES,
  'fairCases=' + stat.fairCases + ' diff=' + stat.fairDiff + (stat.fairEx.length ? ' ' + stat.fairEx.join(' | ') : ''));
ok('덱 순서 독립: 뒤집힐 2장 순서만 바꿔도 타짜의 수가 같다 (' + MIN_CASES + '+ 케이스)',
  stat.swapDiff === 0 && stat.cases >= MIN_CASES,
  'cases=' + stat.cases + ' diff=' + stat.swapDiff + (stat.swapEx.length ? ' ' + stat.swapEx.join(' | ') : ''));
ok('덱 내용 독립: 남은 더미를 통째로 섞어도 타짜의 수가 같다',
  stat.shufDiff === 0,
  'cases=' + stat.cases + ' diff=' + stat.shufDiff + (stat.shufEx.length ? ' ' + stat.shufEx.join(' | ') : ''));
ok('하네스 무결성: ' + presets.length + '종 프리셋 대국이 stuck·guard 없이 끝난다',
  stat.stuck === 0 && stat.guard === 0 && stat.invariantFail === 0,
  'games=' + stat.games + ' stuck=' + stat.stuck + ' guard=' + stat.guard + ' inv=' + stat.invariantFail);
const covered = presets.filter(P => stat.byPreset[P.id].fairCases > 0);
ok('공정 대전 케이스 모집: ' + presets.length + '종 모두에서 각본 이탈 판단을 확인했다',
  covered.length === presets.length,
  'covered=' + covered.length + '/' + presets.length + ' 미확인=' + presets.filter(P => !stat.byPreset[P.id].fairCases).map(P => P.id).join(','));

/* 프리셋 정의(각본)는 그대로 남아 있는가 — 수순 자체는 건드리지 않았다 */
(function planIntact() {
  const bad = presets.filter(P => !P.aiPlan || !P.aiPlan.length);
  ok('각본 유지: ' + presets.length + '종 모두 aiPlan(타짜 수순)을 그대로 갖고 있다', bad.length === 0, bad.map(P => P.id).join(','));
})();

let fails = 0;
out.forEach(o => { if (!o.ok) { fails++; console.log('FAIL ' + o.name + '  [' + o.detail + ']'); } });
if (!QUIET) console.log('---- 공정 대전 검증: ' + (out.length - fails) + '/' + out.length + ' 통과 (cases=' + stat.cases +
  ' · fair=' + stat.fairCases + ' · games=' + stat.games + ') ----');
if (fails) process.exit(1);
