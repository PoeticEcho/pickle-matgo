/* 피클 맞고 — 엔진 자동 대국 검증 (Node.js)
   사용: node tests/sim.js [게임수] [시드]
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;

const out = [];
const ok = (name, cond, detail) => out.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });

let seed = 7;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

/* 구역 사이에서 카드를 자리바꿈해 총수는 그대로 두고 배치만 바꾼다 */
function zonesOf(S) { return [S.deck, S.floor, S.hands.me, S.hands.ai]; }
function zoneOf(S, card) { return zonesOf(S).find(z => z.indexOf(card) >= 0); }
function moveTo(S, card, target) {
  const z = zoneOf(S, card);
  if (!z) return false;
  if (z === target) return true;
  for (let i = 0; i < target.length; i++) {
    if (target[i].month === card.month) continue;   /* 같은 달끼리 바꾸면 배치가 그대로다 */
    const other = target[i];
    z.splice(z.indexOf(card), 1); z.push(other);
    target.splice(target.indexOf(other), 1); target.push(card);
    return true;
  }
  return false;
}
function deckTop(S, card) {
  if (!moveTo(S, card, S.deck)) return false;
  S.deck.splice(S.deck.indexOf(card), 1);
  S.deck.push(card);          /* pop()이 뽑는 자리 = 배열 끝 */
  return true;
}
function freshGame() {
  /* 총통(손패·바닥)으로 끝난 배분은 건너뛰고 정상 국면을 잡는다 */
  let S = null;
  for (let i = 0; i < 200 && !S; i++) {
    const g = MATGO.createGame({ rng, first: 'me' });
    if (!g.over) S = g;
  }
  S.diff = 'normal';
  return S;
}
function givePi(S) {   /* 상대에게 피 한 장 — 뺏기 검증용 */
  const c = S.deck.find(x => x.kind === 'pi');
  if (c) { S.deck.splice(S.deck.indexOf(c), 1); S.captured.ai.push(c); }
  return c;
}
function ofMonth(S, m) { return MATGO.allCards(S).filter(c => c.month === m); }

/* ---------- 폭탄 → 폭탄 패 2장 → 덱 뒤집기 ---------- */
(function () {
  const S = freshGame();
  const M = 5;
  const cards = ofMonth(S, M);
  ok('픽스처: 5월 4장 확보', cards.length === 4, cards.length);
  cards.forEach(c => { if (S.hands.me.includes(c) || S.floor.includes(c)) moveTo(S, c, S.deck); });
  cards.forEach(c => moveTo(S, c, S.hands.me));
  moveTo(S, S.hands.me.find(c => c.month === M), S.deck);
  moveTo(S, S.deck.find(c => c.month === M), S.floor);
  /* 지금 뒤집을 패가 같은 달이면 폭탄이 아니라 뻑이 된다 — 다른 달로 */
  if (S.deck.length && S.deck[S.deck.length - 1].month === M) S.deck.unshift(S.deck.pop());
  MATGO.sortHand(S.hands.me);
  S.turn = 'me';
  const inHand = S.hands.me.filter(c => c.month === M).length;
  const onFloor = S.floor.filter(c => c.month === M).length;
  ok('픽스처: 손 3장 · 바닥 1장', inHand === 3 && onFloor === 1, inHand + '/' + onFloor);
  ok('픽스처: 상대 피 준비', !!givePi(S));
  const before = {
    hand: S.hands.me.length, deck: S.deck.length, cap: S.captured.me.length,
    pi: S.captured.ai.filter(c => c.kind === 'pi' || c.kind === 'double').length
  };
  const la = MATGO.legalActions(S, 'me');
  ok('폭탄 옵션 인식', la.bomb && la.bomb.some(b => b.month === M && b.type === 'bomb'), JSON.stringify(la.bomb));
  const st = MATGO.play(S, 'me', { type: 'bomb', month: M }, {});
  ok('폭탄: 손패 3장 → 폭탄 패 2장', S.hands.me.filter(c => c.kind === 'bomb').length === 2);
  ok('폭탄: 손패 총수 순변화 -1', S.hands.me.length === before.hand - 1, before.hand + '→' + S.hands.me.length);
  ok('폭탄: 네 장 먹음', S.captured.me.filter(c => c.month === M).length === 4, S.captured.me.filter(c => c.month === M).length);
  ok('폭탄: 상대 피 1장 뺏기', S.captured.ai.filter(c => c.kind === 'pi' || c.kind === 'double').length === before.pi - 1,
    before.pi + '→' + S.captured.ai.filter(c => c.kind === 'pi' || c.kind === 'double').length);
  ok('폭탄: ×2 배수 카운트', S.bombN.me === 1, S.bombN.me);
  ok('폭탄: 턴 종료', st.endTurn === true);
  ok('폭탄: 폭탄 패 생성 이벤트', st.events.some(e => e.k === 'bombcard' && e.n === 2));
  ok('폭탄: 피 뺏기 이벤트', st.events.some(e => e.k === 'steal' && e.tag === 'bomb'));
  S.turn = 'me';
  const a2 = MATGO.legalActions(S, 'me');
  ok('폭탄 뒤에도 손패를 낼 수 있다(뒤집기 강제 아님)', a2.flipOnly === false && a2.cards.length > 0 && a2.bombIds.length === 2,
    JSON.stringify({ flipOnly: a2.flipOnly, cards: a2.cards.length, bombIds: a2.bombIds.length }));
  const deckBefore = S.deck.length;
  const st2 = MATGO.play(S, 'me', { type: 'flip', id: S.hands.me.filter(c => c.kind === 'bomb')[0].id }, {});
  ok('폭탄 패 사용: 폭탄 패 -1, 덱 -1',
    S.hands.me.filter(c => c.kind === 'bomb').length === 1 && S.deck.length === deckBefore - 1,
    deckBefore + '→' + S.deck.length);
  ok('폭탄 패 사용: 덱에서 한 장 뒤집힘', st2.events.some(e => e.k === 'draw'));
  ok('폭탄 패 사용: 턴 종료', st2.endTurn === true);
  ok('폭탄 패 사용: 손패 균형', Math.abs(S.hands.me.length - S.hands.ai.length) <= 2,
    S.hands.me.length + '/' + S.hands.ai.length);
  ok('카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
  S.turn = 'me';
  const st3 = MATGO.play(S, 'me', { type: 'flip', id: S.hands.me.filter(c => c.kind === 'bomb')[0].id }, {});
  ok('두 번째 폭탄 패 소모', S.hands.me.filter(c => c.kind === 'bomb').length === 0 && st3.events.some(e => e.k === 'draw'));
  S.turn = 'me';
  const a3 = MATGO.legalActions(S, 'me');
  ok('폭탄 패 소진 뒤 정상 손패 차례', a3.flipOnly === false && a3.cards.length > 0, JSON.stringify({ cards: a3.cards.length }));
})();

/* ---------- 수류탄 ---------- */
(function () {
  const S = freshGame();
  const M = 7;
  const cards = ofMonth(S, M);
  cards.forEach(c => { if (S.hands.me.includes(c) || S.floor.includes(c)) moveTo(S, c, S.deck); });
  moveTo(S, cards[0], S.hands.me);
  moveTo(S, cards[1], S.hands.me);
  moveTo(S, cards[2], S.floor);
  moveTo(S, cards[3], S.floor);
  MATGO.sortHand(S.hands.me);
  S.turn = 'me';
  const inHand = S.hands.me.filter(c => c.month === M).length;
  const onFloor = S.floor.filter(c => c.month === M).length;
  ok('수류탄 픽스처: 손 2장 · 바닥 2장', inHand === 2 && onFloor === 2, inHand + '/' + onFloor);
  givePi(S);
  const before = { hand: S.hands.me.length, cap: S.captured.me.length };
  const la = MATGO.legalActions(S, 'me');
  ok('수류탄 옵션 인식', la.bomb && la.bomb.some(b => b.month === M && b.type === 'nade'), JSON.stringify(la.bomb));
  MATGO.play(S, 'me', { type: 'bomb', month: M }, {});
  ok('수류탄: 폭탄 패 1장', S.hands.me.filter(c => c.kind === 'bomb').length === 1, S.hands.me.filter(c => c.kind === 'bomb').length);
  ok('수류탄: 배수 없음', S.bombN.me === 0, S.bombN.me);
  ok('수류탄: 네 장 먹음', S.captured.me.filter(c => c.month === M).length === 4, S.captured.me.filter(c => c.month === M).length);
  ok('수류탄: 손패 순변화 -1', S.hands.me.length === before.hand - 1);
})();

/* ---------- 뻑: 첫뻑 7점 / 2연뻑 14점 ---------- */
(function () {
  const S = freshGame();
  const M = 9;
  const c1 = ofMonth(S, M);
  c1.forEach(c => { if (S.hands.me.includes(c) || S.floor.includes(c)) moveTo(S, c, S.deck); });
  moveTo(S, c1[0], S.hands.me);
  moveTo(S, c1[1], S.floor);
  deckTop(S, c1[2]);
  ok('뻑 픽스처', S.deck[S.deck.length - 1].month === M, S.deck[S.deck.length - 1].month);
  S.turn = 'me'; S.turnNo = 1; S.played.me = 0;
  const mine = S.hands.me.find(c => c.month === M);
  const st = MATGO.play(S, 'me', { type: 'card', id: mine.id }, {});
  ok('뻑 생성', S.peoks.some(p => p.month === M), S.peoks.length);
  ok('첫뻑 7점 보너스', S.bonusPts.me === 7, S.bonusPts.me);
  ok('첫뻑 이벤트', st.events.some(e => e.k === 'bonus' && e.pts === 7 && e.label === '첫뻑'));

  const M2 = 4;
  const c2 = ofMonth(S, M2);
  c2.forEach(c => { if (S.hands.me.includes(c) || S.floor.includes(c)) moveTo(S, c, S.deck); });
  moveTo(S, c2[0], S.hands.me);
  moveTo(S, c2[1], S.floor);
  deckTop(S, c2[2]);
  S.turn = 'me'; S.turnNo = 5;
  const mine2 = S.hands.me.find(c => c.month === M2);
  const st2 = MATGO.play(S, 'me', { type: 'card', id: mine2.id }, {});
  ok('2연뻑 14점 보너스 누적 21', S.bonusPts.me === 21, S.bonusPts.me);
  ok('2연뻑 이벤트', st2.events.some(e => e.k === 'bonus' && e.pts === 14 && e.label === '2연뻑'));
})();

/* ---------- 따닥: 첫 따닥 7점 ---------- */
(function () {
  const S = freshGame();
  const M = 10;
  const c = ofMonth(S, M);
  c.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, c[0], S.hands.me);
  moveTo(S, c[1], S.floor);
  moveTo(S, c[2], S.floor);
  deckTop(S, c[3]);
  MATGO.sortHand(S.hands.me);
  S.turn = 'me'; S.turnNo = 1;
  const mine = S.hands.me.find(x => x.month === M);
  const piBefore = S.captured.ai.filter(x => x.kind === 'pi' || x.kind === 'double').length;
  const st = MATGO.play(S, 'me', { type: 'card', id: mine.id, pick: S.floor.find(x => x.month === M).id }, {});
  ok('따닥: 네 장 먹음', S.captured.me.filter(x => x.month === M).length === 4, S.captured.me.filter(x => x.month === M).length);
  ok('따닥: 상대 피 1장', piBefore === 0 || S.captured.ai.filter(x => x.kind === 'pi' || x.kind === 'double').length === piBefore - 1);
  ok('첫 따닥 7점 보너스', S.bonusPts.me === 7, S.bonusPts.me);
  ok('따닥 이벤트', st.events.some(e => e.k === 'tag' && e.tag === '따닥'));
})();

/* ---------- 판쓸이 ---------- */
/* 턴이 최종 종료될 때(손패 낸 패 + 뒤집힌 패까지 처리한 뒤) 바닥이 비어야 판쓸이다.
   그래서 바닥에는 서로 다른 달 두 장만 남기고, 손패는 한 달·뒤집힐 패는 다른 달로 맞춰
   두 장씩 먹여 바닥을 완전히 비운다. */
(function () {
  const S = freshGame();
  const keep = S.floor[0];
  const other = S.floor.find(c => c.month !== keep.month);
  ok('판쓸이 픽스처: 바닥에 서로 다른 달 두 장', !!other, S.floor.map(c => c.month).join(','));
  if (!other) return;
  S.floor.slice().forEach(c => { if (c !== keep && c !== other) { S.floor.splice(S.floor.indexOf(c), 1); S.deck.push(c); } });
  const mK = MATGO.allCards(S).filter(c => c.month === keep.month && c !== keep);
  const mO = MATGO.allCards(S).filter(c => c.month === other.month && c !== other);
  ok('판쓸이 픽스처: 같은 달 패', !!mK.length && !!mO.length, mK.length + '/' + mO.length);
  if (!mK.length || !mO.length) return;
  moveTo(S, mK[0], S.hands.me);          /* 낼 손패 — 바닥의 keep과 짝 */
  deckTop(S, mO[0]);                     /* 뒤집힐 패 — 바닥의 other와 짝 */
  ok('판쓸이 픽스처: 덱 맨 위 = other 달', S.deck[S.deck.length - 1].month === other.month, S.deck[S.deck.length - 1].month);
  ok('판쓸이 픽스처: 바닥 2장', S.floor.length === 2, S.floor.length);
  /* 상대에게 피 한 장을 쥐여 준다 — 판쓸이로 뺏길 대상 */
  const piCard = S.deck.find(c => c.kind === 'pi');
  if (piCard) { S.deck.splice(S.deck.indexOf(piCard), 1); S.captured.ai.push(piCard); }
  const piBefore = S.captured.ai.filter(c => c.kind === 'pi').length;
  S.turn = 'me'; S.turnNo = 1;
  const st = MATGO.play(S, 'me', { type: 'card', id: mK[0].id }, {});
  ok('판쓸이: 바닥 비움', S.floor.length === 0, 'floor ' + S.floor.length);
  ok('판쓸이: 상대 피 1장', piBefore === 0 || S.captured.ai.filter(c => c.kind === 'pi').length === piBefore - 1,
    piBefore + '→' + S.captured.ai.filter(c => c.kind === 'pi').length);
  ok('판쓸이 이벤트', st.events.some(e => e.k === 'tag' && e.tag === '판쓸이'), JSON.stringify(st.events.filter(e => e.k === 'tag').map(e => e.tag)));
  ok('판쓸이: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
})();

/* ---------- 쪽 ---------- */
(function () {
  const S = freshGame();
  const M = 3;
  const c = ofMonth(S, M);
  c.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, c[0], S.hands.me);
  deckTop(S, c[1]);
  MATGO.sortHand(S.hands.me);
  S.turn = 'me'; S.turnNo = 1;
  const mine = S.hands.me.find(x => x.month === M);
  const piBefore = S.captured.ai.filter(x => x.kind === 'pi' || x.kind === 'double').length;
  const st = MATGO.play(S, 'me', { type: 'card', id: mine.id }, {});
  ok('쪽: 두 장 먹음', S.captured.me.filter(x => x.month === M).length === 2, S.captured.me.filter(x => x.month === M).length);
  ok('쪽: 상대 피 1장', piBefore === 0 || S.captured.ai.filter(x => x.kind === 'pi' || x.kind === 'double').length === piBefore - 1);
  ok('쪽 이벤트', st.events.some(e => e.k === 'tag' && e.tag === '쪽'));
})();

/* ---------- 대량 자동 대국 ---------- */
const N = parseInt(process.argv[2] || '400', 10);
let seed2 = parseInt(process.argv[3] || '20261206', 10);
const rng2 = () => { seed2 = (seed2 * 1664525 + 1013904223) >>> 0; return seed2 / 4294967296; };
const stats = {
  games: 0, steps: 0, bombs: 0, nades: 0, bombCardsMade: 0, bombFlips: 0, steals: 0,
  bonusEvents: 0, bonusSteals: 0, shakes: 0, multiShake: 0, holds: 0, chongtongChoice: 0,
  peokTags: 0, ttadak: 0, jok: 0, sweeps: 0,
  reasons: {}, maxHandDiff: 0, bombCardGames: 0
};
const problems = [];
for (let g = 0; g < N; g++) {
  const bonusOn = (g % 2 === 0);
  const diff = ['easy', 'normal', 'hard'][g % 3];
  const want = bonusOn ? 50 : 48;
  let sawBombCard = false;
  let res = null;
  try {
    res = MATGO.selfPlay({
      diff, bonus: bonusOn, rng: rng2,
      onStep(S, label, p, st) {
        stats.steps++;
        const tot = MATGO.totalCards(S);
        if (tot !== want) problems.push(`game ${g} ${label}: 카드 총수 ${tot} ≠ ${want}`);
        const a = S.hands.me.length, b = S.hands.ai.length;
        stats.maxHandDiff = Math.max(stats.maxHandDiff, Math.abs(a - b));
        if (a < 0 || b < 0) problems.push(`game ${g}: 손패 음수`);
        if (S.deck.length < 0) problems.push(`game ${g}: 덱 음수`);
        const mB = S.hands.me.some(c => c.kind === 'bomb');
        const aB = S.hands.ai.some(c => c.kind === 'bomb');
        if (mB || aB) sawBombCard = true;
        if (st == null || !st.events) return;
        for (const e of st.events) {
          if (e.k === 'bombcard') stats.bombCardsMade += e.n;
          if (e.k === 'bomb') { if (e.type === 'bomb') stats.bombs++; else stats.nades++; }
          if (e.k === 'useBomb') stats.bombFlips++;
          if (e.k === 'steal') {
            stats.steals++;
            if (e.tag === 'jok') stats.jok++;
            if (e.tag === 'ttadak') stats.ttadak++;
            if (e.tag === 'sweep') stats.sweeps++;
            if (e.tag === 'bonus') stats.bonusSteals++;
          }
          if (e.k === 'shake') { stats.shakes++; if (e.n > 1) stats.multiShake++; }
          if (e.k === 'hold') stats.holds++;
          if (e.k === 'chongtong') stats.chongtongChoice++;
          if (e.k === 'bonus') stats.bonusEvents++;
          if (e.k === 'tag' && e.tag === '뻑') stats.peokTags++;
        }
      }
    });
  } catch (err) {
    problems.push(`game ${g}: 예외 ${err.message}`);
    continue;
  }
  if (!res) continue;
  if (sawBombCard) stats.bombCardGames++;
  stats.games++;
  const S = res.S;
  stats.reasons[S.overReason] = (stats.reasons[S.overReason] || 0) + 1;
  if (S.overReason === 'stuck' || S.overReason === 'guard') problems.push(`game ${g}: ${S.overReason} (${res.steps} steps)`);
  if (MATGO.totalCards(S) !== want) problems.push(`game ${g}: 종국 카드 총수 ${MATGO.totalCards(S)}`);
  const leftover = S.hands.me.filter(c => c.kind === 'bomb').length + S.hands.ai.filter(c => c.kind === 'bomb').length;
  stats.bombLeftover = (stats.bombLeftover || 0) + leftover;
}

const fails = out.filter(o => !o.ok);
/* 새 규칙이 자동 대국에서도 실제로 나오는지 */
ok('자동 대국: 보너스패 피 뺏기 등장', stats.bonusSteals > 0, stats.bonusSteals);
ok('자동 대국: 여러 번 흔들기 등장', stats.multiShake > 0, stats.multiShake + '/' + stats.shakes);
ok('자동 대국: 총통·들고치기 선택 처리', stats.chongtongChoice + stats.holds > 0 || stats.reasons.chongtong > 0,
  JSON.stringify({ c: stats.chongtongChoice, h: stats.holds, r: stats.reasons }));
out.forEach(o => console.log((o.ok ? 'OK   ' : 'FAIL ') + o.name + (o.detail ? '  [' + o.detail + ']' : '')));
console.log(`\n---- 단위 검증: ${out.length - fails.length}/${out.length} 통과`);console.log('---- 자동 대국:', JSON.stringify(stats, null, 1));
console.log('---- 문제:', problems.length);
problems.slice(0, 15).forEach(p => console.log('  -', p));
process.exit(fails.length === 0 && problems.length === 0 ? 0 : 1);
