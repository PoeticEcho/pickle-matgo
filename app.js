"use strict";
if (typeof MATGO === 'undefined') {
  document.body.innerHTML = '<div style="padding:48px 24px;font-family:Jua,sans-serif;font-size:18px;color:#f6ecd6;text-align:center;line-height:1.7">규칙 파일(engine.js)을 불러오지 못했습니다.<br>앱을 닫았다가 다시 열어 주세요.</div>';
  throw new Error('MATGO missing');
}
/* ============================================================
   피클 맞고 — 피클 캐릭터 에디션
   규칙: engine.js (DOM 비의존) · 화면·연출: 이 스크립트
   ============================================================ */
const MT_FAST = /[?&]fast=1(&|$)/.test(location.search);
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, MT_FAST ? Math.min(ms, 6) : ms));
const rnd = n => Math.floor(Math.random() * n);
const other = p => (p === 'me' ? 'ai' : 'me');
const fmt = n => Math.round(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
function josa(word, pair) {
  const parts = pair.split('/');
  const str = String(word).trim();
  const last = str.slice(-1);
  const code = last.charCodeAt(0);
  if (!(code >= 0xAC00 && code <= 0xD7A3)) return parts[0];
  return ((code - 0xAC00) % 28 !== 0) ? parts[0] : parts[1];
}

const MONTH_NAMES = MATGO.MONTH_NAMES;
const KIND_NAMES = MATGO.KIND_NAMES;
const DAN_NAMES = MATGO.DAN_NAMES;
const scoreDetail = MATGO.scoreDetail;
const DAN_COLORS = { hong: '#c0392b', cheong: '#2f6ea8', cho: '#3f7d4f' };

const PICKLES = {
  green: { jamo: 'ㅍ', color: '#5aa457', dark: '#2f6b3a', deco: 'spark', label: '초록 ㅍ 피클' },
  plum: { jamo: 'ㅅ', color: '#8a6cc0', dark: '#54407c', deco: 'none', label: '보라 ㅅ 피클' },
  sky: { jamo: 'ㅎ', color: '#4fa8c9', dark: '#2b7290', deco: 'star', label: '하늘 ㅎ 피클' },
  orange: { jamo: 'ㅁ', color: '#e0863c', dark: '#9c551d', deco: 'none', label: '주황 ㅁ 피클' },
  tajja: { jamo: 'ㅌ', color: '#8266ad', dark: '#4b356f', deco: 'glass', label: '보라 ㅌ 타짜 피클' },
  pudding: { jamo: 'ㅍ', color: '#d9a63c', dark: '#8f6417', deco: 'caramel', label: '노랑 ㅍ 수상한 푸딩' }
};
const MY_CHARS = ['green', 'plum', 'sky', 'orange'];
const OPPS = [
  { id: 'magic', key: 'green', name: '매직', tag: '피클맨의 AI 비서', diff: 'normal' },
  { id: 'tajja', key: 'tajja', name: '타짜 피클', tag: '공격적인 승부사', diff: 'hard' },
  { id: 'pudding', key: 'pudding', name: '수상한 푸딩', tag: '흔들기·폭탄 애호가', diff: 'normal' },
  { id: 'cutie', key: 'sky', name: '깜찍 피클', tag: '가볍게 한 판', diff: 'easy' }
];
const DIFF_LABEL = { easy: '초보', normal: '고수', hard: '고수', dosa: '도사' };
/* 도사 수읽기 단계 — 1수(1수 앞서 읽기) · 3수(3수 마저 읽기) · 전수(전수 읽기) */
const DOSA_LV_LABEL = { 1: '1수', 2: '3수', 3: '전수' };
function normDiff(d) { return d === 'easy' ? 'easy' : d === 'dosa' ? 'dosa' : 'hard'; }
function dosaLevelOf(v) { const n = +v; return n === 1 || n === 3 ? n : 2; }
const DOSA_OK = () => typeof DOSA_AI !== 'undefined' && !!DOSA_AI && typeof DOSA_AI.chooseAction === 'function';

/* ============================================================
   검증 로그 — 한 판의 모든 단계를 구조화 JSON으로 남긴다
     · 남은패(deck) · 가진패(hands) · 깔린패(floor) · 낸패(played) · 먹은패(captured)
     · 점수 · 고 횟수 · 흔들기/폭탄 배수 · 카드 48/50장 보존 불변식까지 단계마다 기록
     · 진행 중인 판과 직전 완료 판을 메모리에 들고 있다가 하단 버튼으로 내려받는다
     · localStorage에는 아무것도 쓰지 않는다(기존 전적/설정/프로필 키 보존)
   ============================================================ */
const VLOG = (function () {
  const SCHEMA = 'pickle-matgo-verify-log/1';
  const KIND_KO = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피', double: '쌍피', bomb: '폭탄 패' };
  const MONTH_KO = ['보너스', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산명월', '국화', '단풍', '오동', '비'];
  const TYPE_KO = {
    card: '손패 내기', bonus: '보너스 피 사용', flip: '폭탄 패로 더미 뒤집기',
    shake: '흔들기 선언', bomb: '폭탄 · 수류탄', pass: '낼 패 없음(더미 뒤집기)',
    pick: '바닥패 선택', gukjin: '국진 선택', go: '고', stop: '스톱', init: '초기 배분', end: '판 종료',
    chongtong: '총통 선택', hold: '들고치기'
  };
  const MAX_ROUNDS = 2, MAX_STEPS = 700, MAX_EVENTS = 120;
  const pad = n => (n < 10 ? '0' : '') + n;
  const side = p => (p === 'me' ? 'player' : 'ai');

  function nameOf(c) {
    if (!c) return '';
    if (c.kind === 'bomb') return '폭탄 패';
    if (c.month === 0) return '보너스 쌍피';
    if (c.id === 'm09-01') return '국화 국진' + (c.gukjinAs === 'double' ? ' (쌍피)' : c.gukjinAs === 'yeol' ? ' (열끗)' : '');
    return MONTH_KO[c.month] + ' ' + (KIND_KO[c.kind] || c.kind);
  }
  function cardOf(c) {
    if (!c) return null;
    const o = { id: c.id, month: c.month, kind: c.kind, name: nameOf(c) };
    if (c.tti) o.tti = c.tti;
    if (c.gukjinAs) o.gukjinAs = c.gukjinAs;
    if (c.kind === 'bomb') o.virtual = true;
    return o;
  }
  const cardsOf = list => (list || []).map(cardOf);
  function piOf(list) {
    let n = 0;
    (list || []).forEach(c => {
      if (c.gukjinAs === 'double') n += 2;
      else if (c.kind === 'double') n += 2;
      else if (c.kind === 'pi') n += 1;
    });
    return n;
  }

  /* 카드가 지금 어느 구역에 있는지: id → 구역 */
  function zoneMap(S) {
    const m = {};
    if (!S) return m;
    (S.deck || []).forEach(c => { m[c.id] = 'deck'; });
    (S.hands.me || []).forEach(c => { m[c.id] = 'hand.player'; });
    (S.hands.ai || []).forEach(c => { m[c.id] = 'hand.ai'; });
    (S.floor || []).forEach(c => { m[c.id] = 'floor'; });
    (S.captured.me || []).forEach(c => { m[c.id] = 'captured.player'; });
    (S.captured.ai || []).forEach(c => { m[c.id] = 'captured.ai'; });
    (S.peoks || []).forEach(pk => (pk.cards || []).forEach(c => { m[c.id] = 'peok'; }));
    if (S.pending && S.pending.flipCard) m[S.pending.flipCard.id] = 'pending';
    return m;
  }

  /* 자동 불변식 — 실제 카드 48장(+보너스 2장)이 어느 구역에도 빠지거나 겹치지 않았는지 */
  function invariantsOf(S) {
    const real = c => c.kind !== 'bomb';
    const area = {
      deck: (S.deck || []).filter(real),
      handPlayer: (S.hands.me || []).filter(real),
      handAi: (S.hands.ai || []).filter(real),
      floor: (S.floor || []).slice(),
      capturedPlayer: (S.captured.me || []).slice(),
      capturedAi: (S.captured.ai || []).slice(),
      peok: []
    };
    (S.peoks || []).forEach(pk => { (pk.cards || []).forEach(c => area.peok.push(c)); });
    const pending = (S.pending && S.pending.flipCard && real(S.pending.flipCard)) ? [S.pending.flipCard] : [];
    const all = [].concat(area.deck, area.handPlayer, area.handAi, area.floor, area.capturedPlayer, area.capturedAi, area.peok, pending);
    const seen = Object.create(null), dup = [];
    all.forEach(c => { if (seen[c.id] && dup.indexOf(c.id) < 0) dup.push(c.id); seen[c.id] = 1; });
    const expectedIds = MATGO.PAK.map(p => p[3]).concat(S.bonusOn === false ? [] : ['bonus1', 'bonus2']);
    const missing = expectedIds.filter(id => !seen[id]);
    const virtual = [];
    ['me', 'ai'].forEach(p => (S.hands[p] || []).forEach(c => { if (c.kind === 'bomb') virtual.push(c.id); }));
    const sum = all.length;
    return {
      ok: sum === expectedIds.length && dup.length === 0 && missing.length === 0,
      expected: expectedIds.length,
      total: sum,
      withoutPeok: sum - area.peok.length - pending.length,
      areas: {
        deck: area.deck.length, handPlayer: area.handPlayer.length, handAi: area.handAi.length,
        floor: area.floor.length, capturedPlayer: area.capturedPlayer.length, capturedAi: area.capturedAi.length,
        peok: area.peok.length, pending: pending.length
      },
      duplicates: dup,
      missing: missing,
      virtualBombCards: virtual
    };
  }

  function capturedOf(list, d) {
    const kinds = { gwang: 0, yeol: 0, tti: 0, pi: 0, double: 0 };
    (list || []).forEach(c => { if (kinds[c.kind] != null) kinds[c.kind]++; });
    return {
      n: (list || []).length,
      kinds: kinds,
      piCount: piOf(list),
      score: d ? {
        total: d.total, gwang: d.gwangPts, yeol: d.yeolPts + d.godoriPts,
        tti: d.ttiPts + d.danPts, pi: d.piPts, piCount: d.pi, godori: !!d.godori,
        dans: d.dans.filter(x => x.done).map(x => x.col)
      } : null,
      cards: cardsOf(list)
    };
  }

  function snapshotOf(S) {
    const md = MATGO.scoreDetail(S.captured.me);
    const ad = MATGO.scoreDetail(S.captured.ai);
    const inv = invariantsOf(S);
    const pend = S.pending ? {
      p: S.pending.p, player: side(S.pending.p), kind: S.pending.kind,
      cards: cardsOf(S.pending.cards), flipCard: cardOf(S.pending.flipCard)
    } : null;
    return {
      deck: { n: S.deck.length, cards: cardsOf(S.deck) },
      hands: {
        player: { n: S.hands.me.length, real: MATGO.realCount(S, 'me'), cards: cardsOf(S.hands.me) },
        ai: { n: S.hands.ai.length, real: MATGO.realCount(S, 'ai'), cards: cardsOf(S.hands.ai) }
      },
      floor: { n: S.floor.length, cards: cardsOf(S.floor) },
      peoks: (S.peoks || []).map(pk => ({
        month: pk.month, monthName: MONTH_KO[pk.month], n: pk.cards.length,
        by: pk.by ? side(pk.by) : null, cards: cardsOf(pk.cards)
      })),
      captured: { player: capturedOf(S.captured.me, md), ai: capturedOf(S.captured.ai, ad) },
      score: { player: md.total, ai: ad.total },
      go: { player: S.go.me, ai: S.go.ai },
      shake: { player: S.shakeN.me, ai: S.shakeN.ai },
      bomb: { player: S.bombN.me, ai: S.bombN.ai },
      mult: { player: MATGO.multListOf(S, 'me'), ai: MATGO.multListOf(S, 'ai') },
      pending: pend,
      turn: side(S.turn),
      turnNo: S.turnNo,
      over: !!S.over,
      overReason: S.overReason || null,
      winner: S.winner ? side(S.winner) : null,
      invariants: inv
    };
  }

  function eventOf(e) {
    const o = { k: e.k };
    if (e.p) o.player = side(e.p);
    if (e.card) o.card = cardOf(e.card);
    if (e.to) o.to = e.to;
    if (e.fromDeck) o.fromDeck = true;
    if (e.toHand) o.toHand = true;
    if (e.bonus) o.bonus = true;
    if (e.tag) o.tag = e.tag;
    if (e.pts != null) o.points = e.pts;
    if (e.label) o.label = e.label;
    if (e.month != null) { o.month = e.month; o.monthName = MONTH_KO[e.month] || ''; }
    if (e.type) o.type = e.type;
    if (e.mode) o.mode = e.mode;
    if (e.total != null) o.total = e.total;
    if (e.last) o.last = true;
    if (e.firstTurn != null) o.firstTurn = !!e.firstTurn;
    if (e.n != null) o.n = e.n;
    if (e.from) o.from = side(e.from);
    return o;
  }

  /* 이번 액션의 '낸패' — 어디서 어디로 간 카드인지 pre 구역으로 구분 */
  function playedOf(pre, events) {
    const out = {
      hand: [], flip: [], drawnToHand: [], matched: [], toFloor: [], toPeok: [],
      stolen: [], bonuses: [], bombs: [], bombCards: [], usedBomb: [], shakes: [], passes: [], tags: []
    };
    const zone = pre || {};
    const moves = [];
    (events || []).forEach(e => {
      if (e.k === 'move' && e.card) {
        moves.push({ card: e.card, to: e.to, fromDeck: !!e.fromDeck, zone: zone[e.card.id] || (e.fromDeck ? 'deck' : '?') });
      } else if (e.k === 'steal') {
        out.stolen.push({ card: cardOf(e.card), from: side(e.from), to: side(e.to), tag: e.tag || '' });
      } else if (e.k === 'bonus') {
        out.bonuses.push({ player: side(e.p), points: e.pts, label: e.label });
      } else if (e.k === 'bomb') {
        out.bombs.push({ player: side(e.p), month: e.month, monthName: MONTH_KO[e.month], type: e.type });
      } else if (e.k === 'bombcard') {
        out.bombCards.push({ player: side(e.p), n: e.n });
      } else if (e.k === 'useBomb') {
        out.usedBomb.push({ player: side(e.p), card: cardOf(e.card) });
      } else if (e.k === 'shake') {
        out.shakes.push({ player: side(e.p), month: e.month, monthName: MONTH_KO[e.month] });
      } else if (e.k === 'pass') {
        out.passes.push({ player: side(e.p) });
      } else if (e.k === 'tag') {
        out.tags.push({ player: side(e.p), tag: e.tag });
      }
    });
    /* 같은 카드가 한 수 안에서 두 번 움직이면(바닥에 내려놓은 패가 쪽·따닥으로 바로 먹힘)
       한 항목으로 합치고 경유지를 route로 남긴다 */
    const merged = [], at = {};
    moves.forEach(m => {
      const k = m.card.id;
      if (at[k] != null) {
        const prev = merged[at[k]];
        if (!prev.route) prev.route = [prev.to];
        prev.route.push(m.to);
        prev.to = m.to;
      } else {
        at[k] = merged.length;
        merged.push({ card: m.card, to: m.to, fromDeck: m.fromDeck, from: m.zone });
      }
    });
    merged.forEach(m => {
      const it = cardOf(m.card);
      it.from = m.from;
      it.to = m.to;
      if (m.route) it.route = m.route;
      if (m.from === 'hand.player' || m.from === 'hand.ai') out.hand.push(it);
      else if (m.from === 'deck' || m.from === 'pending') {
        if (m.to === 'cap') out.flip.push(it);
        else if (m.to === 'hand') out.drawnToHand.push(it);
        else if (m.to === 'floor') out.toFloor.push(it);
        else if (m.to === 'peok') out.toPeok.push(it);
      } else if (m.from === 'floor' || m.from === 'peok') out.matched.push(it);
    });
    return out;
  }

  function resultOf(r) {
    if (!r) return null;
    if (r.type === 'nagari') {
      return { type: 'nagari', nagariMult: r.nagariMult, playerScore: r.md ? r.md.total : null, aiScore: r.ad ? r.ad.total : null };
    }
    const detail = d => d ? {
      total: d.total, gwang: d.gwangPts, yeol: d.yeolPts + d.godoriPts,
      tti: d.ttiPts + d.danPts, pi: d.piPts, piCount: d.pi, godori: !!d.godori
    } : null;
    return {
      winner: r.winner ? side(r.winner) : null, loser: r.loser ? side(r.loser) : null,
      playerWon: !!r.playerWon, reason: r.reason || null,
      base: r.base, goN: r.goN, goAdd: r.goAdd, goMult: r.goMult, afterGo: r.afterGo,
      mults: r.mults || [], mult: r.mult, pts: r.pts,
      amount: r.amount, bonusNet: r.bonusNet, bonusMoney: r.bonusMoney,
      winnerScore: detail(r.wd), loserScore: detail(r.ld),
      chongtongType: r.chongtongType || null, peok3: r.peok3 || null,
      before: r.before, refilled: !!r.refilled, stake: r.stake
    };
  }

  /* 페이지의 mv(내 차례)와 엔진의 action(AI)을 같은 모양으로 */
  function describe(S, p, mv) {
    if (!mv) return null;
    const type = mv.type || mv.kind || '? ';
    const o = { type: type, label: TYPE_KO[type] || type, player: side(p) };
    if (mv.id) {
      o.id = mv.id;
      const c = (S.hands[p] || []).find(x => x.id === mv.id) || null;
      if (c) { o.name = MATGO.cardName(c); o.month = c.month; o.cardKind = c.kind; }
    }
    if (mv.month != null) { o.month = +mv.month; o.monthName = MONTH_KO[+mv.month] || ''; }
    if (mv.pick) {
      o.pick = mv.pick;
      const pc = (S.floor || []).find(x => x.id === mv.pick);
      if (pc) o.pickName = MATGO.cardName(pc);
    }
    return o;
  }

  function create(meta) {
    const R = {
      meta: Object.assign({ app: '피클 맞고', schema: SCHEMA }, meta || {}),
      rounds: [], cur: null, t0: 0, seq: 0
    };

    R.zoneMap = zoneMap;
    R.describe = describe;

    R.startRound = function (S, info) {
      if (!S) return R;
      R.seq++;
      const rd = {
        roundNo: R.seq,
        startedAt: new Date().toISOString(),
        endedAt: null,
        status: 'playing',
        info: Object.assign({ first: side(S.first || 'me'), bonus: S.bonusOn !== false }, info || {}),
        steps: [],
        invariantFails: 0,
        endReason: null,
        result: null
      };
      if (R.rounds.length >= MAX_ROUNDS) R.rounds.splice(0, R.rounds.length - (MAX_ROUNDS - 1));
      R.rounds.push(rd);
      R.cur = rd;
      R.t0 = Date.now();
      R.step(S, 'init', null, null, null, { note: '초기 배분 — 손패 10장씩 · 바닥 8장 · 남은 더미' });
      return R;
    };

    R.step = function (S, phase, action, events, pre, extra) {
      if (!R.cur || !S) return null;
      if (R.cur.steps.length >= MAX_STEPS) return null;
      const snap = snapshotOf(S);
      const list = (events || []).slice(0, MAX_EVENTS);
      const step = {
        i: R.cur.steps.length,
        tMs: Date.now() - (R.t0 || Date.now()),
        phase: phase,
        action: action || null,
        played: playedOf(pre, list),
        events: list.map(eventOf),
        turn: snap.turn,
        turnNo: snap.turnNo,
        deck: snap.deck,
        hands: snap.hands,
        floor: snap.floor,
        peoks: snap.peoks,
        captured: snap.captured,
        score: snap.score,
        go: snap.go,
        shake: snap.shake,
        bomb: snap.bomb,
        mult: snap.mult,
        pending: snap.pending,
        over: snap.over,
        overReason: snap.overReason,
        winner: snap.winner,
        invariants: snap.invariants
      };
      if (extra) Object.assign(step, extra);
      if (!step.invariants.ok) R.cur.invariantFails++;
      R.cur.steps.push(step);
      if (typeof R.onStep === 'function') R.onStep(step, R);
      return step;
    };

    R.endRound = function (S, info) {
      if (!R.cur || R.cur.status === 'done') return;
      info = info || {};
      const res = resultOf(info.result || (S && S.result));
      R.step(S, 'end', info.action || null, null, null, { result: res, endReason: info.reason || (S && S.overReason) || null });
      R.cur.status = 'done';
      R.cur.endedAt = new Date().toISOString();
      R.cur.endReason = info.reason || (S && S.overReason) || null;
      R.cur.result = res;
    };

    R.status = function () {
      const rd = R.cur;
      return {
        roundNo: rd ? rd.roundNo : 0,
        rounds: R.rounds.length,
        steps: rd ? rd.steps.length : 0,
        fails: rd ? rd.invariantFails : 0,
        status: rd ? rd.status : 'none'
      };
    };

    R.build = function () {
      const rounds = R.rounds.slice(-MAX_ROUNDS);
      let steps = 0, fails = 0;
      rounds.forEach(rd => { steps += rd.steps.length; fails += rd.invariantFails; });
      const last = rounds.length ? rounds[rounds.length - 1] : null;
      return {
        app: '피클 맞고',
        schema: SCHEMA,
        generatedAt: new Date().toISOString(),
        source: 'Pickle 미니앱 · 피클 맞고',
        meta: R.meta,
        legend: {
          zones: {
            deck: '남은 더미', 'hand.player': '내 손패', 'hand.ai': '상대 손패', floor: '바닥에 깔린 패',
            'captured.player': '내가 먹은 패', 'captured.ai': '상대가 먹은 패', peok: '뻑 더미(바닥 밖)', pending: '뒤집은 뒤 가져올 패 선택 대기'
          },
          month: '0 = 보너스 쌍피, 1~12 = 월(1 송학 … 12 비)',
          kinds: KIND_KO,
          fields: 'deck 남은패 · hands 가진패 · floor 깔린패 · played 낸패 · captured 먹은패 · score 점수 · go 고 · shake 흔들기 · bomb 폭탄 · mult 정산 배수 · invariants 불변식 검사',
          invariant: 'deck + hands + floor + captured + 뻑 더미(+ 선택 대기 패) = 48/50장, 카드 id 중복·누락 없음'
        },
        summary: {
          rounds: rounds.length, steps: steps, invariantFails: fails,
          lastInvariant: last && last.steps.length ? last.steps[last.steps.length - 1].invariants : null
        },
        rounds: rounds
      };
    };

    R.fileName = function () {
      const d = new Date();
      return 'pickle-matgo-log-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
        pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + '.json';
    };

    return R;
  }

  return { create: create, SCHEMA: SCHEMA, zoneMap: zoneMap, cardOf: cardOf, nameOf: nameOf, invariantsOf: invariantsOf };
})();

/* ---------------- 저장 ---------------- */
const LS_KEY = { profile: 'pickle_matgo_profile', stats: 'pickle_matgo_stats', settings: 'pickle_matgo_settings' };
const DEF_PROFILE = { nick: '피클맨', char: 'green' };
const DEF_STATS = { wins: 0, losses: 0, draws: 0, best: 0, money: 10000 };
const DEF_SETTINGS = { diff: 'hard', dosaLevel: 2, stake: 100, bonus: true, sound: true, opp: 'magic' };
function loadLS(key, def) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return Object.assign({}, def);
    const o = JSON.parse(raw);
    return Object.assign({}, def, (o && typeof o === 'object') ? o : {});
  } catch (e) { return Object.assign({}, def); }
}
function saveLS(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {} }

/* ============================================================
   전설의 타짜 형님 — 숨겨진 도전 모드
     · 20종 세트(1~10단계 · 선공/후공) + 극한 보스 2종 + 5광 미끼 + 20탄(시즌1·2) + 868,352점 쇼케이스
     · 5연승하면 다음 대국에 타짜 형님이 복수전으로 난입(레퍼토리 5종 순환)
     · 홈의 타짜 피클 카드를 5초 꾹 누르면 해금(localStorage 저장)
     · 도전 화면의 '대국하기' — 타짜 43종(5광 미끼·필승 탄 포함) 중 무작위 한 판
     · 타짜 모드로 시작한 판은 '한 판 더'를 눌러도 타짜 모드로 이어진다(로비로 나가면 해제)
   ============================================================ */
const LS_UNLOCK = 'pickle_matgo_tajja_unlock';
const LS_STREAK = 'pickle_matgo_streak';
const LS_BOSS_CYCLE = 'pickle_matgo_boss_cycle';
/* 타짜 정복 기록 — 이긴 프리셋 id별 { wins: 승수, best: 최고 승리 점수, at: 마지막 승리 시각 } */
const LS_TAZZA_WINS = 'pickle_matgo_tazza_wins_v1';
/* 도사 훈수 — 도사 모드를 1회라도 이기면 영구 해금(내 차례에 최선의 패를 제안받는다) */
const LS_DOSA_UNLOCK = 'pickle_matgo_dosa_unlocked_v1';
let dosaUnlocked = (() => {
  try { return JSON.parse(localStorage.getItem(LS_DOSA_UNLOCK) || '{}').unlocked === true; } catch (e) { return false; }
})();
function unlockDosa() {
  dosaUnlocked = true;
  saveLS(LS_DOSA_UNLOCK, { unlocked: true, at: Date.now() });
  renderHome();
}
const STREAK_NEED = 5;
const HOLD_MS = (() => { const m = /[?&]hold=(\d+)/.exec(location.search); return m ? Math.max(150, +m[1]) : 5000; })();
function readNum(key, def) {
  try { const n = parseInt(localStorage.getItem(key) || '', 10); return isFinite(n) ? n : def; } catch (e) { return def; }
}
function writeNum(key, n) { try { localStorage.setItem(key, String(n)); } catch (e) {} }
let tazzaUnlocked = (() => {
  try { return JSON.parse(localStorage.getItem(LS_UNLOCK) || '{}').unlocked === true; } catch (e) { return false; }
})();
let winStreak = Math.max(0, readNum(LS_STREAK, 0));
let bossCycle = Math.max(0, readNum(LS_BOSS_CYCLE, 0));
/* 타짜 모드 세션 — '한 판 더'로 다음 판을 시작해도 타짜 판이 풀리지 않는다 */
let tazzaSession = null;      /* { kind: 'random' } | { kind: 'stage', id } */
const TAZZA_OK = typeof TAZZA !== 'undefined' && TAZZA && TAZZA.aiFirst;
/* 다음 대국의 선공 — 이전 판 승자가 선 (없으면 유저 선) */
function expectedFirst() { return nextFirst === 'ai' ? 'ai' : 'player'; }
function bossPresetFor(first, cycle) {
  if (!TAZZA_OK) return null;
  try { return TAZZA.pickTazzaPreset(TAZZA, first, cycle); } catch (e) { return null; }
}
function unlockTajja() {
  tazzaUnlocked = true;
  try { localStorage.setItem(LS_UNLOCK, JSON.stringify({ unlocked: true, at: Date.now() })); } catch (e) {} 
}
/* ---------- 타짜 정복 기록 — 이긴 타짜에만 W 배지를 단다 ---------- */
function readTazzaWins() {
  try {
    const o = JSON.parse(localStorage.getItem(LS_TAZZA_WINS) || '{}');
    return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
  } catch (e) { return {}; }
}
function tazzaWinOf(id) {
  const w = readTazzaWins()[id];
  return (w && (Number(w.wins) || 0) > 0) ? w : null;
}
/* 한 판 이길 때마다 승수·최고 점수를 쌓는다(중복 없이 프리셋 id 하나에 한 칸) */
function recordTazzaWin(preset, result) {
  const id = preset && preset.id;
  if (!id) return null;
  const all = readTazzaWins();
  const prev = all[id] || {};
  const pts = Math.max(0, Math.round((result && result.pts) || 0));
  const next = {
    wins: (Number(prev.wins) || 0) + 1,
    best: Math.max(Number(prev.best) || 0, pts),
    at: Date.now()
  };
  all[id] = next;
  saveLS(LS_TAZZA_WINS, all);
  return next;
}
function tazzaWinTip(w) {
  const n = Number(w.wins) || 1;
  const best = Number(w.best) || 0;
  return '이 타짜를 이겼습니다 · ' + n + '승' + (best > 0 ? ' · 최고 ' + best + '점' : '');
}
function tazzaWinBadgeHtml(w) {
  if (!w) return '';
  const tip = tazzaWinTip(w);
  return '<span class="s-w" title="' + esc(tip) + '" role="img" aria-label="' + esc(tip) + '">W</span>';
}
/* 상단 요약 칩 — 이긴 타짜가 하나라도 있으면 '정복 n/43' */
function tazzaConquestHtml() {
  if (!TAZZA_OK) return '';
  const wins = readTazzaWins();
  const all = TAZZA.every();
  const n = all.filter(p => (Number((wins[p.id] || {}).wins) || 0) > 0).length;
  if (!n) return '';
  return '<span class="tz-conq" title="이긴 타짜 ' + n + ' / ' + all.length + '">🏅 정복 ' + n + '/' + all.length + '</span>';
}
/* 5연승 복수전 난입 배너 — 오락실 보스 등장 연출 */
async function showBossIntro(preset) {
  const box = $('#bossIntro');
  if (!box) return;
  $('#bossStage').textContent = preset ? (preset.title || '') : '';
  box.classList.remove('hidden', 'on');
  void box.offsetWidth;
  box.classList.add('on');
  sfx('go');
  buzz(MT_FAST ? 10 : 40);
  await sleep(MT_FAST ? 40 : 2600);
  box.classList.remove('on');
  box.classList.add('hidden');
  fxClear();
  flash('타짜 형님 난입!');
}

/* ---------- 숨겨진 도전 화면(1~10단계 + 20탄 + 극한 보스 + 5광 미끼 + 쇼케이스) ---------- */
function stageRow(p, tag, no, cls) {
  const w = tazzaWinOf(p.id);
  return '<button class="stage-row' + (w ? ' won' : '') + (cls ? ' ' + cls : '') + '" data-preset="' + esc(p.id) + '">' +
    '<span class="s-no">' + esc(no || (p.stage ? p.stage : '👑')) + '</span>' +
    '<span class="s-txt"><b>' + esc(p.title) + '</b><small>' + esc(p.tier || '') + '</small></span>' +
    tazzaWinBadgeHtml(w) +
    '<span class="s-go">' + tag + '</span></button>';
}
function baitNoteHtml(p) {
  if (!p) return '';
  const bm = p.baitMoment || {};
  return '<div class="bait-note">' +
    '<b>🎣 5광 미끼 심리전</b> — ' + (bm.turn || 3) + '턴 유저 ' + (bm.playerScore || 7) + '점(4광+홍단) · 손패 ' + (bm.playerRemainingHand || 7) + '장 · 미끼 ' + esc(String(bm.playerBaitCard || '')) + '/' + esc(String(bm.floorBaitCard || '')) + ' · 그때 타짜 ' + (bm.aiScoreAtBaitMoment || 0) + '점·피 ' + (bm.aiPiAtBaitMoment || 0) + '장' +
    '<span>스톱하면 유저 승리(광박 ×2 = 14점) · <b>1고</b>를 누르면 이후 210갈래 전부 타짜 고박 스톱 승리(폭탄×2·피박·독박 ×16 · 336점)</span></div>';
}
/* 필승 탄 — 타짜의 10대 필승 탄(시즌1·2). 각본 고정·원본 고 정책으로 engine.js 전수 DFS 를 돌린
   실측(engineProof)을 함께 보여 준다 — 유저 승 0 이면 '필승', 반격 라인이 있으면 '반격'.
   2026-12-13 재잠금(B안) 이후 20종 전부 유저 승 0 · 무 0(필승)이다. */
function tanProven(p) {
  const e = (p && p.engineProof) || {};
  return e.userWin === 0 && e.draw === 0;
}
function tanNoteHtml(list) {
  if (!list.length) return '';
  const proven = list.filter(tanProven).length;
  const head = proven === list.length
    ? '<b>필승 ' + proven + '종</b>(유저 승 0 · 무 0) — 모든 갈래에서 형님이 이깁니다'
    : '<b>필승 ' + proven + '종</b>(유저 승 0 · 무 0) · 반격 ' + (list.length - proven) + '종';
  return '<div class="tan-note"><b>⚔️ engine.js 전수 DFS 실측</b> — 이 탭 ' + list.length + '종 중 ' + head +
    '<span>각본을 고정한 채 유저의 모든 합법 수(패·보너스·폭탄·흔들기·바닥 선택·국진·고/스톱)를 끝까지 탐색 — <b>반격</b>은 유저가 이길 수 있는 라인이 있다는 실측입니다</span></div>';
}
function tanSectionHtml(first) {
  const tans = (TAZZA.tansOf ? TAZZA.tansOf(first) : []) || [];
  if (!tans.length) return '';
  let html = '';
  [['s1', '시즌1'], ['s2', '시즌2']].forEach(([key, label]) => {
    const list = tans.filter(p => (p.season || 's1') === key).sort((a, b) => a.no - b.no);
    if (!list.length) return;
    html += '<div class="stage-sec">번외 · 타짜의 10대 필승 탄 · ' + label + '</div>' +
      '<div class="stage-list">' + list.map(p => stageRow(p, tanProven(p) ? '필승' : '반격', p.no, 'tan-row')).join('') + '</div>' +
      tanNoteHtml(list);
  });
  return html;
}
function stagesHtml(first) {
  const list = TAZZA.pool(first);
  const ex = TAZZA.extremeBoss(first);
  const bait = TAZZA.bait;
  const rows = list.slice().sort((a, b) => a.stage - b.stage).map(p => stageRow(p, '도전')).join('');
  const n = TAZZA.every().length;
  return '<h3 class="tz-h3">👑 전설의 타짜 형님 ' + tazzaConquestHtml() + '</h3>' +
    '<p class="sub">바로 <b>대국하기</b>로 무작위 타짜와 붙거나, 아래에서 단계를 골라 도전하세요.<br>“아우님들이 자꾸 기죽어서 내가 직접 왔다”</p>' +
    '<button class="dae-btn" id="randomTazzaBtn">⚔️ 대국하기<small>타짜 ' + n + '종(5광 미끼·필승 탄 포함) 중 무작위 · 쇼케이스 제외</small></button>' +
    '<div class="tz-toggle" id="tzToggle">' +
    '<button class="tz-t' + (first === 'player' ? ' on' : '') + '" data-first="player">유저 선공</button>' +
    '<button class="tz-t' + (first === 'ai' ? ' on' : '') + '" data-first="ai">타짜 선공</button>' +
    '</div>' +
    '<div class="stage-list scroll" id="stageList">' + rows + '</div>' +
    tanSectionHtml(first) +
    (ex ? '<div class="stage-sec">번외 · 초장기 난공불락 보스</div><div class="stage-list">' + stageRow(ex, '보스') + '</div>' : '') +
    (bait ? '<div class="stage-sec">번외 · 심리 난이도</div><div class="stage-list">' + stageRow(bait, '미끼', '🎣') + '</div>' + baitNoteHtml(bait) : '') +
    '<button class="showcase-btn" id="showcaseBtn">🏆 극한 쇼케이스 · 엔진 합법 최고점 <b>868,352점</b> <small>(16,384배)</small></button>' +
    '<div class="btns"><button class="btn2 ghost" id="tzClose">닫기</button></div>';
}
function openTajjaStages(firstOpt) {
  let first = firstOpt === 'ai' || firstOpt === 'player' ? firstOpt : expectedFirst();
  const sh = openSheet(stagesHtml(first));
  const pick = (preset) => { closeSheet(); sfx('tap'); startGame({ preset: preset }); };
  const bind = () => {
    $$('.stage-row', sh).forEach(b => b.addEventListener('click', () => {
      const p = TAZZA.every().filter(x => x.id === b.dataset.preset)[0];
      if (p) pick(p);
    }));
    const rnd = $('#randomTazzaBtn', sh);
    if (rnd) rnd.addEventListener('click', () => { closeSheet(); sfx('tap'); startGame({ tazzaRandom: true }); });
    $('#showcaseBtn', sh).addEventListener('click', () => { sfx('tap'); showShowcase(); });
    $('#tzClose', sh).addEventListener('click', () => { sfx('tap'); closeSheet(); });
    $$('.tz-t', sh).forEach(b => b.addEventListener('click', () => {
      sfx('tap');
      first = b.dataset.first;
      closeSheet();
      openTajjaStages(first);
    }));
  };
  bind();
}
/* 868,352점(16,384배) 엔진 합법 극한 쇼케이스 — 36단계 타임라인 + 초기 바닥(뻑 2묶음) */
function showcaseBoardHtml(d) {
  const b = d.board || {};
  const floor = b.floor || [];
  const peoks = b.peoks || [];
  if (!floor.length && !peoks.length) return '';
  const cards = floor.map(c => '<div class="card" data-id="' + esc(c.id) + '">' + cardFace(c) + '</div>').join('');
  const piles = peoks.map(pk => '<div class="peok-pile sc-pile" data-month="' + pk.month + '" data-n="' + (pk.cards || []).length + '" aria-label="' + esc((pk.monthName || '') + ' 뻑 ' + (pk.cards || []).length + '장') + '">' +
    (pk.cards || []).map(c => '<div class="card" data-id="' + esc(c.id) + '">' + cardFace(c) + '</div>').join('') +
    '<span class="peok-tag">뻑</span></div>').join('');
  const cap = peoks.map(pk => pk.month + '월 ' + (pk.monthName || '') + ' ' + (pk.cards || []).length + '장').join(' · ');
  const h = b.hands || {};
  return '<div class="sc-board">' +
    '<div class="sc-bd-h"><b>초기 배분</b><span>바닥 ' + floor.length + '장 + 3장 묶음 뻑 ' + peoks.length + '개</span></div>' +
    '<div class="floor sc-floor">' + cards + piles + '</div>' +
    '<div class="sc-bd-f">유저 ' + (h.player != null ? h.player : 10) + '장 · 타짜 ' + (h.ai != null ? h.ai : 10) + '장 · 더미 ' + (b.deck != null ? b.deck : 22) + '장' +
    (cap ? ' · 뻑 ' + peoks.length + '묶음(' + esc(cap) + ')' : '') + '</div></div>';
}
function showShowcase() {
  if (!TAZZA_OK || !TAZZA.showcase) { toast('쇼케이스 데이터를 불러오지 못했습니다'); return; }
  const d = TAZZA.showcase, r = d.result || {};
  const who = s => (s.who === 'player' ? '피클맨' : s.who === 'ai' ? '타짜' : '–');
  const rows = d.steps.map(s => {
    const badges = [s.type === 'go' ? s.label : '', s.type === 'shake' ? '흔들' : '', s.type === 'bomb' ? '폭탄' : ''].filter(Boolean).map(t => '<i>' + esc(t) + '</i>').join('');
    return '<div class="sc-row' + (s.who === 'ai' ? ' ai' : '') + '">' +
      '<span class="sc-i">' + (s.i + 1) + '</span>' +
      '<span class="sc-w">' + esc(who(s)) + '</span>' +
      '<span class="sc-a">' + esc(s.label) + (s.name ? ' · ' + esc(s.name) : '') + (s.tags && s.tags.length ? ' <em>' + esc(s.tags.join(' ')) + '</em>' : '') + '</span>' +
      '<span class="sc-s">' + s.p + ' : ' + s.a + '</span>' + (badges ? '<span class="sc-b">' + badges + '</span>' : '') + '</div>';
  }).join('');
  const mults = (r.mults || []).map(m => '<span class="tg">' + esc(m) + ' ×2</span>').join('');
  const body = '<h3>🏆 극한 쇼케이스</h3>' +
    '<p class="sub">50장 <b>엔진 합법 최고점</b> · ' + d.steps.length + '단계 전 턴 50장 불변식 통과<br>' +
    '기본 ' + (r.base || 0) + '점 → ' + (r.goN || 0) + '고 ×' + (r.goMult || 1) + ' → <b>총 ' + fmt(r.totalMultiplier || 16384) + '배</b> = <b>' + fmt(d.pts) + '점</b><br>' +
    '<small>유저 T9 손패 1장 남기고 합법 1고 → T10 점수 무변동·자동 스톱 미발동 · 판돈 100원이면 ' + fmt(d.amountAtStake100) + '원 상당<br>(직접 치는 대국이 아니라 수순 리플레이입니다)</small></p>' +
    showcaseBoardHtml(d) +
    (mults ? '<div class="tagline">' + mults + '</div>' : '') +
    '<div class="sc-list">' + rows + '</div>' +
    '<div class="btns"><button class="btn2 ghost" id="scClose">닫기</button></div>';
  const sh = openSheet(body);
  $('#scClose', sh).addEventListener('click', () => { sfx('tap'); closeSheet(); });
}

let profile = loadLS(LS_KEY.profile, DEF_PROFILE);
let stats = loadLS(LS_KEY.stats, DEF_STATS);
let settings = loadLS(LS_KEY.settings, DEF_SETTINGS);
/* 기존 저장값 호환 — 'easy'→초보 · 'normal'/'hard'→고수 · 'dosa'→도사 */
settings.diff = normDiff(settings.diff);
settings.dosaLevel = dosaLevelOf(settings.dosaLevel);
if (!PICKLES[profile.char] || MY_CHARS.indexOf(profile.char) < 0) profile.char = 'green';
if (!OPPS.some(o => o.id === settings.opp)) settings.opp = 'magic';
if (typeof stats.money !== 'number' || !isFinite(stats.money)) stats.money = 10000;

/* ---------------- SVG: 캐릭터 ---------------- */
function pickleSVG(key, size) {
  const c = PICKLES[key] || PICKLES.green;
  const s = size || 46;
  let deco = '';
  if (c.deco === 'glass') {
    deco = '<path d="M11 25.5 H23.5 V30.5 H11 Z" fill="#201a13" opacity=".88"/><path d="M36.5 25.5 H49 V30.5 H36.5 Z" fill="#201a13" opacity=".88"/><path d="M23.5 27.5 H36.5" stroke="#201a13" stroke-width="2" opacity=".88"/>';
  } else if (c.deco === 'caramel') {
    deco = '<path d="M7 17 C13 7.5 47 7.5 53 17 C50 21 45 15.5 39 19.5 C33 23.5 25 15 19 19.5 C14.5 22 9 20.5 7 17 Z" fill="#8a5a1e" opacity=".72"/>';
  } else if (c.deco === 'star') {
    deco = '<path d="M47 10.5 l1.5 3.4 3.4 1.5 -3.4 1.5 -1.5 3.4 -1.5 -3.4 -3.4 -1.5 3.4 -1.5z" fill="#fff3c4" opacity=".92"/><circle cx="12" cy="46" r="1.6" fill="#fff3c4" opacity=".8"/>';
  } else if (c.deco === 'spark') {
    deco = '<path d="M49 10.5 l1.1 2.6 2.6 1.1 -2.6 1.1 -1.1 2.6 -1.1 -2.6 -2.6 -1.1 2.6 -1.1z" fill="#f8f0c8" opacity=".95"/>';
  }
  return '<svg viewBox="0 0 60 60" width="' + s + '" height="' + s + '" role="img" aria-label="' + c.label + '">' +
    '<ellipse cx="30" cy="56" rx="17" ry="3.4" fill="rgba(0,0,0,.22)"/>' +
    '<path d="M30 3 C46 3 55 15 55 30 C55 45 45 55 30 55 C15 55 5 45 5 30 C5 15 14 3 30 3 Z" fill="' + c.color + '"/>' +
    '<path d="M30 3 C46 3 55 15 55 30 C55 38 51 45 45 50 C49 41 47 24 39 14 C36 9 30 5 30 3 Z" fill="#ffffff" opacity=".16"/>' +
    '<ellipse cx="21" cy="27" rx="3.6" ry="4.4" fill="#2b2118"/>' +
    '<ellipse cx="39" cy="27" rx="3.6" ry="4.4" fill="#2b2118"/>' +
    '<circle cx="22.4" cy="25.4" r="1.3" fill="#fff"/>' +
    '<circle cx="40.4" cy="25.4" r="1.3" fill="#fff"/>' +
    '<ellipse cx="13" cy="38" rx="4.4" ry="2.6" fill="#ff6b6b" opacity=".3"/>' +
    '<ellipse cx="47" cy="38" rx="4.4" ry="2.6" fill="#ff6b6b" opacity=".3"/>' +
    '<text x="30" y="49" text-anchor="middle" font-family="Jua" font-size="21" fill="#ffffff" opacity=".95">' + c.jamo + '</text>' +
    deco + '</svg>';
}

/* ---------------- 화투패: 표준 화투 도안 이미지 ---------------- */
/* 48장 도안: Wikimedia Commons 「SVG Hwatu」(Spenĉjo · Marcus Richert, 원안 Louie Mantia, Jr.), CC BY-SA 4.0 */
const HWATU_CREDIT = '화투 도안: Spenĉjo · Marcus Richert (원안 Louie Mantia, Jr.) · Wikimedia Commons 「SVG Hwatu」 · CC BY-SA 4.0';
function cardSrc(c) { return 'cards/' + (c.art || 'bonus1') + '.png'; }
function cardImg(c, cls) {
  const alt = (c.month === 0 ? '보너스 쌍피' : MONTH_NAMES[c.month] + ' ' + KIND_NAMES[c.kind]);
  return '<img class="ci' + (cls ? ' ' + cls : '') + '" src="' + cardSrc(c) + '" alt="' + alt + '" draggable="false" decoding="sync">';
}
function cardFace(c) { return c ? cardImg(c) : ''; }

/* ---------------- 패 구성 (표준 48장 + 보너스 쌍피 2장) — 규칙 엔진 사용 ---------------- */
const CONCEPT = MATGO.buildDeck(true);
function sampleCard(month, kind, tti) {
  const hit = CONCEPT.find(c => c.month === month && c.kind === kind && (!tti || c.tti === tti));
  if (hit) return hit;
  return { id: 'x' + month + kind, month: month, kind: kind, tti: tti || null, art: month === 0 ? 'bonus1' : 'm11-02' };
}
function multListOf(p) { return MATGO.multListOf(S, p); }
function piCount(cards) { return MATGO.piCount(cards); }

/* ---------------- 상대 대사 ---------------- */
const LINES = {
  magic: {
    start: ['자, 한 판 해볼까요?', '피클맨 님, 오늘 손 감이 좋아 보이는데요?', '가볍게 시작해 보죠.'],
    playerTake: ['오, 좋은 패네요.', '흠, 거기였나.', '예리하시네요.'],
    aiTake: ['이건 제가 가져갈게요.', '핫, 감사합니다.', '한 장만 슬쩍.'],
    jok: ['쪽! 한 장 가져갑니다.', '방금 그 패, 제 겁니다.'],
    ttadak: ['따닥이에요~', '연속으로는 좀 아프네요.'],
    peok: ['뻑… 서로 손해네요.', '어라, 뻑입니다.'],
    peokEat: ['뻑 더미는 제가 먹을게요.', '쌓아둔 건 잘 받겠습니다.'],
    shake: ['흔들겠습니다. 자신 있어요.', '흔들! 이번 판은 다르게 갑니다.'],
    bomb: ['폭탄 갑니다!', '네 장 모두 제 겁니다.'],
    go: ['고!', '한 번 더 가보죠.'],
    stop: ['스톱. 여기서 마무리하죠.', '여기까지가 오늘의 최선이네요.'],
    win: ['오늘은 제가 이겼네요. 다음 판도 기대할게요.', '좋은 승부였습니다.'],
    lose: ['축하드려요! 제가 졌네요.', '역시 피클맨 님입니다.'],
    bonus: ['쌍피는 맛있게 쓰겠습니다.', '이건 두 장 몫이죠.'],
    sweep: ['바닥까지 싹쓸이네요.', '판이 비었네요.'],
    hello: ['피클 맞고에 오신 걸 환영합니다.'],
    firstMe: ['먼저 내시죠. 잘 보겠습니다.', '선은 피클맨 님 몫이네요.'],
    firstAi: ['제가 먼저 시작합니다.', '선을 잡았네요. 가볍게 갑니다.'],
    goAsk: ['7점 넘었네요. 더 가실 건가요?']
  },
  tajja: {
    start: ['판은 한 번에 끝내드리죠.', '각오하셨죠?'],
    playerTake: ['…제법인데요.', '한 장 더 써보시죠.'],
    aiTake: ['이건 제 몫입니다.', '가져갑니다.'],
    jok: ['쪽!', '한 장 회수합니다.'],
    ttadak: ['따닥, 아프죠?', '연속으로 갑니다.'],
    peok: ['뻑이군요.', '판이 꼬이네.'],
    peokEat: ['뻑 더미, 잘 먹겠습니다.'],
    shake: ['흔들지요.', '자신 있으니까 흔듭니다.'],
    bomb: ['폭탄!', '네 장 전부 제 겁니다.'],
    go: ['고.', '더 갑니다.'],
    stop: ['스톱.', '여기서 접죠.'],
    win: ['오늘은 제 판이었습니다.', '다음엔 더 재미있게 해보죠.'],
    lose: ['…한 수 배웠습니다.', '다음엔 안 봐줍니다.'],
    bonus: ['쌍피는 쌓아두죠.'],
    sweep: ['바닥 정리 끝.'],
    hello: ['.'],
    goAsk: ['고? 스톱?']
  },
  pudding: {
    start: ['흔들어 볼까요? 말랑말랑하게 갑니다~', '폭탄 하나 숨겨뒀어요.'],
    playerTake: ['어라~ 그걸 가져가네요.', '츄르륵~'],
    aiTake: ['이건 제 겁니다~', '말랑하게 한 장.'],
    jok: ['쪽~', '한 장 훔쳤어요.'],
    ttadak: ['따닥따닥~', '두 번 연속이에요.'],
    peok: ['뻑~ 흔들흔들.', '판이 말랑해졌네요.'],
    peokEat: ['뻑은 제가 먹을게요~'],
    shake: ['흔들어 봅니다~', '출렁!'],
    bomb: ['폭탄~ 펑!', '네 장 다 제 거예요.'],
    go: ['고~', '한 번 더 출렁.'],
    stop: ['스톱~ 여기서 멈춰요.'],
    win: ['이겼당~ 다음에 또 해요.', '푸딩이 이겼어요~'],
    lose: ['졌당… 그래도 재밌었어요.', '다음엔 폭탄 쓸 거예요.'],
    bonus: ['쌍피는 두 장이죠~'],
    sweep: ['바닥이 비었당.'],
    hello: ['안녕하세요~'],
    goAsk: ['고 갈까요~?']
  },
  cutie: {
    start: ['가볍게 한 판 해요!', '연습이다 생각하고 편하게 해요.'],
    playerTake: ['와, 잘하시네요!', '좋아요~'],
    aiTake: ['이건 제가 가져갈게요!', '앗, 감사해요.'],
    jok: ['쪽이에요!', '한 장 가져갈게요.'],
    ttadak: ['따닥!', '두 번 연속이요.'],
    peok: ['뻑이 나왔네요.', '어라라.'],
    peokEat: ['뻑은 제가 먹을게요!'],
    shake: ['흔들어 볼게요!', '용기 내봅니다.'],
    bomb: ['폭탄이에요!', '네 장 다 가져갈게요.'],
    go: ['고!', '더 해볼래요.'],
    stop: ['스톱! 여기까지요.'],
    win: ['이겼어요! 신나요.', '오늘 운이 좋네요.'],
    lose: ['아, 졌어요. 다음엔 잘할게요!', '재밌었어요!'],
    bonus: ['쌍피예요!'],
    sweep: ['바닥이 비었어요.'],
    hello: ['반가워요!'],
    goAsk: ['고? 스톱?']
  },
  /* 도사 — 다 보이는 눈치를 능청스럽게 연기한다(투시 AI라는 설명은 하지 않는다) */
  dosa: {
    start: ['다 보인다, 다 보인다...', '허허, 오늘은 손금이 훤하구먼.', '어디 한번 두어 보게나.'],
    playerTake: ['그 패 쥐고 있었구먼.', '허허, 예상했네.', '제법인데, 제법이야.'],
    aiTake: ['그건 내가 가져가야겠네.', '음, 딱 맞는 패로군.', '미리 보았지.'],
    jok: ['쪽 — 봤다니까.', '한 장 더 오네.'],
    ttadak: ['따닥. 내 수에 딱 걸렸네.', '두 장 다 내 거야.'],
    peok: ['뻑이구먼. 판이 꼬이는 걸.', '허허, 이런 것도 나오네.'],
    peokEat: ['뻑은 내가 잘 받지.', '기다리고 있었네.'],
    shake: ['흔들어 보겠네. 손에 다 보이니까.', '이 세 장, 아깝지 않아.'],
    bomb: ['폭탄! 네 장 다 내 거야.', '펑 — 예고는 했네.'],
    go: ['고. 다음 패까지 다 읽었느니라.', '한 번 더 가 보지.'],
    stop: ['스톱. 여기까지가 도리지.', '허허, 여기서 매듭짓지.'],
    win: ['허허, 오늘은 다 보였네.', '다음 판도 손금이 밝구먼.'],
    lose: ['음? 내가 못 본 수가 있었구먼.', '허허, 한 수 배웠네.'],
    bonus: ['쌍피는 소중하지.', '두 장 몫은 두 장 몫.'],
    sweep: ['바닥까지 다 보였네.', '쓸어 담지.'],
    hello: ['허허, 어서 오게.'],
    firstMe: ['먼저 두게나. 다 보이니 상관없네.', '선을 잡아 보게.'],
    firstAi: ['내가 먼저 시작하지. 다 보이니 말이야.', '선을 잡아 보겠네.'],
    goAsk: ['고? 스톱? 다 보이니 편하게.']
  }
};

/* ---------------- 사운드 ---------------- */
let audioCtx = null;
function ensureAudio() {
  if (!settings.sound) return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!audioCtx) {
    try { audioCtx = new AC(); } catch (e) { return null; }
  }
  if (audioCtx.state === 'suspended') { try { audioCtx.resume(); } catch (e) {} }
  return audioCtx;
}
function tone(freq, dur, type, vol, slideTo) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.08, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.03);
  } catch (e) {}
}
function noiseBurst(dur, vol, freq) {
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const k = 1 - i / len;
      d[i] = (Math.random() * 2 - 1) * k * k * k;
    }
    const src = ctx.createBufferSource(); src.buffer = buf;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq || 1700; bp.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.value = vol || 0.12;
    src.connect(bp); bp.connect(g); g.connect(ctx.destination);
    src.start();
  } catch (e) {}
}
function buzz(ms) {
  try { if (settings.sound && navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
}
function sfx(name) {
  if (!settings.sound) return;
  switch (name) {
    case 'flip': tone(330, 0.07, 'triangle', 0.07, 180); break;
    case 'flip2': tone(250, 0.06, 'triangle', 0.055, 190); break;
    case 'take': tone(520, 0.08, 'sine', 0.1, 700); setTimeout(() => tone(780, 0.1, 'sine', 0.07, 900), 60); break;
    case 'pi': tone(660, 0.09, 'square', 0.045, 900); break;
    case 'steal': tone(420, 0.12, 'sawtooth', 0.05, 200); break;
    case 'peok': tone(150, 0.22, 'square', 0.07, 90); buzz(26); break;
    case 'bomb': tone(90, 0.34, 'sawtooth', 0.09, 48); setTimeout(() => tone(170, 0.24, 'square', 0.07, 60), 120); break;
    case 'shake': tone(300, 0.1, 'triangle', 0.07, 430); setTimeout(() => tone(430, 0.1, 'triangle', 0.06, 580), 90); break;
    case 'go': tone(440, 0.12, 'sine', 0.09, 660); setTimeout(() => tone(660, 0.18, 'sine', 0.08, 880), 110); break;
    case 'stop': tone(520, 0.1, 'sine', 0.08, 330); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 110)); break;
    case 'lose': [440, 392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.24, 'sine', 0.08), i * 130)); break;
    case 'tap': tone(720, 0.04, 'sine', 0.04); break;
    case 'slap': noiseBurst(0.075, 0.15, 1450); tone(190, 0.1, 'triangle', 0.075, 85); break;
    /* 착! — 카드가 맞는 패 위에 달라붙는 소리(짧은 마찰 + 낮은 통격) */
    case 'stick':
      noiseBurst(0.05, 0.14, 2450);
      tone(168, 0.11, 'triangle', 0.085, 60);
      setTimeout(() => noiseBurst(0.028, 0.07, 1250), 34);
      buzz(16);
      break;
    /* 탁! — 카드가 뒤집히는 소리(건조한 마찰음만) */
    case 'flipcard':
      noiseBurst(0.04, 0.115, 2050);
      tone(660, 0.045, 'triangle', 0.045, 430);
      break;
    /* 타라락! — 먹은 패가 점수판에 꽂히는 연속음 */
    case 'tararak':
      tone(940, 0.028, 'square', 0.032, 1040);
      setTimeout(() => tone(1160, 0.03, 'square', 0.03, 1270), 44);
      setTimeout(() => tone(1390, 0.036, 'square', 0.026, 1520), 88);
      break;
    case 'tick': tone(1180, 0.028, 'sine', 0.032, 1320); break;
  }
}

/* ---------------- 카드 손맛 FX (탁! · 타라락) ---------------- */
const FX_OK = !!(window.Element && Element.prototype && Element.prototype.animate);
const FX_REDUCED = MT_FAST || !FX_OK || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const fxSleep = ms => new Promise(r => setTimeout(r, ms));
function fxLayerEl() { return document.getElementById('fxLayer'); }
function fxClear() { const l = fxLayerEl(); if (l) l.innerHTML = ''; }
function fxRaf() { return new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => r()))); }
function rectOf(el) {
  if (!el || !el.getBoundingClientRect) return null;
  const r = el.getBoundingClientRect();
  if (!r || r.width < 2 || r.height < 2) return null;
  return { x: r.left, y: r.top, w: r.width, h: r.height };
}
function fxShift(r, dx, dy) {
  if (!r) return null;
  return { x: r.x + (dx || 0), y: r.y + (dy || 0), w: r.w, h: r.h };
}
function fxCenterOf(r) { return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; }
function fxGhost(card, from, flip) {
  if (!from) return null;
  const wrap = document.createElement('div');
  wrap.className = 'fx-fly';
  wrap.style.width = from.w + 'px';
  wrap.style.height = from.h + 'px';
  wrap.style.left = from.x + 'px';
  wrap.style.top = from.y + 'px';
  const mid = document.createElement('div'); mid.className = 'fx-mid';
  const inner = document.createElement('div'); inner.className = 'fx-in';
  inner.innerHTML = '<div class="fx-f">' + (card ? cardImg(card) : '') + '</div>' +
    '<div class="fx-f fx-back"></div>';
  mid.appendChild(inner);
  wrap.appendChild(mid);
  const layer = fxLayerEl();
  if (!layer) return null;
  layer.appendChild(wrap);
  if (flip) {
    inner.style.transform = 'rotateY(180deg)';
    inner.animate(
      [{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(360deg)' }],
      { duration: 250, easing: 'cubic-bezier(.35,.55,.45,1)', fill: 'forwards' }
    );
  }
  return { wrap: wrap, mid: mid, inner: inner, from: from, pos: { dx: 0, dy: 0, s: 1 } };
}
function fxFly(g, to, opt) {
  opt = opt || {};
  if (!g || !to) return Promise.resolve();
  const from = g.from;
  const dx = (to.x + to.w / 2) - (from.x + from.w / 2);
  const dy = (to.y + to.h / 2) - (from.y + from.h / 2);
  const es = (to.w && from.w) ? Math.max(.6, Math.min(2.4, to.w / from.w)) : 1;
  const cur = g.pos || { dx: 0, dy: 0, s: 1 };   /* 지금 화면 위치에서 이어 난다 */
  const dur = opt.dur || 180;
  const rot = opt.rot == null ? 6 : opt.rot;
  const arc = opt.arc == null ? Math.max(0, Math.min(34, -dy * 0.28)) : opt.arc;
  const mx = cur.dx + (dx - cur.dx) * .58;
  const my = cur.dy + (dy - cur.dy) * .44 - arc;
  const ms = cur.s + (es - cur.s) * .5 + .04;
  const a = g.wrap.animate([
    { transform: 'translate(' + cur.dx.toFixed(1) + 'px,' + cur.dy.toFixed(1) + 'px) rotate(0deg) scale(' + cur.s.toFixed(3) + ')', offset: 0 },
    { transform: 'translate(' + mx.toFixed(1) + 'px,' + my.toFixed(1) + 'px) rotate(' + (rot * .5).toFixed(2) + 'deg) scale(' + ms.toFixed(3) + ')', offset: .55 },
    { transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px) rotate(' + rot + 'deg) scale(' + es.toFixed(3) + ')', offset: 1 }
  ], { duration: dur, easing: opt.ease || 'cubic-bezier(.36,.72,.34,1)', fill: 'forwards' });
  g.pos = { dx: dx, dy: dy, s: es };
  if (!a || !a.finished) return fxSleep(dur);
  /* 문서 프레임이 멈춘 화면(앱 전환·가림 등)에서 finished가 오지 않아도 수가 멈추지 않도록
     실제 재생 길이 + 여유만큼만 기다린다 */
  let cap = dur;
  try {
    const tm = a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming();
    if (tm && tm.endTime > 0) cap = Math.max(cap, tm.endTime);
  } catch (e) {}
  return Promise.race([a.finished.catch(() => {}), fxSleep(Math.ceil(cap) + 700)]);
}
function fxImpact(rect, big) {
  if (!rect || FX_REDUCED) return;
  const c = fxCenterOf(rect);
  const size = Math.max(rect.w, rect.h) * (big ? 2.5 : 1.9);
  const ring = document.createElement('div');
  ring.className = 'fx-ring';
  ring.style.width = size + 'px';
  ring.style.height = size + 'px';
  ring.style.left = (c.x - size / 2) + 'px';
  ring.style.top = (c.y - size / 2) + 'px';
  const layer = fxLayerEl();
  if (!layer) return;
  layer.appendChild(ring);
  const a = ring.animate([
    { transform: 'scale(.28)', opacity: 0 },
    { transform: 'scale(.56)', opacity: .95, offset: .26 },
    { transform: 'scale(1)', opacity: 0 }
  ], { duration: 320, easing: 'cubic-bezier(.15,.85,.3,1)' });
  if (a && a.finished) a.finished.then(() => ring.remove(), () => ring.remove());
  else setTimeout(() => ring.remove(), 340);
}
function fxSparks(rect) {
  if (!rect || FX_REDUCED) return;
  const layer = fxLayerEl();
  if (!layer) return;
  const c = fxCenterOf(rect);
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div');
    p.className = 'fx-spark';
    p.style.left = c.x + 'px';
    p.style.top = c.y + 'px';
    layer.appendChild(p);
    const ang = (-Math.PI / 2) + (i - 2.5) * 0.52 + (Math.random() - .5) * 0.3;
    const dist = 22 + Math.random() * 26;
    const a = p.animate([
      { transform: 'translate(-50%,-50%) translate(0px,0px) scale(1)', opacity: .95 },
      { transform: 'translate(-50%,-50%) translate(' + (Math.cos(ang) * dist).toFixed(1) + 'px,' + (Math.sin(ang) * dist).toFixed(1) + 'px) scale(.35)', opacity: 0 }
    ], { duration: 250 + Math.random() * 110, easing: 'cubic-bezier(.15,.8,.3,1)' });
    if (a && a.finished) a.finished.then(() => p.remove(), () => p.remove());
    else setTimeout(() => p.remove(), 380);
  }
}
function fxBump(el) {
  if (!el || FX_REDUCED) return;
  el.animate([{ transform: 'scale(1.1)' }, { transform: 'scale(.98)' }, { transform: 'scale(1)' }],
    { duration: 190, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}
function fxZone(p, card) {
  const host = document.getElementById(p === 'me' ? 'myCap' : 'aiCap');
  if (!host || !card) return null;
  const cls = card.kind === 'gwang' ? '.zg' : card.kind === 'yeol' ? '.zy' : card.kind === 'tti' ? '.zt' : '.zp';
  return host.querySelector('.cz' + cls);
}
function fxZonePulse(p, card) {
  if (FX_REDUCED) return;
  const z = fxZone(p, card);
  if (!z) return;
  z.animate([
    { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,225,150,0)' },
    { transform: 'scale(1.07)', boxShadow: '0 0 16px rgba(255,225,150,.4)', offset: .35 },
    { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,225,150,0)' }
  ], { duration: 300, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  const pt = z.querySelector('.czp');
  if (pt) pt.animate([{ transform: 'translateY(-3px) scale(1.2)', color: '#fff8e2' }, { transform: 'none' }],
    { duration: 300, easing: 'cubic-bezier(.2,1.3,.4,1)' });
}
function fxCapImg(p, card) {
  const host = document.getElementById(p === 'me' ? 'myCap' : 'aiCap');
  if (!host || !card) return null;
  const src = cardSrc(card);
  const imgs = host.getElementsByTagName('img');
  for (let i = 0; i < imgs.length; i++) if (imgs[i].getAttribute('src') === src) return imgs[i];
  return null;
}
function fxFloorCard(card) {
  const f = document.getElementById('floor');
  if (!f || !card) return null;
  const kids = f.getElementsByClassName('card');
  for (let i = 0; i < kids.length; i++) if (kids[i].getAttribute('data-id') === card.id) return kids[i];
  return null;
}
function fxPeokRect(month) {
  const f = document.getElementById('floor');
  if (!f) return null;
  const piles = f.getElementsByClassName('peok-pile');
  for (let i = 0; i < piles.length; i++) if (piles[i].getAttribute('data-month') === String(month)) return rectOf(piles[i]);
  return null;
}
/* 뻑 더미 안에서 그 카드가 놓이는 자리(카드마다 3px씩 비켜 쌓인다) */
function fxPeokRectFor(card) {
  const base = fxPeokRect(card.month);
  if (!base) return null;
  let idx = 0;
  const pile = document.querySelector('#floor .peok-pile[data-month="' + card.month + '"]');
  if (pile) {
    const kids = Array.from(pile.querySelectorAll('.card'));
    const k = kids.findIndex(el => el.getAttribute('data-id') === card.id);
    if (k >= 0) idx = k;
  }
  return { x: base.x + idx * 3, y: base.y + idx * 3, w: base.w, h: base.h };
}
function fxHandRect(card) {
  const el = document.querySelector('#myHand .hcard[data-id="' + card.id + '"]');
  return rectOf(el);
}
function fxAiHandRect() {
  const row = document.getElementById('aiHand');
  if (!row) return null;
  const backs = row.getElementsByClassName('back');
  if (backs.length) return rectOf(backs[Math.min(backs.length - 1, Math.floor(backs.length / 2))]) || rectOf(row);
  return rectOf(row);
}
function fxBoardRect() { return rectOf(document.querySelector('.board .floor')) || rectOf(document.querySelector('.board')); }

/* ================= 손맛 코어 ================= */
/* 보드 미세 흔들림 — 카드가 꽂히는 순간의 반동 */
function fxBoardShake(power) {
  if (FX_REDUCED) return;
  const p = power == null ? 1 : power;
  const el = document.querySelector('.board');
  if (!el) return;
  el.animate([
    { transform: 'translate3d(0,0,0)' },
    { transform: 'translate3d(' + (-2.4 * p).toFixed(1) + 'px,' + (1.5 * p).toFixed(1) + 'px,0)' },
    { transform: 'translate3d(' + (1.9 * p).toFixed(1) + 'px,' + (-1.2 * p).toFixed(1) + 'px,0)' },
    { transform: 'translate3d(' + (-1 * p).toFixed(1) + 'px,' + (0.6 * p).toFixed(1) + 'px,0)' },
    { transform: 'translate3d(0,0,0)' }
  ], { duration: 175, easing: 'cubic-bezier(.3,.7,.4,1)' });
}
/* 카드 크기로 만드는 고스트 — 상대의 작은 뒷면패에서도 카드 크기로 떠오른다 */
function fxGhostSized(card, from, w, h, flip) {
  if (!from) return null;
  const W = w || from.w, H = h || from.h;
  return fxGhost(card, { x: from.x + from.w / 2 - W / 2, y: from.y + from.h / 2 - H / 2, w: W, h: H }, flip);
}
/* 고스트의 기준 위치를 지금 자리로 다시 잡는다 — 이어지는 비행이 튀지 않게 */
function fxRebase(g, rect) {
  if (!g || !rect) return;
  try { g.wrap.getAnimations().forEach(a => a.cancel()); } catch (e) {}
  g.wrap.style.left = rect.x + 'px';
  g.wrap.style.top = rect.y + 'px';
  g.wrap.style.width = rect.w + 'px';
  g.wrap.style.height = rect.h + 'px';
  g.from = { x: rect.x, y: rect.y, w: rect.w, h: rect.h };
  g.pos = { dx: 0, dy: 0, s: 1 };
}
/* 착! — 살짝 커졌다가(1.24) 쫀득하게 눌리며(0.92) 박힌다 + 히트스톱 */
async function fxStick(g, rect, opt) {
  opt = opt || {};
  if (opt.sfxName) sfx(opt.sfxName);
  if (FX_REDUCED) { if (rect) fxImpact(rect, true); return; }
  if (!g || !rect) return;
  const big = opt.big == null ? 1.24 : opt.big;
  g.mid.animate([
    { transform: 'scale(' + big + ')' },
    { transform: 'scale(.92)', offset: .4 },
    { transform: 'scale(1.035)', offset: .72 },
    { transform: 'scale(1)' }
  ], { duration: opt.dur || 205, easing: 'cubic-bezier(.14,.9,.24,1)' });
  try { g.wrap.animate([{ filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }], { duration: 190, easing: 'ease-out' }); } catch (e) {}
  fxBoardShake(opt.power == null ? 1 : opt.power);
  fxImpact(rect, true);
  fxSparks(rect);
  await fxSleep(opt.hold == null ? 88 : opt.hold);   /* 임팩트 히트스톱 */
}
/* 점수판 슬롯이 튕기며 점수가 갱신된다 */
function fxZonePop(p, card) {
  if (FX_REDUCED) return;
  const z = fxZone(p, card);
  if (!z) return;
  z.animate([
    { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,225,150,0)' },
    { transform: 'scale(1.1)', boxShadow: '0 0 20px rgba(255,225,150,.55)', offset: .3 },
    { transform: 'scale(.985)', offset: .68 },
    { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,225,150,0)' }
  ], { duration: 350, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  const pt = z.querySelector('.czp');
  if (pt) pt.animate([{ transform: 'translateY(-4px) scale(1.35)', color: '#fffbe8' }, { transform: 'none' }],
    { duration: 340, easing: 'cubic-bezier(.2,1.5,.4,1)' });
  const n = z.querySelector('.czn');
  if (n) n.animate([{ transform: 'scale(1.45)', color: '#fffbe8' }, { transform: 'none' }],
    { duration: 310, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}
/* 점수판에 꽂힌 카드가 톡 튀어 오른다 */
function fxLandSmall(el) {
  if (!el || FX_REDUCED) return;
  el.animate([
    { transform: 'scale(1.2)', filter: 'brightness(1.22)' },
    { transform: 'scale(.95)', offset: .5 },
    { transform: 'scale(1)', filter: 'brightness(1)' }
  ], { duration: 215, easing: 'cubic-bezier(.2,1.4,.4,1)' });
}
/* 바닥에 이미 그려진 카드를 잠시 숨긴다(고스트가 대신 날아온다) */
async function fxTakeOff(card, p, from, delay, existing) {
  if (delay) await fxSleep(delay);
  /* 점수판 숫자는 첫 패가 꽂히는 이 순간부터 실제 획득 패를 따라간다 */
  if (FXT) {
    if (!FXT.pending.has(card.id)) FXT.pending.set(card.id, { p: p, card: card, landed: false });
    fxCapLive();
  }
  /* 바닥에서 가져가는 패 — 자리를 지우지 않고 빈 공간으로 비워 둔다(아래로 다른 패가 깔리지 않게) */
  const slot = document.querySelector('#floor .card[data-id="' + card.id + '"]');
  if (slot) {
    slot.style.visibility = 'hidden';
    const pile = slot.closest('.peok-pile');
    if (pile) {
      const rest = Array.from(pile.querySelectorAll('.card')).filter(c => c.style.visibility !== 'hidden');
      if (!rest.length) pile.style.visibility = 'hidden';
    }
  }
  const img = fxCapImg(p, card);
  const to = (img && rectOf(img)) || rectOf(fxZone(p, card)) || from;
  if (!from || !to) { if (existing) existing.wrap.remove(); return; }
  if (img) img.style.opacity = '0';
  if (FX_REDUCED) {
    if (img) img.style.opacity = '';
    if (FXT && FXT.pending.has(card.id)) FXT.pending.get(card.id).landed = true;
    fxZonePop(p, card);
    return;
  }
  const g = existing || fxGhost(card, from, false);
  if (!g) { if (img) img.style.opacity = ''; return; }
  await fxFly(g, { x: from.x, y: from.y - 8, w: from.w, h: from.h }, { dur: 68, rot: 0, arc: 0, ease: 'ease-out' });
  await fxFly(g, to, { dur: 200, rot: (Math.random() < .5 ? -1 : 1) * (4 + Math.random() * 5), arc: 16, ease: 'cubic-bezier(.34,.55,.32,1)' });
  if (g.wrap.isConnected) g.wrap.remove();
  if (FXT && FXT.pending.has(card.id)) FXT.pending.get(card.id).landed = true;
  if (img) img.style.opacity = '';
  if (img) fxLandSmall(img);
  fxZonePop(p, card);
  sfx('tararak');
}

/* ---------------- UI 도우미 ---------------- */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2200);
}
function hideToast() {
  clearTimeout(toastTimer);
  toastTimer = null;
  $('#toast').classList.remove('on');
}
function flash(text) {
  const el = $('#flash');
  el.textContent = text;
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
}
let bubbleTimer = null;
let bubbleHoldUntil = 0;   /* 도사 첫 대사가 게임 시작 직후 다른 대사에 밀리지 않게 잠시 머문다 */
function say(cat, text) {
  if (!S) return;
  if (!text && Date.now() < bubbleHoldUntil) return;
  const line = text || pickLine(cat);
  if (!line) return;
  const el = $('#bubble');
  el.textContent = line;
  el.classList.add('on');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => el.classList.remove('on'), 2700);
}
function pickLine(cat) {
  if (!S) return '';
  /* 도사 모드 — '다 보인다' 계열의 능청스러운 대사만 쓴다 */
  const pack = (S.diff === 'dosa' && LINES.dosa) ? LINES.dosa : (LINES[S.oppId] || LINES.magic);
  const lines = pack[cat] || LINES.magic[cat];
  if (!lines || !lines.length) return '';
  return lines[rnd(lines.length)];
}
function openSheet(html) {
  const ov = $('#overlay');
  /* 창이 떠 있는 동안에는 토스트를 화면 위쪽으로 올려 '한 판 더' 같은 창 안 버튼을 가리지 않게 한다 */
  document.body.classList.add('sheet-open');
  /* 창 뒤 판에서 돌던 연출 글자(flash)가 창 내용 위에 겹쳐 남지 않게 정리 */
  $('#flash').classList.remove('on');
  $('#sheet').innerHTML = html;
  ov.classList.remove('hidden');
  return $('#sheet');
}
function closeSheet() {
  document.body.classList.remove('sheet-open');
  hideToast();   /* 창을 닫을 때 남은 토스트가 아래쪽으로 튀어 내려오지 않게 */
  $('#overlay').classList.add('hidden');
  $('#sheet').innerHTML = '';
}
function modal(opts) {
  const sh = openSheet('<h3>' + opts.title + '</h3>' + (opts.sub ? '<p class="sub">' + opts.sub + '</p>' : '') + (opts.body || '') +
    '<div class="btns">' + opts.actions.map((a, i) => '<button class="btn2 ' + (a.cls || '') + '" data-i="' + i + '">' + a.label + '</button>').join('') + '</div>');
  return new Promise(resolve => {
    $$('.btns .btn2', sh).forEach(btn => {
      btn.addEventListener('click', () => {
        const a = opts.actions[+btn.dataset.i];
        sfx('tap');
        closeSheet();
        resolve(a.value);
      });
    });
    if (opts.onOpen) opts.onOpen(sh);
  });
}

/* ---------------- 홈 화면 ---------------- */
function renderHome() {
  $('#heroFan').innerHTML = [1, 3, 8, 11, 12].map((m, i) => {
    const rot = [-13, -6, 0, 6, 13][i];
    return '<div class="card" style="transform:rotate(' + rot + 'deg)">' + cardFace(sampleCard(m, 'gwang')) + '</div>';
  }).join('');
  $('#homeMoney').textContent = fmt(stats.money);
  $('#statW').textContent = stats.wins;
  $('#statL').textContent = stats.losses;
  $('#statBest').textContent = stats.best;
  $('#statBest2').textContent = stats.best;
  $('#hW').textContent = stats.wins;
  $('#hL').textContent = stats.losses;
  $('#hD').textContent = stats.draws;
  $('#hBest').textContent = stats.best;
  $('#meAvatar').innerHTML = pickleSVG(profile.char, 58);
  $('#editNick').innerHTML = esc(profile.nick) + '<span class="pen">✎</span>';
  $('#charPick').innerHTML = MY_CHARS.map(k =>
    '<button class="char-opt ' + (profile.char === k ? 'on' : '') + '" data-k="' + k + '" aria-label="' + PICKLES[k].label + '">' + pickleSVG(k, 26) + '</button>'
  ).join('');
  const opp = OPPS.find(o => o.id === settings.opp) || OPPS[0];
  $('#oppGrid').innerHTML = OPPS.map(o =>
    '<button class="opp ' + (settings.opp === o.id ? 'on' : '') + '" data-id="' + o.id + '">' +
    '<span class="pick">✓</span><span class="ava">' + pickleSVG(o.key, 36) + '</span>' +
    '<span class="txt"><span class="nm">' + o.name + '</span><span class="tg">' + o.tag + '</span></span></button>'
  ).join('');
  $('#diffPick') && $$('#diffPick .dchip[data-diff]').forEach(b => {
    b.classList.toggle('on', b.dataset.diff === settings.diff);
    b.setAttribute('aria-pressed', b.dataset.diff === settings.diff ? 'true' : 'false');
  });
  const dp = $('#diffPick');
  if (dp) dp.classList.toggle('locked', settings.opp !== 'magic');
  const lvRow = $('#dosaLv');
  if (lvRow) {
    lvRow.classList.toggle('hidden', settings.diff !== 'dosa');
    $$('.dchip[data-lv]', lvRow).forEach(b => {
      b.classList.toggle('on', +b.dataset.lv === settings.dosaLevel);
      b.setAttribute('aria-pressed', +b.dataset.lv === settings.dosaLevel ? 'true' : 'false');
    });
  }
  $('#stakeVal').textContent = fmt(settings.stake) + '원';
  $('#bonusVal').textContent = settings.bonus ? 'ON' : 'OFF';
  $('#soundVal').textContent = settings.sound ? 'ON' : 'OFF';
  const dpEl = $('#diffPick');
  if (dpEl) dpEl.style.opacity = settings.opp === 'magic' ? '1' : '.55';
  /* 연승 표시 · 해금된 숨겨진 도전 입구 */
  const chip = $('#streakChip');
  if (chip) { chip.classList.toggle('hidden', winStreak <= 0); const b = chip.querySelector('b'); if (b) b.textContent = winStreak; }
  const gate = $('#tajjaGate');
  if (gate) gate.classList.toggle('hidden', !tazzaUnlocked);
}

/* ---------------- 게임 상태 ---------------- */
let S = null;              /* MATGO 상태 */
let hintRec = null;        /* 도사 훈수가 골라 준 수 — 다음 수를 두면 지운다 */
const goStampShown = { me: 0, ai: 0 };   /* 캐릭터에 찍혀 있는 고 도장 숫자 — 오를 때만 다시 쾅 찍는다 */
let moveResolver = null;   /* 내 차례 입력 대기 */
let nagariMult = 1;        /* 나가리 누적 배수 — 다음 판에 적용 */
let nextFirst = null;      /* 이전 판 승자 — 다음 판 선공 (나가리 시 이전 선 유지) */

function setHint(t, hot) {
  const el = $('#turnHint');
  if (!el) return;
  el.textContent = t || '';
  el.classList.toggle('you', !!hot);
}
/* 바닥 안 선택 창(고/스톱·바닥패 선택·국진)이 떠 있는 동안을 body 로 표시한다.
   창이 떠 있으면 토스트는 위쪽으로, 하단 손패·폭탄·덱은 잠긴다(선택 창을 덮지 않게). */
function setPopOpen(on) { document.body.classList.toggle('pop-open', !!on); }
/* 바닥패 선택 창의 취소 처리 — 다른 수가 들어오거나 판이 끝나면 창을 닫는다 */
let pickPanelCancel = null;
function cancelPickPanel() {
  const f = pickPanelCancel;
  pickPanelCancel = null;
  if (f) f();
}
function hideGoPop() {
  const pop = $('#goPop');
  if (pop) pop.classList.add('hidden');
  const inner = $('#goPopInner');
  if (inner) inner.innerHTML = '';
  setPopOpen(false);
  pickPanelCancel = null;
}

/* ---------------- 검증 로그 ---------------- */
const VLOG_REC = VLOG.create({ app: '피클 맞고', page: 'mini-apps/pickle-matgo/index.html' });

function vlogStart() {
  if (!S) return;
  const o = OPPS.find(x => x.id === S.oppId) || OPPS[0];
  VLOG_REC.startRound(S, {
    opp: o.name, oppId: S.oppId, diff: S.diff || settings.diff,
    stake: S.stake || settings.stake, nick: profile.nick
  });
  updateLogUi();
}
function vlogDesc(p, mv) { return VLOG_REC.describe(S, p, mv); }
function vlogStep(phase, action, events, pre, extra) {
  if (!S) return;
  VLOG_REC.step(S, phase, action, events, pre, extra);
  updateLogUi();
}
function vlogEnd(reason, result) {
  if (!S) return;
  VLOG_REC.endRound(S, { reason: reason, result: result || S.result || null });
  updateLogUi();
}
function updateLogUi() {
  const el = $('#logMeta');
  if (!el) return;
  const st = VLOG_REC.status();
  el.textContent = st.steps
    ? (st.steps + '스텝 · ' + (st.fails ? '불변식 ' + st.fails + '건 ⚠' : '불변식 OK'))
    : '로그 없음';
  const btn = $('#btnLogJson');
  if (btn) btn.classList.toggle('warn', st.fails > 0);
}
function buildLogFile() {
  const doc = VLOG_REC.build();
  return { doc: doc, text: JSON.stringify(doc, null, 1), name: VLOG_REC.fileName() };
}
function logDownload(ev) {
  if (ev) { ev.preventDefault(); ev.stopPropagation(); }
  if (!VLOG_REC.status().steps) { toast('아직 기록된 판이 없습니다'); return; }
  try {
    const f = buildLogFile();
    const blob = new Blob([f.text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = f.name;
    a.rel = 'noopener';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { try { URL.revokeObjectURL(url); } catch (e) {} a.remove(); }, 8000);
    const kb = Math.max(1, Math.round(f.text.length / 1024));
    toast('검증 로그 ' + kb + 'KB · ' + (f.doc.summary.invariantFails ? '불변식 경고 ' + f.doc.summary.invariantFails + '건' : '불변식 이상 없음'));
  } catch (e) {
    toast('로그 파일을 만들지 못했습니다');
  }
}
function logLinkHtml() {
  const st = VLOG_REC.status();
  const txt = st.steps ? st.steps + '스텝' + (st.fails ? ' · 불변식 ' + st.fails + '건' : ' · 불변식 OK') : '';
  return '<div class="log-inline"><a class="js-log-dl" href="#" download="pickle-matgo-log.json">⬇ 이 판 검증 로그 JSON</a>' +
    (txt ? '<span>' + esc(txt) + '</span>' : '') + '</div>';
}
document.addEventListener('click', ev => {
  const t = ev.target;
  if (!t || !t.closest) return;
  if (t.closest('.js-log-dl')) logDownload(ev);
});

/* ---------------- 입력 대기 ---------------- */
function waitForMove() {
  return new Promise(resolve => {
    if (!S) { resolve(null); return; }
    S.awaiting = true;
    moveResolver = resolve;
    render();
    const a = legalFor('me');
    if (a && a.flipOnly) {
      setHint('폭탄 패 차례 — 덱을 눌러 한 장 뒤집으세요', true);
    } else {
      const has = S.hands.me.some(c => c.month !== 0 && c.kind !== 'bomb' && S.floor.some(f => f.month === c.month));
      const sh = canShake('me');
      const bombs = !!(a && a.bombIds && a.bombIds.length);
      setHint(bombs ? '내 차례 — 낼 패를 고르거나 폭탄 패로 뒤집을 수 있습니다'
        : (sh ? '내 차례 — 낼 패를 고르거나 흔들 수 있습니다' : (has ? '내 차례 — 낼 패를 고르세요' : '내 차례 — 낼 패를 고르세요 (맞지 않으면 바닥에 깔립니다)')), true);
    }
  });
}
function submitMove(mv) {
  if (!S || !S.awaiting || S.over) return;
  /* 어떤 수든 들어오면 열려 있던 바닥패 선택 창은 먼저 정리한다 */
  cancelPickPanel();
  pickPanelCancel = null;
  S.picking = false;
  hintRec = null;   /* 수를 내면 지난 훈수 표시는 지운다 */
  const r = moveResolver;
  S.awaiting = false;
  moveResolver = null;
  setHint('');
  render();
  if (r) r(mv);
}
function cancelMove() {
  if (!S) return;
  S.awaiting = false;
  moveResolver = null;
}

/* ---------------- 도사 훈수 (도사 1승 해금) ----------------
   · 내 차례에 DOSA_AI.recommendForPlayer 가 고른 최선의 패를 손패 위에 보랏빛으로 표시
   · 짧은 이유 태그를 토스트로 — 어떤 각인지 한눈에 ---------------- */
async function askHint() {
  if (!dosaUnlocked) { toast('도사 모드를 1회 이기면 열립니다'); return; }
  if (!S || !S.awaiting || S.over || S.picking || S.turn !== 'me') return;
  if (!DOSA_OK()) { toast('도사 엔진을 불러오지 못했습니다'); return; }
  sfx('tap');
  setHint('도사가 패를 읽는 중…', true);
  await sleep(MT_FAST ? 10 : 120);
  if (!S || !S.awaiting || S.over || S.picking) return;
  const rec = DOSA_AI.recommendForPlayer(S, dosaLevelOf(settings.dosaLevel));
  if (!rec) { toast('지금은 추천할 수 있는 수가 없습니다'); return; }
  hintRec = rec;
  render();
  sfx('stick');
  const why = (rec.reasons || []).slice(0, 3).join(' · ');
  toast('🔮 ' + (rec.label || '추천') + (why ? ' — ' + why : ''));
  setHint('도사 추천 — 보랏빛 패를 보세요', true);
}

/* ---------------- 렌더 ---------------- */
const DAN_ORDER = ['hong', 'cheong', 'cho'];
function capHTML(cards) {
  const d = scoreDetail(cards);
  const doubles = cards.filter(c => c.kind === 'double' || c.gukjinAs === 'double');
  const gukDouble = cards.some(c => c.gukjinAs === 'double');
  const gukYeol = cards.some(c => c.gukjinAs === 'yeol');
  const pis = cards.filter(c => c.kind === 'pi').slice().sort((a, b) => a.month - b.month);
  const ttis = cards.filter(c => c.kind === 'tti').slice().sort((a, b) => {
    const ai = a.tti ? DAN_ORDER.indexOf(a.tti) : 9;
    const bi = b.tti ? DAN_ORDER.indexOf(b.tti) : 9;
    return ai - bi || a.month - b.month;
  });
  const doneDans = d.dans.filter(x => x.done);
  const rainGwang = d.gwang.length === 3 && d.gwang.some(c => c.month === 12);
  const need = (n, target) => (n > 0 && n < target) ? (target - n) + '장 더' : '';
  const zones = [
    {
      cls: 'zg', label: '광', n: d.gwang.length, pts: d.gwangPts,
      note: rainGwang ? '비3광' : d.gwang.length === 5 ? '5광' : d.gwang.length === 4 ? '4광' : need(d.gwang.length, 3),
      list: d.gwang.slice().sort((a, b) => a.month - b.month)
    },
    {
      cls: 'zy', label: '열', n: d.yeol.length, pts: d.yeolPts + d.godoriPts,
      note: (d.godori ? '고도리 +5' : (d.yeol.length >= 7 ? '멍따 ×2' : need(d.yeol.length, 5))) + (gukYeol ? ' · 국진' : ''),
      list: d.yeol.slice().sort((a, b) => a.month - b.month)
    },
    {
      cls: 'zt', label: '띠', n: d.tti.length, pts: d.ttiPts + d.danPts,
      note: doneDans.length ? doneDans.map(x => DAN_NAMES[x.col]).join('·') + ' +' + d.danPts : need(d.tti.length, 5),
      list: ttis
    },
    {
      cls: 'zp', label: '피', n: d.pi, pts: d.piPts,
      note: doubles.length ? ('쌍피 ' + doubles.length + '장' + (gukDouble ? ' · 국진' : '')) : need(d.pi, 10),
      list: doubles.concat(pis)
    }
  ];
  return zones.map(z => {
    const shown = z.list.slice(0, 9);
    const more = z.list.length - shown.length;
    const inner = shown.length
      ? shown.map(c => cardImg(c)).join('') + (more > 0 ? '<span class="more">+' + more + '</span>' : '')
      : '<span class="czempty">—</span>';
    return '<div class="cz ' + z.cls + '">' +
      '<div class="czh"><span class="czl">' + z.label + '</span><b class="czn">' + z.n + '</b>' +
      '<span class="czp' + (z.pts ? '' : ' off') + '">' + z.pts + '점</span></div>' +
      '<div class="cznote' + (z.note ? '' : ' dim') + '">' + (z.note || '&nbsp;') + '</div>' +
      '<div class="czc">' + inner + '</div></div>';
  }).join('');
}
function fitZones(el) {
  if (!el) return;
  $$('.czc', el).forEach(box => {
    /* 연출용 임시 패(fx-probe)는 겹침 계산에서 뺀다 — 화면에 보이는 패만 세운다 */
    const kids = Array.from(box.querySelectorAll('img')).filter(im => !im.classList.contains('fx-probe'));
    if (!kids.length) return;
    const moreEl = box.querySelector('.more');
    const moreW = moreEl ? moreEl.offsetWidth + 2 : 0;
    const w = kids[0].offsetWidth || kids[0].getBoundingClientRect().width;
    const avail = box.clientWidth;
    if (!w || !avail) return;
    const n = kids.length;
    const step = n > 1 ? Math.min(w + 1, Math.max(4, (avail - w - moreW) / (n - 1))) : w;
    const ml = (step - w).toFixed(2) + 'px';
    kids.forEach((k, i) => { k.style.marginLeft = i === 0 ? '0px' : ml; k.style.zIndex = String(i + 1); });
  });
}
function legalFor(p) { return (S && !S.over) ? MATGO.legalActions(S, p) : null; }
function canShake(p) {
  const a = legalFor(p);
  return !!(a && a.shake && a.shake.length);
}
function shakeMonths(p) {
  const a = legalFor(p);
  return (a && a.shake) ? a.shake : [];
}
function bombOptions() {
  const a = legalFor('me');
  return (a && a.bomb) ? a.bomb : [];
}
function isPlayable(c) {
  if (!S) return false;
  if (c.month === 0) return true;   /* 보너스 쌍피 */
  if (S.peoks.some(pk => pk.month === c.month)) return true;
  return S.floor.some(f => f.month === c.month);
}
function layoutOverlap(el) {
  if (!el) return;
  const kids = Array.from(el.children).filter(n => n.nodeType === 1);
  if (!kids.length) return;
  const w = kids[0].getBoundingClientRect().width;
  if (!w) return;
  const avail = el.clientWidth;
  if (!avail) return;
  const n = kids.length;
  const step = n > 1 ? Math.min(w + 3, (avail - w) / (n - 1)) : w;
  const ml = (step - w).toFixed(2) + 'px';
  kids.forEach((c, i) => { c.style.marginLeft = i === 0 ? '0px' : ml; });
}
/* ---------------- 턴 연출 고정 (바닥 배치 · 점수판 숫자) --------------
   MATGO.play()는 한 수(손패 내기 + 더미 뒤집기)를 한꺼번에 반영한다. 그래서 곧바로
   render()하면 쪽·매칭·낙장이 연출 전에 이미 화면에 반영돼 버린다(내려놓은 패가 사라져
   쪽인 걸 미리 알게 되고, 가져간 자리에 다른 패가 깔린다).
   그래서 턴이 시작될 때 바닥 배치와 점수판 숫자를 잡아 두고, 그 턴 동안은 render()가
   바닥을 다시 그리지 않는다. 연출이 착지하는 순간에만 패가 드러나고, 점수판 숫자는
   첫 패가 점수판에 꽂히는 순간 살아난다(쪽이면 뒤집기 전까지 숫자가 그대로다). */
let FXT = null;

function floorCardEl(card) {
  const el = document.createElement('div');
  el.className = 'card';
  el.setAttribute('data-id', card.id);
  el.innerHTML = cardFace(card);
  return el;
}
function floorPeokEl(month, cards) {
  const el = document.createElement('div');
  el.className = 'peok-pile';
  el.setAttribute('data-month', String(month));
  el.innerHTML = (cards || []).map(c => '<div class="card" data-id="' + c.id + '">' + cardFace(c) + '</div>').join('') +
    '<span class="peok-tag">뻑</span>';
  return el;
}
/* 점수판에 그릴 패 — 연출 중에는 턴 시작 시점의 획득 패로 그린다 */
function capViewList(p) {
  if (FXT && FXT.hold && !FXT.statsLive) return FXT.stat[p];
  return S.captured[p];
}
/* 남은 더미 숫자도 같은 방식으로 잡아 둔다 — 뒤집은 패가 더미에서 빠져나와
   앞면으로 드러나는 순간 fxDeckTick()으로 한 장씩 줄어든다(턴이 끝나면 실제 값으로 돌아간다) */
function deckShown() {
  if (FXT && FXT.hold && !FXT.deckLive) return FXT.deckN;
  return S ? S.deck.length : 0;
}
function fxDeckTick() {
  if (!FXT || FXT.deckLive) return;
  FXT.deckN = Math.max(0, FXT.deckN - 1);
  const d = $('#deckCount');
  if (d) d.textContent = FXT.deckN;
  const sd = $('#sDeck');
  if (sd) sd.textContent = FXT.deckN + '장';
}
function fxTurnBegin() {
  if (!S) return null;
  const f = { hold: true, stat: { me: S.captured.me.slice(), ai: S.captured.ai.slice() }, statsLive: false,
    pending: new Map(),     /* cardId → { p, card, landed } : 점수판으로 날아갈 패 */
    deckN: S.deck.length, deckLive: false };   /* 연출이 끝날 때까지 보여 줄 남은 더미 장수 */
  /* 바닥 자리를 고정한다 — 턴 중에 패가 깔려도 기존 슬롯 좌표가 움직이지 않게 */
  const floor = $('#floor');
  if (floor) {
    const r = floor.getBoundingClientRect();
    const ch = parseFloat(getComputedStyle(floor).gridAutoRows) || (r.height || 0);
    f.floorH = Math.max(r.height, ch);
    f.floorAlign = floor.style.alignContent;
    floor.style.height = f.floorH + 'px';
    floor.style.alignContent = 'start';
  }
  return f;
}
function fxTurnEnd() {
  if (!FXT) return;
  const floor = $('#floor');
  const before = new Map();
  if (floor) {
    Array.from(floor.children).forEach(el => {
      const k = el.getAttribute('data-id') || (el.getAttribute('data-month') ? 'p' + el.getAttribute('data-month') : null);
      if (k) before.set(k, el.getBoundingClientRect());
    });
  }
  if (floor && FXT.floorH != null) {
    floor.style.height = '';
    floor.style.marginTop = '';
    floor.style.alignContent = FXT.floorAlign || '';
  }
  FXT = null;
  if (!S) return;
  render();
  /* 비워 둔 슬롯을 정리하며 자리가 바뀐 패는 옮겨가는 것처럼 살짝 이어 준다 */
  if (!floor || FX_REDUCED) return;
  Array.from(floor.children).forEach(el => {
    const k = el.getAttribute('data-id') || (el.getAttribute('data-month') ? 'p' + el.getAttribute('data-month') : null);
    const b = k && before.get(k);
    if (!b) return;
    const a = el.getBoundingClientRect();
    const dx = b.x - a.x, dy = b.y - a.y;
    if (!dx && !dy) return;
    try {
      el.animate([{ transform: 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)' }, { transform: 'none' }],
        { duration: 190, easing: 'cubic-bezier(.2,.9,.3,1)' });
    } catch (e) {}
  });
}
/* 이번 수에서 바닥으로 내려오는 패·뻑 더미의 자리를 미리 만들어 둔다(연출이 착지할 목적지) */
function fxFloorDests(events) {
  const floor = $('#floor');
  if (!floor || !events) return;
  events.forEach(e => {
    if (!e || e.k !== 'move' || !e.card) return;
    if (e.to === 'floor') {
      if (document.querySelector('#floor .card[data-id="' + e.card.id + '"]')) return;
      const el = floorCardEl(e.card);
      el.style.opacity = '0';          /* 고스트가 내려앉는 순간 드러난다 */
      floor.appendChild(el);
    } else if (e.to === 'peok') {
      if (document.querySelector('#floor .peok-pile[data-month="' + e.card.month + '"]')) return;
      const pk = (S.peoks || []).find(x => x.month === e.card.month);
      const el = floorPeokEl(e.card.month, pk ? pk.cards.slice() : [e.card]);
      Array.from(el.querySelectorAll('.card')).forEach(c => { c.style.opacity = '0'; });
      const tag = el.querySelector('.peok-tag');
      if (tag) tag.style.opacity = '0';
      floor.appendChild(el);
    }
  });
  /* 새 자리가 게임판 아래로 넘치면 그만큼만 보드를 위로 당겨 판 안에 둔다 */
  const board = document.querySelector('.board');
  const last = floor.lastElementChild;
  if (board && last) {
    const br = board.getBoundingClientRect();
    for (let k = 0; k < 2; k++) {
      const over = Math.round(last.getBoundingClientRect().bottom - (br.bottom - 2));
      if (over <= 0) break;
      /* 가운데 정렬이라 여백의 절반만큼 움직인다 → 두 배로 당긴다 */
      const cur = parseFloat(floor.style.marginTop) || 0;
      floor.style.marginTop = (cur - over * 2) + 'px';
    }
  }
}
/* 이번 수에서 바닥·점수판으로 갈 패의 자리를 준비한다 */
function fxDests(events) {
  fxFloorDests(events);
  fxCapPending(events);
}
/* 점수판으로 들어갈 패 — 착지 전까지 감춰 둘 목록 */
function fxCapPending(events) {
  if (!FXT || !events) return;
  events.forEach(e => {
    if (!e || e.k !== 'move' || !e.card || e.to !== 'cap') return;
    if (!FXT.pending.has(e.card.id)) FXT.pending.set(e.card.id, { p: e.p, card: e.card, landed: false });
  });
}
/* 아직 착지하지 않은 패의 점수판 쪽 이미지·자리 표시를 감춘다 */
function hidePendingCaps() {
  if (!FXT) return;
  FXT.pending.forEach(it => {
    if (it.landed) return;
    const im = fxCapImg(it.p, it.card);
    if (im && im.style.opacity !== '0') im.style.opacity = '0';
  });
}
/* 새로 그린 점수판에 '날아갈 자리'만 조용히 세워 둔다(fx-probe) — 보이는 패·숫자는 그대로 */
function capProbes() {
  if (!FXT || !FXT.hold || FXT.statsLive) return;
  FXT.pending.forEach(it => {
    if (it.landed || (it.p !== 'me' && it.p !== 'ai')) return;
    const zone = fxZone(it.p, it.card);
    const row = zone && zone.querySelector('.czc');
    if (!row || fxCapImg(it.p, it.card)) return;
    const im = document.createElement('img');
    im.className = 'ci fx-probe';
    im.src = cardSrc(it.card);
    im.alt = '';
    im.draggable = false;
    im.style.opacity = '0';
    row.appendChild(im);
  });
}
/* 첫 패가 점수판에 꽂히는 순간 — 여기서부터 점수판 숫자가 실제 획득 패를 따라간다 */
function fxCapLive() {
  if (!FXT || FXT.statsLive) return;
  FXT.statsLive = true;
  $('#aiCap').innerHTML = capHTML(S.captured.ai);
  $('#myCap').innerHTML = capHTML(S.captured.me);
  updateScores();
  fitZones($('#aiCap'));
  fitZones($('#myCap'));
  hidePendingCaps();
}

/* 바닥 패가 많아 판 높이를 넘으면 바닥 패만 줄여 판 안에 넣는다 */
function fitFloor() {
  const floor = $('#floor'), board = document.querySelector('.board');
  if (!floor || !board) return;
  floor.style.setProperty('--fs', '1');
  const avail = board.clientHeight - 4;
  const need = floor.getBoundingClientRect().height;
  if (!need || !avail || need <= avail) return;
  let s = Math.max(0.5, Math.min(1, avail / need));
  floor.style.setProperty('--fs', String(s));
  const need2 = floor.getBoundingClientRect().height;   /* 간격은 그대로라 한 번 더 맞춘다 */
  if (need2 > avail) {
    s = Math.max(0.45, s * (avail / need2));
    floor.style.setProperty('--fs', String(s));
  }
}
function render() {
  if (!S) return;
  $('#aiHand').innerHTML = S.hands.ai.map(() => '<div class="back"></div>').join('');
  $('#aiCap').innerHTML = capHTML(capViewList('ai'));
  $('#myCap').innerHTML = capHTML(capViewList('me'));
  const floor = $('#floor');
  if (!(FXT && FXT.hold)) {
    let fh = S.floor.map(c => '<div class="card" data-id="' + c.id + '">' + cardFace(c) + '</div>').join('');
    S.peoks.forEach(pk => {
      fh += '<div class="peok-pile" data-month="' + pk.month + '">' +
        pk.cards.map(c => '<div class="card" data-id="' + c.id + '">' + cardFace(c) + '</div>').join('') +
        '<span class="peok-tag">뻑</span></div>';
    });
    floor.innerHTML = fh;
    if (!FXT) fitFloor();
  }
  $('#deckCount').textContent = deckShown();
  const hand = $('#myHand');
  const can = !!S.awaiting && !S.over;
  const act = can ? legalFor('me') : null;
  const flipOnly = !!(act && act.flipOnly);
  const bombsOk = !!(act && act.bombIds && act.bombIds.length);   /* 손패가 남아 있어도 폭탄 패로 뒤집을 수 있다 */
  const shMonths = (can && !flipOnly) ? shakeMonths('me') : [];
  /* 선택 창이 떠 있는 동안 하단 hand는 잠긴 모습으로 — 눌러도 아무 일이 없다 */
  hand.classList.toggle('locked', !!S.picking);
  hand.setAttribute('aria-disabled', S.picking ? 'true' : 'false');
  const hintId = (can && hintRec && (hintRec.type === 'card' || hintRec.type === 'bonus') && hintRec.id) ? hintRec.id : null;
  hand.innerHTML = S.hands.me.map(c => {
    if (c.kind === 'bomb') {
      return '<button class="card hcard bombcard' + ((flipOnly || bombsOk) ? ' playable' : '') + (hintId === c.id ? ' hinted' : '') + '" data-id="' + c.id + '" aria-label="폭탄 패 — 더미 뒤집기">' +
        '<span class="bface"><span class="bico">💣</span><span class="btx">폭탄 패</span><span class="bsub">뒤집기</span></span></button>';
    }
    const match = can && !flipOnly && isPlayable(c);
    const cls = match ? ' playable' : (can ? ' toss' : '');
    const dis = flipOnly ? ' disabled' : '';
    const tag = shMonths.indexOf(c.month) >= 0 ? '<span class="shake-tag" style="position:absolute;top:16px;left:1px;font-size:7px;padding:0 3px;z-index:2">흔들</span>' : '';
    return '<button class="card hcard' + cls + (hintId === c.id ? ' hinted' : '') + '"' + dis + ' data-id="' + c.id + '" aria-label="' + MONTH_NAMES[c.month] + ' ' + KIND_NAMES[c.kind] + '">' + cardFace(c) + tag + '</button>';
  }).join('');
  const deckEl = $('#deck');
  if (deckEl) {
    deckEl.classList.toggle('live', flipOnly);
    deckEl.setAttribute('aria-disabled', flipOnly ? 'false' : 'true');
  }
  if ($('#deckTip')) $('#deckTip').classList.toggle('on', flipOnly);
  updateScores(FXT && !FXT.statsLive ? FXT.stat : null);
  updateButtons();
  requestAnimationFrame(() => {
    layoutOverlap(hand);
    layoutOverlap($('#aiHand'));
    fitZones($('#aiCap'));
    fitZones($('#myCap'));
    if (!FXT) fitFloor();     /* 화면이 막 드러난 직후에는 판 높이가 확정되어야 한다 */
  });
  capProbes();
}
/* ---------------- 고 도장 (캐릭터 위 붉은 인주) ---------------- */
function paintGoStamp(p, n) {
  const el = $(p === 'me' ? '#goTag' : '#aiGoTag');
  if (!el) return;
  if (!(n > 0)) {
    el.classList.add('hidden');
    el.classList.remove('slam');
    el.textContent = '';
    goStampShown[p] = 0;
    return;
  }
  el.textContent = n + '고';
  el.classList.remove('hidden');
  if (n !== goStampShown[p]) {
    /* 새 고 — 도장을 다시 내려찍는다(같은 클래스를 겹쳐도 처음부터 돌도록 reflow) */
    el.classList.remove('slam');
    void el.offsetWidth;
    el.classList.add('slam');
    buzz(MT_FAST ? 8 : (p === 'me' ? 26 : 14));   /* 손안에서도 도장이 찍히는 느낌 */
    const wrap = el.parentElement;
    if (wrap) {
      wrap.classList.remove('stamped');
      void wrap.offsetWidth;
      wrap.classList.add('stamped');
      clearTimeout(wrap._joltT);
      wrap._joltT = setTimeout(() => wrap.classList.remove('stamped'), 460);
    }
  }
  goStampShown[p] = n;
}
function resetGoStamps() {
  goStampShown.me = 0;
  goStampShown.ai = 0;
  ['#goTag', '#aiGoTag'].forEach(sel => {
    const el = $(sel);
    if (!el) return;
    el.classList.add('hidden');
    el.classList.remove('slam');
    el.textContent = '';
    if (el.parentElement) el.parentElement.classList.remove('stamped');
  });
}
function updateScores(ov) {
  if (!S) return;
  const md = scoreDetail(ov ? ov.me : S.captured.me);
  const ad = scoreDetail(ov ? ov.ai : S.captured.ai);
  $('#myScore').textContent = md.total + '점';
  $('#aiScore').textContent = ad.total + '점';
  $('#myScore').classList.toggle('hot', md.total >= 7);
  $('#aiScore').classList.toggle('hot', ad.total >= 7);
  paintGoStamp('me', S.go.me);
  paintGoStamp('ai', S.go.ai);
  const sEl = $('#shakeTag');
  if (S.shakeN.me > 0) { sEl.classList.remove('hidden'); } else { sEl.classList.add('hidden'); }
  if ($('#sidePts')) {
    $('#sidePts').textContent = md.total + '점';
    const dansDone = md.dans.filter(x => x.done).map(x => DAN_NAMES[x.col]);
    $('#sGwang').textContent = md.gwang.length + '장 · ' + md.gwangPts + '점';
    $('#sYeol').textContent = md.yeol.length + '장 · ' + (md.yeolPts + md.godoriPts) + '점' + (md.godori ? ' · 고도리' : '');
    $('#sTti').textContent = md.tti.length + '장 · ' + (md.ttiPts + md.danPts) + '점' + (dansDone.length ? ' · ' + dansDone.join('·') : '');
    $('#sPi').textContent = md.pi + '장 · ' + md.piPts + '점';
    $('#sGo').textContent = S.go.me > 0 ? S.go.me + '고' : '-';
    const ml = multListOf('me');
    $('#sMult').textContent = '×' + ml.reduce((m, x) => m * x[1], 1);
    $('#sDeck').textContent = deckShown() + '장';
    $('#sMyHand').textContent = S.hands.me.length + '장';
    $('#sStake').textContent = fmt(S.stake || settings.stake) + '원';
    if ($('#gMoney')) $('#gMoney').textContent = fmt(stats.money);
    if ($('#sWL')) {
      $('#sWL').textContent = stats.wins + ' / ' + stats.losses + ' / ' + stats.draws;
      $('#sBest').textContent = stats.best + '점';
      $('#sMoney').textContent = fmt(stats.money) + '원';
    }
    let hint = md.total >= 7 ? '7점 돌파! 고/스톱을 고를 수 있습니다' : '5광 15점 · 고도리 5점 · 7점부터 고/스톱';
    $('#sHint').textContent = ml.length ? ml.map(x => x[0] + '×' + x[1]).join(' · ') : hint;
  }
}
function updateButtons() {
  if (!S) return;
  const can = !!S.awaiting && !S.over && !S.picking;
  const sh = can && canShake('me');
  $('#btnShake').disabled = !sh;
  $('#btnShake').classList.toggle('on', sh);
  const bo = can ? bombOptions() : [];
  $('#btnBomb').disabled = !bo.length;
  $('#btnBomb').classList.toggle('on', bo.length > 0);
  renderHintButton(can);
}
/* 도사 훈수 버튼 — 도사 1승 전에는 잠금, 해금 뒤에는 내 차례에만 열린다 */
function renderHintButton(can) {
  const hb = $('#btnHint');
  if (!hb) return;
  const rec = hintRec;
  const act = rec && rec.act ? rec.act : rec;
  const hot = !!(dosaUnlocked && can);
  hb.disabled = !hot;
  hb.textContent = dosaUnlocked ? '🔮 훈수' : '🔒 훈수';
  hb.classList.toggle('on', hot);
  hb.title = !dosaUnlocked ? '도사 모드를 1회 이기면 열립니다'
    : hot ? '도사에게 최선의 패를 물어봅니다' : '내 차례에만 쓸 수 있습니다';
  const on = t => !!(act && act.type === t && can);
  if ($('#btnBomb')) $('#btnBomb').classList.toggle('hinted-act', on('bomb'));
  if ($('#btnShake')) $('#btnShake').classList.toggle('hinted-act', on('shake'));
  const deckEl = $('#deck');
  if (deckEl) deckEl.classList.toggle('hinted-act', on('flip') || on('pass'));
}

/* ---------------- 게임 진행 ---------------- */
function renderGameStatic() {
  const opp = OPPS.find(o => o.id === S.oppId) || OPPS[0];
  $('#aiAvatar').innerHTML = pickleSVG(opp.key, 38);
  $('#myAvatarG').innerHTML = pickleSVG(profile.char, 38);
  $('#aiName').textContent = opp.name;
  $('#myNameG').textContent = profile.nick;
  $('#aiTag').textContent = PICKLES[opp.key].label + ' · ' + (DIFF_LABEL[S.diff] || '고수') + (S.diff === 'dosa' ? ' ' + DOSA_LV_LABEL[dosaLevelOf(S.dosaLevel)] : '');
  $('#gTitle').innerHTML = opp.name + '<em>' + (DIFF_LABEL[S.diff] || '고수') + (S.diff === 'dosa' ? ' · ' + DOSA_LV_LABEL[dosaLevelOf(S.dosaLevel)] : '') + '</em>';
  if (S.preset) {
    /* 타짜 형님 프리셋 — 단계 이름과 판을 보여 준다 */
    const name = S.boss ? '타짜 형님' : '전설의 타짜';
    $('#aiName').textContent = name;
    $('#aiTag').textContent = esc(S.presetTier || '타짜 프리셋');
    $('#gTitle').innerHTML = esc(name) + '<em>' + esc(S.presetTitle || '') + '</em>';
  }
  $('#gMoney').textContent = fmt(stats.money);
  $('#btnSound').textContent = settings.sound ? '🔊' : '🔇';
}

function goHome() {
  if (S && !S.result) vlogEnd('quit', null);
  if (S) S.over = true;
  tazzaSession = null;      /* 로비로 나가면 타짜 모드 세션 종료 */
  cancelMove();
  hideGoPop();
  fxClear();
  closeSheet();
  $('#game').classList.add('hidden');
  $('#home').classList.remove('hidden');
  renderHome();
}

async function startGame(opt) {
  sfx('tap');
  hideGoPop();
  closeSheet();
  /* 타짜 형님 프리셋 — 5연승 난입이면 레퍼토리에서, 아니면 고른 단계
     · 대국하기(무작위)·단계 선택은 타짜 세션으로 기억한다 — '한 판 더'도 타짜 판으로 이어진다 */
  let preset = (opt && opt.preset) ? opt.preset : null;
  let boss = false;
  if (preset) {
    tazzaSession = { kind: 'stage', id: preset.id };
  } else if (opt && opt.tazzaRandom && TAZZA_OK) {
    preset = TAZZA.randomPreset();
    tazzaSession = preset ? { kind: 'random' } : null;
  } else if (!preset && TAZZA_OK && tazzaSession) {
    if (tazzaSession.kind === 'stage') {
      preset = TAZZA.every().filter(p => p.id === tazzaSession.id)[0] || null;
    } else {
      preset = TAZZA.randomPreset();
    }
    if (!preset) tazzaSession = null;
  }
  if (!preset && TAZZA_OK && winStreak >= STREAK_NEED) {
    preset = bossPresetFor(expectedFirst(), bossCycle);
    boss = !!preset;
    if (boss) { bossCycle++; writeNum(LS_BOSS_CYCLE, bossCycle); }
  }
  if (preset) boss = boss || !!(preset.kind === 'boss' || preset.goGrow);
  if (stats.money < settings.stake) {
    stats.money = 10000;
    saveLS(LS_KEY.stats, stats);
    toast('보유금을 10,000원으로 리필했습니다');
  }
  const opp = OPPS.find(o => o.id === settings.opp) || OPPS[0];
  const firstOpt = (nextFirst === 'me' || nextFirst === 'ai') ? nextFirst : undefined;
  if (preset) {
    S = MATGO.createGame({ preset: preset });
    S.diff = 'hard';
    S.oppId = 'tajja';
    S.boss = boss;
  } else {
    S = MATGO.createGame({ bonus: settings.bonus, first: firstOpt });
    /* 홈에서 고른 난이도가 그대로 AI에 적용되게 한다(상대 카드를 고르면 settings.diff가 그 상대 기본값이 된다) */
    S.diff = normDiff(settings.diff || opp.diff);
    S.dosaLevel = dosaLevelOf(settings.dosaLevel);
    S.oppId = opp.id;
  }
  S.stake = settings.stake;
  S.awaiting = false;
  resetGoStamps();          /* 새 판 — 지난 판의 고 도장은 남기지 않는다 */
  hintRec = null;
  vlogStart();
  fxClear();
  FXT = null;   /* 이전 판의 턴 연출 고정 상태가 새 판으로 넘어가지 않게 */
  $('#home').classList.add('hidden');
  $('#game').classList.remove('hidden');
  renderGameStatic();
  render();
  setHint('대국 시작!');
  await sleep(380);
  if (!S) return;
  if (preset && boss) await showBossIntro(preset);
  if (!S) return;
  if (S.over && S.overReason === 'chongtong') { await finishChongtong(); return; }
  if (S.pending && S.pending.kind === 'chongtong') {
    /* 시작 손패 총통 — 총통과 들고치기 중 고른다 */
    const cont = await resolveChongtongChoice();
    if (!S) return;
    if (!cont) { await sleep(500); await showResult(); return; }
  }
  if (S.diff === 'dosa') {
    say('start', '다 보인다, 다 보인다...');
    bubbleHoldUntil = Date.now() + (MT_FAST ? 1800 : 2200);
  } else {
    bubbleHoldUntil = 0;
    say('start');
    setTimeout(() => {
      if (!S || S.over) return;
      say(S.first === 'me' ? 'firstMe' : 'firstAi');
    }, MT_FAST ? 40 : 1500);
  }
  gameLoop();
}

async function gameLoop() {
  let guard = 0;
  while (S && !S.over && guard++ < 700) {
    const p = S.turn;
    if (!MATGO.realCount(S, p)) {
      const hasBomb = S.hands[p].some(c => c.kind === 'bomb');
      if (!(hasBomb && S.deck.length)) {
        const o = other(p);
        const oBomb = S.hands[o].some(c => c.kind === 'bomb');
        if (!MATGO.realCount(S, o) && !(oBomb && S.deck.length)) { endExhaust(); break; }
        S.turn = o;
        render();
        continue;
      }
    }
    const ok = await playTurn(p);
    if (!ok || !S || S.over) break;
  }
  render();
  if (S && S.result) await showResult();
}

async function playTurn(p) {
  if (!S || S.over) return false;
  render();
  let mv = null;
  if (p === 'me') {
    const a0 = legalFor('me');
    if (a0 && a0.flipOnly && !S.deck.length) {
      /* 더미가 비었으면 폭탄 패를 넘기고 차례를 넘긴다 */
      setHint('더미가 비어 폭탄 패를 넘겼습니다');
      await sleep(420);
      mv = { kind: 'flip', id: a0.bombIds[0] };
    } else {
      setHint('내 차례 — 낼 패를 고르세요', true);
      mv = await waitForMove();
      if (!S || S.over) return false;
      if (!mv || mv.kind === 'quit') return false;
    }
  } else {
    setHint('상대가 고민 중…');
    await sleep(460);
    if (!S || S.over) return false;
    mv = aiActionFor('ai');
    if (!mv) return false;
  }
  let action = null;
  if (mv.kind === 'card') action = { type: 'card', id: mv.id, pick: mv.pick };
  else if (mv.kind === 'bonus') action = { type: 'bonus', id: mv.id };
  else if (mv.kind === 'flip') action = { type: 'flip', id: mv.id };
  else if (mv.kind === 'shake') action = { type: 'shake', month: mv.month };
  else if (mv.kind === 'bomb') action = { type: 'bomb', month: mv.month };
  else if (mv.type) action = mv;
  if (!action) return false;

  const snap = snapRects();
  const pre = VLOG.zoneMap(S);
  const actInfo = vlogDesc(p, mv);
  /* 턴 연출 동안 바닥 배치·점수판 숫자를 잡아 둔다 */
  FXT = fxTurnBegin();
  try {
    const res = await applyTurn(p, action, snap, pre, actInfo);
    /* 화면과 상태가 어긋난 수(이미 없어진 패 등) — 판을 멈추지 않고 같은 차례를 다시 묻는다 */
    if (res === 'reject') {
      if (p === 'me' && S && !S.over) {
        setHint('방금 고른 패를 낼 수 없어 다시 고릅니다', true);
        return true;
      }
      return false;
    }
    return res;
  } finally {
    fxTurnEnd();
  }
}
/* ---------------- 도사(투시) AI 연결 ----------------
   · engine.js 는 공정 초보/고수만 둔다(덱·상대 손패를 읽지 않는다)
   · 도사는 별도 엔진 dosa-ai.js 가 고른다 — 실제 규칙 실행은 MATGO 가 그대로 맡는다
   · 엔진을 불러오지 못하면 고수(hard)로 안전하게 넘긴다 */
function dosaOn(p) {
  return p === 'ai' && S && S.diff === 'dosa' && !S.preset && DOSA_OK();
}
function dosaLv() { return dosaLevelOf(S && S.dosaLevel); }
function aiActionFor(p) {
  if (dosaOn(p)) {
    const mv = DOSA_AI.chooseAction(S, p, dosaLv());
    if (mv) return mv;
  }
  return MATGO.aiAction(S, p, S && S.diff === 'dosa' ? 'hard' : ((S && S.diff) || 'hard'));
}
function aiPickFor(p, cands) {
  if (dosaOn(p)) {
    const c = DOSA_AI.choosePick(S, p, cands, dosaLv());
    if (c) return c;
  }
  return MATGO.aiPendingPick(S, p, cands);
}
function aiGoStopFor(p) {
  if (dosaOn(p)) return DOSA_AI.chooseGoStop(S, p, dosaLv());
  return MATGO.aiGoStop(S, p, S && S.diff === 'dosa' ? 'hard' : ((S && S.diff) || 'hard'));
}
function aiGukjinFor(p) {
  if (dosaOn(p)) return DOSA_AI.chooseGukjin(S, p, dosaLv());
  return MATGO.aiGukjinMode(S, p);
}
function aiChongtongFor(p) {
  if (dosaOn(p)) return DOSA_AI.chooseChongtong(S, p, dosaLv());
  return MATGO.aiChongtong(S, p, S && S.diff === 'dosa' ? 'hard' : ((S && S.diff) || 'hard'));
}
/* 한 수 적용 + 연출 — 바닥을 고정한 상태에서 단계별로 드러낸다 */
async function applyTurn(p, action, snap, pre, actInfo) {
  /* autoPick 은 AI 차례에만 — 내 차례에 뒤집은 패가 바닥 두 장과 맞으면 반드시 내가 고른다
     화면과 엔진의 AI 선택 경로는 하나 — MATGO.aiPendingPick(타짜 각본의 지정 패 우선) */
  const st = MATGO.play(S, p, action, p === 'ai' ? { autoPick: (cands) => aiPickFor(p, cands) } : null);
  const accepted = !!(st.events.length || st.pending);
  vlogStep('play', actInfo, st.events, pre, { accepted: accepted, endTurn: !!st.endTurn, awaitingPick: !!st.pending });
  if (!accepted) return 'reject';
  fxDests(st.events);
  render();
  await animateEvents(st.events, snap);
  settleIfEngineOver();
  let ended = st.endTurn;

  /* 선택 대기(국진 열끗/쌍피 · 뒤집은 패 바닥 두 장 · 총통/들고치기)를 끝날 때까지 이어서 처리 */
  let pend = st.pending || null;
  let guard = 0;
  while (pend && guard++ < 5) {
    if (pend.kind === 'chongtong') {
      const cont = await resolveChongtongChoice();
      if (!S || S.over) return false;
      if (!cont) return false;
      pend = null;      /* 들고치기 — 같은 차례를 이어서 둔다 */
      continue;
    }
    if (pend.kind === 'gukjin') {
      const yd = MATGO.gukjinPreview(S, p, 'yeol');
      const dd = MATGO.gukjinPreview(S, p, 'double');
      let mode;
      if (p === 'me') {
        setHint('국진 — 열끗과 쌍피 중 고르세요', true);
        mode = await gukjinPanel(pend.cards[0], yd, dd);
        if (!mode) mode = 'yeol';
      } else {
        setHint('상대가 국진을 정하는 중…');
        await sleep(420);
        mode = aiGukjinFor(p);
      }
      if (!S || S.over) return false;
      const preG = VLOG.zoneMap(S);
      const stg = MATGO.resolveGukjin(S, mode);
      vlogStep('gukjin', {
        type: 'gukjin', label: '국진 선택', player: p === 'me' ? 'player' : 'ai',
        id: 'm09-01', name: '9월 국화 열끗(국진)', mode: mode,
        total: stg.gukjin ? stg.gukjin.total : null, pi: stg.gukjin ? stg.gukjin.pi : null
      }, stg.events, preG, { awaitingChoice: false });
      fxDests(stg.events);
      render();
      await animateEvents(stg.events, null);
      settleIfEngineOver();
      pend = stg.pending || null;
      continue;
    }
    const cands = pend.cards;
    const flipCard = pend.flipCard;
    setHint('가져올 패를 고르세요', true);
    const chosen = (p === 'me') ? await pickFloorPanel(cands, '뒤집힌 패가 바닥 두 장과 맞았습니다', flipCard) : aiPickFor(p, cands);
    if (!S || S.over) return false;
    const snap2 = snapRects();
    const pre2 = VLOG.zoneMap(S);
    const st2 = MATGO.resolvePick(S, chosen ? chosen.id : undefined);
    vlogStep('pick', {
      type: 'pick', label: '바닥패 선택', player: p === 'me' ? 'player' : 'ai',
      id: chosen ? chosen.id : null, name: chosen ? MATGO.cardName(chosen) : null,
      chosen: chosen ? chosen.id : null, cands: cands.map(c => c.id)
    }, st2.events, pre2, { endTurn: !!st2.endTurn });
    fxDests(st2.events);
    render();
    await animateEvents(st2.events, snap2);
    settleIfEngineOver();
    ended = st2.endTurn || ended;
    pend = st2.pending || null;
  }
  if (!S || S.over) return false;
  if (ended) {
    await goStopCheck(p);
    if (S && !S.over) { S.turn = other(p); render(); }
  }
  return !S.over;
}

/* ---------------- 카드 이동 연출 ---------------- */
function snapRects() {
  const map = {}, zone = {};
  const put = (id, r, z) => { if (r) { map[id] = r; zone[id] = z; } };
  if (!S) return { map: map, zone: zone, deck: null };
  S.hands.me.forEach(c => put(c.id, rectOf(document.querySelector('#myHand .hcard[data-id="' + c.id + '"]')), 'hand'));
  const myHand = rectOf($('#myHand'));
  S.hands.me.forEach(c => { if (!map[c.id]) put(c.id, myHand, 'hand'); });
  S.floor.forEach(c => put(c.id, rectOf(document.querySelector('#floor .card[data-id="' + c.id + '"]')), 'floor'));
  S.peoks.forEach(pk => pk.cards.forEach(c => put(c.id, fxPeokRect(pk.month), 'peok')));
  const aiR = fxAiHandRect();
  S.hands.ai.forEach(c => put(c.id, aiR, 'ai'));
  const deck = rectOf($('#deck'));
  S.deck.forEach(c => put(c.id, deck, 'deck'));
  return { map: map, zone: zone, deck: deck };
}
function targetRect(e) {
  if (e.to === 'cap') {
    const img = fxCapImg(e.p, e.card);
    if (img) { const r = rectOf(img); if (r) return r; }
    const host = document.getElementById(e.p === 'me' ? 'myCap' : 'aiCap');
    return rectOf(host) || fxBoardRect();
  }
  if (e.to === 'floor') {
    const el = document.querySelector('#floor > .card[data-id="' + e.card.id + '"]');
    return rectOf(el) || fxBoardRect();
  }
  if (e.to === 'peok') return fxPeokRect(e.card.month) || fxBoardRect();
  if (e.to === 'hand') {
    const el = document.querySelector('#myHand .hcard[data-id="' + e.card.id + '"]');
    return rectOf(el) || rectOf($('#myHand'));
  }
  return fxBoardRect();
}
function sfxForMove(e) {
  if (e.to === 'floor') sfx('slap');
  else if (e.to === 'cap') sfx('tick');
  else if (e.to === 'hand') sfx('flip2');
  else if (e.to === 'peok') sfx('peok');
}
function fxGhostRaw(html, from) {
  if (!from) return null;
  const layer = fxLayerEl();
  if (!layer) return null;
  const wrap = document.createElement('div');
  wrap.className = 'fx-fly';
  wrap.style.width = from.w + 'px';
  wrap.style.height = from.h + 'px';
  wrap.style.left = from.x + 'px';
  wrap.style.top = from.y + 'px';
  const mid = document.createElement('div');
  mid.className = 'fx-mid';
  mid.innerHTML = html;
  wrap.appendChild(mid);
  layer.appendChild(wrap);
  return { wrap: wrap, mid: mid, from: from };
}
function fxGlowAt(r) {
  if (!r || FX_REDUCED) return;
  const layer = fxLayerEl();
  if (!layer) return;
  const d = document.createElement('div');
  d.className = 'fx-glow';
  d.style.left = (r.x - 5) + 'px';
  d.style.top = (r.y - 5) + 'px';
  d.style.width = (r.w + 10) + 'px';
  d.style.height = (r.h + 10) + 'px';
  layer.appendChild(d);
  const a = d.animate([{ opacity: 0 }, { opacity: .95, offset: .28 }, { opacity: .28 }], { duration: 720, easing: 'ease-out', fill: 'forwards' });
  if (a && a.finished) a.finished.then(() => d.remove(), () => d.remove());
  else setTimeout(() => d.remove(), 800);
}
function fxBadge(text, rect, neg, sub) {
  if (!rect) return;
  const layer = fxLayerEl();
  if (!layer) return;
  const d = document.createElement('div');
  d.className = 'fx-badge' + (neg ? ' neg' : '');
  d.innerHTML = text + (sub ? '<small>' + sub + '</small>' : '');
  d.style.left = (rect.x + rect.w / 2) + 'px';
  d.style.top = (rect.y + rect.h * 0.32) + 'px';
  layer.appendChild(d);
  const a = d.animate([
    { opacity: 0, transform: 'translate(-50%,-50%) scale(.55)' },
    { opacity: 1, transform: 'translate(-50%,-105%) scale(1.1)', offset: .28 },
    { opacity: 1, transform: 'translate(-50%,-135%) scale(1)', offset: .72 },
    { opacity: 0, transform: 'translate(-50%,-200%) scale(.95)' }
  ], { duration: 1250, easing: 'cubic-bezier(.2,.9,.3,1)' });
  if (a && a.finished) a.finished.then(() => d.remove(), () => d.remove());
  else setTimeout(() => d.remove(), 1300);
}
/* 손패 → 바닥 · 먹은 패 · 뻑 더미 — 떠올라 내리꽂히고 '착' */
function hideBoardCard(card) {
  /* 목적지 패를 감춘다 — 바닥은 바닥 카드, 뻑은 뻑 더미 안의 패 */
  const el = document.querySelector('#floor .card[data-id="' + card.id + '"]');
  if (el) { el.style.opacity = '0'; return el; }
  return null;
}
/* 뻑 더미 안의 패 — 더미에 착지할 때 드러난다 */
function hidePeokCard(card) {
  const pile = document.querySelector('#floor .peok-pile[data-month="' + card.month + '"]');
  const el = pile && pile.querySelector('.card[data-id="' + card.id + '"]');
  if (el) { el.style.opacity = '0'; return el; }
  return null;
}
/* 뻑으로 바닥에서 빠져나가는 패의 빈 자리를 그대로 비워 둔다 */
function freeFloorSlot(card) {
  const floor = $('#floor');
  if (!floor) return;
  Array.from(floor.children).forEach(el => {
    if (el.getAttribute('data-id') === card.id) el.style.visibility = 'hidden';
  });
}
/* 아직 연출되지 않은 이동의 도착 자리에 미리 그려진 패를 감춘다.
   엔진이 한 수(손패 내기 + 덱 뒤집기)를 한꺼번에 적용한 뒤 render()가 최종 상태를 그리므로,
   이렇게 감춰 두지 않으면 1단계 착지가 끝나기도 전에 2단계(덱에서 뒤집을) 카드가
   바닥·뻑 더미에 동작 없이 먼저 나타나 보인다. 감춘 패는 각 연출이 착지하는 순간
   (animHandPath·animFlipPath·animToHand) 또는 연출이 끝날 때(finally) 드러난다. */
function fxHideLateDests(list) {
  const els = [];
  if (!list || !list.length || FX_REDUCED) return els;
  list.forEach(e => {
    if (e.k !== 'move' || !e.card) return;
    if (e.to !== 'floor' && e.to !== 'peok' && e.to !== 'hand') return;
    const sel = (e.to === 'hand' ? '#myHand .hcard' : e.to === 'peok' ? '#floor .peok-pile .card' : '#floor > .card') + '[data-id="' + e.card.id + '"]';
    const el = document.querySelector(sel);
    if (el) { el.style.opacity = '0'; els.push(el); }
    if (e.to === 'peok') {          /* 뻑 더미 라벨도 패가 다 모인 뒤에 드러난다 */
      const pile = document.querySelector('#floor .peok-pile[data-month="' + e.card.month + '"]');
      const tag = pile && pile.querySelector('.peok-tag');
      if (tag && tag.style.opacity !== '0') { tag.style.opacity = '0'; els.push(tag); }
    }
  });
  return els;
}
/* 한 수 안에서 같은 수로 이어지는 'cap' 이동 = 맞아서 함께 먹히는 바닥패 */
function findPartners(list, i, snap, skip) {
  const e = list[i];
  const out = [];
  if (!e || !e.card || e.to !== 'cap') return out;
  for (let j = i + 1; j < list.length; j++) {
    const n = list[j];
    if (n.k !== 'move') break;
    if (n.fromDeck || n.to !== 'cap' || !n.card) continue;
    if (n.card.month !== e.card.month) continue;
    if (skip && skip.has(j)) continue;
    const z = (snap && snap.zone) ? snap.zone[n.card.id] : null;
    if (z === 'floor' || z === 'peok') out.push(j);
  }
  return out;
}
async function animHandPath(e, list, i, snap, skip) {
  const card = e.card, p = e.p;
  /* 이번 연출에서 이미 바닥에 내려앉은 패는 그 자리에서 다시 날아간다(쪽) */
  const onFloor = document.querySelector('#floor .card[data-id="' + card.id + '"]');
  const floorLive = onFloor && onFloor.style.visibility !== 'hidden' && onFloor.style.opacity !== '0';
  const from = (floorLive && rectOf(onFloor)) || (snap && snap.map && snap.map[card.id]) || (p === 'ai' ? fxAiHandRect() : fxHandRect(card)) || fxBoardRect();
  const partners = findPartners(list, i, snap, skip);
  const partnerRect = partners.length ? ((snap.map && snap.map[list[partners[0]].card.id]) || null) : null;
  let target = partnerRect;
  if (!target) target = (e.to === 'peok' ? fxPeokRectFor(card) : targetRect(e));
  if (!target) { sfxForMove(e); return; }
  /* 바닥에 이미 그려진 목적지 카드는 숨기고 고스트가 대신 착지한다.
     뻑으로 빠지는 바닥 패는 자리를 비워 두고, 더미 안의 패를 착지 순간 드러낸다. */
  let hidden = null;
  if (e.to === 'peok') { freeFloorSlot(card); hidden = hidePeokCard(card); }
  else if (e.to === 'floor') hidden = hideBoardCard(card);
  if (FX_REDUCED) {
    if (hidden) hidden.style.opacity = '';
    sfxForMove(e);
    if (e.to === 'cap') fxZonePop(p, card);
    partners.forEach(j => { if (skip) skip.add(j); });
    return;
  }
  const W = target.w, H = target.h;
  const side = p === 'ai';
  /* 맞는 바닥패를 먼저 그 자리에 세워 둠 — 날아온 패가 그 위에 착 달라붙는다 */
  const pg = partnerRect ? fxGhost(list[partners[0]].card, partnerRect, false) : null;
  const g = fxGhostSized(card, from, W, H, side);   /* 상대 패는 뒷면으로 떠오른다 */
  if (!g) { if (pg) pg.wrap.remove(); if (hidden) hidden.style.opacity = ''; sfxForMove(e); return; }
  if (side) sfx('flipcard');
  /* 1) 떠올라 다가간다 (상대 패는 이 사이 앞면으로 뒤집힌다) */
  await fxFly(g, { x: target.x, y: target.y - Math.max(16, H * 0.2), w: W, h: H },
    { dur: side ? 205 : 145, rot: side ? 0 : (p === 'me' ? -5 : 5), arc: 0, ease: 'cubic-bezier(.26,.62,.36,1)' });
  /* 2) 내리꽂기 */
  await fxFly(g, { x: target.x, y: target.y, w: W, h: H }, { dur: 92, rot: 0, arc: 0, ease: 'cubic-bezier(.5,.06,.78,.5)' });
  /* 3) 착! — 커졌다 쫀득하게 박히는 히트스톰 */
  await fxStick(g, target, {
    sfxName: e.to === 'peok' ? 'peok' : (e.to === 'floor' ? 'slap' : 'stick'),
    power: e.to === 'peok' ? 1.4 : 1, hold: 88
  });
  if (hidden) hidden.style.opacity = '';
  if (e.to !== 'cap') {          /* 바닥·뻑 더미에 남는 패 */
    if (g.wrap.isConnected) g.wrap.remove();
    if (pg && pg.wrap.isConnected) pg.wrap.remove();
    await fxSleep(30);
    return;
  }
  /* 4) 맞은 패부터 한 장씩 짧은 시차로 점수판에 터라락
     내가 낸 패는 바닥에 내려앉은 그 자리에서 올라간다 — 손 쪽으로 되돌아갔다가 날면
     카드가 한 장 더 오가는 것처럼 보인다 */
  const jobs = [];
  partners.forEach((j, k) => {
    const pc = list[j].card;
    if (skip) skip.add(j);
    jobs.push(fxTakeOff(pc, p, (snap.map && snap.map[pc.id]) || partnerRect, 18 + k * 55, k === 0 ? pg : null));
  });
  jobs.push(fxTakeOff(card, p, target, 18 + partners.length * 55, g));
  await Promise.all(jobs);
  if (pg && pg.wrap.isConnected) pg.wrap.remove();
}
/* 뒤집은 패 — 덱에서 앞면으로 뒤집혀 중앙에 잠깐 떠 있다가 내리꽂힌다 */
function fxRevealRect(ref) {
  const board = rectOf(document.querySelector('.board')) || ref;
  const floorR = rectOf(document.querySelector('.floor'));
  const w = Math.max(ref.w * 1.2, (floorR ? floorR.w : board.w) * 0.26);
  const h = w * 1.632;
  const cx = floorR ? (floorR.x + floorR.w / 2) : (board.x + board.w / 2);
  const topLimit = board.y + 2;
  const y = floorR ? Math.max(topLimit, floorR.y - h - 6) : Math.max(topLimit, board.y + board.h * 0.16);
  return { x: cx - w / 2, y: y, w: w, h: h };
}
async function animFlipPath(e, list, i, snap, skip) {
  const card = e.card, p = e.p;
  const deckRect = rectOf($('#deck')) || (snap && snap.deck) || fxBoardRect();
  if (!deckRect) { sfxForMove(e); return; }
  const partners = findPartners(list, i, snap, skip);
  const partnerRect = partners.length ? ((snap.map && snap.map[list[partners[0]].card.id]) || null) : null;
  let target = partnerRect;
  if (!target) target = (e.to === 'peok' ? fxPeokRectFor(card) : targetRect(e));
  let hidden = null;
  if (e.to === 'peok') { freeFloorSlot(card); hidden = hidePeokCard(card); }
  else if (e.to === 'floor') hidden = hideBoardCard(card);
  if (FX_REDUCED) {
    if (hidden) hidden.style.opacity = '';
    if (e.to === 'cap') fxZonePop(p, card);
    sfx(e.to === 'floor' ? 'slap' : (e.to === 'peok' ? 'peok' : 'stick'));
    fxDeckTick();
    partners.forEach(j => { if (skip) skip.add(j); });
    return;
  }
  const W = target ? target.w : deckRect.w;
  const H = target ? target.h : deckRect.h;
  const g = fxGhostSized(card, deckRect, W, H, true);   /* 뒷면으로 솥아올라 앞면으로 뒤집힌다 */
  if (!g) { if (hidden) hidden.style.opacity = ''; return; }
  const dCx = deckRect.x + deckRect.w / 2, dCy = deckRect.y + deckRect.h / 2;   /* 더미 중심에서 세로로 솟는다 */
  await fxFly(g, { x: dCx - W / 2, y: dCy - H / 2 - Math.max(10, H * 0.12), w: W, h: H },
    { dur: 140, rot: 0, arc: 0, ease: 'cubic-bezier(.2,.7,.4,1)' });
  const rev = fxRevealRect(deckRect);
  await fxFly(g, rev, { dur: 135, rot: 0, arc: 0, ease: 'ease-out' });
  sfx('flipcard');
  fxGlowAt(rev);
  fxDeckTick();   /* 뒤집은 패가 더미를 떠난 순간 — 남은 더미 숫자도 한 장 줄어든다 */
  await fxSleep(e.bonus ? 240 : 430);   /* 무슨 패인지 읽는 시간 */
  if (!target) { if (g.wrap.isConnected) g.wrap.remove(); if (hidden) hidden.style.opacity = ''; return; }
  const pg = partnerRect ? fxGhost(list[partners[0]].card, partnerRect, false) : null;
  await fxFly(g, { x: target.x, y: target.y, w: target.w, h: target.h },
    { dur: partnerRect ? 105 : 132, rot: 0, arc: partnerRect ? 0 : 9, ease: 'cubic-bezier(.42,.08,.72,.5)' });
  await fxStick(g, target, {
    sfxName: e.to === 'peok' ? 'peok' : (e.to === 'floor' ? 'slap' : 'stick'),
    power: e.to === 'peok' ? 1.35 : (e.to === 'floor' ? .85 : 1.1),
    big: e.to === 'floor' ? 1.16 : 1.24, hold: 84
  });
  if (hidden) hidden.style.opacity = '';
  if (e.to !== 'cap') {
    if (g.wrap.isConnected) g.wrap.remove();
    if (pg && pg.wrap.isConnected) pg.wrap.remove();
    await fxSleep(30);
    return;
  }
  const jobs = [];
  partners.forEach((j, k) => {
    const pc = list[j].card;
    if (skip) skip.add(j);
    jobs.push(fxTakeOff(pc, p, (snap.map && snap.map[pc.id]) || partnerRect, 18 + k * 55, k === 0 ? pg : null));
  });
  /* 뒤집은 패도 바닥에 내려앉은 자리에서 점수판으로 — 덱 쪽으로 되돌아가지 않는다 */
  jobs.push(fxTakeOff(card, p, target, 18 + partners.length * 55, g));
  await Promise.all(jobs);
  if (pg && pg.wrap.isConnected) pg.wrap.remove();
}
/* 보너스로 더미에서 받은 패가 손패로 */
async function animToHand(e, snap) {
  const el = document.querySelector('#myHand .hcard[data-id="' + e.card.id + '"]');
  const to = rectOf(el) || rectOf($('#myHand'));
  const from = (snap && snap.deck) || rectOf($('#deck'));
  if (!to || !from) { sfx('flip2'); return; }
  if (el) el.style.opacity = '0';
  if (FX_REDUCED) { if (el) el.style.opacity = ''; sfx('flip2'); fxDeckTick(); return; }
  const g = fxGhostSized(e.card, from, to.w, to.h, true);
  if (g) {
    await fxFly(g, to, { dur: 250, rot: -4, arc: 12 });
    sfx('flipcard');
    fxDeckTick();   /* 더미에서 받은 보너스 패가 손으로 도착한 순간 */
    if (g.wrap.isConnected) g.wrap.remove();
  }
  if (el) el.style.opacity = '';
  if (el) fxLandSmall(el);
  await fxSleep(70);
}
/* 폭탄 패를 덱에 쓴다 */
async function animUseBomb(e, snap) {
  const from = (snap && snap.map[e.card.id]) || rectOf(fxHandRect(e.card)) || rectOf($('#deck'));
  const deckRect = rectOf($('#deck'));
  sfx('flip2');
  if (FX_REDUCED || !from || !deckRect) return;
  const g = fxGhostRaw('<div class="fx-f"><div class="bombface">💣</div></div>', from);
  if (!g) return;
  await fxFly(g, deckRect, { dur: 320, rot: -8, arc: 16 });
  if (g.wrap.isConnected) g.wrap.remove();
  fxImpact(deckRect, false);
  await sleep(70);
}
/* 상대 피 구역 → 내 피 구역 (또는 반대) */
const STEAL_TXT = { jok: '쪽', bomb: '폭탄', nade: '수류탄', sweep: '판쓸이', peokeat: '뻑 먹기', jappeok: '자뻑', ttadak: '따닥', bonus: '보너스' };
async function fxSteal(e) {
  const card = e.card;
  const toP = e.to, fromP = e.from;
  if (FXT) fxCapLive();   /* 피가 오가는 순간부터 점수판 숫자가 따라간다 */
  const tImg = fxCapImg(toP, card);
  const to = rectOf(tImg) || rectOf(fxZone(toP, card)) || fxBoardRect();
  const from = rectOf(fxZone(fromP, card)) || fxBoardRect();
  const val = (card.kind === 'double' || card.gukjinAs === 'double') ? 2 : 1;
  if (!from || !to) { if (tImg) tImg.style.opacity = ''; return; }
  if (tImg) tImg.style.opacity = '0';
  if (!FX_REDUCED) {
    const g = fxGhost(card, from, false);
    if (g) {
      g.mid.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: .45 }, { transform: 'scale(1.1)' }],
        { duration: 210, fill: 'forwards', easing: 'cubic-bezier(.2,1.5,.4,1)' });
      await sleep(95);
      await fxFly(g, to, { dur: 380, rot: 14, arc: 30 });
      if (g.wrap.isConnected) g.wrap.remove();
    }
  }
  if (tImg) tImg.style.opacity = '';
  fxImpact(to, true);
  fxZonePulse(toP, card);
  sfx('steal');
  const t = STEAL_TXT[e.tag] || '피 뺏기';
  const mine = (toP === 'me');
  fxBadge((mine ? '+' : '−') + val + ' 피', to, !mine, mine ? '가져옴' : '뺏김');
  toast(t + ' — ' + (mine ? '상대 피 ' + val + '장을 가져왔습니다' : '피 ' + val + '장을 뺏겼습니다'));
  await sleep(190);
}
/* 흔들기 — 손의 세 장을 상대에게 공개 */
async function fxShakeReveal(e) {
  if (!S || FX_REDUCED) return;
  const cards = S.hands[e.p].filter(c => c.month === e.month).slice(0, 3);
  if (!cards.length) return;
  const board = rectOf(document.querySelector('.board')) || fxBoardRect();
  const layer = fxLayerEl();
  if (!layer || !board) return;
  const box = document.createElement('div');
  box.className = 'fx-shake';
  box.innerHTML = cards.map(c => '<div class="fx-f">' + cardImg(c) + '</div>').join('') + '<span class="fxs-lbl">흔들기 ×2 · ' + MONTH_NAMES[e.month] + '</span>';
  box.style.left = (board.x + board.w / 2) + 'px';
  box.style.top = (board.y + board.h / 2) + 'px';
  layer.appendChild(box);
  let a = null;
  try { a = box.animate([
    { opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' },
    { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .18 },
    { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: .82 },
    { opacity: 0, transform: 'translate(-50%,-56%) scale(.96)' }
  ], { duration: 1050, easing: 'ease-out' }); } catch (e) {}
  if (a && a.finished) await Promise.race([a.finished.catch(() => {}), fxSleep(1750)]);
  else await fxSleep(1050);
  box.remove();
}
/* 뻑 보너스 배지 */
function bonusFx(e) {
  const stake = (S && (S.stake || settings.stake)) || settings.stake || 100;
  if (!e.pts) {
    flash(e.label);
    sfx('peok');
    toast(e.label === '뻑' ? '뻑 — 내 첫 패 차례가 아니라 첫뻑 보너스는 없습니다' : e.label);
    return;
  }
  const won = Math.round(e.pts * stake);
  flash(e.label + ' +' + e.pts);
  sfx('win');
  if (e.p === 'me') toast(e.label + '! ' + e.pts + '점 상당 ' + fmt(won) + '원을 상대에게서 받습니다');
  else toast(S && S.oppId ? (OPPS.find(o => o.id === S.oppId) || OPPS[0]).name + ' ' + e.label + ' — ' + fmt(won) + '원을 내가 냅니다' : e.label);
}
async function animateEvents(events, snap) {
  const list = events || [];
  const skip = new Set();
  let said = false;
  /* 이전 수 연출이 남긴 고스트가 있으면 치운다(한 수도 날아다니지 않는 시점) */
  const lay = fxLayerEl();
  if (lay) Array.from(lay.getElementsByClassName('fx-fly')).forEach(el => el.remove());
  /* 점수판에 들어갈 패는 미리 숨겨 두고, 고스트가 꽂히는 순간 하나씩 드러낸다 */
  const capImgs = [];
  list.forEach(e => {
    if (e.k !== 'move' || e.to !== 'cap' || !e.card) return;
    const im = fxCapImg(e.p, e.card);
    if (im) { im.style.opacity = '0'; capImgs.push(im); }
  });
  /* 바닥·뻑 더미·손패로 갈 패도 미리 감춘다 — 1단계 연출 중에 2단계 카드가 먼저 보이지 않게 */
  const lateEls = fxHideLateDests(list);
  try {
  for (let i = 0; i < list.length; i++) {
    if (skip.has(i)) continue;
    const e = list[i];
    if (e.k === 'draw') { continue; }
    if (e.k === 'useBomb') { await animUseBomb(e, snap); continue; }
    if (e.k === 'tag') {
      flashTag(e.tag);
      if (e.tag === '쪽') say('jok');
      else if (e.tag === '따닥') say('ttadak');
      else if (e.tag === '뻑') say('peok');
      else if (e.tag === '뻑 먹기' || e.tag === '자뻑') say('peokEat');
      else if (e.tag === '판쓸이') { say('sweep'); if (e.last) toast('마지막 손패 판쓸이 — 바닥 패만 먹고 상대 피는 뺏지 않습니다'); }
      else if (e.tag === '보너스') say('bonus');
      else if (e.tag === '3연뻑') { say('peok'); }   /* 49점 즉시 승리 */
      await sleep(70);
      continue;
    }
    if (e.k === 'bonus') { bonusFx(e); await sleep(240); continue; }
    if (e.k === 'gukjin') {
      flash(e.mode === 'double' ? '국진 → 쌍피' : '국진 → 열끗');
      sfx('stick');
      toast('국진 — ' + (e.mode === 'double' ? '쌍피(피 2장)로' : '열끗 1장으로') + ' 정했습니다' + (e.p === 'me' ? '' : ' (상대)'));
      await sleep(320);
      continue;
    }
    if (e.k === 'bombcard') { toast('폭탄 패 ' + e.n + '장이 손에 생겼습니다 — 다음 차례부터 덱을 눌러 한 장씩 뒤집습니다'); await sleep(140); continue; }
    if (e.k === 'shake') { flash('흔들!'); sfx('shake'); say('shake'); await fxShakeReveal(e); continue; }
    if (e.k === 'bomb') { flash(e.type === 'nade' ? '수류탄!' : '폭탄!'); sfx('bomb'); say('bomb'); await sleep(170); continue; }
    if (e.k === 'pass') { continue; }
    if (e.k === 'steal') { await fxSteal(e); continue; }
    if (e.k === 'move') {
      if (e.to === 'hand') await animToHand(e, snap);
      else if (e.fromDeck) await animFlipPath(e, list, i, snap, skip);
      else await animHandPath(e, list, i, snap, skip);
      if (e.to === 'cap' && !said) {
        said = true;
        if (Math.random() < 0.32) say(e.p === 'ai' ? 'aiTake' : 'playerTake');
      }
    }
  }
  } finally {
    capImgs.forEach(im => { if (im.isConnected) im.style.opacity = ''; });
    lateEls.forEach(el => { if (el.isConnected) el.style.opacity = ''; });
  }
}
function flashTag(text) {
  if (!text) return;
  flash(text);
}

/* ---------------- 고 / 스톱 ---------------- */
async function goStopCheck(p) {
  if (!S || S.over) return;
  if (S.pending) return;   /* 국진 선택 등 선택 대기가 끝나기 전에는 고/스톱을 묻지 않는다 */
  const d = scoreDetail(S.captured[p]);
  if (d.total < 7) return;
  const goN = S.go[p];
  const canGo = !(goN > 0 && d.total <= S.scoreAtGo[p]);
  const noCards = !MATGO.realCount(S, p);

  /* 고를 부른 뒤 점수가 오르지 않았으면 고도 스톱도 못 한다 — 그대로 상대 턴으로 넘긴다.
     (양쪽 패가 다 떨어지는 판 종료는 gameLoop의 endExhaust가 따로 맡는다) */
  if (!canGo) {
    vlogStep('gostop', {
      type: 'blocked', label: '고 후 점수 미증가 — 턴 넘김',
      player: p === 'me' ? 'player' : 'ai', goN: goN, score: d.total, lastGoScore: S.scoreAtGo[p]
    }, [], null, {});
    if (p === 'me') {
      await sleep(280);
      toast('고 이후 추가 득점이 없어 턴이 넘어갑니다');
    } else {
      await sleep(300);
    }
    return;
  }

  let choice;
  if (p === 'me') {
    if (noCards) {
      await sleep(320);
      toast('낼 패가 없어 자동으로 스톱합니다');
      choice = 'stop';
    } else {
      choice = await askGoStop(d.total, goN, canGo);
    }
  } else {
    await sleep(420);
    if (!S || S.over) return;
    choice = noCards ? 'stop' : aiGoStopFor(p);
  }
  if (!S || S.over) return;
  if (choice === 'go') {
    S.go[p]++;
    S.scoreAtGo[p] = d.total;
    vlogStep('gostop', { type: 'go', label: '고', player: p === 'me' ? 'player' : 'ai', goN: S.go[p], score: d.total, prevGo: goN }, [], null, {});
    sfx('go');
    flash(S.go[p] + '고!');
    if (p === 'ai') say('go');
    render();
  } else {
    vlogStep('gostop', { type: 'stop', label: '스톱', player: p === 'me' ? 'player' : 'ai', score: d.total, prevGo: goN }, [], null, {});
    if (p === 'ai') say('stop');
    finishRound(p, 'stop');
  }
}
function askGoStop(total, goN, canGo) {
  return new Promise(resolve => {
    const fl = $('#flash');
    if (fl) fl.classList.remove('on');
    const bb = $('#bubble');
    if (bb) bb.classList.remove('on');
    const next = goN + 1;
    const desc = next === 1 ? '+1점' : next === 2 ? '+2점' : '+' + next + '점 ×' + Math.pow(2, next - 2);
    const mults = multListOf('me');
    const multTxt = mults.length ? mults.map(m => m[0] + ' ×' + m[1]).join(' · ') : '';
    const prev = MATGO.settle(S, 'me', 'stop', { nagariMult: nagariMult });
    const winPts = Math.max(total, prev.pts);
    const inner = $('#goPopInner');
    inner.innerHTML =
      '<div class="gp-top"><b class="gp-pt">' + total + '점</b>' +
      '<span class="gp-sub">' + (canGo ? '스톱하면 ' + winPts + '점으로 승리' : '직전 고 ' + S.scoreAtGo.me + '점 — 스톱만 가능') + '</span></div>' +
      (multTxt ? '<div class="gp-mults">' + esc(multTxt) + '</div>' : '') +
      '<div class="gp-btns">' +
      (canGo
        ? '<button class="gp-b go" data-v="go"><b>고</b><small>' + next + '고 ' + desc + '</small></button>'
        : '<button class="gp-b" disabled><b>고 불가</b><small>점수 그대로</small></button>') +
      '<button class="gp-b stop" data-v="stop"><b>스톱</b><small>지금 승리 · ' + winPts + '점</small></button>' +
      '</div>';
    $('#goPop').classList.remove('hidden');
    setPopOpen(true);
    $$('.gp-b[data-v]', inner).forEach(b => b.addEventListener('click', () => {
      sfx('tap');
      hideGoPop();
      resolve(b.dataset.v);
    }));
  });
}
function pickFloorPanel(cards, title, flipCard, opt) {
  opt = opt || {};
  return new Promise(resolve => {
    const fl = $('#flash');
    if (fl) fl.classList.remove('on');
    const bb = $('#bubble');
    if (bb) bb.classList.remove('on');
    const inner = $('#goPopInner');
    const done = (v) => { pickPanelCancel = null; hideGoPop(); resolve(v); };
    inner.innerHTML = '<div class="gp-top"><b class="gp-title">' + esc(title) + '</b></div>' +
      (flipCard ? '<div class="gp-flip">' + cardImg(flipCard) + '<small>뒤집은 패 — ' + MONTH_NAMES[flipCard.month] + ' ' + KIND_NAMES[flipCard.kind] + '</small></div>' : '') +
      '<div class="gp-pick">' + cards.map(c =>
        '<button class="gp-card" data-id="' + c.id + '">' + cardImg(c) + '<small>' + MONTH_NAMES[c.month] + ' ' + KIND_NAMES[c.kind] + '</small></button>'
      ).join('') + '</div>' +
      /* 손패로 낸 패의 선택은 취소할 수 있다 — 아차 싶을 때 다른 수(폭탄 등)를 고를 수 있게.
         뒤집은 패의 선택(pending)은 엔진이 선택을 기다리므로 취소가 없다. */
      (opt.cancel ? '<div class="gp-cancel"><button class="gp-cancelb" data-v="cancel">취소 — 다른 패 고르기</button></div>' : '');
    $('#goPop').classList.remove('hidden');
    setPopOpen(true);
    pickPanelCancel = () => done(null);
    $$('.gp-card', inner).forEach(b => b.addEventListener('click', () => {
      sfx('tap');
      const c = cards.find(x => x.id === b.dataset.id) || cards[0];
      done(c);
    }));
    const cb = $('.gp-cancelb', inner);
    if (cb) cb.addEventListener('click', () => { sfx('tap'); done(null); });
  });
}

/* 국진 — 먹은 직후 열끗 1장 / 쐍피(피 2장) 중 고른다 (피클 룰) */
function gukjinPanel(card, yDetail, dDetail) {
  return new Promise(resolve => {
    const fl = $('#flash');
    if (fl) fl.classList.remove('on');
    const bb = $('#bubble');
    if (bb) bb.classList.remove('on');
    const inner = $('#goPopInner');
    const yt = yDetail ? yDetail.total : 0;
    const dt = dDetail ? dDetail.total : 0;
    inner.innerHTML =
      '<div class="gp-top"><b class="gp-title">국진 — 열끗으로 쓸까요, 쌍피로 쓸까요?</b></div>' +
      '<div class="gp-guk"><div class="gp-guk-card">' + cardImg(card) + '<small>9월 국화 · 국진</small></div>' +
      '<div class="gp-guk-note">국진은 <b>열끗 1장</b> 또는 <b>피 2장</b>으로 셉니다.<br>고른 쪽으로만 점수·정산에 들어갑니다.</div></div>' +
      '<div class="gp-btns">' +
      '<button class="gp-b gp-gukb" data-v="yeol"><b>열끗</b><small>열끗 1장 · 지금 ' + yt + '점</small></button>' +
      '<button class="gp-b gp-gukb sd" data-v="double"><b>쌍피</b><small>피 2장 · 지금 ' + dt + '점</small></button>' +
      '</div>';
    $('#goPop').classList.remove('hidden');
    setPopOpen(true);
    $$('.gp-b[data-v]', inner).forEach(b => b.addEventListener('click', () => {
      sfx('tap');
      const v = b.dataset.v === 'double' ? 'double' : 'yeol';
      hideGoPop();
      resolve(v);
    }));
  });
}

/* 총통 — 총통(10점 승리)과 들고치기(계속 진행) 중 고른다 */
function chongtongPanel(pend) {
  return new Promise(resolve => {
    const fl = $('#flash');
    if (fl) fl.classList.remove('on');
    const bb = $('#bubble');
    if (bb) bb.classList.remove('on');
    const inner = $('#goPopInner');
    const mn = MONTH_NAMES[pend.month];
    inner.innerHTML =
      '<div class="gp-top"><b class="gp-title">총통! ' + mn + ' 네 장</b></div>' +
      '<div class="gp-flip">' + cardImg(pend.cards[0]) + '<small>' + mn + ' 네 장을 손에 쥐고 있습니다</small></div>' +
      '<div class="gp-guk-note">지금 <b>총통(10점)</b>으로 이기거나, <b>들고치고</b> 계속 두어 흔들기 ×2까지 노릴 수 있습니다.</div>' +
      '<div class="gp-btns">' +
      '<button class="gp-b gp-gukb" data-v="take"><b>총통</b><small>바로 승리 · 10점</small></button>' +
      '<button class="gp-b gp-gukb sd" data-v="hold"><b>들고치기</b><small>계속 진행 · 흔들기 ×2</small></button>' +
      '</div>';
    $('#goPop').classList.remove('hidden');
    setPopOpen(true);
    $$('.gp-b[data-v]', inner).forEach(b => b.addEventListener('click', () => {
      sfx('tap');
      const v = b.dataset.v === 'hold' ? 'hold' : 'take';
      hideGoPop();
      resolve(v);
    }));
  });
}

/* 총통/들고치기 선택 대기(S.pending.kind === 'chongtong')에 답한다.
   true면 들고치기로 판이 계속되고, false면 판이 끝난다(결과 창은 부르는 쪽이 띄운다). */
async function resolveChongtongChoice() {
  if (!S || S.over || !S.pending || S.pending.kind !== 'chongtong') return false;
  const pend = S.pending, p = pend.p, mine = (p === 'me');
  flash('총통!');
  sfx('win');
  render();
  let mode;
  if (mine) {
    setHint('총통 — 바로 이길까요, 들고칠까요?', true);
    mode = await chongtongPanel(pend);
    if (!mode) mode = 'take';
  } else {
    setHint('상대가 총통을 고민 중…');
    await sleep(520);
    mode = aiChongtongFor(p);
  }
  if (!S || S.over) return false;
  const pre = VLOG.zoneMap(S);
  const st = MATGO.resolveChongtong(S, mode);
  vlogStep('chongtong', {
    type: 'chongtong', label: mode === 'hold' ? '들고치기' : '총통 선언',
    player: mine ? 'player' : 'ai', month: pend.month, monthName: MONTH_NAMES[pend.month],
    mode: mode, source: pend.source
  }, st.events, pre, {});
  render();
  if (mode === 'hold') {
    flash('들고치기');
    const who = mine ? '내가' : (OPPS.find(o => o.id === S.oppId) || OPPS[0]).name + '가';
    toast(who + ' ' + MONTH_NAMES[pend.month] + ' 네 장을 들고치고 계속 갑니다');
    await sleep(340);
    return true;
  }
  finishRound(p, 'chongtong');
  return false;
}

/* ---------------- 정산 ---------------- */
/* 엔진이 판을 끝냈으면(3뻑·총통) 결과 창까지 정산한다 */
function settleIfEngineOver() {
  if (!S || !S.over || S.result) return false;
  if (S.overReason === 'peok3') { finishRound(S.winner, 'peok3'); return true; }
  if (S.overReason === 'chongtong') { finishRound(S.chongtong, 'chongtong'); return true; }
  return false;
}
async function finishChongtong() {
  if (!S) return;
  const floor = S.chongtongType === 'floor';
  flash(floor ? '바닥 총통!' : '총통!');
  sfx('win');
  $('#goPop').classList.add('hidden');
  render();
  toast(floor
    ? '바닥에 한 달 네 장이 깔렸습니다 — 바닥 총통, 선 승리 10점'
    : (S.chongtong === 'me' ? '한 달 네 장이 다 들어왔습니다! 총통 10점' : '상대 총통 — 10점'));
  finishRound(S.chongtong, 'chongtong');
  render();
  await sleep(700);
  await showResult();
}
function finishRound(winner, reason) {
  if (!S || S.result) return;
  S.over = true;
  S.winner = winner;
  const r = MATGO.settle(S, winner, reason, { nagariMult: nagariMult });
  const stake = S.stake || settings.stake;
  const amount = r.pts * stake;
  const bonusMoney = (r.bonusNet || 0) * stake;
  const playerWon = (winner === 'me');
  const before = stats.money;
  stats.money += (playerWon ? amount : -amount) + bonusMoney;
  let refilled = false;
  if (stats.money <= 0) { stats.money = 10000; refilled = true; }
  if (playerWon) stats.wins++; else stats.losses++;
  if (r.wd.total > stats.best) stats.best = r.wd.total;
  saveLS(LS_KEY.stats, stats);
  /* 타짜 프리셋을 이겼으면 그 타짜를 정복한 것으로 기록 — 목록에 W 배지가 붙는다
     (단계 선택 · 대국하기 무작위 · 5연승 난입 모두 이 정산 길로만 판이 끝난다) */
  if (S.preset && playerWon) recordTazzaWin(S.preset, r);
  /* 도사 모드에서 1승 — 도사 훈수 영구 해금 */
  if (playerWon && S.diff === 'dosa' && !dosaUnlocked) {
    unlockDosa();
    r.dosaUnlock = true;
    setTimeout(() => toast('🔮 도사 훈수 해금 — 이제 내 차례에 최선의 패를 물어볼 수 있습니다'), 700);
  }
  /* 연승 · 타짜 형님 복수전 — 타짜 판이 끝나면 연승은 0으로 돌아간다 */
  if (S.preset) {
    winStreak = 0;
    writeNum(LS_STREAK, 0);
  } else if (playerWon) {
    winStreak++;
    writeNum(LS_STREAK, winStreak);
    if (winStreak === STREAK_NEED) toast('🔥 ' + STREAK_NEED + '연승! 다음 판, 타짜 형님이 직접 온다');
  } else {
    winStreak = 0;
    writeNum(LS_STREAK, 0);
  }
  r.amount = amount;
  r.bonusMoney = bonusMoney;
  r.before = before;
  r.refilled = refilled;
  r.stake = S.stake || settings.stake;
  S.result = r;
  vlogEnd(reason, r);
  nagariMult = 1;
  nextFirst = winner;
  say(playerWon ? 'lose' : 'win');
  render();
}
function endExhaust() {
  if (!S || S.result) return;
  S.over = true;
  S.overReason = 'exhaust';
  stats.draws++;
  /* 나가리여도 그 판에 오간 첫뻑·연뻑·따닥 금액은 정산한다(한게임은 받는 즉시 지급) */
  const stake = S.stake || settings.stake;
  const bonusNet = (S.bonusPts.me - S.bonusPts.ai) || 0;
  const bonusMoney = bonusNet * stake;
  const before = stats.money;
  stats.money += bonusMoney;
  let refilled = false;
  if (stats.money <= 0) { stats.money = 10000; refilled = true; }
  saveLS(LS_KEY.stats, stats);
  nagariMult = Math.min(64, nagariMult * 2);
  nextFirst = S.first;
  S.result = {
    type: 'nagari',
    md: scoreDetail(S.captured.me),
    ad: scoreDetail(S.captured.ai),
    nagariMult: nagariMult,
    bonusNet: bonusNet, bonusMoney: bonusMoney,
    before: before, refilled: refilled, stake: stake
  };
  vlogEnd('exhaust', S.result);
  render();
}

async function showResult() {
  if (!S || !S.result) return;
  const r = S.result;
  if (r.type === 'nagari') {
    const res = await modal({
      title: '나가리',
      sub: '아무도 스톱하지 못하고 패가 다 떨어졌습니다.<br>다음 판은 이긴 점수가 <b>×' + r.nagariMult + '</b>가 됩니다.',
      body: '<div class="settle-hero"><div class="big draw">나가리</div><div class="sm">' + r.md.total + ' : ' + r.ad.total + '</div></div>' +
        (r.bonusNet
          ? '<div class="rows"><div class="row ' + (r.bonusNet > 0 ? 'plus' : 'minus') + '"><span class="k">뻑·따닥 보너스</span><b>' +
            (r.bonusNet > 0 ? '+' : '−') + Math.abs(r.bonusNet) + '점 상당 · ' + (r.bonusMoney > 0 ? '+' : '−') + fmt(Math.abs(r.bonusMoney)) + '원</b></div>' +
            '<div class="row"><span class="k">보유금</span><b>' + fmt(r.before) + ' → ' + fmt(stats.money) + '원</b></div></div>'
          : '') + logLinkHtml(),
      actions: [{ label: '한 판 더', value: 'again' }, { label: '로비로', value: 'home', cls: 'ghost' }]
    });
    if (res === 'again') { await startGame(); } else { goHome(); }
    return;
  }
  const win = r.playerWon;
  const title = win ? '승리!' : '패배';
  let rows = '';
  const row = (k, v, cls) => '<div class="row ' + (cls || '') + '"><span class="k">' + k + '</span><b>' + v + '</b></div>';
  const oppName = S.boss ? '타짜 형님' : (OPPS.find(o => o.id === S.oppId) || OPPS[0]).name;
  const wName = r.winner === 'me' ? '나' : oppName;
  if (r.peok3) {
    rows += r.peok3.consecutive
      ? row('3연뻑 (첫뻑 7 + 2연뻑 14 + 3연뻑 21 + 7)', '49점', 'plus')
      : row('3뻑 — 뻑한 쪽 승리', '7점', 'plus');
  } else if (r.chongtongType) {
    rows += row(r.chongtongType === 'floor' ? '바닥 총통 · 선 승리' : r.chongtongType === 'bonus' ? '보너스로 총통' : '손패 총통', '10점', 'plus');
  } else {
    rows += row(wName + ' 기본 점수', r.base + '점');
  }
  if (r.goN > 0) rows += row('고', r.goLabel, 'plus');
  if (r.mult > 1) rows += row('배수', '×' + r.mult, 'plus');
  if (r.bonusNet) rows += row('뻑·따닥 보너스', (r.bonusNet > 0 ? '+' : '−') + Math.abs(r.bonusNet) + '점 상당 · ' + (r.bonusNet > 0 ? '+' : '−') + fmt(Math.abs(r.bonusMoney)) + '원', r.bonusNet > 0 ? 'plus' : 'minus');
  rows += '<div class="row total"><span class="k">최종 ' + r.pts + '점</span><b>' + fmt(r.amount) + '원</b></div>';
  rows += '<div class="row ' + (win ? 'plus' : 'minus') + '"><span class="k">보유금</span><b>' + fmt(r.before) + ' → ' + fmt(stats.money) + '원</b></div>';
  let tags = '';
  if (r.mults.length) tags = '<div class="tagline">' + r.mults.map(m => '<span class="tg">' + m[0] + ' ×' + m[1] + '</span>').join('') + '</div>';
  const quote = pickLine(win ? 'lose' : 'win');
  const reasonTxt = r.reason === 'stop' ? (win ? '스톱 승리' : '상대 스톱')
    : r.reason === 'peok3' ? (r.peok3 && r.peok3.consecutive ? '3연뻑 49점 승리' : '3뻑 승리')
      : r.reason === 'chongtong' ? (r.chongtongType === 'floor' ? '바닥 총통 승리' : r.chongtongType === 'bonus' ? '보너스 총통 승리' : '총통 승리')
        : '점수 승부';
  const myD = scoreDetail(S.captured.me);
  const opD = scoreDetail(S.captured.ai);
  const netMoney = (win ? r.amount : -r.amount) + (r.bonusMoney || 0);
  const head = row('내 획득 점수', myD.total + '점') + row(oppName + ' 획득 점수', opD.total + '점');
  const res = await modal({
    title: title,
    sub: '<b>' + oppName + '</b>' + josa(oppName, '과/와') + '의 대국 · ' + reasonTxt,
    body: '<div class="settle-hero"><div class="big ' + (win ? '' : 'lose') + '">' + (win ? r.pts + '점' : '패배') + '</div>' +
      '<div class="sm">' + (netMoney >= 0 ? '+' : '−') + fmt(Math.abs(netMoney)) + '원' + (r.refilled ? ' · 보유금 리필됨' : '') + '</div></div>' +
      '<div class="rows">' + head + '<div class="row" style="height:2px;background:rgba(216,178,113,.4);padding:0"><span></span><b></b></div>' + rows + '</div>' + tags +
      (r.wd.godori ? '<div class="tagline"><span class="tg">고도리 +5</span></div>' : '') +
      (r.dosaUnlock ? '<div class="tagline"><span class="tg">🔮 도사 훈수 해금</span></div>' : '') +
      (quote ? '<div class="quote">“' + quote + '”</div>' : '') + logLinkHtml(),
    actions: [{ label: '한 판 더', value: 'again' }, { label: '로비로', value: 'home', cls: 'ghost' }]
  });
  if (res === 'again') await startGame();
  else goHome();
}

/* ---------------- 족보 / 규칙 ---------------- */
function miniCards(list) {
  return '<div class="jk-cards">' + list.map(c => '<div class="mk">' + cardFace(c) + '</div>').join('') + '</div>';
}
function showJokbo() {
  sfx('tap');
  const C = sampleCard;
  const rows = [];
  const jr = (cards, txt, pt) => '<div class="jk-row">' + miniCards(cards) + '<div class="jk-txt">' + txt + '</div><div class="jk-pt">' + pt + '</div></div>';
  const g = [C(1, 'gwang'), C(3, 'gwang'), C(8, 'gwang'), C(11, 'gwang'), C(12, 'gwang')];
  rows.push('<div class="jk-sec"><h4>광</h4>' +
    jr(g, '<b>5광</b> · 다섯 장 모두', '15점') +
    jr(g.slice(0, 4), '<b>4광</b> · 네 장', '4점') +
    jr([g[0], g[1], g[3]], '<b>3광</b> · 비(12월) 없이', '3점') +
    jr([g[0], g[1], g[4]], '<b>비3광</b> · 12월 비 포함', '2점') + '</div>');
  const y = [C(2, 'yeol'), C(4, 'yeol'), C(8, 'yeol'), C(5, 'yeol'), C(6, 'yeol'), C(7, 'yeol'), C(9, 'yeol')];
  rows.push('<div class="jk-sec"><h4>열끗</h4>' +
    jr(y.slice(0, 5), '<b>5장</b>부터 1점, 한 장마다 +1', '1점~') +
    jr([C(2, 'yeol'), C(4, 'yeol'), C(8, 'yeol')], '<b>고도리</b> · 꾀꼬리·새·기러기', '+5') +
    jr(y, '<b>멍따</b> · 열끗 7장 이상이면 배수', '×2') + '</div>');
  rows.push('<div class="jk-sec"><h4>띠</h4>' +
    jr([C(1, 'tti', 'hong'), C(2, 'tti', 'hong'), C(3, 'tti', 'hong')], '<b>홍단</b> · 1·2·3월', '+3') +
    jr([C(6, 'tti', 'cheong'), C(9, 'tti', 'cheong'), C(10, 'tti', 'cheong')], '<b>청단</b> · 6·9·10월', '+3') +
    jr([C(4, 'tti', 'cho'), C(5, 'tti', 'cho'), C(7, 'tti', 'cho')], '<b>초단</b> · 4·5·7월', '+3') +
    jr([C(4, 'tti', 'cho'), C(6, 'tti', 'cheong'), C(9, 'tti', 'cheong'), C(10, 'tti', 'cheong'), C(7, 'tti', 'cho')], '<b>5장</b>부터 1점, 한 장마다 +1', '1점~') + '</div>');
  rows.push('<div class="jk-sec"><h4>피</h4>' +
    jr([C(1, 'pi'), C(2, 'pi'), C(3, 'pi'), C(5, 'pi'), C(6, 'pi'), C(7, 'pi'), C(9, 'pi'), C(10, 'pi'), C(11, 'pi'), C(4, 'pi')], '<b>10장</b>부터 1점, 한 장마다 +1', '1점~') +
    jr([C(11, 'double'), C(12, 'double'), C(0, 'double')], '<b>쌍피</b> · 11월 오동·12월 비·보너스 쌍피 — 각 피 2장', '2장') + '</div>');
  const rules = '<div class="jk-sec"><h4>특수 규칙</h4><div class="rules"><ul>' +
    '<li><b>쪽</b> — 낸 패가 어느 것도 맞지 않았는데 뒤집은 패가 그 패와 같은 월이면 두 장을 먹고 상대 피 1장을 뺏습니다. <b>마지막 손패의 쪽</b>은 두 장은 먹되 상대 피를 뺏지 않습니다.</li>' +
    '<li><b>따닥</b> — 바닥에 같은 월 2장이 있는데 뒤집은 패까지 그 달이면 네 장을 모두 먹고 상대 피 1장을 뺏습니다. 그 판의 <b>첫 따닥</b>이면 7점 상당 금액을 더 받습니다(마지막 손패의 따닥도 그대로 인정).</li>' +
    '<li><b>국진</b> — 9월 국화 열끗(국진)은 <b>먹은 직후</b> 열끗 1장 또는 쌍피(피 2장) 중 하나로 정합니다(피클 룰). 고른 한쪽으로만 점수·정산에 들어가고, 정한 뒤에 고/스톱을 판정합니다. 상대(AI)는 지금 유효점수(점수 × 배수)가 높은 쪽을 스스로 고릅니다.</li>' +
    '<li><b>뻑</b> — 바닥 1장에 패를 냈는데 뒤집은 패까지 같은 달이면 세 장이 바닥에 남습니다(쌌다). 그 달 네 번째 장을 내거나 뒤집은 사람이 네 장을 모두 먹고 피 1장을 뺏으며, 자기가 싼 것을 자기가 먹으면(자뻑) 2장을 뺏습니다. <b>마지막 손패</b>에서는 뻑이 되지 않고 낸 패와 바닥 패를 그대로 먹습니다. <b>첫뻑 7점</b>은 <b>자기 첫 패 내기 차례</b>에 난 뻑에만 주고(두 번째 이후 차례의 첫 뻑은 0점), 같은 사람이 차례마다 연달아 뻑하면 <b>2연뻑 14점 · 3연뻑 21점</b> 상당을 받습니다. 한 판에 뻑 3번이면 뻑한 쪽이 즉시 승리하며, 연속 3연뻑은 <b>49점 고정</b>(7+14+21+7), 연속이 아닌 3뻑은 <b>7점</b>입니다.</li>' +
    '<li><b>폭탄</b> — 손에 같은 월 3장 + 바닥에 1장이면 네 장을 모두 먹고 상대 피 1장을 뺏으며 <b>×2</b>. 낸 3장 대신 손패에 <b>폭탄 패 2장</b>이 생기고, 그 패를 누르거나 덱을 누르면 손패를 내지 않고 더미만 한 장 뒤집습니다(두 차례). 폭탄·수류탄을 쓴 <b>그 차례의 더미 한 장도 낸 사람이 직접 뒤집습니다</b>.</li>' +
    '<li><b>수류탄</b> — 바닥에 같은 월 2장, 손에 그 나머지 2장이면 네 장을 모두 먹고 피 1장(배수 없음). 폭탄 패 1장이 생기며, 그 차례의 더미 한 장도 낸 사람이 직접 뒤집습니다.</li>' +
    '<li><b>흔들기</b> — 손에 같은 월 3장(바닥·뻑 더미에 그 달이 없음)이면 <b>어느 차례에나</b> 세 장을 공개하고 선언합니다. 선언마다 <b>×2</b>가 쌓이고(두 번이면 ×4, 세 번이면 ×8), 같은 달은 한 번만 흔들 수 있지만 여러 달을 여러 번 흔들 수 있습니다. 선언한 차례에 계속 패를 냅니다.</li>' +
    '<li><b>판쓸이(쓸)</b> — 턴이 끝날 때 바닥 패를 모두 가져가 바닥이 비어 있으면 상대 피 1장을 뺏습니다. 판정은 <b>턴이 최종 종료될 때</b> 하므로, 손패로 바닥을 비웠어도 그 수에 뒤집은 패가 바닥에 남으면 판쓸이가 아닙니다. 쪽·따닥·뻑 먹기로 같은 수에 이미 피를 뺐어도 바닥까지 다 비우면 판쓸이 피 1장을 더 뺏습니다(한 턴에 판쓸이는 한 번). 단, <b>마지막 손패 턴</b>(그 수로 손패가 다 비고 쓸 수 있는 폭탄 패도 없을 때)의 판쓸이는 바닥 패만 먹고 <b>상대 피는 뺏지 않습니다</b>(피클 룰).</li>' +
    '<li><b>고/스톱</b> — 7점 이상이면 선택. 1고 +1점, 2고 +2점, 3고부터 +(고 횟수)점에 ×2·×4·×8. 고를 부른 뒤 점수가 오르지 않으면 고도 스톱도 하지 못하고 그대로 상대 턴으로 넘어갑니다.</li>' +
    '<li><b>배수</b> — 멍따(열끗 7장) ×2 · 흔들기·폭탄 각 ×2 · 광박(광으로 이기고 상대 광 0장) ×2 · 피박(피로 이기고 상대 피 <b>7장 이하 — 0장도 포함</b>) ×2 · <b>독박</b>(고를 부른 뒤 다시 고나 스톱 전에 상대가 스톱하면, 고한 쪽이 혼자 자기 점수의 2배를 물어요) ×2 · 나가리 ×2.</li>' +
    '<li><b>쌍피</b> — 11월 오동 쌍피·12월 비 쌍피·보너스 쌍피 모두 피 2장으로 셉니다. 보너스 쌍피를 손에서 내면 <b>상대 피 1장을 빼앗고</b> 피로 들어가며, 더미에서 한 장 받아 같은 차례를 이어 갑니다. 뒤집혀 나오면 먹고 한 장 더 뒤집는데, <b>그 보너스패 직후에 뻑이 나면 보너스패도 뻑 패와 함께 바닥에 쌓입니다</b>.</li>' +
    '<li><b>바닥 2장 선택</b> — 바닥에 같은 월 2장이 있으면 가져올 한 장을 고릅니다.</li>' +
    '<li><b>총통</b> — 한 달 네 장이 내 손에 모이면 <b>총통(10점)</b>과 <b>들고치기</b>(계속 진행해 흔들기 ×2까지 노림) 중 고를 수 있습니다. 시작 손패 총통도 마찬가지이고, 보너스로 받은 패까지 해서 네 장이 되어도 총통입니다. <b>바닥 총통</b>(바닥에 같은 달 네 장)이면 그 자리에서 즉시 끝나며 <b>선이 10점</b>으로 이깁니다.</li>' +
    '<li><b>종료</b> — 양쪽 10장을 다 쓸 때까지 아무도 스톱하지 못하면 나가리(다음 판 점수 ×2). 나가리여도 그 판의 첫뻑·연뻑·따닥 금액은 그대로 정산됩니다.</li>' +
    '</ul></div></div>';
  const credit = '<div class="credit"><b>' + HWATU_CREDIT + '</b><br>보너스 쌍피 2장은 이 대국용으로 같은 양식에 맞춰 제작했습니다. · 4·5·7월 초단, 6·9·10월 청단, 1·2·3월 홍단<br><b>피클 룰</b> · 국진 획득 직후 열끗/쌍피 선택 · 마지막 손패 판쓸이는 피를 뺏지 않음</div>';
  const sh = openSheet('<h3>족보 · 규칙</h3><p class="sub">화투 48장 + 보너스 쌍피 2장. 7점부터 고/스톱.<br><span style="color:#8f836b">아래로 스크롤하면 대국 규칙도 볼 수 있습니다.</span></p>' + rows.join('') + rules + credit +
    '<div class="btns"><button class="btn2" id="jkClose">닫기</button></div>');
  $('#jkClose', sh).addEventListener('click', () => { sfx('tap'); closeSheet(); });
}

/* ---------------- 입력 연결 ---------------- */
/* ---------- 고수(타짜 피클) 카드 5초 롱프레스 → 숨겨진 모드 해금 ---------- */
function bindTajjaHold() {
  const grid = $('#oppGrid');
  if (!grid || grid.dataset.holdBound) return;
  grid.dataset.holdBound = '1';
  let cardEl = null, startAt = 0, raf = 0, done = false, fired = false;
  function clearHold() {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (cardEl) {
      cardEl.classList.remove('holding', 'hold-done');
      const b = cardEl.querySelector('.hold-bar'); if (b) b.remove();
      const r = cardEl.querySelector('.hold-ring'); if (r) r.remove();
      cardEl.style.removeProperty('--shake');
    }
    cardEl = null; startAt = 0; done = false;
  }
  function tick() {
    if (!cardEl) return;
    const p = Math.min(1, (performance.now() - startAt) / HOLD_MS);
    const b = cardEl.querySelector('.hold-bar > i'); if (b) b.style.width = (p * 100).toFixed(1) + '%';
    const r = cardEl.querySelector('.hold-ring'); if (r) r.style.setProperty('--p', (p * 360).toFixed(0) + 'deg');
    cardEl.style.setProperty('--shake', (p * p * 3.2).toFixed(2) + 'px');
    if (p >= 1) { done = true; unlockByHold(); return; }
    raf = requestAnimationFrame(tick);
  }
  function unlockByHold() {
    fired = true;
    if (cardEl) cardEl.classList.add('hold-done');
    unlockTajja();
    sfx('win');
    flash('타짜 형님 해금!');
    buzz(MT_FAST ? 5 : 30);
    toast('전설의 타짜 형님이 문을 열었습니다');
    setTimeout(() => { clearHold(); renderHome(); openTajjaStages(); }, MT_FAST ? 20 : 700);
  }
  grid.addEventListener('pointerdown', ev => {
    const c = ev.target && ev.target.closest ? ev.target.closest('.opp[data-id="tajja"]') : null;
    if (!c || done) return;
    if (ev.button != null && ev.button > 0) return;
    clearHold();
    cardEl = c; startAt = performance.now();
    c.classList.add('holding');
    c.insertAdjacentHTML('beforeend', '<span class="hold-ring"></span><span class="hold-bar"><i></i></span>');
    try { if (ev.pointerId != null && c.setPointerCapture) c.setPointerCapture(ev.pointerId); } catch (e) {}
    raf = requestAnimationFrame(tick);
  });
  const stop = () => { if (fired) { fired = false; return; } clearHold(); };
  grid.addEventListener('pointerup', stop);
  grid.addEventListener('pointercancel', stop);
  grid.addEventListener('pointerleave', stop);
}

function bindHome() {
  $('#charPick').addEventListener('click', e => {
    const b = e.target.closest('.char-opt');
    if (!b) return;
    profile.char = b.dataset.k;
    saveLS(LS_KEY.profile, profile);
    sfx('tap');
    renderHome();
  });
  $('#editNick').addEventListener('click', () => {
    sfx('tap');
    const sh = openSheet('<h3>내 닉네임</h3><p class="sub">대국에서 표시될 이름입니다. (최대 10자)</p>' +
      '<input class="inp" id="nickInp" maxlength="10" value="' + esc(profile.nick) + '" placeholder="피클맨">' +
      '<div class="btns"><button class="btn2 ghost" id="nickCancel">취소</button><button class="btn2" id="nickSave">저장</button></div>');
    const inp = $('#nickInp', sh);
    setTimeout(() => { try { inp.focus(); inp.select(); } catch (e) {} }, 60);
    $('#nickCancel', sh).addEventListener('click', () => { sfx('tap'); closeSheet(); });
    $('#nickSave', sh).addEventListener('click', () => {
      const v = inp.value.trim().slice(0, 10) || '피클맨';
      profile.nick = v;
      saveLS(LS_KEY.profile, profile);
      sfx('tap');
      closeSheet();
      renderHome();
      toast('닉네임을 ' + v + josa(v, '으로/로') + ' 저장했습니다');
    });
  });
  $('#oppGrid').addEventListener('click', e => {
    const b = e.target.closest('.opp');
    if (!b) return;
    if (settings.opp !== b.dataset.id) nextFirst = null;
    settings.opp = b.dataset.id;
    const o = OPPS.find(x => x.id === settings.opp) || OPPS[0];
    settings.diff = normDiff(o.diff);
    saveLS(LS_KEY.settings, settings);
    sfx('tap');
    renderHome();
    if (o.id !== 'magic' && o.id !== 'pudding') toast(o.name + josa(o.name, '은/는') + ' ' + DIFF_LABEL[o.diff] + ' 난이도로 대국합니다');
  });
  $('#diffPick').addEventListener('click', e => {
    const b = e.target.closest('.dchip[data-diff]');
    if (!b) return;
    const o = OPPS.find(x => x.id === settings.opp) || OPPS[0];
    if (o.id !== 'magic') { toast('난이도는 매직을 골랐을 때 바꿀 수 있습니다'); return; }
    const want = normDiff(b.dataset.diff);
    if (settings.diff === want) return;
    settings.diff = want;
    saveLS(LS_KEY.settings, settings);
    sfx('tap');
    renderHome();
    if (want === 'dosa') toast('도사 — 다 보인다, 다 보인다...');
  });
  const lvRow = $('#dosaLv');
  if (lvRow) lvRow.addEventListener('click', e => {
    const b = e.target.closest('.dchip[data-lv]');
    if (!b) return;
    settings.dosaLevel = dosaLevelOf(b.dataset.lv);
    saveLS(LS_KEY.settings, settings);
    sfx('tap');
    renderHome();
    toast('도사 수읽기 · ' + DOSA_LV_LABEL[settings.dosaLevel]);
  });
  $('#optStake').addEventListener('click', async () => {
    sfx('tap');
    const opts = [100, 500, 1000, 5000];
    const sh = openSheet('<h3>판돈</h3><p class="sub">한 점당 판돈입니다. 최종 점수 × 배수만큼 정산됩니다.</p><div class="opt-list">' +
      opts.map(v => '<button class="opt-item ' + (settings.stake === v ? 'on' : '') + '" data-v="' + v + '"><span class="t">' + fmt(v) + '원<span style="color:#a99c82"> / 점</span></span><span class="ck">✓</span></button>').join('') + '</div>');
    $$('.opt-item', sh).forEach(b => b.addEventListener('click', () => {
      settings.stake = +b.dataset.v;
      saveLS(LS_KEY.settings, settings);
      sfx('tap');
      closeSheet();
      renderHome();
    }));
  });
  $('#optBonus').addEventListener('click', () => {
    settings.bonus = !settings.bonus;
    saveLS(LS_KEY.settings, settings);
    sfx('tap');
    renderHome();
    toast('보너스 쌍피 ' + (settings.bonus ? '켜짐 (50장)' : '꺼짐 (48장)'));
  });
  $('#optSound').addEventListener('click', () => {
    settings.sound = !settings.sound;
    saveLS(LS_KEY.settings, settings);
    renderHome();
    if (settings.sound) sfx('tap');
  });
  $('#optJokbo').addEventListener('click', showJokbo);
  $('#startBtn').addEventListener('click', () => startGame());
  bindTajjaHold();
  const gate = $('#tajjaGate');
  if (gate) gate.addEventListener('click', () => { sfx('tap'); openTajjaStages(); });
  $('#resetStats').addEventListener('click', async () => {
    const r = await modal({
      title: '전적 초기화',
      sub: '전적·최고점·보유금을 처음 상태(10,000원)로 되돌립니다.',
      actions: [{ label: '초기화', value: 'yes', cls: 'red' }, { label: '취소', value: 'no', cls: 'ghost' }]
    });
    if (r === 'yes') {
      nextFirst = null;
      stats = { wins: 0, losses: 0, draws: 0, best: 0, money: 10000 };
      saveLS(LS_KEY.stats, stats);
      renderHome();
      toast('전적을 초기화했습니다');
    }
  });
}

function bindGame() {
  $('#myHand').addEventListener('click', async e => {
    const btn = e.target.closest('.hcard');
    if (!btn || !S || !S.awaiting || S.over || S.picking) return;
    const card = S.hands.me.find(c => c.id === btn.dataset.id);
    if (!card) return;
    if (card.kind === 'bomb') {
      const a = legalFor('me');
      if (!a || !a.bombIds || a.bombIds.indexOf(card.id) < 0) return;
      sfx('tap');
      submitMove({ kind: 'flip', id: card.id });
      return;
    }
    sfx('tap');
    if (card.month === 0) { submitMove({ kind: 'bonus', id: card.id }); return; }
    const ms = S.floor.filter(c => c.month === card.month);
    if (ms.length === 2) {
      /* 바닥 두 장 중 하나를 고르는 동안에는 손패·폭탄·흔들기·덱이 모두 잠긴다(겹침 방지) */
      S.picking = true;
      render();
      const chosen = await pickFloorPanel(ms, MONTH_NAMES[card.month] + ' 패가 바닥에 두 장 — 어느 것을 가져올까요?', null, { cancel: true });
      S.picking = false;
      render();
      if (!chosen) return;                       /* 취소 — 다른 수를 고른다 */
      if (!S || !S.awaiting || S.over) return;   /* 그새 판이 넘어갔으면 버린다 */
      if (!S.hands.me.some(c => c.id === card.id)) return;   /* 이미 없어진 패면 내지 않는다 */
      submitMove({ kind: 'card', id: card.id, pick: chosen.id });
      return;
    }
    submitMove({ kind: 'card', id: card.id });
  });
  $('#btnShake').addEventListener('click', () => {
    if (!S || !S.awaiting || S.picking || !canShake('me')) return;
    sfx('tap');
    const ms = shakeMonths('me');
    if (ms.length <= 1) { submitMove({ kind: 'shake', month: ms[0] }); return; }
    const body = '<div class="opt-list">' + ms.map(m => '<button class="opt-item" data-m="' + m + '"><span class="t">' + MONTH_NAMES[m] + '<small>같은 월 3장을 보여 주고 ×2</small></span><span class="pr">흔들</span></button>').join('') + '</div>';
    const sh = openSheet('<h3>흔들기</h3><p class="sub">손에 같은 월 3장이 있습니다. 어떤 달을 흔들까요?</p>' + body);
    $$('.opt-item', sh).forEach(b => b.addEventListener('click', () => {
      sfx('tap'); closeSheet();
      submitMove({ kind: 'shake', month: +b.dataset.m });
    }));
  });
  $('#btnBomb').addEventListener('click', async () => {
    if (!S || !S.awaiting || S.picking) return;
    const opts = bombOptions();
    if (!opts.length) return;
    sfx('tap');
    if (opts.length === 1) { submitMove({ kind: 'bomb', month: opts[0].month }); return; }
    const body = '<div class="opt-list">' + opts.map(o => '<button class="opt-item" data-m="' + o.month + '"><span class="t">' + MONTH_NAMES[o.month] + '<small>' + (o.type === 'bomb' ? '손 3장 + 바닥 1장' : '손 2장 + 바닥 2장') + '</small></span><span class="pr">' + (o.type === 'bomb' ? '폭탄' : '수류탄') + '</span></button>').join('') + '</div>';
    const sh = openSheet('<h3>폭탄 · 수류탄</h3><p class="sub">네 장을 모두 먹고 상대 피 1장을 가져옵니다. 폭탄은 ×2 배수에 폭탄 패 2장, 수류탄은 폭탄 패 1장이 생기며, 쓴 그 차례의 더미 한 장도 낸 사람이 직접 뒤집습니다. 그 패로 다음 차례에는 손패를 내지 않고 더미만 뒤집습니다.</p>' + body);
    $$('.opt-item', sh).forEach(b => b.addEventListener('click', () => {
      sfx('tap'); closeSheet();
      submitMove({ kind: 'bomb', month: +b.dataset.m });
    }));
  });
  $('#deck').addEventListener('click', () => {
    if (!S || !S.awaiting || S.over || S.picking) return;
    const a = legalFor('me');
    if (!a || !a.flipOnly) return;
    sfx('tap');
    submitMove({ kind: 'flip', id: a.bombIds[0] });
  });
  $('#btnJokbo').addEventListener('click', showJokbo);
  $('#btnHint').addEventListener('click', askHint);
  $('#btnJokbo2').addEventListener('click', showJokbo);
  $('#btnSound').addEventListener('click', () => {
    settings.sound = !settings.sound;
    saveLS(LS_KEY.settings, settings);
    $('#btnSound').textContent = settings.sound ? '🔊' : '🔇';
    if (settings.sound) sfx('tap');
    toast('소리 ' + (settings.sound ? 'ON' : 'OFF'));
  });
  $('#btnQuit').addEventListener('click', async () => {
    if (!S || S.over) { goHome(); return; }
    const r = await modal({
      title: '대국을 그만둘까요?',
      sub: '진행 중인 판은 사라지고, 판돈은 정산되지 않습니다.',
      actions: [{ label: '계속하기', value: 'no', cls: 'ghost' }, { label: '나가기', value: 'yes', cls: 'red' }]
    });
    if (r === 'yes') {
      if (S && S.awaiting && moveResolver) {
        const f = moveResolver;
        S.awaiting = false;
        moveResolver = null;
        f({ kind: 'quit' });
      }
      goHome();
    }
  });
}

/* ---------------- 시작 ---------------- */
bindHome();
bindGame();
renderHome();
updateLogUi();
(function preloadCards() {
  MATGO.PAK.forEach(p => { const im = new Image(); im.src = 'cards/' + p[3] + '.png'; });
  ['bonus1', 'bonus2'].forEach(a => { const im = new Image(); im.src = 'cards/' + a + '.png'; });
})();
window.addEventListener('resize', () => { if (S && !$('#game').classList.contains('hidden')) { layoutOverlap($('#myHand')); layoutOverlap($('#aiHand')); fitZones($('#aiCap')); fitZones($('#myCap')); if (!FXT) fitFloor(); } });
