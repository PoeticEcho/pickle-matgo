/* =====================================================================
   피클 맞고 — 규칙 엔진 (DOM 비의존)
   한게임 신맞고 표준 룰
     · 각자 10장 + 바닥 8장 + 더미, 7점부터 고/스톱
     · 손패 한 장 내고 더미 한 장 뒤집기, 같은 월끼리만 먹는다
     · 바닥 같은 월 2장이면 하나를 골라 두 장, 3장(뻑 더미)이면 네 장 전부
     · 뻑·자뻑·쪽·따닥·판쓰리·폭탄·수류탄·흔들기·총통·3뻑
     · 폭탄(3장+바닥1장)을 내면 낸 3장 대신 손패에 '폭탄 패'(뒤집기 전용) 2장이 생기고,
       수류탄(2장+바닥2장)이면 1장이 생긴다. 폭탄 패는 손패를 내지 않고 더미만 뒤집는다.
     · 보너스패(쌍피): 손에서 내면 상대 피 1장을 빼앗고 먹은 피로 가며 더미에서 한 장 받아
       같은 차례 계속, 뒤집혀 나오면 먹고 한 장 더 뒤집는다(그 패로 뻑이 나면 함께 바닥에 쌓인다)
     · 폭탄·수류탄을 쓴 차례에도 그 차례의 더미 1장은 낸 사람이 직접 뒤집는다
     · 판쓸이는 턴이 최종 종료될 때(finishTurn) 바닥·뻑 더미가 모두 비어 있으면 판정한다
     · 쌍피 분류: 11월 오동 쌍피(m11-02) · 12월 비 쌍피(m12-04) · 보너스 쌍피 2장 — 각 피 2장
     · 국진(m09-01): 먹은 직후 열끗 1장 / 쌍피(피 2장) 중 하나로 정한다(피클 룰)
       정하기 전까지는 열끗으로 세며, S.pending(kind:'gukjin')으로 선택을 요구한다
     · 흔들기: 손에 같은 달 3장(바닥·뻑 더미에 그 달이 없음)이면 어느 차례에나, 여러 번
       선언할 수 있다. 같은 달은 한 번만. 선언마다 ×2(2^shakeN)
     · 마지막 손패(보너스·폭탄 제외 일반 패 1장)에서는 뻑과 쪽이 성립하지 않는다(따닥은 그대로)
     · 첫뻑 7점은 자기 첫 패 내기 차례에 난 뻑에만. 판쓸이는 마지막 손패 턴이면 피를 뺏지 않는다
     · 총통: 시작 손패·보너스 드로우로 한 달 4장이면 총통(10점)과 들고치기 중 고를 수 있고,
       바닥에 한 달 4장이면 즉시 종료(선 승리). S.pending(kind:'chongtong')으로 선택을 요구한다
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
    /* 피박 — 상대 피가 7장 이하면 2배(0장도 포함, 한게임 신맞고) */
    if (w.piPts > 0 && l.pi <= 7) list.push(['피박', 2]);
    if (S.go[other(p)] > 0) list.push(['독박', 2]);
    return list;
  }
  function multProduct(S, p) {
    var m = 1;
    multListOf(S, p).forEach(function (x) { m *= x[1]; });
    return m;
  }

  /* ---------------- 국면 만들기 ---------------- */
  /* 판 하나의 빈 상태 — createGame(무작위 배분)과 createPresetGame(타짜 프리셋)이 함께 쓴다 */
  function blankState(bonusOn) {
    return {
      deck: [], floor: [], hands: { me: [], ai: [] },
      captured: { me: [], ai: [] }, peoks: [],
      peokCount: { me: 0, ai: 0 }, peokStreak: 0, peokStack: { me: 0, ai: 0 },
      gukjinMode: { me: null, ai: null },
      shakeN: { me: 0, ai: 0 }, shaken: { me: [], ai: [] }, held: { me: [], ai: [] },
      bombN: { me: 0, ai: 0 },
      bonusPts: { me: 0, ai: 0 }, peokPts: { me: 0, ai: 0 }, ttadakPts: { me: 0, ai: 0 },
      ttadakDone: false, peok3Consecutive: false, chongtongType: null,
      bombCardSeq: 0,
      go: { me: 0, ai: 0 }, scoreAtGo: { me: 0, ai: 0 },
      played: { me: 0, ai: 0 },
      turn: 'me', turnNo: 1, first: 'me',
      over: false, overReason: null, winner: null,
      chongtong: null, result: null, pending: null,
      bonusOn: bonusOn !== false, log: []
    };
  }
  function createGame(opt) {
    opt = opt || {};
    if (opt.preset) return createPresetGame(opt.preset, opt);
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
      S = blankState(bonusOn);
      S.deck = deck; S.floor = floor; S.hands = hands;
      S.turn = first; S.first = first;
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
      /* 총통 — 처음 받은 손패에 한 달 네 장. 양쪽 모두면 선이 그대로 10점 승리.
         한쪽만 총통이면 총통(10점)과 들고치기(계속) 중 고를 수 있어 S.pending으로 요구한다 */
      var chong = ['me', 'ai'].filter(function (p) { return !!monthCount(hands[p], 4); });
      if (chong.length >= 2) {
        var cw = (first === 'me' || first === 'ai') ? first : chong[0];
        S.over = true; S.overReason = 'chongtong'; S.chongtong = cw; S.winner = cw; S.chongtongType = 'hand';
      } else if (chong.length === 1) {
        var cp = chong[0], cm = monthCount(hands[cp], 4);
        S.held[cp].push(cm);                     /* 들고치기를 골라도 다시 묻지 않는다 */
        S.pending = {
          p: cp, kind: 'chongtong', month: cm, source: 'hand',
          cards: hands[cp].filter(function (x) { return x.month === cm; })
        };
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

  /* =====================================================================
     타짜 프리셋 — 10개 도전 세트(전설의 타짜 형님)
       preset = { no, id, title, tier, first:'ai'|'player', gukjin:'yeol'|'double',
                  floor:[id…], handAi:[id…], handPlayer:[id…], deck:[id…](pop 순서),
                  aiPlan:[{type:'card'|'bomb'|'nade'|'shake'|'pass', …}] }
       · 50장(보너스 쌍피 포함)을 그대로 깔아 둔다 — 무작위 배분·섞기 없음
       · 바닥에 한 달 세 장이 깔리면 그 세 장은 초기 뻑 더미(peoks)로 옮긴다 — 초기 배분 뻑 2개까지 허용
       · deck 배열의 끝이 다음에 뒤집힐 패(deck.pop())
       · aiPlan 은 타짜가 차례마다 둘 수순 — 국면이 어셋나면 남은 수는 타짜 AI(hard)가 고른다
       · call_go: 그 차례 뒤 고를 부른다 / flip_pick: 뒤집은 패가 바닥 두 장과 맞았을 때 가져올 패
     ===================================================================== */
  var CARD_INDEX = null;
  function cardIndex() {
    if (!CARD_INDEX) {
      CARD_INDEX = {};
      buildDeck(true).forEach(function (c) { CARD_INDEX[c.id] = c; });
    }
    return CARD_INDEX;
  }
  /* 프리셋의 카드 목록을 표준 카드 객체로 — 전체 JSON(setup)·id 목록 어느 쪽이든 받는다 */
  function presetCards(P, key) {
    var src = (P && P[key]) || (P && P.setup && P.setup[key]) || (P && P.setupIds && P.setupIds[key]) || [];
    var out = [];
    for (var i = 0; i < src.length; i++) {
      var x = src[i], id = typeof x === 'string' ? x : (x && x.id);
      var base = id ? cardIndex()[id] : null;
      if (!base) throw new Error('preset card not found: ' + id);
      out.push({ id: base.id, month: base.month, kind: base.kind, tti: base.tti, art: base.art });
    }
    return out;
  }
  function createPresetGame(P, opt) {
    if (!P) throw new Error('preset missing');
    var floor = presetCards(P, 'floor');
    var handAi = presetCards(P, 'handAi');
    var handPlayer = presetCards(P, 'handPlayer');
    var deck = presetCards(P, 'deck');
    var all = floor.concat(handAi, handPlayer, deck);
    var seen = {}, dup = [];
    all.forEach(function (c) { if (seen[c.id]) dup.push(c.id); seen[c.id] = 1; });
    var expect = buildDeck(true).map(function (c) { return c.id; });
    var missing = expect.filter(function (id) { return !seen[id]; });
    if (dup.length || missing.length) {
      throw new Error('preset card set broken: dup=[' + dup.join(',') + '] missing=[' + missing.join(',') + ']');
    }
    if (handAi.length !== 10 || handPlayer.length !== 10) throw new Error('preset hands must be 10+10');
    var cnt = {};
    floor.forEach(function (c) { cnt[c.month] = (cnt[c.month] || 0) + 1; });
    var first = (P.first === 'player' || P.first === 'me') ? 'me' : 'ai';
    var S = blankState(opt ? opt.bonus : true);
    S.deck = deck; S.floor = floor; S.hands = { me: handPlayer, ai: handAi };
    /* 바닥에 한 달 세 장은 뻑 더미로 — 초기 배분 뻑 2개(9·10월)까지 그대로 깔린다 */
    var peokMonths = [];
    for (var pm in cnt) if (cnt[pm] === 3) peokMonths.push(+pm);
    peokMonths.sort(function (a, b) { return a - b; });
    peokMonths.forEach(function (m) {
      var three = S.floor.filter(function (x) { return x.month === m; });
      S.floor = S.floor.filter(function (x) { return x.month !== m; });
      S.peoks.push({ month: m, cards: three, by: null, turn: 0 });
    });
    for (var k2 in cnt) if (cnt[k2] >= 4) throw new Error('preset floor has 4 of month ' + k2);
    S.turn = first; S.first = first;
    S.preset = P;
    S.presetId = P.id || ('preset-' + (P.no || 1));
    S.presetNo = P.no || 1;
    S.presetTitle = P.title || S.presetId;
    S.presetTier = P.tier || '';
    S.presetPlan = (P.aiPlan || []).slice();
    S.presetIdx = 0;
    S.presetBonusDone = 0;
    S.presetGoFlags = 0;
    S.presetGoDue = 0;
    S.presetGoMark = 0;
    S.presetShakeDone = false;
    S.presetMoveDone = false;
    S.presetActiveStep = null;
    S.presetLastStep = null;
    S.presetGukjin = P.gukjin === 'double' ? 'double' : 'yeol';
    S.diff = 'hard';
    sortHand(S.hands.me); sortHand(S.hands.ai);
    return S;
  }
  function presetStep(S) {
    var plan = (S && S.presetPlan) || [];
    var i = S ? (S.presetIdx || 0) : 0;
    return plan[i] || null;
  }
  function presetAdvance(S, step) {
    if (!S || !step) return;
    S.presetActiveStep = step;
    S.presetLastStep = step;
    if (step.call_go) S.presetGoDue = (S.presetGoDue || 0) + 1;   /* 이 차례 뒤 고를 부를 차례 */
    S.presetIdx = (S.presetIdx || 0) + 1;
    S.presetBonusDone = 0;
    S.presetShakeDone = false;
    S.presetMoveDone = false;
  }
  /* 바로 이번 수의 뒤집기에서 바닥 두 장 중 가져올 패 */
  function presetPickId(S) {
    var st = (S && (S.presetActiveStep || S.presetLastStep)) || null;
    return (st && st.flip_pick) || null;
  }
  /* 계획한 차례의 본수 — 지금 국면에서 그 수가 가능한지 확인하고 행동으로 만든다 */
  function presetPlannedMove(S, p, step, la) {
    if (!step || !la || la.flipOnly) return null;
    if (step.type === 'bomb' || step.type === 'nade') {
      var want = +step.month, hit = null;
      (la.bomb || []).forEach(function (b) {
        if (b.month !== want) return;
        if (step.type === 'nade' && b.type !== 'nade') return;
        if (step.type === 'bomb' && b.type !== 'bomb') return;
        hit = b;
      });
      return hit ? { type: 'bomb', month: want } : null;
    }
    if (step.type === 'card') {
      if (!step.id || (la.cards || []).indexOf(step.id) < 0) return null;
      var act = { type: 'card', id: step.id };
      var c = byId(S.hands[p], step.id);
      var ms = c ? S.floor.filter(function (f) { return f.month === c.month; }) : [];
      if (ms.length === 2) {
        var pid = (step.pick && ms.some(function (m) { return m.id === step.pick; })) ? step.pick : aiBest(ms, S, p, 'hard').id;
        act.pick = pid;
      }
      return act;
    }
    if (step.type === 'pass') return la.pass ? { type: 'pass' } : null;
    return null;
  }
  /* 타짜 프리셋 차례의 수 — 계획대로 두고, 계획이 어긋나면 hard AI 가 직접 판단한다 */
  function presetAction(S, p) {
    if (!S || !S.preset) return aiAction(S, p, 'hard');
    var la = legalActions(S, p);
    if (!la) return null;
    if (la.flipOnly) return { type: 'flip', id: la.bombIds[0] };   /* 폭탄 패 — 수순을 쓰지 않는다 */
    /* 타짜의 진짜 실력 — 아우님이 기세를 올리면(3점 이상) 수순을 접고 판을 읽고 친다 */
    if (presetRescue(S)) return presetBossAction(S, p);
    var step = presetStep(S);
    if (!step) return presetBossAction(S, p);                       /* 수순 끝 — 남은 판은 진짜 승부 */
    /* 1) 보너스패 먼저(손에서 내면 상대 피 1장을 뺀다) */
    if (step.play_bonuses && step.play_bonuses.length) {
      var i = S.presetBonusDone || 0;
      for (; i < step.play_bonuses.length; i++) {
        if ((la.bonus || []).indexOf(step.play_bonuses[i]) >= 0) {
          S.presetBonusDone = i + 1;
          return { type: 'bonus', id: step.play_bonuses[i] };
        }
      }
      S.presetBonusDone = step.play_bonuses.length;
    }
    /* 2) 흔들기 선언 */
    if (step.type === 'shake' && !S.presetShakeDone) {
      S.presetShakeDone = true;
      var m = step.month;
      if (m == null && step.id) { var hc = byId(S.hands[p], step.id); m = hc ? hc.month : null; }
      if (m && (la.shake || []).indexOf(m) >= 0) return { type: 'shake', month: m };
    }
    /* 3) 본수 */
    var act = presetPlannedMove(S, p, step, la);
    if (!act) return presetBossAction(S, p);                        /* 계획이 국면과 어긋남 — 진짜 승부 */
    if (!act) return null;
    S.presetMoveDone = true;
    presetAdvance(S, step);
    return act;
  }
  /* 타짜가 진짜 실력을 내는 순간 — 아우님이 기세를 올리면(2점 이상) 수순을 접는다 */
  var PRESET_RESCUE = 1;      /* 아우님이 1점이라도 내면 타짜가 진짜 승부로 들어간다 */
  function presetRescue(S) {
    if (!S || !S.preset) return false;
    if (S.preset.goGrow) return false;         /* 초장기 보스 — 수순(고 사다리)을 끝까지 밟는다 */
    if (S.preset.boss) return true;            /* 수순이 어긋나기 쉬운 세트 — 처음부터 진짜 승부 */
    return scoreDetail(S.captured.me).total >= PRESET_RESCUE;
  }
  /* ---------------- 타짜 프리셋: 판 읽기 도구 ---------------- */
  function cloneState(S) {
    var o = {}, k;
    function cp(c) { var x = { id: c.id, month: c.month, kind: c.kind }; if (c.tti) x.tti = c.tti; if (c.art) x.art = c.art; if (c.by !== undefined) x.by = c.by; if (c.turn !== undefined) x.turn = c.turn; if (c.gukjinAs) x.gukjinAs = c.gukjinAs; return x; }
    function arr(l) { return (l || []).map(cp); }
    for (k in S) {
      var v = S[k];
      if (k === 'preset') { o[k] = v; continue; }
      if (k === 'log') { o[k] = []; continue; }
      if (k === 'hands' || k === 'captured') { o[k] = { me: arr(v.me), ai: arr(v.ai) }; continue; }
      if (k === 'peoks') { o[k] = (v || []).map(function (pk) { return { month: pk.month, cards: arr(pk.cards), by: pk.by, turn: pk.turn }; }); continue; }
      if (k === 'pending') {
        o[k] = v ? { p: v.p, kind: v.kind, cards: arr(v.cards), flipCard: v.flipCard ? cp(v.flipCard) : null, month: v.month, source: v.source } : null;
        continue;
      }
      if (Array.isArray(v)) { o[k] = arr(v); continue; }
      if (v && typeof v === 'object') { o[k] = {}; for (var kk in v) o[k][kk] = v[kk]; continue; }
      o[k] = v;
    }
    return o;
  }
  /* 유저가 지금 둘 수 있는 모든 수 */
  function presetUserActions(S) {
    var a = legalActions(S, 'me');
    if (!a) return [];
    if (a.flipOnly) return [{ type: 'flip', id: a.bombIds[0] }];
    if (a.pass) return [{ type: 'pass' }];
    var acts = [];
    (a.bonus || []).forEach(function (id) { acts.push({ type: 'bonus', id: id }); });
    (a.cards || []).forEach(function (id) {
      var c = byId(S.hands.me, id);
      var ms = c ? S.floor.filter(function (f) { return f.month === c.month; }) : [];
      if (ms.length === 2) ms.forEach(function (m) { acts.push({ type: 'card', id: id, pick: m.id }); });
      else acts.push({ type: 'card', id: id });
    });
    (a.shake || []).forEach(function (m) { acts.push({ type: 'shake', month: m }); });
    (a.bomb || []).forEach(function (b) { acts.push({ type: 'bomb', month: b.month }); });
    return acts;
  }
  /* 수를 둔 뒤 남은 선택(국진·바닥 선택)을 유저에게 가장 이로운 쪽으로 골라 점수를 낸다 */
  function presetBestUserScore(S, pending, depth) {
    if (!S) return 0;
    if (S.over) return S.winner === 'me' ? 99 : scoreDetail(S.captured.me).total;
    if (!pending) return scoreDetail(S.captured.me).total;
    if (depth > 3) return scoreDetail(S.captured.me).total;
    var best = 0, i;
    if (pending.kind === 'chongtong') return 99;          /* 총통을 받으면 10점 즉시 승리 */
    if (pending.kind === 'gukjin') {
      for (i = 0; i < 2; i++) {
        var Sg = cloneState(S);
        var rg = resolveGukjin(Sg, i ? 'double' : 'yeol');
        best = Math.max(best, presetBestUserScore(Sg, rg.pending || null, depth + 1));
      }
      return best;
    }
    var cands = pending.cards || [];
    for (i = 0; i < cands.length; i++) {
      var Sp = cloneState(S);
      var rp = resolvePick(Sp, cands[i].id);
      best = Math.max(best, presetBestUserScore(Sp, rp.pending || null, depth + 1));
    }
    return best;
  }
  /* 아우님이 이번 한 차례에 만들 수 있는 최고 점수 (지금 차례가 누구든 유저 관점으로 본다) */
  function presetUserMaxNext(S) {
    if (!S) return 0;
    var base = scoreDetail(S.captured.me).total;
    if (S.over) return S.winner === 'me' ? 99 : base;
    var S0 = cloneState(S);
    S0.turn = 'me';
    S0.pending = null;
    var best = base;
    var acts = presetUserActions(S0);
    for (var i = 0; i < acts.length; i++) {
      var S2 = cloneState(S0);
      var st = play(S2, 'me', acts[i], null);
      if (!st.events.length && !st.pending) continue;
      var v = presetBestUserScore(S2, st.pending || null, 0);
      if (v > best) best = v;
    }
    return best;
  }
  /* 타짜의 진짜 승부 — 판을 다 읽고 점수를 앞세운다(수순이 어긋나거나 아우님이 기세를 올렸을 때) */
  function presetBossAction(S, p) {
    if (!S) return null;
    var la = legalActions(S, p);
    if (!la) return null;
    if (la.flipOnly) return { type: 'flip', id: la.bombIds[0] };
    if (la.pass) return { type: 'pass' };
    var opp = other(p), acts = [];
    (la.bonus || []).forEach(function (id) { acts.push({ type: 'bonus', id: id }); });
    (la.cards || []).forEach(function (id) {
      var c = byId(S.hands[p], id);
      var ms = c ? S.floor.filter(function (f) { return f.month === c.month; }) : [];
      if (ms.length === 2) {
        var bm = ms[0], bg = -1e9;
        ms.forEach(function (m) {
          var g = scoreDetail(S.captured[p].concat([c, m])).total - scoreDetail(S.captured[p]).total;
          var risky = gainOf(S, opp, [m]);
          if (g * 10 - risky > bg) { bg = g * 10 - risky; bm = m; }
        });
        acts.push({ type: 'card', id: id, pick: bm.id });
      } else acts.push({ type: 'card', id: id });
    });
    (la.shake || []).forEach(function (m) { acts.push({ type: 'shake', month: m }); });
    (la.bomb || []).forEach(function (b) { acts.push({ type: 'bomb', month: b.month }); });
    var my0 = scoreDetail(S.captured[p]).total, opp0 = scoreDetail(S.captured[opp]).total;
    var best = null, bv = -1e9;
    for (var i = 0; i < acts.length; i++) {
      var S2 = cloneState(S);
      var st = play(S2, p, acts[i], { autoPick: (function (SS) { return function (c) { return aiPendingPick(SS, p, c); }; })(S2) });
      if (!st.events.length && !st.pending) continue;
      if (S2.over) { if (S2.winner === p) return acts[i]; continue; }
      var gain = scoreDetail(S2.captured[p]).total - my0;
      var loss = scoreDetail(S2.captured[opp]).total - opp0;
      var v = gain * 100 - loss * 60;
      if (scoreDetail(S2.captured[p]).total < 7) v -= presetUserMaxNext(S2) * 12;   /* 아우님 7점 허용 위험 */
      if (!S2.floor.length && !S2.peoks.length) v += 25;                            /* 판쓸이 */
      if (v > bv) { bv = v; best = acts[i]; }
    }
    return best || aiAction(S, p, 'hard', true);
  }
  /* 타짜 프리셋의 고/스톱 — 시나리오를 끝까지 밟는다
     · 초장기 보스(goGrow) — 점수가 늘 때마다 고를 부르고 마지막 수순에서 스톱(데이터의 aiGoPolicy)
     · 그 밖의 프리셋 — 수순이 남아 있으면 중간에 끊지 않고 고로 이어 간다(1~3고 사다리),
       수순이 끝나면 그때 스톱한다. call_go 는 그 차례의 고를 미리 예약해 두는 표시.
     · 스톱은 엔진이 강제하는 경우에만 — 손패 0장(마지막 손패) 또는 고 뒤 점수가 늘지 않아 고도 스톱도 못 할 때
     유저 승률 0%를 위해 시나리오 고를 끊지 않는다(타짜다운 고 사다리 우선). */
  function presetGoStop(S, p) {
    if (!S) return 'stop';
    var d = scoreDetail(S.captured[p]);
    if (d.total < 7) return 'stop';                                  /* 7점 미만 — 계속 */
    var goN = S.go[p] || 0;
    if (goN > 0 && d.total <= S.scoreAtGo[p]) return 'stop';          /* 고 뒤 점수 그대로 — 고도 스톱도 불가 */
    if (!realCount(S, p)) return 'stop';                              /* 낼 손패가 없다 — 엔진 자동 스톱 */
    var more = !!presetStep(S);                                       /* 아직 밟을 수순이 남았나 */
    if (S.preset && S.preset.goGrow) return more ? 'go' : 'stop';      /* 보스 — 마지막 수순까지 고 */
    if (S.presetGoDue > 0) { S.presetGoDue--; S.presetGoMark = S.presetIdx || 0; return 'go'; }  /* 수순이 부른 고 */
    /* 수순에 아직 고(call_go)가 남았으면 그 고까지 중간에 끊지 않는다(수순 진행 단위로만) */
    var plan = S.presetPlan || [], futureGo = false;
    for (var i = S.presetIdx || 0; i < plan.length; i++) if (plan[i].call_go) { futureGo = true; break; }
    if (futureGo && more && (S.presetIdx || 0) > (S.presetGoMark || 0)) { S.presetGoMark = S.presetIdx; return 'go'; }
    return 'stop';
  }
  /* 다음 타짜 차례에 늘어날 점수(고를 부를지 판단할 때 쓴다) */
  function presetNextGain(S, p) {
    var S2 = cloneState(S);
    S2.turn = p; S2.pending = null;
    var before = scoreDetail(S2.captured[p]).total;
    var act = presetAction(S2, p);
    if (!act) return 0;
    var st = play(S2, p, act, { autoPick: function (c) { return aiPendingPick(S2, p, c); } });
    if (!st.events.length && !st.pending) return 0;
    var pend = st.pending, guard = 0;
    while (pend && guard++ < 4) {
      if (pend.kind === 'chongtong') { resolveChongtong(S2, 'take'); pend = null; break; }
      if (pend.kind === 'gukjin') { var rg = resolveGukjin(S2, aiGukjinMode(S2, p)); pend = rg.pending || null; continue; }
      var rp = resolvePick(S2, aiPendingPick(S2, p, pend.cards).id); pend = rp.pending || null;
    }
    return scoreDetail(S2.captured[p]).total - before;
  }
  /* 뒤집은 패가 바닥 두 장과 맞았을 때 — 프리셋은 지정한 패를, 아니면 AI 계산 */
  function aiPendingPick(S, p, cands) {
    if (S && S.preset && p === 'ai') {
      var want = presetPickId(S);
      if (want) for (var i = 0; i < (cands || []).length; i++) if (cands[i].id === want) return cands[i];
    }
    return aiBest(cands, S, p, (S && S.diff) || 'normal');
  }

  /* ---------------- 폭탄 패 ---------------- */
  function makeBombCard(S) {
    S.bombCardSeq++;
    return { id: 'bx' + S.bombCardSeq, month: 0, kind: 'bomb', tti: null, art: null };
  }

  /* ---------------- 합법 수 ---------------- */
  /* 흔들기 — 손에 같은 달 3장 이상, 바닥·뻑 더미에 그 달이 없고, 그 달을 아직 흔들지 않았으면
     어느 차례에나 몇 번이든 선언할 수 있다(선언마다 ×2) */
  function shakeMonths(S, p) {
    var cnt = {}, order = [];
    S.hands[p].forEach(function (c) {
      if (!c.month) return;
      if (!cnt[c.month]) { cnt[c.month] = 0; order.push(c.month); }
      cnt[c.month]++;
    });
    var done = (S.shaken && S.shaken[p]) || [];
    return order.filter(function (m) {
      if (cnt[m] < 3) return false;
      if (done.indexOf(m) >= 0) return false;                                   /* 같은 달은 한 번만 */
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
    /* 이번 뒤집기에서 먼저 나온 보너스패 — 바로 다음 패로 뻑이 나면 함께 바닥에 쌓인다 */
    var drawnBonus = [];
    while (S.deck.length && guard++ < 12) {
      card = S.deck.pop();
      ev.push({ k: 'draw', p: p, card: card });
      if (isBonus(card)) {
        S.captured[p].push(card);
        drawnBonus.push(card);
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
        /* 보너스패 뒤 뻑 — 그 보너스패도 뻑이 난 패들과 함께 바닥에 둔다 */
        for (var b = 0; b < drawnBonus.length; b++) {
          remove(S.captured[p], drawnBonus[b]);
          pile.cards.push(drawnBonus[b]);
          move(ev, drawnBonus[b], 'peok', p, { bonus: true });
        }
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
      /* 쪽 — 내가 이번 수에 바닥에 깔아 둔 패를 뒤집은 패로 받아 먹으면 상대 피 1장.
         마지막 손패의 쪽은 피를 뺏지 않는다(한게임 신맞고). */
      var jok = (m.by === p && m.turn === S.turnNo);
      remove(S.floor, m);
      S.captured[p].push(card); S.captured[p].push(m);
      st.tookFloor = true;
      move(ev, card, 'cap', p, { fromDeck: true });
      move(ev, m, 'cap', p);
      if (jok && !st.lastCard) { steal(S, other(p), p, 1, ev, 'jok', st); tag(ev, p, '쪽'); }
      else if (jok) tag(ev, p, '쪽(마지막 패)');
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
      if (fcard && fcard.month === M && !st.lastCard) {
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
      /* 마지막 손패는 뻑이 성립하지 않는다 — 두 장을 그대로 먹고 뒤집기만 한다 */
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
      stoleThisTurn: false, sweptThisTurn: false, lastCard: false
    };
    if (!S || S.over || S.pending || S.turn !== p || !action) return st;
    var ev = st.events;

    if (action.type === 'shake') {
      var ms = shakeMonths(S, p);
      if (!ms.length) return st;
      var m = (action.month != null && ms.indexOf(+action.month) >= 0) ? +action.month : ms[0];
      S.shakeN[p]++;
      if (S.shaken && S.shaken[p].indexOf(m) < 0) S.shaken[p].push(m);
      ev.push({ k: 'shake', p: p, month: m, n: S.shakeN[p] });
      return st;   /* 흔들기는 선언 — 같은 차례에 계속 패를 낸다 */
    }

    if (action.type === 'bonus') {
      var bc = byId(S.hands[p], action.id);
      if (!bc || !isBonus(bc)) return st;
      remove(S.hands[p], bc);
      S.captured[p].push(bc);
      move(ev, bc, 'cap', p, { bonus: true });
      tag(ev, p, '보너스');
      /* 보너스패를 내면 상대 피 1장을 뺏어온다(한게임 신맞고) */
      steal(S, other(p), p, 1, ev, 'bonus', st);
      if (S.deck.length) {
        var nc = S.deck.pop();
        S.hands[p].push(nc); sortHand(S.hands[p]);
        ev.push({ k: 'draw', p: p, card: nc, toHand: true });
        move(ev, nc, 'hand', p, { fromDeck: true, toHand: true });
        /* 보너스로 받은 패까지 해서 한 달 네 장이 되면 총통/들고치기 선택 */
        var cm = monthCount(S.hands[p], 4);
        var heldList = (S.held && S.held[p]) || [];
        if (cm && heldList.indexOf(cm) < 0) {
          S.pending = {
            p: p, kind: 'chongtong', month: cm, source: 'bonus',
            cards: S.hands[p].filter(function (c) { return c.month === cm; })
          };
          st.pending = S.pending;
          return st;
        }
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
      /* 이 패가 내 마지막 손패(폭탄 패 없음)면 뻑·쪽이 성립하지 않는다 */
      st.lastCard = (realCount(S, p) === 1 && !S.hands[p].some(isBomb));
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
    if (!pend || pend.kind !== 'pickFlip') return st;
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

  /* ---------------- 총통 / 들고치기 ---------------- */
  /* S.pending(kind:'chongtong')에 답한다 — 'take'면 10점 총통 승리, 'hold'면 계속 진행 */
  function resolveChongtong(S, mode) {
    var pend = S.pending;
    var st = { events: [], p: pend ? pend.p : null, endTurn: true, pending: null, chongtong: null };
    if (!pend || pend.kind !== 'chongtong') return st;
    S.pending = null;
    var p = pend.p;
    if (mode === 'hold') {
      if (!S.held) S.held = { me: [], ai: [] };
      if (S.held[p].indexOf(pend.month) < 0) S.held[p].push(pend.month);
      st.events.push({ k: 'hold', p: p, month: pend.month, source: pend.source });
      st.endTurn = false;
      st.chongtong = { p: p, mode: 'hold', month: pend.month };
      return st;
    }
    S.over = true; S.overReason = 'chongtong'; S.chongtong = p; S.winner = p;
    S.chongtongType = pend.source === 'bonus' ? 'bonus' : 'hand';
    st.events.push({ k: 'chongtong', p: p, month: pend.month, source: pend.source });
    return st;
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

  /* =====================================================================
     AI — 부정행위 없는 수읽기
       · 덱 배열(S.deck) 내용은 절대 보지 않는다. 쓰는 것은 '미지 패'의 분포뿐이다:
         전체 덱 − 내 손패 − 바닥 − 양쪽 먹은 패 − 뻑 더미 − 뒤집혀 공개된 패
       · 그 분포로 뒤집힐 월의 확률(flipP), 상대가 그 달을 들고 있을 확률(oppHasP)을 계산해
         뻑 위험 회피 · 따닥 노림 · 쪽 노림 · 고/스톱 기대값에 쓴다
       · hard(타짜)는 난수를 쓰지 않는다(항상 같은 국면에서 같은 수)
       · easy < normal < hard 순으로 수읽기 깊이와 고/스톱 판단이 달라진다
     ===================================================================== */
  var MONTH_N = (function () { var o = {}; for (var m = 1; m <= 12; m++) o[m] = 4; o[0] = 2; return o; })();

  function baseWorth(c) {
    if (!c) return 0;
    return c.kind === 'gwang' ? 5 : c.kind === 'yeol' ? 3 : c.kind === 'tti' ? 2.5
      : c.kind === 'double' ? 4 : c.kind === 'bomb' ? 3 : 1;
  }
  /* 내가 이 패들을 더 먹었을 때 오르는 점수 */
  function gainOf(S, p, cards) {
    var d0 = scoreDetail(S.captured[p]);
    var d1 = scoreDetail(S.captured[p].concat(cards || []));
    return d1.total - d0.total;
  }
  /* 미지 패 분포 — 덱 내용은 보지 않는다 */
  function revealInfo(S, p) {
    var opp = other(p);
    var rem = {};
    for (var k in MONTH_N) rem[k] = MONTH_N[k];
    if (S.bonusOn === false) rem[0] = 0;
    function mark(list) {
      (list || []).forEach(function (c) {
        if (!c || c.kind === 'bomb') return;
        rem[c.month] = Math.max(0, (rem[c.month] || 0) - 1);
      });
    }
    mark(S.hands[p]); mark(S.floor); mark(S.captured[p]); mark(S.captured[opp]);
    (S.peoks || []).forEach(function (pk) { mark(pk.cards); });
    if (S.pending && S.pending.flipCard) mark([S.pending.flipCard]);
    var unknown = 0, m2;
    for (m2 in rem) unknown += rem[m2];
    var bonusLeft = rem[0] || 0;
    var live = Math.max(1, unknown - bonusLeft);   /* 다음에 뒤집힐 수 있는(보너스가 아닌) 패 수 */
    var oppHand = realCount(S, opp);
    return {
      rem: rem, unknown: unknown, live: live, oppHand: oppHand, deckN: S.deck.length,
      /* 다음 뒤집기에서 그 달이 나올 확률 */
      flipP: function (month) { return month ? Math.max(0, rem[month] || 0) / live : 0; },
      /* 그 달 패를 상대가 손에 들고 있을 확률 — 미지 패에서 상대 손패 장수만큼 뽑았을 때 */
      oppHasP: function (month) {
        var kk = Math.max(0, rem[month] || 0), N = unknown, n = oppHand;
        if (!kk || !n || N <= 0) return 0;
        n = Math.min(n, N);
        var none = 1;
        for (var i = 0; i < n; i++) {
          var left = N - i;
          if (left <= 0) { none = 0; break; }
          none *= Math.max(0, N - kk - i) / left;
        }
        return Math.max(0, Math.min(1, 1 - none));
      }
    };
  }
  function cardWorth(c, cap) {   /* 먹었을 때 점수 증가 + 기본가치 */
    var d0 = scoreDetail(cap || []);
    var d1 = scoreDetail((cap || []).concat([c]));
    return (d1.total - d0.total) * 12 + baseWorth(c);
  }
  /* 국진 — 열끗 1장 vs 쌍피(피 2장). 배수(멍따·피박 등)까지 반영한 유효점수로 고른다 */
  function aiGukjinMode(S, p) {
    var c = undecidedGukjin(S, p);
    if (!c) return 'yeol';
    if (S && S.preset && p === 'ai') return S.presetGukjin || 'yeol';
    var before = c.gukjinAs;
    var eff = function (mode) {
      c.gukjinAs = mode === 'double' ? 'double' : 'yeol';
      var e = scoreDetail(S.captured[p]).total * multProduct(S, p);
      return e;
    };
    var y = eff('yeol'), dd = eff('double');
    c.gukjinAs = before || null;
    return dd > y ? 'double' : 'yeol';
  }
  /* 바닥 두 장 중 하나 고르기 — 두 장을 다 먹는 상황에서 더 남는 쪽을 고른다 */
  function aiBest(cands, S, p, diff) {
    if (!cands || !cands.length) return cands && cands[0];
    diff = diff || S.diff || 'normal';
    var opp = other(p);
    var best = cands[0], bv = -1e9;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      var v = gainOf(S, p, [c]) * 3 + baseWorth(c);
      /* 남아 바닥에 깔리는 한 장을 상대가 먹을 수 있다 */
      for (var j = 0; j < cands.length; j++) {
        if (i === j) continue;
        v -= (gainOf(S, opp, [cands[j]]) * 1.6 + baseWorth(cands[j]) * 0.25) * 0.5;
      }
      if (diff !== 'hard') v += Math.random() * (diff === 'easy' ? 1.6 : 0.7);
      if (v > bv) { bv = v; best = c; }
    }
    return best;
  }
  /* 버릴 때 내가 아껴 둘 값어치 — 단·광·고도리·피 완성에 가까운 패 */
  function aiKeepValue(S, p, c) {
    var md = scoreDetail(S.captured[p]), v = 0;
    if (c.kind === 'tti' && c.tti) {
      var n = md.tti.filter(function (x) { return x.tti === c.tti; }).length;
      if (n === 2) v += 8; else if (n === 1) v += 2;
    }
    if (c.kind === 'gwang' && md.gwang.length === 2) v += 8;
    if (c.kind === 'yeol' && [2, 4, 8].indexOf(c.month) >= 0) {
      var h = md.yeol.filter(function (x) { return [2, 4, 8].indexOf(x.month) >= 0; }).length;
      if (h === 2) v += 7;
    }
    if ((c.kind === 'pi' || c.kind === 'double') && md.pi >= 8) v += 4;
    return v;
  }
  /* 한 장을 더 모았을 때의 '앞으로의' 값어치 — 광 3장·단·고도리·피 10장 완성에 다가가는가 */
  function potValue(S, p, c) {
    var md = scoreDetail(S.captured[p]);
    if (c.kind === 'gwang') return md.gwang.length === 2 ? 0.6 : md.gwang.length === 1 ? 1.2 : 0.6;
    if (c.kind === 'tti') {
      if (!c.tti) return 0.3;
      var col = md.tti.filter(function (x) { return x.tti === c.tti; }).length;
      return col === 2 ? 0.4 : col === 1 ? 1.5 : 0.6;
    }
    if (c.kind === 'yeol') {
      var v = md.yeol.length >= 4 ? 1.7 : 1.0;
      if ([2, 4, 8].indexOf(c.month) >= 0) {
        var have = md.yeol.filter(function (x) { return [2, 4, 8].indexOf(x.month) >= 0; }).length;
        v += have === 2 ? 0.5 : 0.9;
      }
      return v;
    }
    if (c.kind === 'double') return 1.1;
    if (c.kind === 'pi') return md.pi >= 8 ? 1.3 : 0.5;
    return 0;
  }
  /* 버릴 때 상대를 얼마나 키우는가 */
  function aiFeedRisk(S, p, c, info) {
    var opp = other(p), od = scoreDetail(S.captured[opp]), md = scoreDetail(S.captured[p]);
    var risk = 0;
    risk += info.oppHasP(c.month) * (6 + gainOf(S, opp, [c]) * 2.5);
    if (c.kind === 'tti' && c.tti) {
      var n = od.tti.filter(function (x) { return x.tti === c.tti; }).length;
      if (n === 2) risk += 12; else if (n === 1) risk += 3;
    }
    if (c.kind === 'gwang') {
      if (od.gwang.length === 2) risk += 12; else if (od.gwang.length === 1) risk += 3;
    }
    if (c.kind === 'yeol' && [2, 4, 8].indexOf(c.month) >= 0) {
      var have = od.yeol.filter(function (x) { return [2, 4, 8].indexOf(x.month) >= 0; }).length;
      if (have === 2) risk += 10;
    }
    /* 피박 — 상대 피가 8장 이상이면 피를 더 주지 않는다(내가 피로 이기면 상대 7장 이하 조건) */
    if ((c.kind === 'pi' || c.kind === 'double') && od.pi >= 8 && md.piPts > 0) risk += 5;
    return risk;
  }
  /* 카드 한 장의 값 — 뻑 더미/바닥 3장 > 바닥 2장(따닥) > 바닥 1장 > 버리기 */
  function aiCardScore(S, p, c, info, diff) {
    var M = c.month;
    var ms = S.floor.filter(function (f) { return f.month === M; });
    var pile = null, i;
    for (i = 0; i < S.peoks.length; i++) if (S.peoks[i].month === M) pile = S.peoks[i];
    var pf = info.flipP(M);
    var oppPiN = piCount(S.captured[other(p)]);
    var hard = diff === 'hard';
    var v;
    if (pile) {
      /* 뻑 더미 네 번째 — 네 장을 먹고 피 1장(자뻑 2장) */
      var self = pile.by === p;
      v = 70 + gainOf(S, p, [c].concat(pile.cards)) * 1.5 + (self ? 3 : 1.5) * (oppPiN > 0 ? 1 : 0.2);
    } else if (ms.length >= 3) {
      v = 66 + gainOf(S, p, [c].concat(ms)) * 1.2 + (oppPiN > 0 ? 1.5 : 0.2);
    } else if (ms.length === 2) {
      /* 두 장을 먹고, 뒤집은 패까지 그 달이면 따닥(네 장 + 피 1장 + 첫따닥 7점) */
      var g2 = gainOf(S, p, [c].concat(ms));
      v = 44 + g2 * 1.6 + (potValue(S, p, c) + potValue(S, p, ms[0]) + potValue(S, p, ms[1])) * 1.2;
      v += pf * (16 + (S.ttadakDone ? 0 : 12) + (oppPiN > 0 ? 3 : 0));
    } else if (ms.length === 1) {
      var g1 = gainOf(S, p, [c, ms[0]]);
      v = 32 + g1 * 2.2 + (potValue(S, p, c) + potValue(S, p, ms[0])) * 1.4;
      /* 뻑 위험 — 뒤집은 패가 같은 달이면 세 장이 바닥에 남고 내 두 장을 잃는다 */
      v -= pf * (34 + g1 * 1.2);
      if (hard && pf > 0.18) v -= pf * 6;
    } else {
      /* 버리기 — 뒤집은 패가 같은 달이면 쪽(두 장 + 피 1장) */
      v = -6 + pf * (14 + (oppPiN > 0 ? 5 : 0));
      /* 상대에게 좋은 패를 주지 않는다 + 내가 아끼는 패를 버리지 않는다 */
      v -= aiFeedRisk(S, p, c, info);
      v -= aiKeepValue(S, p, c) * 0.8;
    }
    return v;
  }
  function chooseCard(S, p, diff) {
    diff = diff || S.diff || 'normal';
    var cands = realCards(S.hands[p]).filter(function (c) { return !isBonus(c); });
    if (!cands.length) return null;
    var info = revealInfo(S, p);
    var scored = cands.map(function (c) {
      var v = aiCardScore(S, p, c, info, diff);
      if (diff !== 'hard') v += Math.random() * (diff === 'easy' ? 2.2 : 1.1);
      return { c: c, v: v };
    });
    scored.sort(function (a, b) { return b.v - a.v; });
    if (diff === 'easy' && Math.random() < 0.3) return scored[Math.min(scored.length - 1, Math.floor(Math.random() * 4))].c;
    if (diff === 'normal' && Math.random() < 0.15) return scored[Math.min(scored.length - 1, Math.floor(Math.random() * 3))].c;
    return scored[0].c;
  }
  /* 보너스패 — 상대 피가 없으면 아끼고, 뺏을 피가 생기거나 덱이 줄면 쓴다 */
  function aiUseBonus(S, p, diff) {
    diff = diff || 'normal';
    if (diff === 'easy') return true;
    if (!realCount(S, p)) return true;                      /* 낼 일반 패가 없다 */
    if (piCount(S.captured[other(p)]) >= 1) return true;    /* 뺏어올 피가 있다 */
    var deckN = S.deck.length;
    if (deckN <= (diff === 'hard' ? 10 : 8)) return true;   /* 덱이 얼마 남지 않았다 */
    var d = scoreDetail(S.captured[p]);
    if (d.total >= 7) return true;                          /* 승부처 — 피 2장을 확보한다 */
    return false;                                            /* 상대 피가 생길 때까지 아낀다 */
  }
  function aiShakeMonth(S, p, months, diff) {
    if (!months || !months.length) return 0;
    diff = diff || 'normal';
    if (diff === 'easy') return Math.random() < 0.12 ? months[0] : 0;
    if (diff === 'normal' && Math.random() > 0.5) return 0;
    var best = 0, bv = -1;
    months.forEach(function (m) {
      var cs = S.hands[p].filter(function (c) { return c.month === m; });
      var v = 0;
      cs.forEach(function (c) { v += baseWorth(c); });
      if (cs.some(function (c) { return c.kind === 'gwang'; })) v += 2;
      if ([2, 4, 8].indexOf(m) >= 0 && cs.some(function (c) { return c.kind === 'yeol'; })) v += 1.5;
      if (v > bv) { bv = v; best = m; }
    });
    return best;
  }
  function aiPickBomb(S, p, opts) {
    var best = opts[0], bv = -1e9;
    opts.forEach(function (b) {
      var cs = S.hands[p].filter(function (c) { return c.month === b.month; }).slice(0, b.take)
        .concat(S.floor.filter(function (c) { return c.month === b.month; }).slice(0, b.type === 'bomb' ? 1 : 2));
      var v = (b.type === 'bomb' ? 3 : 0) + gainOf(S, p, cs) * 1.5 + baseWorth(cs[0]) * 0.2;
      if (v > bv) { bv = v; best = b; }
    });
    return best;
  }
  /* 폭탄·수류탄 — 상대 피가 0장이면 아끼고, 덱이 줄거나 점수·배수 이득이 크면 쓴다 */
  function aiUseBomb(S, p, diff) {
    diff = diff || 'normal';
    if (diff === 'easy') return Math.random() < 0.55;
    var oppPiN = piCount(S.captured[other(p)]);
    if (oppPiN >= 1) return true;                                /* 피를 뺏어온다 */
    var deckN = S.deck.length;
    if (deckN <= (diff === 'hard' ? 10 : 8)) return true;        /* 덱 소진 전 소모 */
    var d = scoreDetail(S.captured[p]);
    if (d.total * multProduct(S, p) >= 7) return true;            /* 점수 승부처 */
    var bo = bombChoices(S, p);
    for (var i = 0; i < bo.length; i++) {
      var b = bo[i];
      var cs = S.hands[p].filter(function (c) { return c.month === b.month; }).slice(0, b.take)
        .concat(S.floor.filter(function (c) { return c.month === b.month; }).slice(0, b.type === 'bomb' ? 1 : 2));
      var nd = scoreDetail(S.captured[p].concat(cs));
      if (nd.total - d.total >= 3 || nd.total >= 7) return true;
    }
    return false;
  }
  function aiAction(S, p, diff, plain) {
    diff = diff || S.diff || 'normal';
    /* 타짜 프리셋 차례 — 계획한 수순대로 둔다(plain: 프리셋 수순을 거치지 않는 순수 AI 판단) */
    if (S && S.preset && p === 'ai' && !plain) return presetAction(S, p);
    var a = legalActions(S, p);
    if (!a) return null;
    if (a.flipOnly) return { type: 'flip', id: a.bombIds[0] };
    if (a.pass) return { type: 'pass' };
    /* 보너스패 */
    if (a.bonus.length && (!a.cards.length || aiUseBonus(S, p, diff))) return { type: 'bonus', id: a.bonus[0] };
    /* 흔들기 — 같은 달 3장을 공개하고 ×2(여러 번 가능) */
    if (a.shake.length && !plain) {
      var sm = aiShakeMonth(S, p, a.shake, diff);
      if (sm) return { type: 'shake', month: sm };
    }
    /* 폭탄 · 수류탄 */
    if (a.bomb.length && aiUseBomb(S, p, diff)) {
      return { type: 'bomb', month: aiPickBomb(S, p, a.bomb).month };
    }
    var pick = chooseCard(S, p, diff);
    if (!pick) return { type: 'pass' };
    var act = { type: 'card', id: pick.id };
    var ms = S.floor.filter(function (c) { return c.month === pick.month; });
    if (ms.length === 2) act.pick = aiBest(ms, S, p, diff).id;
    return act;
  }
  /* 고 / 스톱 — 유효점수(점수 × 배수), 남은 턴, 상대 유효점수, 독박 위험을 함께 본다 */
  function aiGoStop(S, p, diff) {
    diff = diff || S.diff || 'normal';
    if (S && S.preset && p === 'ai') return presetGoStop(S, p);
    var d = scoreDetail(S.captured[p]);
    var od = scoreDetail(S.captured[other(p)]);
    var goN = S.go[p] || 0;
    var myMult = multProduct(S, p);
    var eff = d.total * myMult;
    var oppEff = od.total * multProduct(S, other(p));
    var deckN = S.deck.length;
    var handN = realCount(S, p);
    var hasBomb = S.hands[p].some(isBomb);
    if (!handN && !(hasBomb && deckN > 0)) return 'stop';          /* 낼 패가 없다 */
    if (goN > 0 && d.total <= S.scoreAtGo[p]) return 'stop';        /* 고도 스톱도 못 하는 상태 */
    var turns = Math.min(handN + (hasBomb ? 1 : 0), Math.ceil(deckN / 2));
    if (diff === 'easy') {
      /* 깜찍 — 점수가 꽤 커질 때까지 고를 부르는 셈 없는 승부 */
      if (d.total >= 13 || deckN <= 2) return 'stop';
      return Math.random() < 0.9 ? 'go' : 'stop';
    }
    if (diff === 'normal') {
      /* 보통 — 12점까지 밀어붙이는 적당한 욕심, 단 판이 바닥나면 끊는다 */
      if (d.total >= 12 || deckN <= 2) return 'stop';
      return Math.random() < 0.75 ? 'go' : 'stop';
    }
    /* hard(타짜) */
    var stopPts = settle(S, p, 'stop', { nagariMult: 1 }).pts;
    var need = Math.max(0, 7 - od.total);            /* 상대가 스톱하려면 필요한 점수 */
    if (need <= 0 && eff >= 7) return 'stop';        /* 상대가 이미 끊을 수 있는 점수 */
    if (turns <= 0 || deckN <= 3) return 'stop';     /* 패가 거의 없다 — 나가리 위험 */
    if (stopPts >= 16) return 'stop';                /* 한 판을 통째로 챙길 만큼 커졌다 */
    if (goN >= 3) return 'stop';                     /* 3고 이상은 더 가지 않는다 */
    /* 상대가 다음 차례에 7점을 넘겨 스톱할 확률 — 그때 잃는 금액까지 감안한 기대값 */
    var pOpp = need <= 2 ? 0.28 : need <= 4 ? 0.1 : 0.04;
    var lossPts = od.total * multProduct(S, other(p)) * (goN > 0 ? 2 : 1);   /* 고한 채 지면 독박 ×2 */
    var growth = 0.7 * Math.min(turns, 3);
    var nextMult = goN >= 2 ? Math.pow(2, goN + 1 - 2) : 1;
    var nextAdd = goN === 0 ? 1 : goN === 1 ? 2 : goN + 1;
    var futPts = ((d.total + growth + nextAdd) * nextMult) * myMult;
    var evGo = (1 - pOpp) * futPts - pOpp * lossPts;
    if (evGo > stopPts * 1.05) return 'go';
    return 'stop';
  }
  /* 총통과 들고치기 중 고르기 */
  function aiChongtong(S, p, diff) {
    diff = diff || S.diff || 'normal';
    if (diff === 'easy') return 'take';
    var myD = scoreDetail(S.captured[p]);
    var od = scoreDetail(S.captured[other(p)]);
    var eff = myD.total * multProduct(S, p);
    if (!S.deck.length) return 'take';
    if (diff === 'hard') {
      if (od.total >= 7) return 'take';
      if (eff >= 12 && S.deck.length >= 8) return 'hold';   /* 크게 앞서면 4장 흔들기로 더 벌어본다 */
      return 'take';
    }
    return Math.random() < 0.4 ? 'hold' : 'take';
  }

  /* ---------------- 정산 ---------------- */
  var chongtongPts = 10;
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

    /* 총통 — 시작 손패·보너스 드로우·바닥 모두 10점 고정 */
    if (reason === 'chongtong') {
      return {
        winner: winner, loser: loser, reason: reason, wd: wd, ld: ld,
        base: chongtongPts, goN: 0, goAdd: 0, goMult: 1, goLabel: '없음',
        afterGo: chongtongPts, mults: [], mult: 1, nagariMult: 1,
        bonus: { me: S.bonusPts.me, ai: S.bonusPts.ai },
        chongtongType: S.chongtongType || 'hand',
        bonusNet: (S.peokPts ? (S.peokPts.me - S.peokPts.ai) : 0) + ttadakNet,
        pts: chongtongPts, playerWon: winner === 'me'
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
    /* 피박 — 상대 피 7장 이하(0장 포함) */
    if (wd.piPts > 0 && ld.pi <= 7) mults.push(['피박', 2]);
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
    var diffOf = function (pp) {
      if (opt.diff && typeof opt.diff === 'object') return opt.diff[pp] || 'normal';
      return opt.diff || 'normal';
    };
    var S = createGame({ bonus: opt.bonus, rng: opt.rng, first: opt.first });
    S.diff = typeof opt.diff === 'object' ? (opt.diff.ai || 'normal') : (opt.diff || 'normal');
    var steps = 0, guard = 0;
    if (opt.onStep) opt.onStep(S, 'create');
    while (!S.over && guard++ < 1400) {
      var p = S.turn;
      if (S.pending) {
        if (S.pending.kind === 'chongtong') {
          var pc = S.pending.p;
          var stc = resolveChongtong(S, aiChongtong(S, pc, diffOf(pc)));
          if (opt.onStep) opt.onStep(S, 'chongtong', pc, stc);
          if (S.over) break;
          if (stc.endTurn) { doGoStop(S, pc, diffOf(pc)); if (!S.over) S.turn = other(pc); }
          continue;
        }
        if (S.pending.kind === 'gukjin') {
          var pg = S.pending.p;
          var stg0 = resolveGukjin(S, aiGukjinMode(S, pg));
          if (opt.onStep) opt.onStep(S, 'gukjin', pg, stg0);
          if (S.over) break;
          doGoStop(S, pg, diffOf(pg)); if (!S.over) S.turn = other(pg);
          continue;
        }
        var stp = resolvePick(S, aiPendingPick(S, p, S.pending.cards).id);
        if (opt.onStep) opt.onStep(S, 'pick', p, stp);
        if (stp && stp.pending) continue;   /* 이어서 국진 선택 대기 → 위에서 처리 */
        if (stp && stp.endTurn) { doGoStop(S, p, diffOf(p)); if (!S.over) S.turn = other(p); }
        continue;
      }
      var hasBomb = S.hands[p].some(isBomb);
      if (!realCount(S, p) && !(hasBomb && S.deck.length)) {
        if (!realCount(S, other(p)) && !(S.hands[other(p)].some(isBomb) && S.deck.length)) { S.over = true; S.overReason = 'exhaust'; break; }
        S.turn = other(p);
        continue;
      }
      var act = aiAction(S, p, diffOf(p));
      if (!act) { S.over = true; S.overReason = 'stuck'; break; }
      var st = play(S, p, act, { autoPick: function (cands, label, stt, pp) { return aiPendingPick(S, pp, cands); } });
      steps++;
      if (opt.onStep) opt.onStep(S, 'play:' + act.type, p, st);
      if (st.pending) {
        if (st.pending.kind === 'chongtong') {
          var stc2 = resolveChongtong(S, aiChongtong(S, p, diffOf(p)));
          if (opt.onStep) opt.onStep(S, 'chongtong', p, stc2);
          if (S.over) break;
          if (stc2.endTurn) { doGoStop(S, p, diffOf(p)); if (!S.over) S.turn = other(p); }
          continue;
        }
        if (st.pending.kind === 'gukjin') {
          var stg = resolveGukjin(S, aiGukjinMode(S, p));
          if (opt.onStep) opt.onStep(S, 'gukjin', p, stg);
          if (S.over) break;
          doGoStop(S, p, diffOf(p));
          if (!S.over) S.turn = other(p);
          continue;
        }
        var st2 = resolvePick(S, aiPendingPick(S, p, st.pending.cards).id);
        if (opt.onStep) opt.onStep(S, 'pick', p, st2);
        if (S.over) break;
        if (st2.pending) continue;   /* 이어서 국진 선택 대기 → 위에서 처리 */
        if (st2.endTurn) { doGoStop(S, p, diffOf(p)); if (!S.over) S.turn = other(p); }
        continue;
      }
      if (st.endTurn) {
        doGoStop(S, p, diffOf(p));
        if (!S.over) S.turn = other(p);
      }
    }
    if (!S.over) { S.over = true; S.overReason = 'guard'; }
    return { S: S, steps: steps };
  }
  function doGoStop(S, p, diff) {
    var d = scoreDetail(S.captured[p]);
    if (d.total < 7) return;
    /* 고를 부른 뒤 점수가 오르지 않았으면 고도 스톱도 하지 못하고 상대 턴으로 넘어간다 */
    if (S.go[p] > 0 && d.total <= S.scoreAtGo[p]) {
      S.goBlocked = { p: p, score: d.total, lastGo: S.scoreAtGo[p], turnNo: S.turnNo };
      return;
    }
    var c = aiGoStop(S, p, diff);
    if (c === 'go') { S.go[p]++; S.scoreAtGo[p] = d.total; }
    else { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = settle(S, p, 'stop'); }
  }

  root.MATGO = {
    MONTH_NAMES: MONTH_NAMES, KIND_NAMES: KIND_NAMES, DAN_NAMES: DAN_NAMES,
    PAK: PAK, buildDeck: buildDeck, shuffle: shuffle,
    scoreDetail: scoreDetail, piCount: piCount, multListOf: multListOf, multProduct: multProduct, cardName: cardName,
    createGame: createGame, createPresetGame: createPresetGame, legalActions: legalActions, play: play, resolvePick: resolvePick,
    checkEnd: checkEnd, settle: settle, sortHand: sortHand,
    bombChoices: bombChoices, bombMonths: bombMonths, realCount: realCount, realCards: realCards, isBomb: isBomb,
    aiAction: aiAction, aiGoStop: aiGoStop, aiBest: aiBest, aiChongtong: aiChongtong, resolveChongtong: resolveChongtong,
    aiPendingPick: aiPendingPick, presetAction: presetAction, presetGoStop: presetGoStop, presetPickId: presetPickId, presetStep: presetStep,
    revealInfo: revealInfo, chooseCard: chooseCard, gainOf: gainOf,
    resolveGukjin: resolveGukjin, aiGukjinMode: aiGukjinMode, gukjinPreview: gukjinPreview, undecidedGukjin: undecidedGukjin,
    isBonus: isBonus, isDoublePi: isDoublePi, GUKJIN_ID: GUKJIN_ID,
    totalCards: totalCards, allCards: allCards, selfPlay: selfPlay
  };
})(typeof window !== 'undefined' ? window : this);
