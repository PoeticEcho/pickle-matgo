/* 피클 맞고 — 도사 승률·속도 벤치마크 (수정 전/후 비교용)
   사용: node tests/dosa_bench.js [--games=40] [--levels=1,2,3] [--opp=hard] [--json]

   같은 시드·같은 대국 하네스로 Lv.1/Lv.2/Lv.3 vs 고수(hard)를 돌려
   승률(결착 기준)과 도사 수당 평균 응답시간(ms)을 낸다.
   수정 전(2557e30) 사본에 이 파일을 복사해 돌리면 그대로 비교 수치가 된다.

   · 턴 종료 규칙은 app.js gameLoop/applyTurn과 같다 — 뒤집기·국진 대기를 풀면
     그 턴이 끝난 것으로 보고 고/스톱을 묻고 차례를 넘긴다.
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;
const DOSA = require(path.join(__dirname, '..', 'dosa-ai.js'));

const ARG = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.split('=')[1] : null; };
const GAMES = +(ARG('games') || 40);
const OPP = ARG('opp') || 'hard';
const LEVELS = (ARG('levels') || '1,2,3').split(',').map(Number);
const JSON_OUT = process.argv.includes('--json');

function seedRng(seed) {
  let x = seed >>> 0;
  return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; };
}
const other = p => (p === 'me' ? 'ai' : 'me');
/* 수정 전 엔진(hasPlayable 없음)과 수정 후 엔진을 같은 하네스로 돌린다 */
const hasPlayable = (S, p) => MATGO.hasPlayable ? MATGO.hasPlayable(S, p)
  : (MATGO.realCount(S, p) > 0 || (S.hands[p].some(c => c.kind === 'bomb') && S.deck.length > 0));

function playOne(level, aiSide, oppDiff, seed) {
  const rnd = seedRng(seed);
  const S = MATGO.createGame({ rng: rnd });
  S.diff = oppDiff;
  const st = { ms: 0, moves: 0, maxMs: 0, winner: null, reason: null, illegal: 0, gos: 0 };
  const dosaTurn = p => p === aiSide;
  const askGoStop = p => {
    if (!S || S.over) return;
    const d = MATGO.scoreDetail(S.captured[p]);
    const canGo = !(S.go[p] > 0 && d.total <= S.scoreAtGo[p]);
    if (d.total < 7 || !canGo) return;
    const noCards = !hasPlayable(S, p);
    const choice = noCards ? 'stop' : (dosaTurn(p) ? DOSA.chooseGoStop(S, p, level) : MATGO.aiGoStop(S, p, oppDiff));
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
        if (stc.endTurn) endTurn(p);          /* take — 끝 / hold 면 같은 차례 계속 */
        continue;
      }
      if (pend.kind === 'gukjin') {
        MATGO.resolveGukjin(S, dosaTurn(p) ? DOSA.chooseGukjin(S, p, level) : MATGO.aiGukjinMode(S, p, oppDiff));
      } else {
        let c;
        if (dosaTurn(p)) { c = DOSA.choosePick(S, p, pend.cards, level); if (!c) st.illegal++; }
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
    if (dosaTurn(p)) {
      const t0 = process.hrtime.bigint();
      const mv = DOSA.chooseAction(S, p, level);
      const dt = Number(process.hrtime.bigint() - t0) / 1e6;
      st.ms += dt; st.moves++; st.maxMs = Math.max(st.maxMs, dt);
      if (!mv) { st.illegal++; break; }
      act = { type: mv.type, id: mv.id, month: mv.month, pick: mv.pick };
    } else {
      act = MATGO.aiAction(S, p, oppDiff);
    }
    if (!act) { st.illegal++; break; }
    const res = MATGO.play(S, p, act, { autoPick: c => dosaTurn(p) ? DOSA.choosePick(S, p, c, level) : MATGO.aiPendingPick(S, p, c) });
    if (!res.events.length && !res.pending) { st.illegal++; break; }
    if (res.pending) continue;
    if (res.endTurn) endTurn(p);
  }
  if (!S.over) { S.over = true; S.overReason = 'guard'; }
  st.winner = S.winner || null;
  st.reason = S.overReason;
  return st;
}

const results = [];
for (const lv of LEVELS) {
  let w = 0, l = 0, d = 0, ms = 0, moves = 0, maxMs = 0, illegal = 0, gameMs = 0, gos = 0;
  for (let i = 1; i <= GAMES; i++) {
    const t0 = Date.now();
    const r = playOne(lv, 'ai', OPP, 90000 + i * 991 + lv * 13);
    gameMs += Date.now() - t0;
    if (r.winner === 'ai') w++; else if (r.winner === 'me') l++; else d++;
    ms += r.ms; moves += r.moves; maxMs = Math.max(maxMs, r.maxMs); illegal += r.illegal; gos += r.gos;
  }
  const dec = w + l;
  const row = {
    level: lv, opp: OPP, games: GAMES, wins: w, losses: l, draws: d,
    winRate: dec ? Math.round((w / dec) * 1000) / 10 : 0,
    avgMs: moves ? Math.round((ms / moves) * 100) / 100 : 0,
    avgGameMs: Math.round(gameMs / GAMES),
    maxMs: Math.round(maxMs), moves: moves, illegal: illegal, gos: gos
  };
  results.push(row);
  if (!JSON_OUT) console.log('Lv.' + lv + ' vs ' + OPP + ' — ' + w + '승 ' + l + '패 ' + d + '무 · 승률 ' + row.winRate + '% · 평균 ' + row.avgMs + 'ms/수 · 판당 ' + row.avgGameMs + 'ms · 최대 ' + row.maxMs + 'ms · 고 ' + gos + '회 · 불법 ' + illegal);
}
if (JSON_OUT) console.log(JSON.stringify(results));
