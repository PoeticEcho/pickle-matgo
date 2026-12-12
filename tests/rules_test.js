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

  /* 손패 총통은 그대로 */
  let handChong = null;
  let s3 = 4242;
  const rng3 = () => { s3 = (s3 * 1664525 + 1013904223) >>> 0; return s3 / 4294967296; };
  for (let i = 0; i < 6000 && !handChong; i++) {
    const S = MATGO.createGame({ rng: rng3, first: 'me' });
    if (S.over && S.overReason === 'chongtong' && S.chongtongType === 'hand') handChong = S;
  }
  ok('손패 총통 픽스처 발견', !!handChong);
  if (handChong) {
    const r = MATGO.settle(handChong, handChong.chongtong, 'chongtong');
    ok('손패 총통: 10점 고정', r.pts === 10 && r.chongtongType === 'hand', r.pts + '/' + r.chongtongType);
  }
})();

/* ---------- ④ 새 규칙이 일반 대국을 깨지 않는지: 무작위 2000국 ---------- */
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

const fails = out.filter(o => !o.ok);
out.forEach(o => console.log((o.ok ? 'OK   ' : 'FAIL ') + o.name + (o.detail ? '  [' + o.detail + ']' : '')));
console.log(`\n---- 규칙 검증: ${out.length - fails.length}/${out.length} 통과`);
process.exit(fails.length === 0 ? 0 : 1);
