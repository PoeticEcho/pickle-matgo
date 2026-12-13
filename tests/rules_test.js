/* 피클 맞고 — 한게임 상세 규칙 3종 검증 (독박 · 3연뻑 49점 · 바닥 총통)
   사용: node tests/rules_test.js
*/
const path = require('path');
const MATGO = require(path.join(__dirname, '..', 'engine.js')).MATGO;

const out = [];
const ok = (name, cond, detail) => out.push({ name, ok: !!cond, detail: detail === undefined ? '' : String(detail) });
let seed = 12345;
const rng = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

function fresh(opt) { const S = MATGO.createGame(Object.assign({ rng, first: 'me' }, opt || {})); S.diff = 'normal'; return S; }
function zonesOf(S) { return [S.deck, S.floor, S.hands.me, S.hands.ai]; }
function zoneOf(S, card) { return zonesOf(S).find(z => z.indexOf(card) >= 0); }
function moveTo(S, card, target) {
  const z = zoneOf(S, card);
  if (!z) return false;
  if (z === target) return true;
  for (let i = 0; i < target.length; i++) {
    if (target[i].month === card.month) continue;
    const o = target[i];
    z.splice(z.indexOf(card), 1); z.push(o);
    target.splice(target.indexOf(o), 1); target.push(card);
    return true;
  }
  return false;
}
function deckTop(S, card) {
  if (!moveTo(S, card, S.deck)) return false;
  S.deck.splice(S.deck.indexOf(card), 1);
  S.deck.push(card);
  return true;
}
function ofMonth(S, m) { return MATGO.allCards(S).filter(c => c.month === m); }
/* 광 3장(비 제외 1·3·8월) — 기본 3점 */
function gwang3(S) {
  return [1, 3, 8].map(m => MATGO.allCards(S).find(c => c.month === m && c.kind === 'gwang')).filter(Boolean);
}
function otherMonthNot(S, m) {   /* 덱 맨 위가 m월이면 뻑이 된다 — 다른 달로 바꿔 둔다 */
  let guard = 0;
  while (S.deck.length && S.deck[S.deck.length - 1].month === m && guard++ < 60) S.deck.unshift(S.deck.pop());
}

/* ---------- ① 독박: 고를 부른 쪽이 스톱으로 지면 혼자 2배 ---------- */
(function () {
  const S = fresh();
  S.go.ai = 1; S.scoreAtGo.ai = 8;
  /* 3광(3점)을 쥐여 준다 — 0점×2는 검증이 되지 않는다 */
  gwang3(S).forEach(c => S.captured.me.push(c));
  const r = MATGO.settle(S, 'me', 'stop');
  ok('독박: 기본 점수 확보', r.base >= 3, r.base);
  ok('독박: 배수 목록에 독박 ×2', r.mults.some(x => x[0] === '독박' && x[1] === 2), JSON.stringify(r.mults));
  const others = r.mults.filter(x => x[0] !== '독박').reduce((m, x) => m * x[1], 1);
  ok('독박: 최종 점수 = (기본+고) × (다른 배수 × 독박 ×2)', r.pts === r.afterGo * others * 2, r.base + '→' + r.pts + ' mults=' + JSON.stringify(r.mults));
  ok('독박: 독박이 배수에 ×2로 반영', r.mult === others * 2, r.mult + ' vs ' + others * 2);
  ok('독박: 미리보기(multListOf)에도 표시', MATGO.multListOf(S, 'me').some(x => x[0] === '독박'), JSON.stringify(MATGO.multListOf(S, 'me')));

  const S2 = fresh();
  const r2 = MATGO.settle(S2, 'me', 'stop');
  ok('고 없이 이기면 독박 없음', !r2.mults.some(x => x[0] === '독박'), JSON.stringify(r2.mults));
  ok('고 없이 이기면 배수 1', r2.mult === 1, r2.mult);

  /* 고를 부른 내가 지는 쪽(상대 스톱) — 상대 점수에만 2배 */
  const S3 = fresh();
  S3.go.me = 2; S3.scoreAtGo.me = 9;
  gwang3(S3).forEach(c => S3.captured.ai.push(c));
  const r3 = MATGO.settle(S3, 'ai', 'stop');
  const others3 = r3.mults.filter(x => x[0] !== '독박').reduce((m, x) => m * x[1], 1);
  ok('내가 고한 채 상대 스톱 → 상대 점수에 독박 ×2', r3.mults.some(x => x[0] === '독박') && r3.pts === r3.afterGo * others3 * 2, r3.base + '→' + r3.pts);

  const S4 = fresh();
  S4.go.ai = 1;
  const r4 = MATGO.settle(S4, 'me', 'peok3');
  ok('3뻑 종료에는 독박 배수 없음', !r4.mults.some(x => x[0] === '독박'), JSON.stringify(r4.mults));
})();

/* ---------- ② 3연뻑 49점 고정 ---------- */
function rigPeok(S, month, turnNo) {
  const c = ofMonth(S, month);
  c.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, c[0], S.hands.me);
  moveTo(S, c[1], S.floor);
  otherMonthNot(S, month);      /* 먼저 다른 달을 덱 맨 위로 돌려놓고 */
  deckTop(S, c[2]);            /* 그다음 뻑할 달 패를 맨 위에 */
  MATGO.sortHand(S.hands.me);
  S.turn = 'me'; S.turnNo = turnNo;
  return MATGO.play(S, 'me', { type: 'card', id: S.hands.me.find(x => x.month === month).id }, {});
}
(function () {
  const S = fresh();
  const st1 = rigPeok(S, 5, 1);
  ok('1뻑: peokPts 7', S.peokPts.me === 7, S.peokPts.me);
  ok('1뻑: 게임 계속', !S.over);
  const st2 = rigPeok(S, 9, 3);
  ok('2연뻑: peokPts 21', S.peokPts.me === 21, S.peokPts.me);
  ok('2연뻑: 게임 계속', !S.over);
  const st3 = rigPeok(S, 6, 5);
  ok('3연뻑: 즉시 종료', S.over === true && S.overReason === 'peok3', S.overReason);
  ok('3연뻑: 승자는 뻑한 쪽', S.winner === 'me', S.winner);
  ok('3연뻑: 연속 플래그', S.peok3Consecutive === true, S.peok3Consecutive);
  ok('3연뻑: 7+14+21 누적 42', S.peokPts.me === 42, S.peokPts.me);
  ok('3연뻑: 이벤트 라벨', st3.events.some(e => e.k === 'tag' && e.tag === '3연뻑'), JSON.stringify(st3.events.map(e => e.tag).filter(Boolean)));
  const r = MATGO.settle(S, 'me', 'peok3');
  ok('3연뻑: 49점 고정', r.pts === 49, r.pts);
  ok('3연뻑: 배수 없음', r.mult === 1 && r.mults.length === 0, JSON.stringify(r.mults));
  ok('3연뻑: 뻑 보너스 42점은 49점에 포함(중복 지급 없음)', r.bonusNet === 0, r.bonusNet);
  ok('3연뻑: 결과에 peok3 정보', r.peok3 && r.peok3.consecutive === true && r.peok3.score === 49, JSON.stringify(r.peok3));

  /* 손해를 먼저 받은 쪽(상대 3연뻑)도 같은 정산 */
  const S2 = fresh();
  S2.peok3Consecutive = true;
  const r2 = MATGO.settle(S2, 'ai', 'peok3');
  ok('상대 3연뻑: 49점 · 내 패배', r2.pts === 49 && r2.playerWon === false, r2.pts + '/' + r2.playerWon);
})();

/* ---------- ②-b 비연속 3뻑: 7점 + 실제로 받은 뻑 보너스만 ---------- */
/* 뻑이 아닌 보통 턴을 한 번 둔다 — 연속 뻑이 끊기는지(peokStack 초기화)를 실제 진행으로 확인한다 */
function noPeokTurn(S) {
  S.turn = 'me';
  const a = MATGO.legalActions(S, 'me');
  if (!a || !a.cards.length) return false;
  const objs = a.cards.map(id => S.hands.me.find(c => c.id === id)).filter(Boolean);
  const top = S.deck[S.deck.length - 1];
  /* 바닥에도 덱 맨 위에도 없는 달의 패 — 뻑도 쪽도 나지 않는 수 */
  const cand = objs.find(c => !S.floor.some(f => f.month === c.month) && (!top || top.month !== c.month)) || objs[0];
  if (!cand) return false;
  const st = MATGO.play(S, 'me', { type: 'card', id: cand.id }, { autoPick: (c) => MATGO.aiBest(c, S, 'me') });
  return st.events.length > 0 && !st.madePeok;
}
(function () {
  const S = fresh();
  const st1 = rigPeok(S, 5, 1);           /* 1뻑 — 자기 첫 패 차례라 7점 */
  ok('1뻑: 첫뻑 7점', S.bonusPts.me === 7, S.bonusPts.me);
  const broke = noPeokTurn(S);            /* 사이에 뻑이 아닌 차례 → 연속 끊김 */
  ok('비연속 3뻑: 중간 보통 턴에서 연속이 끊긴다', broke && S.peokStack.me === 0,
    'broke=' + broke + ' stack=' + JSON.stringify(S.peokStack));
  rigPeok(S, 9, 3);                       /* 두 번째 뻑 — 첫 패 차례가 아니므로 0점 */
  ok('비연속 3뻑: 두 번째 뻑 보너스 0점', S.peokPts.me === 7, S.peokPts.me);
  const st3 = rigPeok(S, 6, 5);           /* 세 번째 뻑 → 종료. 앞선 두 번이 이어졌으니 2연뻑 14점 */
  ok('비연속 3뻑: 세 번째는 2연뻑 14점', st3.events.some(e => e.k === 'bonus' && e.pts === 14 && e.label === '2연뻑'),
    JSON.stringify(st3.events.filter(e => e.k === 'bonus')));
  ok('비연속 3뻑: 즉시 종료', S.over && S.overReason === 'peok3', S.overReason);
  ok('비연속 3뻑: 연속 플래그 false', S.peok3Consecutive === false, S.peok3Consecutive);
  ok('비연속 3뻑: \'3뻑\' 태그', st3.events.some(e => e.k === 'tag' && e.tag === '3뻑'), JSON.stringify(st3.events.map(e => e.tag).filter(Boolean)));
  const r = MATGO.settle(S, 'me', 'peok3');
  ok('비연속 3뻑: 7점', r.pts === 7, r.pts);
  ok('비연속 3뻑: 뻑 보너스 21점(첫뻑 7 + 2연뻑 14)은 따로 지급', r.bonusNet === 21, r.bonusNet);
  ok('비연속 3뻑: 합계 28점 상당', r.pts + Math.max(0, r.bonusNet) === 28, r.pts + '+' + r.bonusNet);
})();

/* ---------- ③ 바닥 총통: 바닥에 한 달 4장 → 즉시 종료, 선 10점 ---------- */
(function () {
  /* 바닥 총통이 나오는 시드를 찾는다(재배분하지 않고 즉시 종료되는지도 함께 확인) */
  let found = null, tries = 0;
  let s2 = 999;
  const rng2 = () => { s2 = (s2 * 1664525 + 1013904223) >>> 0; return s2 / 4294967296; };
  for (; tries < 6000 && !found; tries++) {
    const S = MATGO.createGame({ rng: rng2, first: 'ai' });
    const cnt = {};
    S.floor.forEach(c => { cnt[c.month] = (cnt[c.month] || 0) + 1; });
    const four = Object.keys(cnt).find(m => cnt[m] >= 4);
    if (four) found = { S: S, month: +four };
    else if (S.over) { /* 손패 총통도 가능 — 무시 */ }
  }
  ok('바닥 총통 픽스처 발견', !!found, 'tries=' + tries);
  if (found) {
    const S = found.S;
    ok('바닥 총통: 즉시 종료', S.over === true && S.overReason === 'chongtong', S.overReason);
    ok('바닥 총통: 선(ai) 승리', S.chongtong === 'ai' && S.winner === 'ai', S.chongtong);
    ok('바닥 총통: 종류 floor', S.chongtongType === 'floor', S.chongtongType);
    ok('바닥 총통: 바닥에 4장 유지', S.floor.filter(c => c.month === found.month).length === 4,
      S.floor.filter(c => c.month === found.month).length);
    const r = MATGO.settle(S, S.chongtong, 'chongtong');
    ok('바닥 총통: 10점 고정', r.pts === 10 && r.mult === 1 && r.mults.length === 0, r.pts + '/' + r.mult);
    ok('바닥 총통: 결과에 종류 표시', r.chongtongType === 'floor', r.chongtongType);
    ok('바닥 총통: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
  }

  /* 양쪽 손패 총통 — 선택 없이 선 승리(10점) */
  let handChong = null;
  let s3 = 4242;
  const rng3 = () => { s3 = (s3 * 1664525 + 1013904223) >>> 0; return s3 / 4294967296; };
  for (let i = 0; i < 6000 && !handChong; i++) {
    const S = MATGO.createGame({ rng: rng3, first: 'me' });
    if (S.over && S.overReason === 'chongtong' && S.chongtongType === 'hand') handChong = S;
  }
  ok('양쪽 손패 총통 픽스처 발견', !!handChong);
  if (handChong) {
    const r = MATGO.settle(handChong, handChong.chongtong, 'chongtong');
    ok('양쪽 손패 총통: 10점 고정 · 선택 없음', r.pts === 10 && r.chongtongType === 'hand' && !handChong.pending,
      r.pts + '/' + r.chongtongType);
  }
})();

/* ---------- ④ 피박 0장 포함 (한게임 신맞고) ---------- */
(function () {
  const S = fresh();
  /* 내가 피 10장(피 1점), 상대 피 0장 → 피박 ×2 */
  MATGO.allCards(S).filter(c => c.kind === 'pi').slice(0, 10).forEach(c => giveTo(S, c.id, S.captured.me));
  const d = MATGO.scoreDetail(S.captured.me);
  const r = MATGO.settle(S, 'me', 'stop');
  ok('피박: 피 10장이면 피 점수 확보', d.piPts >= 1, d.pi + '장 ' + d.piPts + '점');
  ok('피박: 상대 피 0장도 피박 ×2', MATGO.scoreDetail(S.captured.ai).pi === 0 && r.mults.some(x => x[0] === '피박' && x[1] === 2),
    JSON.stringify(r.mults));
  ok('피박: 미리보기(multListOf)에도 0장 피박', MATGO.multListOf(S, 'me').some(x => x[0] === '피박'), JSON.stringify(MATGO.multListOf(S, 'me')));
  /* 상대 피 8장이면 피박 아님 */
  const S2 = fresh();
  const allPi = MATGO.allCards(S2).filter(c => c.kind === 'pi');
  allPi.slice(0, 10).forEach(c => giveTo(S2, c.id, S2.captured.me));
  allPi.slice(10, 18).forEach(c => giveTo(S2, c.id, S2.captured.ai));
  const r2 = MATGO.settle(S2, 'me', 'stop');
  ok('피박: 상대 피 8장이면 피박 없음', MATGO.scoreDetail(S2.captured.ai).pi === 8 && !r2.mults.some(x => x[0] === '피박'),
    MATGO.scoreDetail(S2.captured.ai).pi + '장 ' + JSON.stringify(r2.mults));
})();

/* ---------- ⑤ 마지막 손패의 뻑·쪽 예외 ---------- */
/* 구역 어디서든 카드를 하나 꺼낸다(총수는 그대로) */
function pull(S, id) {
  const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
  for (const z of zones) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
  return null;
}
function giveTo(S, id, zone) { const c = pull(S, id); if (c) zone.push(c); return c; }
function anyBonus(S) { return MATGO.allCards(S).find(MATGO.isBonus); }
/* 손패를 한 장만 남긴다(나머지는 덱으로) */
function onlyCard(S, p, keepId) {
  S.hands[p].slice().forEach(c => { if (c.id !== keepId) { S.hands[p].splice(S.hands[p].indexOf(c), 1); S.deck.push(c); } });
}
(function () {
  /* (a) 마지막 패 + 바닥 1장 + 뒤집은 패 같은 달 → 뻑이 아니라 두 장 먹기 */
  const S = fresh();
  const M = 5;
  const c = ofMonth(S, M);
  c.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, c[0], S.hands.me);
  moveTo(S, c[1], S.floor);
  onlyCard(S, 'me', c[0].id);
  otherMonthNot(S, M);
  deckTop(S, c[2]);
  S.turn = 'me'; S.turnNo = 5; S.played.me = 1;
  const st = MATGO.play(S, 'me', { type: 'card', id: c[0].id }, { autoPick: (x) => MATGO.aiBest(x, S, 'me') });
  ok('마지막 패 뻑 예외: 뻑 더미를 만들지 않는다', S.peoks.length === 0, S.peoks.length);
  ok('마지막 패 뻑 예외: 낸 패와 바닥 패를 그대로 먹는다',
    S.captured.me.some(x => x.id === c[0].id) && S.captured.me.some(x => x.id === c[1].id), S.captured.me.length);
  ok('마지막 패 뻑 예외: 뒤집은 패는 바닥에 깔린다', S.floor.some(x => x.id === c[2].id) || S.captured.me.some(x => x.id === c[2].id),
    'floor=' + S.floor.length + ' cap=' + S.captured.me.length);
  ok('마지막 패 뻑 예외: 뻑 보너스 없음', S.bonusPts.me === 0, S.bonusPts.me);
  ok('마지막 패 뻑 예외: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));

  /* (b) 마지막 패 + 바닥 짝 없음 + 뒤집은 패 같은 달 → 쪽이지만 피는 안 뺏는다 */
  const S2 = fresh();
  const M2 = 3;
  const d = ofMonth(S2, M2);
  d.forEach(x => { if (S2.hands.me.includes(x) || S2.floor.includes(x)) moveTo(S2, x, S2.deck); });
  moveTo(S2, d[0], S2.hands.me);
  onlyCard(S2, 'me', d[0].id);
  /* 상대 피를 2장 쥐여 준다 */
  const oppPis = MATGO.allCards(S2).filter(x => x.kind === 'pi').slice(0, 2);
  oppPis.forEach(x => { if (!S2.deck.includes(x)) return; moveTo(S2, x, S2.captured.ai); });
  const piBefore = MATGO.piCount(S2.captured.ai);
  otherMonthNot(S2, M2);
  deckTop(S2, d[1]);
  S2.turn = 'me'; S2.turnNo = 7; S2.played.me = 1;
  const st2 = MATGO.play(S2, 'me', { type: 'card', id: d[0].id }, { autoPick: (x) => MATGO.aiBest(x, S2, 'me') });
  ok('마지막 패 쪽 예외: 두 장은 먹는다',
    S2.captured.me.some(x => x.id === d[0].id) && S2.captured.me.some(x => x.id === d[1].id), S2.captured.me.length);
  ok('마지막 패 쪽 예외: 상대 피를 뺏지 않는다', MATGO.piCount(S2.captured.ai) === piBefore,
    piBefore + '→' + MATGO.piCount(S2.captured.ai));
  ok('마지막 패 쪽 예외: 피 뺏기 이벤트 없음', !st2.events.some(e => e.k === 'steal' && e.tag === 'jok'),
    JSON.stringify(st2.events.filter(e => e.k === 'steal')));

  /* (c) 마지막이 아니면 그대로 뻑·쪽이 성립한다 */
  const S3 = fresh();
  const M3 = 8;
  const e = ofMonth(S3, M3);
  e.forEach(x => { if (S3.hands.me.includes(x) || S3.floor.includes(x)) moveTo(S3, x, S3.deck); });
  moveTo(S3, e[0], S3.hands.me);
  moveTo(S3, e[1], S3.floor);
  otherMonthNot(S3, M3);
  deckTop(S3, e[2]);
  S3.turn = 'me'; S3.turnNo = 3; S3.played.me = 1;
  MATGO.play(S3, 'me', { type: 'card', id: e[0].id }, { autoPick: (x) => MATGO.aiBest(x, S3, 'me') });
  ok('마지막이 아니면 뻑 그대로', S3.peoks.some(p => p.month === M3), S3.peoks.length);
})();

/* ---------- ⑥ 흔들기 — 아무 차례나, 여러 번 ---------- */
(function () {
  const S = fresh();
  /* 1월 3장 + 6월 3장을 손에 쥐여 준다 */
  const m1 = ofMonth(S, 1);
  const m6 = ofMonth(S, 6);
  m1.concat(m6).forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  m1.forEach(x => moveTo(S, x, S.hands.me));
  m6.forEach(x => moveTo(S, x, S.hands.me));
  /* 바닥에서 1·6월을 치운다(폭탄·흔들기 조건) */
  S.floor.slice().forEach(x => { if (x.month === 1 || x.month === 6) { S.floor.splice(S.floor.indexOf(x), 1); S.deck.push(x); } });
  MATGO.sortHand(S.hands.me);
  S.turn = 'me'; S.played.me = 1;   /* 이미 패를 낸 뒤(첫 차례 아님)에도 가능 */
  let a = MATGO.legalActions(S, 'me');
  ok('흔들기: 첫 차례가 아니어도 후보가 있다', a.shake.length >= 2, JSON.stringify(a.shake));
  MATGO.play(S, 'me', { type: 'shake', month: 1 }, {});
  ok('흔들기 1회: shakeN 1 · ×2', S.shakeN.me === 1 && MATGO.multListOf(S, 'me').some(x => x[0].indexOf('흔들기') === 0 && x[1] === 2),
    JSON.stringify(MATGO.multListOf(S, 'me')));
  a = MATGO.legalActions(S, 'me');
  ok('흔들기: 같은 달은 다시 못 흔든다', a.shake.indexOf(1) < 0 && a.shake.indexOf(6) >= 0, JSON.stringify(a.shake));
  S.turn = 'me';
  MATGO.play(S, 'me', { type: 'shake', month: 6 }, {});
  ok('흔들기 2회: shakeN 2 · ×4', S.shakeN.me === 2 && MATGO.multListOf(S, 'me').some(x => x[1] === 4),
    JSON.stringify(MATGO.multListOf(S, 'me')));
  ok('흔들기 2회: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
  /* 세 번째 흔들기는 없음(더 이상 3장 같은 달이 없음) */
  ok('흔들기: 남은 달이 없으면 후보 없음', MATGO.legalActions(S, 'me').shake.length === 0,
    JSON.stringify(MATGO.legalActions(S, 'me').shake));
})();

/* ---------- ⑦ 보너스패 — 상대 피 1장 뺏기, 보너스 뒤 뻑 ---------- */
(function () {
  const S = fresh();
  /* 상대 피 3장 */
  const pis = MATGO.allCards(S).filter(x => x.kind === 'pi').slice(0, 3);
  pis.forEach(x => giveTo(S, x.id, S.captured.ai));
  const piBefore = MATGO.piCount(S.captured.ai);
  const bonus = giveTo(S, anyBonus(S).id, S.hands.me);
  S.turn = 'me';
  const st = MATGO.play(S, 'me', { type: 'bonus', id: bonus.id }, {});
  ok('보너스: 상대 피 1장을 뺏는다', MATGO.piCount(S.captured.ai) === piBefore - 1,
    piBefore + '→' + MATGO.piCount(S.captured.ai));
  ok('보너스: 피 뺏기 이벤트(tag bonus)', st.events.some(e => e.k === 'steal' && e.tag === 'bonus'),
    JSON.stringify(st.events.filter(e => e.k === 'steal')));
  ok('보너스: 내 피가 늘어난다(보너스 쌍피 2장 + 뺏은 1장)', MATGO.piCount(S.captured.me) >= 3, MATGO.piCount(S.captured.me));
  ok('보너스: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
  /* 상대 피가 없으면 뺏을 것도 없다 */
  const S2 = fresh();
  const b2 = giveTo(S2, anyBonus(S2).id, S2.hands.me);
  MATGO.allCards(S2).forEach(x => { if (x.kind === 'pi' || x.kind === 'double') { const z = [S2.deck, S2.floor, S2.hands.me, S2.hands.ai].find(z => z.includes(x)); if (z !== S2.hands.me) moveTo(S2, x, S2.hands.me); } });
  S2.turn = 'me';
  const st2 = MATGO.play(S2, 'me', { type: 'bonus', id: b2.id }, {});
  ok('보너스: 상대 피 0장이면 뺏기 없음', !st2.events.some(e => e.k === 'steal' && e.tag === 'bonus'),
    JSON.stringify(st2.events.filter(e => e.k === 'steal')));
})();
(function () {
  /* 뒤집다 보너스가 나온 직후 같은 달로 뻑 → 보너스패도 뻑 더미에 쌓인다 */
  const S = fresh();
  const M = 10;
  const c = ofMonth(S, M);
  c.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, c[0], S.hands.me);
  moveTo(S, c[1], S.floor);
  const bonus = pull(S, anyBonus(S).id);
  if (!bonus) throw new Error('보너스패 없음');
  pull(S, c[2].id);
  /* 덱 맨 위 순서: [.. c[2] (뻑), bonus] — pop 순서로 bonus가 먼저 나온다 */
  S.deck.push(c[2]);
  S.deck.push(bonus);
  S.turn = 'me'; S.turnNo = 5; S.played.me = 1;
  const st = MATGO.play(S, 'me', { type: 'card', id: c[0].id }, { autoPick: (x) => MATGO.aiBest(x, S, 'me') });
  const pile = S.peoks.find(p => p.month === M);
  ok('보너스 뒤 뻑: 뻑 더미가 만들어졌다', !!pile && pile.cards.length === 4, pile ? pile.cards.length : 0);
  ok('보너스 뒤 뻑: 보너스패가 뻑 더미로', !!pile && pile.cards.some(x => x.id === bonus.id),
    pile ? pile.cards.map(x => x.id).join(',') : '');
  ok('보너스 뒤 뻑: 내 먹은 패에 보너스패가 남지 않는다', !S.captured.me.some(x => x.id === bonus.id),
    S.captured.me.map(x => x.id).join(','));
  ok('보너스 뒤 뻑: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
})();

/* ---------- ⑧ 총통 — 선택(총통/들고치기)과 보너스 드로우 총통 ---------- */
(function () {
  /* 시작 손패 총통은 바로 끝나지 않고 선택을 기다린다 */
  let found = null, sd = 5150;
  const rng5 = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  for (let i = 0; i < 8000 && !found; i++) {
    const S = MATGO.createGame({ rng: rng5, first: 'me' });
    if (S.pending && S.pending.kind === 'chongtong') found = S;
  }
  ok('시작 손패 총통 픽스처 발견', !!found);
  if (found) {
    const S = found;
    ok('시작 손패 총통: 즉시 끝나지 않고 선택 대기', !S.over && S.pending.kind === 'chongtong', S.pending.kind);
    ok('시작 손패 총통: 법칙상 아무 수도 둘 수 없다', MATGO.legalActions(S, S.pending.p) === null);
    const p = S.pending.p;
    const st = MATGO.resolveChongtong(S, 'take');
    ok('총통 선택: 10점 즉시 승리', S.over && S.overReason === 'chongtong' && S.chongtong === p, S.overReason + '/' + S.chongtong);
    ok('총통 선택: 종류 hand', S.chongtongType === 'hand', S.chongtongType);
    const r = MATGO.settle(S, p, 'chongtong');
    ok('총통 선택: 10점 고정', r.pts === 10 && r.mult === 1, r.pts + '/' + r.mult);
    ok('총통 선택: 이벤트 기록', st.events.some(e => e.k === 'chongtong'), JSON.stringify(st.events));
  }
  /* 들고치기 — 계속 진행 */
  let held = null; sd = 9999;
  const rng6 = () => { sd = (sd * 1664525 + 1013904223) >>> 0; return sd / 4294967296; };
  for (let i = 0; i < 8000 && !held; i++) {
    const S = MATGO.createGame({ rng: rng6, first: 'me' });
    if (S.pending && S.pending.kind === 'chongtong') held = S;
  }
  if (held) {
    const S = held, p = S.pending.p, m = S.pending.month;
    const st = MATGO.resolveChongtong(S, 'hold');
    ok('들고치기: 판이 끝나지 않는다', !S.over && !S.pending, S.overReason);
    ok('들고치기: 같은 달은 다시 묻지 않는다', S.held[p].indexOf(m) >= 0, JSON.stringify(S.held[p]));
    ok('들고치기: 이벤트 기록', st.events.some(e => e.k === 'hold'), JSON.stringify(st.events));
    ok('들고치기: 네 장을 손에 그대로 쥐고 계속', S.hands[p].filter(c => c.month === m).length === 4,
      S.hands[p].filter(c => c.month === m).length);
    ok('들고치기: 카드 총수 보존(50)', MATGO.totalCards(S) === 50, MATGO.totalCards(S));
    S.turn = p;   /* 총통 주인이 선이 아닐 수 있으므로 차례를 맞춰 확인한다 */
    ok('들고치기: 그 달은 흔들기 후보', MATGO.legalActions(S, p).shake.indexOf(m) >= 0, JSON.stringify(MATGO.legalActions(S, p).shake));
  }
  /* 보너스 드로우로 네 장 완성 → 총통 선택 */
  const S = fresh();
  const M = 4;
  const cs = ofMonth(S, M);
  cs.forEach(x => { if (S.hands.me.includes(x) || S.floor.includes(x)) moveTo(S, x, S.deck); });
  moveTo(S, cs[0], S.hands.me);
  moveTo(S, cs[1], S.hands.me);
  moveTo(S, cs[2], S.hands.me);
  const bonus = giveTo(S, anyBonus(S).id, S.hands.me);
  S.floor = S.floor.filter(x => { if (x.month === M) { S.deck.push(x); return false; } return true; });
  deckTop(S, cs[3]);
  S.turn = 'me';
  const st = MATGO.play(S, 'me', { type: 'bonus', id: bonus.id }, {});
  ok('보너스 드로우 총통: 선택 대기', !!S.pending && S.pending.kind === 'chongtong' && S.pending.source === 'bonus',
    S.pending ? S.pending.kind + '/' + S.pending.source : 'none');
  ok('보너스 드로우 총통: 네 장 인식', S.pending && S.pending.month === M && S.pending.cards.length === 4, JSON.stringify({ m: S.pending && S.pending.month, n: S.pending && S.pending.cards.length }));
  const stc = MATGO.resolveChongtong(S, 'take');
  ok('보너스 드로우 총통: 10점 승리', S.over && S.overReason === 'chongtong' && S.chongtongType === 'bonus',
    S.overReason + '/' + S.chongtongType);
  ok('보너스 드로우 총통: 이벤트', stc.events.some(e => e.k === 'chongtong'), JSON.stringify(stc.events));
})();

/* ---------- ⑨ AI는 덱 내용을 보지 않는다 ---------- */
(function () {
  const src = require('fs').readFileSync(path.join(__dirname, '..', 'engine.js'), 'utf8');
  const from = src.indexOf('AI — 부정행위 없는 수읽기');
  const aiPart = from >= 0 ? src.slice(from, src.indexOf('root.MATGO')) : '';
  ok('AI 구역: peekFlip(덱 엿보기) 없음', aiPart.indexOf('peekFlip') < 0);
  ok('AI 구역: S.deck[...] 직접 접근 없음', !/S\.deck\s*\[/.test(aiPart), (aiPart.match(/S\.deck/g) || []).length + '회 등장');
  /* 같은 국면에서 덱 순서만 뒤집어도 hard는 같은 수를 고른다 */
  const S = fresh();
  S.turn = 'ai';
  const a1 = MATGO.aiAction(S, 'ai', 'hard');
  S.deck.reverse();
  const a2 = MATGO.aiAction(S, 'ai', 'hard');
  ok('AI hard: 덱 순서가 달라도 같은 수', JSON.stringify(a1) === JSON.stringify(a2), JSON.stringify(a1) + ' vs ' + JSON.stringify(a2));
  ok('AI hard: 덱 내용이 달라도 같은 수(확률만 사용)', (() => {
    const S2 = fresh(); S2.turn = 'ai';
    const before = JSON.stringify(MATGO.aiAction(S2, 'ai', 'hard'));
    /* 덱의 카드들을 서로 자리만 바꾼다(총수·분포는 같다) */
    for (let i = 0; i < S2.deck.length - 1; i += 2) { const t = S2.deck[i]; S2.deck[i] = S2.deck[i + 1]; S2.deck[i + 1] = t; }
    const after = JSON.stringify(MATGO.aiAction(S2, 'ai', 'hard'));
    return before === after;
  })());
})();

/* ---------- ⑩ 새 규칙이 일반 대국을 깨지 않는지: 무작위 2000국 ---------- */
(function () {
  let s4 = 777;
  const rng4 = () => { s4 = (s4 * 1664525 + 1013904223) >>> 0; return s4 / 4294967296; };
  const reasons = {};
  let floorChong = 0, handChong = 0, peok3 = 0, neg = 0, badTotal = 0, games = 0;
  for (let g = 0; g < 2000; g++) {
    const S = MATGO.createGame({ rng: rng4 });
    if (S.over) {
      reasons[S.overReason] = (reasons[S.overReason] || 0) + 1;
      if (S.chongtongType === 'floor') floorChong++; else handChong++;
      if (MATGO.totalCards(S) !== 50) badTotal++;
      continue;
    }
    /* 아무도 안 끝났으면 정산을 한 번씩 돌려 본다 */
    const res = MATGO.settle(S, 'me', 'stop', { nagariMult: 1 });
    if (!(res.pts >= 0)) neg++;
    games++;
  }
  ok('무작위 2000국: 총수 50 유지', badTotal === 0, badTotal);
  ok('무작위 2000국: 음수 정산 없음', neg === 0, neg);
  ok('무작위 2000국: 바닥 총통도 검출됨', floorChong >= 1, 'floor=' + floorChong + ' hand=' + handChong);
  console.log('  · 조기 종료:', JSON.stringify(reasons), ' floorChong=' + floorChong, ' handChong=' + handChong);
})();

/* ---------- ⑪ 2026-12-13 engine.js 수정분 회귀 ---------- */
(function () {
  /* 3연뻑 49점 정산 — 승자의 뻑 보너스만 상쇄, 패자의 뻑 보너스는 남긴다 */
  const S = fresh();
  S.peok3Consecutive = true;
  S.peokPts = { me: 42, ai: 7 };
  const r1 = MATGO.settle(S, 'me', 'peok3', { nagariMult: 1 });
  ok('3연뻑: 49점 고정', r1.pts === 49, r1.pts);
  ok('3연뻑: 승자(me) 뻑 보너스만 상쇄 · 패자(ai) 7점 보존', r1.bonusNet === -7, r1.bonusNet);
  const S2 = fresh();
  S2.peok3Consecutive = true;
  S2.peokPts = { me: 7, ai: 42 };
  const r2 = MATGO.settle(S2, 'ai', 'peok3', { nagariMult: 1 });
  ok('3연뻑: 승자(ai) 것만 상쇄 · 패자(me) 7점 보존', r2.bonusNet === 7, r2.bonusNet);
  const S3 = fresh();
  S3.peok3Consecutive = false;
  S3.peokPts = { me: 21, ai: 0 };
  const r3 = MATGO.settle(S3, 'me', 'peok3', { nagariMult: 1 });
  ok('비연속 3뻑: 승자 뻑 보너스는 그대로 더한다', r3.pts === 7 && r3.bonusNet === 21, r3.pts + '/' + r3.bonusNet);

  /* hasPlayable — 폭탄 패만 남아도 더미가 있으면 낼 수 있다 */
  const H = fresh();
  H.hands.me.splice(0).forEach(c => H.deck.push(c));
  H.hands.me.push({ id: 'bxT1', month: 0, kind: 'bomb', tti: null, art: null });
  ok('hasPlayable: 폭탄 패 + 더미 → true', MATGO.hasPlayable(H, 'me') === true && MATGO.realCount(H, 'me') === 0);
  H.deck = [];
  ok('hasPlayable: 폭탄 패만 있고 더미 0 → false', MATGO.hasPlayable(H, 'me') === false);
  H.hands.me.push({ id: 'm01-99', month: 1, kind: 'pi', tti: null, art: 'm01-03' });
  ok('hasPlayable: 일반 손패가 있으면 true', MATGO.hasPlayable(H, 'me') === true);
  ok('hasPlayable: 상대도 못 내면 checkEnd 가 판을 끝낸다', (() => {
    const C = fresh();
    C.over = false; C.pending = null; C.winner = null; C.overReason = null;
    C.hands.me.splice(0).forEach(c => C.deck.push(c));
    C.hands.ai.splice(0).forEach(c => C.deck.push(c));
    C.hands.me.push({ id: 'bxT2', month: 0, kind: 'bomb', tti: null, art: null });
    C.hands.ai.push({ id: 'bxT3', month: 0, kind: 'bomb', tti: null, art: null });
    C.deck = [];
    return MATGO.checkEnd(C) === true && C.overReason === 'exhaust';
  })());
  ok('hasPlayable: 폭탄 패 + 더미가 있으면 판을 끝내지 않는다', (() => {
    const C = fresh();
    C.over = false; C.pending = null; C.winner = null; C.overReason = null;
    C.hands.me.splice(0).forEach(c => C.deck.push(c));
    C.hands.me.push({ id: 'bxT4', month: 0, kind: 'bomb', tti: null, art: null });
    C.deck.push({ id: 'm12-99', month: 12, kind: 'pi', tti: null, art: 'm12-03' });
    return MATGO.checkEnd(C) === false;
  })());

  /* legalActions — 폭탄 패는 손패가 남아 있으면 강제가 아니다 */
  ok('legalActions: 손패+폭탄 패 공존(flipOnly false · cards>0 · bombIds 2)', (() => {
    const L = fresh();
    L.hands.me.push({ id: 'bxT5', month: 0, kind: 'bomb', tti: null, art: null });
    L.hands.me.push({ id: 'bxT6', month: 0, kind: 'bomb', tti: null, art: null });
    L.turn = 'me'; L.pending = null;
    const a = MATGO.legalActions(L, 'me');
    return a && a.flipOnly === false && a.cards.length > 0 && a.bombIds.length === 2;
  })());

  function takeTo(S, id, target) {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(pk => pk.cards));
    for (const z of zones) { const i = z.findIndex(c => c && c.id === id); if (i >= 0) { const c = z.splice(i, 1)[0]; target.push(c); return c; } }
    return null;
  }
  /* 보너스패가 마지막 장 — 뒤집기 뒤 국진 대기로 이어진다 */
  ok('보너스 마지막장: 국진 선택 대기', (() => {
    const B = fresh();
    const all = MATGO.allCards(B);
    const bonus1 = all.find(c => c.id === 'bonus1');
    const bonus2 = all.find(c => c.id === 'bonus2');
    const gj = all.find(c => c.id === 'm09-01');
    if (!bonus1 || !bonus2 || !gj) return false;
    [B.hands.me, B.hands.ai].forEach(h => h.splice(0).forEach(c => { if (c.id !== bonus1) B.deck.push(c); }));
    B.hands.me.push(bonus1);
    takeTo(B, 'm09-01', B.captured.me);
    gj.gukjinAs = null;
    B.deck = B.deck.filter(c => c.id !== bonus2);
    const plain = MATGO.allCards(B).find(c => c.month && c.id !== 'm09-01' && !B.floor.some(f => f.month === c.month) && !B.captured.me.includes(c));
    B.deck = [plain, bonus2];
    B.turn = 'me'; B.pending = null; B.over = false; B.winner = null; B.overReason = null;
    const st = MATGO.play(B, 'me', { type: 'bonus', id: bonus1.id }, {});
    return !!st.pending && st.pending.kind === 'gukjin';
  })());

  /* aiGukjinMode 동점 → 'double' */
  ok('aiGukjinMode: 0점 동점이면 double 우선', (() => {
    const G = fresh();
    takeTo(G, 'm09-01', G.captured.me).gukjinAs = null;
    G.over = false; G.pending = null;
    return MATGO.aiGukjinMode(G, 'me') === 'double';
  })());

  /* aiAction plain(각본 이탈)도 흔들기를 쓴다 */
  ok('aiAction(plain): 흔들기를 쓴다', (() => {
    const Sh = fresh();
    const m6 = MATGO.allCards(Sh).filter(c => c.month === 6);
    Sh.hands.ai.splice(0).forEach(c => Sh.deck.push(c));
    Sh.floor = Sh.floor.filter(c => { if (c.month === 6) { Sh.deck.push(c); return false; } return true; });
    Sh.peoks = [];
    Sh.hands.ai.push(m6[0], m6[1], m6[2]);
    Sh.shaken = { me: [], ai: [] };
    Sh.turn = 'ai'; Sh.pending = null;
    const a = MATGO.legalActions(Sh, 'ai');
    if (!a || a.shake.indexOf(6) < 0) return false;
    const act = MATGO.aiAction(Sh, 'ai', 'hard', true);
    return !!act && act.type === 'shake' && +act.month === 6;
  })());
})();

/* ---------- ⑩ 2026-12-13 패치 회귀 — 공정 AI 덱 미열람 · 빈 더미 폭탄패 · JSON 복제 안전성 ---------- */
(function () {
  function takeTo(S, id, target) {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(pk => pk.cards));
    for (const z of zones) { const i = z.findIndex(c => c && c.id === id); if (i >= 0) { const c = z.splice(i, 1)[0]; target.push(c); return c; } }
    return null;
  }
  function cardTotal(S) {
    let n = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
      S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
    S.peoks.forEach(pk => { n += pk.cards.length; });
    if (S.pending && S.pending.flipCard) n += 1;
    return n;
  }

  /* ① aiGukjinMode — 공정 AI는 S.deck 순서·내용을 보지 않는다 */
  ok('aiGukjinMode: 덱 순서·내용에 무관(공정 AI 덱 미열람) — 3?국진 열끗 계산', (() => {
    const G = fresh();
    takeTo(G, 'm09-01', G.captured.me).gukjinAs = null;
    G.over = false; G.pending = null; G.winner = null;
    const base = MATGO.aiGukjinMode(G, 'me');
    const rev = Object.assign({}, G, { deck: G.deck.slice().reverse() });
    const shuffled = Object.assign({}, G, { deck: G.deck.slice().sort((a, b) => (a.id > b.id ? 1 : -1)) });
    const swapped = G.deck.slice();
    /* 열끗을 한 장만 뒤집어도 답이 바뀌지 않아야 한다 — 남은 열끗을 모두 덱 안쪽에 묻어 본다 */
    const rest = swapped.filter(c => c.kind === 'yeol');
    const buried = swapped.filter(c => c.kind !== 'yeol').concat(rest.slice(0, 1), rest.slice(1));
    const buried2 = Object.assign({}, G, { deck: buried.reverse() });
    return base === MATGO.aiGukjinMode(rev, 'me') && base === MATGO.aiGukjinMode(shuffled, 'me') && base === MATGO.aiGukjinMode(buried2, 'me');
  })());

  /* ② 빈 더미 폭탄패 — bombIds 는 hasPlayable 과 일치 */
  ok('legalActions: 폭탄 패만 있고 더미 0장 — flipOnly false · bombIds 0 · pass', (() => {
    const L = fresh();
    L.hands.me.splice(0).forEach(c => L.deck.push(c));
    L.hands.me.push({ id: 'bxT7', month: 0, kind: 'bomb', tti: null, art: null });
    L.deck = [];
    L.turn = 'me'; L.pending = null; L.over = false;
    const a = MATGO.legalActions(L, 'me');
    return !!a && a.flipOnly === false && a.bombIds.length === 0 && a.pass === true &&
      MATGO.hasPlayable(L, 'me') === false;
  })());

  /* ③ resolvePick — JSON 복제 상태에서도 id 로 바닥패를 찾아 움직인다 */
  ok('resolvePick: JSON.parse(JSON.stringify(S)) 복제본에서도 안전 — 바닥 1장 제거 · 2장 회수', (() => {
    const P = fresh();
    const a5 = takeTo(P, 'm05-02', P.floor);       /* 바닥에 5월 두 장 */
    const b5 = takeTo(P, 'm05-03', P.floor);
    const flipc = takeTo(P, 'm12-04', []);          /* 뒤집힌 패 — 더미에서 떼어 대기 상태로 */
    if (!a5 || !b5 || !flipc) return false;
    P.pending = { p: 'me', kind: 'pickFlip', month: 5, cards: [a5, b5], flipCard: flipc };
    P.turn = 'me'; P.over = false;
    const C = JSON.parse(JSON.stringify(P));        /* 카드 객체 동일성이 사라진 복제본 */
    if (C.pending.cards[0] === C.floor.find(f => f.id === C.pending.cards[0].id)) return false;   /* 동일성 없음 확인 */
    const f0 = C.floor.length, c0 = C.captured.me.length;
    const st = MATGO.resolvePick(C, C.pending.cards[1].id);
    const picked = C.captured.me.filter(c => c.id === 'm05-03').length;
    const flipIn = C.captured.me.filter(c => c.id === 'm12-04').length;
    return !!st.events.length && C.floor.length === f0 - 1 && C.captured.me.length === c0 + 2 &&
      picked === 1 && flipIn === 1 && !C.floor.some(c => c.id === 'm05-03') && cardTotal(C) === 50;
  })());

  /* ④ resolveGukjin — JSON 복제 상태에서도 먹은 패 쪽 카드를 찾아 gukjinAs 동기화 */
  ok('resolveGukjin: JSON 복제본에서도 안전 — 먹은 패 카드에 gukjinAs 반영 · 대기 종결', (() => {
    const Q = fresh();
    const gj = takeTo(Q, 'm09-01', Q.captured.me);
    if (!gj) return false;
    gj.gukjinAs = null;
    Q.pending = { p: 'me', kind: 'gukjin', cards: [gj], flipCard: null };
    Q.over = false;
    const C = JSON.parse(JSON.stringify(Q));
    const st = MATGO.resolveGukjin(C, 'double');
    const capGj = C.captured.me.find(c => c.id === 'm09-01');
    const d = MATGO.scoreDetail(C.captured.me);
    /* 다시 대기로 돌아가지 않아야 한다(미결 국진 없음) */
    const stillUndecided = C.captured.me.some(c => c.id === 'm09-01' && !c.gukjinAs);
    return !!capGj && capGj.gukjinAs === 'double' && C.pending === null && !stillUndecided &&
      st.gukjin && st.gukjin.mode === 'double' && d.pi >= 2 && cardTotal(C) === 50;
  })());
  ok('resolveGukjin: yeol 선택도 복제본에서 동점 · 점수 계산 일치', (() => {
    const Q = fresh();
    const gj = takeTo(Q, 'm09-01', Q.captured.me);
    gj.gukjinAs = null;
    Q.pending = { p: 'me', kind: 'gukjin', cards: [gj], flipCard: null };
    Q.over = false;
    const C = JSON.parse(JSON.stringify(Q));
    MATGO.resolveGukjin(C, 'yeol');
    const capGj = C.captured.me.find(c => c.id === 'm09-01');
    const dy = MATGO.scoreDetail(C.captured.me);
    const C2 = JSON.parse(JSON.stringify(Q));
    MATGO.resolveGukjin(C2, 'double');
    const dd = MATGO.scoreDetail(C2.captured.me);
    return capGj.gukjinAs === 'yeol' && dy.yeol.length === dd.yeol.length + 1 && dy.pi <= dd.pi;
  })());
})();

const fails = out.filter(o => !o.ok);
out.forEach(o => console.log((o.ok ? 'OK   ' : 'FAIL ') + o.name + (o.detail ? '  [' + o.detail + ']' : '')));
console.log(`\n---- 규칙 검증: ${out.length - fails.length}/${out.length} 통과`);
process.exit(fails.length === 0 ? 0 : 1);
