/* =====================================================================
   피클 맞고 — 규칙 엔진 (DOM 비의존)
   한게임 신맞고 표준 룰
     · 각자 10장 + 바닥 8장 + 더미, 7점부터 고/스톱
     · 손패 한 장 내고 더미 한 장 뒤집기, 같은 월끼리만 먹는다
     · 바닥 같은 월 2장이면 하나를 골라 두 장, 3장(뻑 더미)이면 네 장 전부
     · 뻑·자뻑·쪽·따닥·판쓰리·폭탄·수류탄·흔들기·총통·3뻑
     · 폭탄(3장+바닥1장)을 내면 낸 3장 대신 손패에 '폭탄 패'(뒤집기 전용) 2장이 생기고,
       수류탄(2장+바닥2장)이면 1장이 생긴다. 폭탄 패는 손패를 내지 않고 더미만 뒤집는다.
     · 보너스패(쌍피): 손에서 내면 먹은 피로 가고 더미에서 한 장 받아 같은 차례 계속,
       뒤집혀 나오면 먹고 한 장 더 뒤집는다
     · 폭탄·수류탄을 쓴 차례에도 그 차례의 더미 1장은 낸 사람이 직접 뒤집는다
     · 판쓸이는 턴이 최종 종료될 때(finishTurn) 바닥·뻑 더미가 모두 비어 있으면 판정한다
     · 쌍피 분류: 11월 오동 쌍피(m11-02) · 12월 비 쌍피(m12-04) · 보너스 쌍피 2장 — 각 피 2장
     · 국진(m09-01): 먹은 직후 열끗 1장 / 쌍피(피 2장) 중 하나로 정한다(피클 룰)
       정하기 전까지는 열끗으로 세며, S.pending(kind:'gukjin')으로 선택을 요구한다
     · 첫뻑 7점은 자기 첫 패 내기 차례에 난 뻑에만. 판쓸이는 마지막 손패 턴이면 피를 뺏지 않는다
   이 파일은 화면 없이 그대로 돌아간다(자동 대국 검증용).
   ===================================================================== */
(function (root) {
  'use strict';

  var MONTH_NAMES = ['보너스', '송학', '매조', '벚꽃', '흑싸리', '난초', '모란', '홍싸리', '공산명월', '국화', '단풍', '오동', '비'];
  var KIND_NAMES = { gwang: '광', yeol: '열끗', tti: '띠', pi: '피', double: '쌍피', bomb: '폭탄 패' };
  var DAN_NAMES = { hong: '홍단', cheong: '청단', cho: '초단' };

  /* 월, 종류, 단, 도안 파일 — 표준 화투 48장 */
  var PAK = [
    [1, 'gwang', null, 'm01-01'], [1, 'tti', 'hong', 'm01-02'], [1, 'pi', null, 'm01-03'], [1, 'pi', null, 'm01-04'],
    [2, 'yeol', null, 'm02-01'], [2, 'tti', 'hong', 'm02-02'], [2, 'pi', null, 'm02-03'], [2, 'pi', null, 'm02-04'],
    [3, 'gwang', null, 'm03-01'], [3, 'tti', 'hong', 'm03-02'], [3, 'pi', null, 'm03-03'], [3, 'pi', null, 'm03-04'],
    [4, 'yeol', null, 'm04-01'], [4, 'tti', 'cho', 'm04-02'], [4, 'pi', null, 'm04-03'], [4, 'pi', null, 'm04-04'],
    [5, 'yeol', null, 'm05-01'], [5, 'tti', 'cho', 'm05-02'], [5, 'pi', null, 'm05-03'], [5, 'pi', null, 'm05-04'],
    [6, 'yeol', null, 'm06-01'], [6, 'tti', 'cheong', 'm06-02'], [6, 'pi', null, 'm06-03'], [6, 'pi', null, 'm06-04'],
    [7, 'yeol', null, 'm07-01'], [7, 'tti', 'cho', 'm07-02'], [7, 'pi', null, 'm07-03'], [7, 'pi', null, 'm07-04'],
    [8, 'gwang', null, 'm08-01'], [8, 'yeol', null, 'm08-02'], [8, 'pi', null, 'm08-03'], [8, 'pi', null, 'm08-04'],
    [9, 'yeol', null, 'm09-01'], [9, 'tti', 'cheong', 'm09-02'], [9, 'pi', null, 'm09-03'], [9, 'pi', null, 'm09-04'],
    [10, 'yeol', null, 'm10-01'], [10, 'tti', 'cheong', 'm10-02'], [10, 'pi', null, 'm10-03'], [10, 'pi', null, 'm10-04'],
    [11, 'gwang', null, 'm11-01'], [11, 'double', null, 'm11-02'], [11, 'pi', null, 'm11-03'], [11, 'pi', null, 'm11-04'],
    [12, 'gwang', null, 'm12-01'], [12, 'yeol', null, 'm12-02'], [12, 'tti', null, 'm12-03'], [12, 'double', null, 'm12-04']
  ];

  function buildDeck(withBonus) {
    var d = PAK.map(function (p) { return { id: p[3], month: p[0], kind: p[1], tti: p[2], art: p[3] }; });
    if (withBonus !== false) {
      d.push({ id: 'bonus1', month: 0, kind: 'double', tti: null, art: 'bonus1' });
      d.push({ id: 'bonus2', month: 0, kind: 'double', tti: null, art: 'bonus2' });
    }
    return d;
  }
  function shuffle(a, rng) {
    rng = rng || Math.random;
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function other(p) { return p === 'me' ? 'ai' : 'me'; }
  function remove(arr, x) { var i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); return arr; }
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function isBomb(c) { return !!c && c.kind === 'bomb'; }
  /* 보너스 쌍피(월 0)만 손에서 내는 보너스패 — 11·12월 쌍피는 일반 패처럼 낸다 */
  function isBonus(c) { return !!c && c.month === 0 && c.kind === 'double'; }
  var GUKJIN_ID = 'm09-01';
  function isGukjin(c) { return !!c && c.id === GUKJIN_ID; }
  function isDoublePi(c) { return !!c && (c.kind === 'double' || c.gukjinAs === 'double'); }
  function realCards(hand) { return (hand || []).filter(function (c) { return c.kind !== 'bomb'; }); }
  function realCount(S, p) { return realCards(S.hands[p]).length; }
  function handKey(c) { return c.kind === 'bomb' ? 100 : (c.month === 0 ? 99 : c.month); }
  function sortHand(a) { a.sort(function (x, y) { return (handKey(x) - handKey(y)) || String(x.id).localeCompare(String(y.id)); }); }
  function cardName(c) { return c ? (c.kind === 'bomb' ? '폭탄 패' : c.month === 0 ? '보너스 쌍피' : MONTH_NAMES[c.month] + ' ' + KIND_NAMES[c.kind] + (c.gukjinAs === 'double' ? ' (쌍피)' : '')) : ''; }

  /* ---------------- 점수 ---------------- */
  function piCount(cards) {
    var n = 0;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.gukjinAs === 'double') n += 2;        /* 국진을 쌍피로 쓴 경우 */
      else if (c.kind === 'double') n += 2;       /* 11월·12월·보너스 쌍피 */
      else if (c.kind === 'pi') n += 1;
    }
    return n;
  }
  function scoreDetail(cards) {
    cards = cards || [];
    var gwang = [], yeol = [], tti = [];
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      if (c.gukjinAs === 'double') continue;                 /* 국진 쌍피 — 피로만 센다(중복 집계 없음) */
      if (c.kind === 'gwang') gwang.push(c);
      else if (c.kind === 'yeol') yeol.push(c);
      else if (c.kind === 'tti') tti.push(c);
    }
    var pi = piCount(cards);
    var gwangPts = 0;
    if (gwang.length === 5) gwangPts = 15;
    else if (gwang.length === 4) gwangPts = 4;
    else if (gwang.length === 3) gwangPts = gwang.some(function (c) { return c.month === 12; }) ? 2 : 3;
    var yeolPts = yeol.length >= 5 ? yeol.length - 4 : 0;
    var godori = [2, 4, 8].every(function (m) { return yeol.some(function (c) { return c.month === m; }); });
    var godoriPts = godori ? 5 : 0;
    var ttiPts = tti.length >= 5 ? tti.length - 4 : 0;
    var dans = ['hong', 'cheong', 'cho'].map(function (col) {
      var n = 0;
      for (var i = 0; i < tti.length; i++) if (tti[i].tti === col) n++;
      return { col: col, n: n, done: n === 3 };
    });
    var danPts = 0;
    for (var i = 0; i < dans.length; i++) if (dans[i].done) danPts += 3;
    var piPts = pi >= 10 ? pi - 9 : 0;
    return {
      gwang: gwang, gwangPts: gwangPts, yeol: yeol, yeolPts: yeolPts,
      godori: godori, godoriPts: godoriPts, tti: tti, ttiPts: ttiPts,
      dans: dans, danPts: danPts, pi: pi, piPts: piPts,
      total: gwangPts + yeolPts + godoriPts + ttiPts + danPts + piPts
    };
  }
  function multListOf(S, p) {
    var w = scoreDetail(S.captured[p]);
    var l = scoreDetail(S.captured[other(p)]);
    var list = [];
    if (w.yeol.length >= 7) list.push(['멍따', 2]);
    if (S.shakeN[p] > 0) list.push(['흔들기' + (S.shakeN[p] > 1 ? '×' + S.shakeN[p] : ''), Math.pow(2, S.shakeN[p])]);
    if (S.bombN[p] > 0) list.push(['폭탄' + (S.bombN[p] > 1 ? '×' + S.bombN[p] : ''), Math.pow(2, S.bombN[p])]);
    if (w.gwangPts > 0 && l.gwang.length === 0) list.push(['광박', 2]);
    if (w.piPts > 0 && l.pi >= 1 && l.pi <= 7) list.push(['피박', 2]);
    if (S.go[other(p)] > 0) list.push(['독박', 2]);
    return list;
  }

  /* ---------------- 국면 만들기 ---------------- */
  function createGame(opt) {
    opt = opt || {};
    var bonusOn = opt.bonus !== false;
    var rng = opt.rng || Math.random;
    var first = (opt.first === 'me' || opt.first === 'ai') ? opt.first : (rng() < 0.5 ? 'me' : 'ai');
    var S = null, guard = 0;
    while (!S && guard++ < 400) {
      var deck = shuffle(buildDeck(bonusOn), rng);
      var hands = { me: [], ai: [] };
      for (var i = 0; i < 10; i++) { hands.me.push(deck.pop()); hands.ai.push(deck.pop()); }
      var floor = [], bonusCards = [], g2 = 0;
      while (floor.length < 8 && deck.length && g2++ < 200) {
        var c = deck.pop();
        if (isBonus(c)) { bonusCards.push(c); continue; }
        floor.push(c);
      }
      var cnt = {};
      floor.forEach(function (x) { cnt[x.month] = (cnt[x.month] || 0) + 1; });
      var four = 0;
      for (var k in cnt) if (cnt[k] >= 4) four = +k;
      S = {
        deck: deck, floor: floor, hands: hands,
        captured: { me: [], ai: [] }, peoks: [],
        peokCount: { me: 0, ai: 0 }, peokStreak: 0, peokStack: { me: 0, ai: 0 },
        gukjinMode: { me: null, ai: null },
        shakeN: { me: 0, ai: 0 }, bombN: { me: 0, ai: 0 },
        bonusPts: { me: 0, ai: 0 }, peokPts: { me: 0, ai: 0 }, ttadakPts: { me: 0, ai: 0 },
        ttadakDone: false, peok3Consecutive: false, chongtongType: null,
        bombCardSeq: 0,
        go: { me: 0, ai: 0 }, scoreAtGo: { me: 0, ai: 0 },
        played: { me: 0, ai: 0 },
        turn: first, turnNo: 1, first: first,
        over: false, overReason: null, winner: null,
        chongtong: null, result: null, pending: null,
        bonusOn: bonusOn, log: []
      };
      /* 바닥에 깔린 보너스패는 선이 가져가고 더미에서 한 장 보충한다 */
      for (var b = 0; b < bonusCards.length; b++) S.captured[first].push(bonusCards[b]);
      /* 바닥에 한 달 세 장은 뻑 더미로 */
      for (var mk in cnt) {
        if (cnt[mk] === 3) {
          var m = +mk;
          var three = S.floor.filter(function (x) { return x.month === m; });
          S.floor = S.floor.filter(function (x) { return x.month !== m; });
          S.peoks.push({ month: m, cards: three, by: null, turn: 0 });
        }
      }
      /* 총통 — 처음 받은 손패에 한 달 네 장. 양쪽 모두면 선이 이긴다 */
      var chong = ['me', 'ai'].filter(function (p) { return !!monthCount(hands[p], 4); });
      if (chong.length) {
        var cw = chong.length === 2 ? (first === 'me' || first === 'ai' ? first : chong[0]) : chong[0];
        S.over = true; S.overReason = 'chongtong'; S.chongtong = cw; S.winner = cw; S.chongtongType = 'hand';
      } else if (four) {
        /* 바닥 총통 — 바닥에 한 달 네 장이 깔리면 즉시 종료, 선의 승리(한게임 신맞고) */
        S.over = true; S.overReason = 'chongtong'; S.chongtong = first; S.winner = first; S.chongtongType = 'floor';
        S.floorChongtong = four;
      }
    }
    if (!S) throw new Error('createGame failed');
    return S;
  }
  function monthCount(cards, n) {
    var cnt = {};
    for (var i = 0; i < cards.length; i++) {
      var m = cards[i].month;
      if (!m) continue;
      cnt[m] = (cnt[m] || 0) + 1;
      if (cnt[m] >= n) return m;
    }
    return 0;
  }

  /* ---------------- 폭탄 패 ---------------- */
  function makeBombCard(S) {
    S.bombCardSeq++;
    return { id: 'bx' + S.bombCardSeq, month: 0, kind: 'bomb', tti: null, art: null };
  }

  /* ---------------- 합법 수 ---------------- */
  function shakeMonths(S, p) {
    if (S.played[p] > 0 || S.shakeN[p] > 0) return [];   /* 한 판에 한 번 */
    var cnt = {}, order = [];
    S.hands[p].forEach(function (c) {
      if (!c.month) return;
      if (!cnt[c.month]) { cnt[c.month] = 0; order.push(c.month); }
      cnt[c.month]++;
    });
    return order.filter(function (m) {
      if (cnt[m] < 3) return false;
      if (S.floor.some(function (x) { return x.month === m; })) return false;   /* 바닥에 그 달이 있으면 폭탄 쪽 */
      if (S.peoks.some(function (x) { return x.month === m; })) return false;
      return true;
    });
  }
  /* 폭탄(손 3 + 바닥 1) / 수류탄(손 2 + 바닥 2) */
  function bombChoices(S, p) {
    var cnt = {};
    S.hands[p].forEach(function (c) { if (c.month) cnt[c.month] = (cnt[c.month] || 0) + 1; });
    var out = [];
    Object.keys(cnt).map(Number).forEach(function (m) {
      if (S.peoks.some(function (x) { return x.month === m; })) return;
      var onFloor = S.floor.filter(function (c) { return c.month === m; }).length;
      var inHand = cnt[m];
      if (inHand >= 3 && onFloor === 1) out.push({ month: m, type: 'bomb', take: 3, steal: 1, make: 2, mult: 2 });
      else if (inHand === 2 && onFloor === 2) out.push({ month: m, type: 'nade', take: 2, steal: 1, make: 1, mult: 1 });
    });
    return out;
  }
  function bombMonths(S, p) {   /* 호환용 */
    return bombChoices(S, p).map(function (b) { return b.month; });
  }
  function legalActions(S, p) {
    if (!S || S.over || S.pending || S.turn !== p) return null;
    var hand = S.hands[p];
    var bombs = hand.filter(isBomb);
    var out = { pass: false, cards: [], bonus: [], bombIds: [], shake: [], bomb: [], hand: hand.length, flipOnly: false };
    /* 폭탄 패는 반드시 먼저 쓴다 — 손패를 내지 않고 더미만 뒤집는 차례 */
    if (bombs.length) { out.flipOnly = true; out.bombIds = bombs.map(function (c) { return c.id; }); return out; }
    if (!hand.length) { out.pass = true; out.stuck = true; return out; }
    hand.forEach(function (c) {
      if (isBonus(c)) out.bonus.push(c.id);
      else if (c.kind !== 'bomb') out.cards.push(c.id);
    });
    out.shake = shakeMonths(S, p);
    out.bomb = bombChoices(S, p);
    return out;
  }

  /* ---------------- 진행 ---------------- */
  function peekFlip(S) {
    for (var i = S.deck.length - 1; i >= 0; i--) {
      if (!isBonus(S.deck[i])) return S.deck[i];
    }
    return null;
  }
  /* 상대 피 한 장(또는 두 장) 뺏기 — 일반 피 우선, 없을 때만 쌍피(피 2장) */
  function steal(S, from, to, n, ev, tag, st) {
    var got = 0;
    for (var k = 0; k < n; k++) {
      var arr = S.captured[from], idx = -1, i;
      for (i = 0; i < arr.length; i++) if (arr[i].kind === 'pi') { idx = i; break; }
      if (idx < 0) for (i = 0; i < arr.length; i++) if (isDoublePi(arr[i]) && !isBonus(arr[i])) { idx = i; break; }
      if (idx < 0) for (i = 0; i < arr.length; i++) if (isDoublePi(arr[i])) { idx = i; break; }
      if (idx < 0) break;
      var c = arr.splice(idx, 1)[0];
      S.captured[to].push(c);
      ev.push({ k: 'steal', from: from, to: to, card: c, tag: tag || '' });
      got++;
    }
    if (got && st) st.stoleThisTurn = true;
    return got;
  }
  function move(ev, card, to, p, extra) {
    var e = { k: 'move', card: card, to: to, p: p };
    if (extra) for (var key in extra) e[key] = extra[key];
    ev.push(e);
  }
  function tag(ev, p, text) { ev.push({ k: 'tag', p: p, tag: text }); }

  /* 뻑 보너스 — 첫뻑 7 · 2연뻑 14 · 3연뻑 21점 상당
     첫뻑 7점은 '자기 첫 패 내기 차례'에 난 뻑에만 준다. 두 번째 이후 차례의 첫 뻑은 0점.
     연속 뻑은 플레이어별로 센다(같은 사람이 자기 차례마다 연달아 뻑). */
  function awardPeokBonus(S, p, st) {
    var stack = S.peokStack || (S.peokStack = { me: 0, ai: 0 });
    var n = Math.min(3, (stack[p] || 0) + 1);
    stack[p] = n;
    S.peokStreak = n;
    var pts, label;
    if (n === 1) {
      pts = st.firstTurn ? 7 : 0;
      label = st.firstTurn ? '첫뻑' : '뻑';
    } else {
      pts = n === 2 ? 14 : 21;
      label = n + '연뻑';
    }
    if (pts > 0) {
      S.bonusPts[p] += pts;
      S.peokPts[p] += pts;
    }
    st.events.push({ k: 'bonus', p: p, pts: pts, label: label, firstTurn: !!st.firstTurn, stack: n });
    st.madePeok = true;
    return n;
  }
  function awardTtadakBonus(S, p, st) {
    if (S.ttadakDone) return;
    S.ttadakDone = true;
    S.bonusPts[p] += 7;
    S.ttadakPts[p] += 7;
    st.events.push({ k: 'bonus', p: p, pts: 7, label: '첫 따닥' });
  }

  function finishTurn(S, p, st) {
    if (S.over) { st.endTurn = true; return; }
    if (!st.madePeok) { if (S.peokStack) S.peokStack[p] = 0; S.peokStreak = 0; }
    awardSweep(S, p, st);
    st.endTurn = true;
  }
  /* 판쓰리(쓸) — 턴이 최종 종료되는 시점(finishTurn)에만 판정한다.
     보너스패 추가 뒤집기·바닥패 선택(resolvePick)까지 모두 끝난 뒤
     바닥이 비어 있고 뻑 더미도 없을 때만 판쓸이로 본다.
     중간(뒤집기 직후 등)에는 판정하지 않는다 — 손패로 바닥을 잠깐 비웠어도
     뒤집은 패가 바닥에 남으면 판쓸이가 아니다.
     쪽·따닥·뻑 먹기로 같은 수에 이미 피를 뺐어도 바닥을 다 비웠으면 판쓸이 피를 더 뺏는다.
     한 턴에 판쓸이가 두 번 겹치는 것만 막는다(sweptThisTurn).
     피클 룰: 마지막 손패 턴(이번 수 뒤 손패 0장이고 쓸 수 있는 폭탄 패도 없음)의 판쓸이는
     바닥 패만 먹고 상대 피는 뺏지 않는다. */
  function isLastHandTurn(S, p) {
    if (realCount(S, p) !== 0) return false;
    var canBomb = S.hands[p].some(isBomb) && S.deck.length > 0;
    return !canBomb;
  }
  function awardSweep(S, p, st) {
    if (S.over || !st.tookFloor || st.sweptThisTurn) return;
    if (S.floor.length !== 0 || S.peoks.length !== 0) return;
    st.sweptThisTurn = true;
    if (isLastHandTurn(S, p)) {
      st.sweepLast = true;
      st.events.push({ k: 'tag', p: p, tag: '판쓸이', last: true });
      return;
    }
    var got = steal(S, other(p), p, 1, st.events, 'sweep', st);
    if (got) tag(st.events, p, '판쓸이');
  }

  function flipPhase(S, p, st, ctx) {
    ctx = ctx || {};
    var ev = st.events, card = null, guard = 0;
    while (S.deck.length && guard++ < 12) {
      card = S.deck.pop();
      ev.push({ k: 'draw', p: p, card: card });
      if (isBonus(card)) {
        S.captured[p].push(card);
        move(ev, card, 'cap', p, { fromDeck: true, bonus: true });
        tag(ev, p, '보너스');
        card = null;
        continue;
      }
      break;
    }
    if (!card) return;

    /* 뻑: 손패 + 바닥 1장이 만든 세 장에 뒤집은 패까지 = 세 장이 바닥에 남는다 */
    if (ctx.mergePeok != null && card.month === ctx.mergePeok) {
      var pile = null;
      for (var i = 0; i < S.peoks.length; i++) if (S.peoks[i].month === ctx.mergePeok) pile = S.peoks[i];
      if (pile) {
        pile.cards.push(card);
        move(ev, card, 'peok', p, { fromDeck: true });
        tag(ev, p, '뻑');
        return;
      }
    }
    /* 따닥: 바닥 2장 + 손패 + 뒤집은 패 = 네 장 모두 */
    if (ctx.mergeTtadak != null && card.month === ctx.mergeTtadak) {
      S.captured[p].push(card);
      move(ev, card, 'cap', p, { fromDeck: true });
      var tg = steal(S, other(p), p, 1, ev, 'ttadak', st);
      awardTtadakBonus(S, p, st);
      tag(ev, p, '따닥');
      return;
    }
    resolveFlip(S, p, st, card, null);
  }

  function resolveFlip(S, p, st, card, chosen) {
    var ev = st.events;
    /* 뒤집은 패가 뻑 더미의 네 번째 장이면 네 장을 모두 먹는다 */
    var pile = null, pi0;
    for (pi0 = 0; pi0 < S.peoks.length; pi0++) if (S.peoks[pi0].month === card.month) pile = S.peoks[pi0];
    if (pile) {
      S.peoks = S.peoks.filter(function (x) { return x !== pile; });
      S.captured[p].push(card);
      S.captured[p].push.apply(S.captured[p], pile.cards);
      st.tookFloor = true;
      move(ev, card, 'cap', p, { fromDeck: true });
      pile.cards.forEach(function (c) { move(ev, c, 'cap', p); });
      var self2 = pile.by === p;
      steal(S, other(p), p, self2 ? 2 : 1, ev, self2 ? 'jappeok' : 'peokeat', st);
      tag(ev, p, self2 ? '자뻑' : '뻑 먹기');
      return;
    }
    var matches = S.floor.filter(function (c) { return c.month === card.month; });
    if (!matches.length) {
      card.by = null; card.turn = S.turnNo;
      S.floor.push(card);
      move(ev, card, 'floor', p, { fromDeck: true });
      return;
    }
    if (matches.length === 1) {
      var m = matches[0];
      var jok = (m.by === p && m.turn === S.turnNo);
      remove(S.floor, m);
      S.captured[p].push(card); S.captured[p].push(m);
      st.tookFloor = true;
      move(ev, card, 'cap', p, { fromDeck: true });
      move(ev, m, 'cap', p);
      if (jok) { steal(S, other(p), p, 1, ev, 'jok', st); tag(ev, p, '쪽'); }
      return;
    }
    if (matches.length === 2) {
      var ch = chosen;
      if (!ch) {
        if (st.auto) ch = st.auto(matches, 'flip', S, p);
        else {
          S.pending = { p: p, kind: 'pickFlip', cards: matches.slice(), flipCard: card };
          st.pending = S.pending;
          return;
        }
      }
      remove(S.floor, ch);
      S.captured[p].push(card); S.captured[p].push(ch);
      st.tookFloor = true;
      move(ev, card, 'cap', p, { fromDeck: true });
      move(ev, ch, 'cap', p);
      return;
    }
    /* 바닥 세 장(뻑 더미) 먹기 */
    var four = matches.slice();
    four.forEach(function (c) { remove(S.floor, c); });
    S.captured[p].push(card);
    S.captured[p].push.apply(S.captured[p], four);
    st.tookFloor = true;
    move(ev, card, 'cap', p, { fromDeck: true });
    four.forEach(function (c) { move(ev, c, 'cap', p); });
    steal(S, other(p), p, 1, ev, 'peokeat', st);
    tag(ev, p, '뻑 먹기');
  }

  function resolveHand(S, p, card, pickId, st) {
    var ev = st.events, M = card.month, opp = other(p);
    var pile = null, i;
    for (i = 0; i < S.peoks.length; i++) if (S.peoks[i].month === M) pile = S.peoks[i];

    /* --- 뻑 더미에 네 번째 장 --- */
    if (pile) {
      remove(S.hands[p], card);
      S.peoks = S.peoks.filter(function (x) { return x !== pile; });
      S.captured[p].push(card);
      S.captured[p].push.apply(S.captured[p], pile.cards);
      st.tookFloor = true;
      move(ev, card, 'cap', p);
      pile.cards.forEach(function (c) { move(ev, c, 'cap', p); });
      var self = pile.by === p;
      steal(S, opp, p, self ? 2 : 1, ev, self ? 'jappeok' : 'peokeat', st);
      tag(ev, p, self ? '자뻑' : '뻑 먹기');
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return;
    }

    var matches = S.floor.filter(function (c) { return c.month === M; });
    var fcard = peekFlip(S);

    /* --- 바닥에 같은 월 없음 --- */
    if (!matches.length) {
      card.by = p; card.turn = S.turnNo;
      remove(S.hands[p], card);
      S.floor.push(card);
      move(ev, card, 'floor', p);
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return;
    }

    /* --- 바닥 1장 --- */
    if (matches.length === 1) {
      if (fcard && fcard.month === M) {
        /* 뻑: 낸 패 + 바닥 1장 + 뒤집은 패 = 세 장이 바닥에 남는다 */
        remove(S.hands[p], card);
        remove(S.floor, matches[0]);
        S.peoks.push({ month: M, cards: [card, matches[0]], by: p, turn: S.turnNo });
        S.peokCount[p]++;
        st.tookFloor = true;
        move(ev, card, 'peok', p);
        move(ev, matches[0], 'peok', p);
        flipPhase(S, p, st, { mergePeok: M });
        var stack = awardPeokBonus(S, p, st);
        if (S.peokCount[p] >= 3 && !S.over) {
          S.over = true; S.overReason = 'peok3'; S.winner = p;
          S.peok3Consecutive = (stack >= 3);   /* 3연뻑이면 49점, 아니면 7점 */
          tag(ev, p, S.peok3Consecutive ? '3연뻑' : '3뻑');
        }
        if (!st.pending) finishTurn(S, p, st);
        return;
      }
      remove(S.hands[p], card);
      remove(S.floor, matches[0]);
      S.captured[p].push(card); S.captured[p].push(matches[0]);
      st.tookFloor = true;
      move(ev, card, 'cap', p);
      move(ev, matches[0], 'cap', p);
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return;
    }

    /* --- 바닥 2장 --- */
    if (matches.length === 2) {
      if (fcard && fcard.month === M) {
        /* 따닥: 네 장 모두 */
        remove(S.hands[p], card);
        matches.forEach(function (c) { remove(S.floor, c); });
        S.captured[p].push(card);
        S.captured[p].push.apply(S.captured[p], matches);
        st.tookFloor = true;
        move(ev, card, 'cap', p);
        matches.forEach(function (c) { move(ev, c, 'cap', p); });
        flipPhase(S, p, st, { mergeTtadak: M });
        if (!st.pending) finishTurn(S, p, st);
        return;
      }
      var chosen = null;
      if (pickId) { for (i = 0; i < matches.length; i++) if (matches[i].id === pickId) chosen = matches[i]; }
      if (!chosen) {
        if (st.auto) chosen = st.auto(matches, 'hand', S, p);
        else chosen = matches[0];
      }
      remove(S.hands[p], card);
      remove(S.floor, chosen);
      S.captured[p].push(card); S.captured[p].push(chosen);
      st.tookFloor = true;
      move(ev, card, 'cap', p);
      move(ev, chosen, 'cap', p);
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return;
    }

    /* --- 바닥 3장(뻑 더미) --- */
    remove(S.hands[p], card);
    var three = matches.slice();
    three.forEach(function (c) { remove(S.floor, c); });
    S.captured[p].push(card);
    S.captured[p].push.apply(S.captured[p], three);
    st.tookFloor = true;
    move(ev, card, 'cap', p);
    three.forEach(function (c) { move(ev, c, 'cap', p); });
    steal(S, opp, p, 1, ev, 'peokeat', st);
    tag(ev, p, '뻑 먹기');
    flipPhase(S, p, st, {});
    if (!st.pending) finishTurn(S, p, st);
  }

  function play(S, p, action, opt) {
    var st = {
      events: [], p: p, auto: (opt && opt.autoPick) || null,
      endTurn: false, pending: null, tookFloor: false, madePeok: false,
      stoleThisTurn: false, sweptThisTurn: false
    };
    if (!S || S.over || S.pending || S.turn !== p || !action) return st;
    var ev = st.events;

    if (action.type === 'shake') {
      var ms = shakeMonths(S, p);
      if (!ms.length) return st;
      var m = (action.month != null && ms.indexOf(+action.month) >= 0) ? +action.month : ms[0];
      S.shakeN[p]++;
      ev.push({ k: 'shake', p: p, month: m });
      return st;   /* 흔들기는 선언 — 같은 차례에 계속 패를 낸다 */
    }

    if (action.type === 'bonus') {
      var bc = byId(S.hands[p], action.id);
      if (!bc || !isBonus(bc)) return st;
      remove(S.hands[p], bc);
      S.captured[p].push(bc);
      move(ev, bc, 'cap', p, { bonus: true });
      tag(ev, p, '보너스');
      if (S.deck.length) {
        var nc = S.deck.pop();
        S.hands[p].push(nc); sortHand(S.hands[p]);
        ev.push({ k: 'draw', p: p, card: nc, toHand: true });
        move(ev, nc, 'hand', p, { fromDeck: true, toHand: true });
      }
      if (!realCount(S, p)) { S.turnNo++; flipPhase(S, p, st, {}); if (!st.pending) finishTurn(S, p, st); }
      return st;   /* 보너스패를 내면 차례가 이어진다 */
    }

    if (action.type === 'flip') {
      /* 폭탄 패 — 손패를 내지 않고 더미만 한 장 뒤집는다 */
      var bomb = byId(S.hands[p], action.id);
      if (!bomb || bomb.kind !== 'bomb') return st;
      remove(S.hands[p], bomb);
      ev.push({ k: 'useBomb', p: p, card: bomb });
      S.turnNo++;
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return withGukjin(S, p, st);
    }

    if (action.type === 'pass') {
      S.turnNo++;
      ev.push({ k: 'pass', p: p });
      flipPhase(S, p, st, {});
      if (!st.pending) finishTurn(S, p, st);
      return withGukjin(S, p, st);
    }

    if (action.type === 'bomb') {
      var bm = +action.month;
      var choice = null, k;
      var list = bombChoices(S, p);
      for (k = 0; k < list.length; k++) if (list[k].month === bm) choice = list[k];
      if (!choice) return st;
      var mine = S.hands[p].filter(function (c) { return c.month === bm; });
      var onFloor = S.floor.filter(function (c) { return c.month === bm; });
      if (mine.length < choice.take || onFloor.length < (choice.type === 'bomb' ? 1 : 2)) return st;
      S.turnNo++;
      var take = mine.slice(0, choice.take);
      var grab = onFloor.slice(0, choice.type === 'bomb' ? 1 : 2);
      take.forEach(function (c) { remove(S.hands[p], c); });
      grab.forEach(function (c) { remove(S.floor, c); });
      S.captured[p].push.apply(S.captured[p], take);
      S.captured[p].push.apply(S.captured[p], grab);
      if (choice.type === 'bomb') S.bombN[p]++;
      for (k = 0; k < choice.make; k++) S.hands[p].push(makeBombCard(S));
      sortHand(S.hands[p]);
      S.played[p] = 1;
      st.tookFloor = true;
      take.forEach(function (c) { move(ev, c, 'cap', p); });
      grab.forEach(function (c) { move(ev, c, 'cap', p); });
      ev.push({ k: 'bomb', p: p, month: bm, type: choice.type });
      steal(S, other(p), p, 1, ev, choice.type === 'bomb' ? 'bomb' : 'nade', st);
      /* 폭탄·수류탄을 쓴 차례에도 그 차례의 더미 1장은 낸 사람이 직접 뒤집는다 */
      flipPhase(S, p, st, {});
      ev.push({ k: 'bombcard', p: p, n: choice.make });
      if (!st.pending) finishTurn(S, p, st);
      return withGukjin(S, p, st);
    }

    if (action.type === 'card') {
      var card = byId(S.hands[p], action.id);
      if (!card || isBonus(card) || card.kind === 'bomb') return st;
      st.firstTurn = !S.played[p];   /* 이 플레이어의 첫 패 내기 차례인가 */
      S.turnNo++;
      S.played[p] = 1;
      resolveHand(S, p, card, action.pick, st);
      return withGukjin(S, p, st);
    }
    return st;
  }

  /* 뒤집은 패가 바닥 두 장과 맞아 하나를 골라야 할 때 이어서 처리 */
  function resolvePick(S, id) {
    var pend = S.pending;
    var st = { events: [], p: pend ? pend.p : null, auto: null, endTurn: false, pending: null, tookFloor: false, madePeok: false, stoleThisTurn: false, sweptThisTurn: false };
    if (!pend || pend.kind === 'gukjin') return st;
    S.pending = null;
    var ch = pend.cards[0];
    for (var i = 0; i < pend.cards.length; i++) if (pend.cards[i].id === id) ch = pend.cards[i];
    var card = pend.flipCard;
    remove(S.floor, ch);
    S.captured[pend.p].push(card);
    S.captured[pend.p].push(ch);
    st.tookFloor = true;
    move(st.events, card, 'cap', pend.p, { fromDeck: true });
    move(st.events, ch, 'cap', pend.p);
    finishTurn(S, pend.p, st);
    return withGukjin(S, pend.p, st);   /* 고른 뒤에 국진이 들어왔으면 다시 선택 대기 */
  }

  /* ---------------- 국진(9월 국화 열끗) — 열끗 / 쌍피 선택 ---------------- */
  function undecidedGukjin(S, p) {
    var cap = (S && S.captured && S.captured[p]) || [];
    for (var i = 0; i < cap.length; i++) {
      if (isGukjin(cap[i]) && !cap[i].gukjinAs) return cap[i];
    }
    return null;
  }
  /* 수가 끝난 뒤 국진이 새로 들어왔으면 선택 대기 상태로 만든다 */
  function withGukjin(S, p, st) {
    if (!S || S.over || !st || st.pending) return st;
    var c = undecidedGukjin(S, p);
    if (c) {
      S.pending = { p: p, kind: 'gukjin', cards: [c], flipCard: null };
      st.pending = S.pending;
    }
    return st;
  }
  /* 열끗/쌍피로 썼을 때의 점수 상세(미리보기) */
  function gukjinPreview(S, p, mode) {
    var c = undecidedGukjin(S, p);
    if (!c) return null;
    var before = c.gukjinAs;
    c.gukjinAs = mode === 'double' ? 'double' : 'yeol';
    var d = scoreDetail(S.captured[p]);
    c.gukjinAs = before || null;
    return d;
  }
  /* AI — 지금 scoreDetail 점수가 높은 쪽(동점이면 열끗 유지) */
  function aiGukjinMode(S, p) {
    if (!undecidedGukjin(S, p)) return 'yeol';
    var y = gukjinPreview(S, p, 'yeol');
    var d = gukjinPreview(S, p, 'double');
    if (!y || !d) return 'yeol';
    if (d.total !== y.total) return d.total > y.total ? 'double' : 'yeol';
    return 'yeol';
  }
  function resolveGukjin(S, mode) {
    var pend = S.pending;
    var st = { events: [], p: pend ? pend.p : null, auto: null, endTurn: false, pending: null, tookFloor: false, madePeok: false, stoleThisTurn: false, sweptThisTurn: false, gukjin: null };
    if (!pend || pend.kind !== 'gukjin') return st;
    S.pending = null;
    var p = pend.p, c = pend.cards[0];
    var m = mode === 'double' ? 'double' : 'yeol';
    c.gukjinAs = m;
    if (S.gukjinMode) S.gukjinMode[p] = m;
    var d = scoreDetail(S.captured[p]);
    st.gukjin = { p: p, card: c, mode: m, total: d.total, pi: d.pi, yeol: d.yeol.length };
    st.events.push({ k: 'gukjin', p: p, card: c, mode: m, total: d.total });
    return st;
  }

  function checkEnd(S) {
    if (!S || S.over) return true;
    if (S.pending) return false;
    if (!realCount(S, 'me') && !realCount(S, 'ai')) {
      S.over = true; S.overReason = 'exhaust';
      return true;
    }
    return false;
  }

  /* ---------------- AI ---------------- */
  function cardWorth(c, cap) {
    var d1 = scoreDetail(cap.concat([c]));
    var d0 = scoreDetail(cap);
    var gain = d1.total - d0.total;
    var base = c.kind === 'gwang' ? 5 : c.kind === 'yeol' ? 3 : c.kind === 'tti' ? 2.5 : c.kind === 'double' ? 4 : 1;
    return gain * 12 + base;
  }
  function aiBest(cands, S, p) {
    var best = cands[0], bv = -1e9;
    for (var i = 0; i < cands.length; i++) {
      var v = cardWorth(cands[i], S.captured[p]);
      if (v > bv) { bv = v; best = cands[i]; }
    }
    return best;
  }
  function chooseCard(S, p, diff) {
    var cands = realCards(S.hands[p]).filter(function (c) { return !isBonus(c); });
    if (!cands.length) return null;
    var scored = cands.map(function (c) {
      var ms = S.floor.filter(function (f) { return f.month === c.month; });
      var hasPile = S.peoks.some(function (x) { return x.month === c.month; });
      var v;
      if (hasPile) v = 30;
      else if (ms.length === 3) v = 30;
      else if (ms.length === 1) v = 13 + cardWorth(ms[0], S.captured[p]) * 0.35;
      else if (ms.length === 2) v = 11 + Math.max(cardWorth(ms[0], S.captured[p]), cardWorth(ms[1], S.captured[p])) * 0.3;
      else v = -2 - (c.kind === 'gwang' ? 3 : c.kind === 'yeol' ? 1.5 : c.kind === 'tti' ? 1 : 0.3);
      if (diff !== 'easy') {
        var myTti = S.captured[p].filter(function (x) { return x.kind === 'tti'; });
        if (c.kind === 'tti' && ms.length) {
          var same = myTti.filter(function (x) { return x.tti === c.tti; }).length;
          v += same * 1.1;
        }
        if (c.kind === 'yeol' && [2, 4, 8].indexOf(c.month) >= 0) v += 1.2;
        if (c.kind === 'gwang') v += 0.4;
      }
      v += Math.random() * 1.1;
      return { c: c, v: v };
    });
    scored.sort(function (a, b) { return b.v - a.v; });
    if (diff === 'easy' && Math.random() < 0.3) return scored[Math.min(scored.length - 1, Math.floor(Math.random() * 4))].c;
    if (diff === 'normal' && Math.random() < 0.15) return scored[Math.min(scored.length - 1, Math.floor(Math.random() * 3))].c;
    return scored[0].c;
  }
  function aiAction(S, p, diff) {
    var a = legalActions(S, p);
    if (!a) return null;
    if (a.flipOnly) return { type: 'flip', id: a.bombIds[0] };
    if (a.pass) return { type: 'pass' };
    if (a.bonus.length) return { type: 'bonus', id: a.bonus[0] };
    if (a.shake.length && Math.random() < (diff === 'easy' ? 0.12 : 0.4)) return { type: 'shake', month: a.shake[0] };
    if (a.bomb.length && Math.random() < (diff === 'easy' ? 0.55 : 0.92)) return { type: 'bomb', month: a.bomb[0].month };
    var pick = chooseCard(S, p, diff || 'normal');
    if (!pick) return { type: 'pass' };
    var act = { type: 'card', id: pick.id };
    var ms = S.floor.filter(function (c) { return c.month === pick.month; });
    if (ms.length === 2) act.pick = aiBest(ms, S, p).id;
    return act;
  }
  function aiGoStop(S, p) {
    var d = scoreDetail(S.captured[p]);
    var goN = S.go[p];
    if (goN > 0 && d.total <= S.scoreAtGo[p]) return 'stop';
    if (!realCount(S, p)) return 'stop';
    var hard = S.diff === 'hard';
    var cap = hard ? 13 : S.diff === 'easy' ? 8 : 10;
    if (d.total >= cap) return 'stop';
    if (d.total <= 7) return 'go';
    var pr = hard ? 0.75 : S.diff === 'easy' ? 0.35 : 0.55;
    return Math.random() < pr ? 'go' : 'stop';
  }

  /* ---------------- 정산 ---------------- */
  function settle(S, winner, reason, opt) {
    opt = opt || {};
    var loser = other(winner);
    var wd = scoreDetail(S.captured[winner]);
    var ld = scoreDetail(S.captured[loser]);
    var ttadakNet = (S.ttadakPts ? S.ttadakPts.me - S.ttadakPts.ai : 0);

    /* 3뻑 — 3연뻑이면 49점(7+14+21+7), 연속이 아니면 7점. 점수는 고정, 배수 없음
       3연뻑의 49점에는 첫뻑·2연뻑·3연뻑 보너스 42점이 이미 포함되어 있어 따로 지급하지 않고,
       연속이 아닌 3뻑은 7점에 그때 받은 뻑 보너스를 더한다(한게임 신맞고 안내와 같은 합계). */
    if (reason === 'peok3') {
      var consec = !!S.peok3Consecutive;
      var p3 = consec ? 49 : 7;
      var peokNet = S.peokPts ? (S.peokPts.me - S.peokPts.ai) : 0;
      return {
        winner: winner, loser: loser, reason: reason, wd: wd, ld: ld,
        base: p3, goN: 0, goAdd: 0, goMult: 1, goLabel: '없음',
        afterGo: p3, mults: [], mult: 1, nagariMult: 1,
        bonus: { me: S.bonusPts.me, ai: S.bonusPts.ai },
        bonusNet: consec ? ttadakNet : (peokNet + ttadakNet),
        peok3: { consecutive: consec, score: p3 },
        pts: p3, playerWon: winner === 'me'
      };
    }

    /* 총통 — 손패·바닥 모두 10점 고정 */
    if (reason === 'chongtong') {
      return {
        winner: winner, loser: loser, reason: reason, wd: wd, ld: ld,
        base: 10, goN: 0, goAdd: 0, goMult: 1, goLabel: '없음',
        afterGo: 10, mults: [], mult: 1, nagariMult: 1,
        bonus: { me: S.bonusPts.me, ai: S.bonusPts.ai },
        chongtongType: S.chongtongType || 'hand',
        bonusNet: (S.peokPts ? (S.peokPts.me - S.peokPts.ai) : 0) + ttadakNet,
        pts: 10, playerWon: winner === 'me'
      };
    }

    var base = wd.total;
    var goN = S.go[winner];
    var goAdd = 0, goMult = 1, goLabel = '없음';
    if (goN === 1) { goAdd = 1; goLabel = '1고 +1점'; }
    else if (goN === 2) { goAdd = 2; goLabel = '2고 +2점'; }
    else if (goN >= 3) { goAdd = goN; goMult = Math.pow(2, goN - 2); goLabel = goN + '고 +' + goN + '점 ×' + goMult; }
    var afterGo = (base + goAdd) * goMult;
    var mults = [];
    if (wd.yeol.length >= 7) mults.push(['멍따', 2]);
    if (S.shakeN[winner] > 0) mults.push(['흔들기' + (S.shakeN[winner] > 1 ? '×' + S.shakeN[winner] : ''), Math.pow(2, S.shakeN[winner])]);
    if (S.bombN[winner] > 0) mults.push(['폭탄' + (S.bombN[winner] > 1 ? '×' + S.bombN[winner] : ''), Math.pow(2, S.bombN[winner])]);
    if (wd.gwangPts > 0 && ld.gwang.length === 0) mults.push(['광박', 2]);
    if (wd.piPts > 0 && ld.pi >= 1 && ld.pi <= 7) mults.push(['피박', 2]);
    /* 독박 — 고를 부른 쪽이 상대의 스톱으로 질 때 혼자 2배를 문다 */
    if (reason === 'stop' && S.go[loser] > 0) mults.push(['독박', 2]);
    var mult = 1;
    mults.forEach(function (x) { mult *= x[1]; });
    var nagari = Math.max(1, opt.nagariMult || 1);
    if (nagari > 1) mults.push(['나가리', nagari]);
    var pts = afterGo * mult * nagari;
    return {
      winner: winner, loser: loser, reason: reason, wd: wd, ld: ld,
      base: base, goN: goN, goAdd: goAdd, goMult: goMult, goLabel: goLabel,
      afterGo: afterGo, mults: mults, mult: mult * nagari, nagariMult: nagari,
      bonus: { me: S.bonusPts.me, ai: S.bonusPts.ai },
      bonusNet: S.bonusPts.me - S.bonusPts.ai,
      pts: pts, playerWon: winner === 'me'
    };
  }

  /* ---------------- 자동 대국 (검증용) ---------------- */
  function totalCards(S) {
    var n = S.deck.length + S.floor.length + S.hands.me.length + S.hands.ai.length +
      S.captured.me.length + S.captured.ai.length;
    S.peoks.forEach(function (pk) { n += pk.cards.length; });
    if (S.pending && S.pending.flipCard) n += 1;
    return n - S.hands.me.filter(isBomb).length - S.hands.ai.filter(isBomb).length;
  }
  function allCards(S) {
    var out = S.deck.concat(S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai);
    S.peoks.forEach(function (pk) { out = out.concat(pk.cards); });
    if (S.pending && S.pending.flipCard) out.push(S.pending.flipCard);
    return out.filter(function (c) { return !isBomb(c); });
  }
  function selfPlay(opt) {
    opt = opt || {};
    var S = createGame({ bonus: opt.bonus, rng: opt.rng, first: opt.first });
    S.diff = opt.diff || 'normal';
    var steps = 0, guard = 0;
    if (opt.onStep) opt.onStep(S, 'create');
    while (!S.over && guard++ < 1400) {
      var p = S.turn;
      if (S.pending) {
        if (S.pending.kind === 'gukjin') {
          var pg = S.pending.p;
          var stg0 = resolveGukjin(S, aiGukjinMode(S, pg));
          if (opt.onStep) opt.onStep(S, 'gukjin', pg, stg0);
          if (S.over) break;
          doGoStop(S, pg); if (!S.over) S.turn = other(pg);
          continue;
        }
        var stp = resolvePick(S, aiBest(S.pending.cards, S, p).id);
        if (opt.onStep) opt.onStep(S, 'pick', p, stp);
        if (stp && stp.pending) continue;   /* 이어서 국진 선택 대기 → 위에서 처리 */
        if (stp && stp.endTurn) { doGoStop(S, p); if (!S.over) S.turn = other(p); }
        continue;
      }
      var hasBomb = S.hands[p].some(isBomb);
      if (!realCount(S, p) && !(hasBomb && S.deck.length)) {
        if (!realCount(S, other(p)) && !(S.hands[other(p)].some(isBomb) && S.deck.length)) { S.over = true; S.overReason = 'exhaust'; break; }
        S.turn = other(p);
        continue;
      }
      var act = aiAction(S, p, opt.diff || 'normal');
      if (!act) { S.over = true; S.overReason = 'stuck'; break; }
      var st = play(S, p, act, { autoPick: function (cands, label, stt, pp) { return aiBest(cands, S, pp); } });
      steps++;
      if (opt.onStep) opt.onStep(S, 'play:' + act.type, p, st);
      if (st.pending) {
        if (st.pending.kind === 'gukjin') {
          var stg = resolveGukjin(S, aiGukjinMode(S, p));
          if (opt.onStep) opt.onStep(S, 'gukjin', p, stg);
          if (S.over) break;
          doGoStop(S, p);
          if (!S.over) S.turn = other(p);
          continue;
        }
        var st2 = resolvePick(S, aiBest(st.pending.cards, S, p).id);
        if (opt.onStep) opt.onStep(S, 'pick', p, st2);
        if (S.over) break;
        if (st2.pending) continue;   /* 이어서 국진 선택 대기 → 위에서 처리 */
        if (st2.endTurn) { doGoStop(S, p); if (!S.over) S.turn = other(p); }
        continue;
      }
      if (st.endTurn) {
        doGoStop(S, p);
        if (!S.over) S.turn = other(p);
      }
    }
    if (!S.over) { S.over = true; S.overReason = 'guard'; }
    return { S: S, steps: steps };
  }
  function doGoStop(S, p) {
    var d = scoreDetail(S.captured[p]);
    if (d.total < 7) return;
    /* 고를 부른 뒤 점수가 오르지 않았으면 고도 스톱도 하지 못하고 상대 턴으로 넘어간다 */
    if (S.go[p] > 0 && d.total <= S.scoreAtGo[p]) {
      S.goBlocked = { p: p, score: d.total, lastGo: S.scoreAtGo[p], turnNo: S.turnNo };
      return;
    }
    var c = aiGoStop(S, p);
    if (c === 'go') { S.go[p]++; S.scoreAtGo[p] = d.total; }
    else { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = settle(S, p, 'stop'); }
  }

  root.MATGO = {
    MONTH_NAMES: MONTH_NAMES, KIND_NAMES: KIND_NAMES, DAN_NAMES: DAN_NAMES,
    PAK: PAK, buildDeck: buildDeck, shuffle: shuffle,
    scoreDetail: scoreDetail, piCount: piCount, multListOf: multListOf, cardName: cardName,
    createGame: createGame, legalActions: legalActions, play: play, resolvePick: resolvePick,
    checkEnd: checkEnd, settle: settle, sortHand: sortHand,
    bombChoices: bombChoices, bombMonths: bombMonths, realCount: realCount, realCards: realCards, isBomb: isBomb,
    aiAction: aiAction, aiGoStop: aiGoStop, aiBest: aiBest,
    resolveGukjin: resolveGukjin, aiGukjinMode: aiGukjinMode, gukjinPreview: gukjinPreview, undecidedGukjin: undecidedGukjin,
    isBonus: isBonus, isDoublePi: isDoublePi, GUKJIN_ID: GUKJIN_ID,
    totalCards: totalCards, allCards: allCards, selfPlay: selfPlay
  };
})(typeof window !== 'undefined' ? window : this);
