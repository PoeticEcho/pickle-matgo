/* =====================================================================
   피클 맞고 — 도사(투시 알파-베타) 엔진 · dosa-ai.js
   ---------------------------------------------------------------------
   engine.js(순수 규칙 + 공정 초보/고수) 위에 얹는 '별도' 수읽기 엔진입니다.
   도사는 상대 손패와 남은 더미를 모두 보는 투시형이며, 실제 규칙 실행은
   전부 MATGO.play · legalActions · resolvePick · resolveGukjin ·
   resolveChongtong · settle · scoreDetail 을 그대로 씁니다(규칙 복제 없음).

   수읽기 단계 (dosaLevel)
     1 — 1수 앞서 읽기 : depth 2 (내 수 + 상대 즉각 응수 1수)
     2 — 3수 마저 읽기 : depth 3 (3플라이 알파-베타)
     3 — 전수 읽기     : 중반 depth 6·branch 8, 종반(남은 실제 패 ≤ 10) 끝까지(depth ≤ 12)

   의사결정
     chooseAction(S, who, level)        수(손패·보너스·폭탄·흔들기·뒤집기·패스)
     chooseGoStop(S, who, level)        고/스톱 — 리스크 0% 고 금지 규칙 포함
     choosePick(S, who, cands, level)   뒤집은 패가 바닥 두 장과 맞았을 때
     chooseGukjin(S, who, level)        국진(열끗/쌍피)
     chooseChongtong(S, who, level)     총통/들고치기
     recommendForPlayer(S, level)       유저 훈수 — 최선 패 + 이유 태그 + 유리도
   who === 'ai' 이면 AI 극대화, who === 'me' 이면 유저 극대화로 고릅니다.

   window.DOSA_AI (브라우저) / module.exports (Node)
   ===================================================================== */
(function (root, factory) {
  'use strict';
  var MATGO = (root && root.MATGO) ||
    (typeof require === 'function' ? require('./engine.js').MATGO : null);
  var api = factory(MATGO);
  if (root) root.DOSA_AI = api;
  if (typeof module === 'object' && module && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this, function (MATGO) {
  'use strict';
  if (!MATGO) throw new Error('DOSA_AI: engine.js(MATGO)를 먼저 불러와야 합니다');

  var LEVEL_NAME = { 1: '1수', 2: '3수', 3: '전수' };
  var BIG = 900;                       /* 종료 국면 기본값 — 중반 평가(±200)를 압도한다 */

  function other(p) { return p === 'me' ? 'ai' : 'me'; }
  function isBomb(c) { return !!c && c.kind === 'bomb'; }
  function realCards(list) { return (list || []).filter(function (c) { return !isBomb(c); }); }
  function realCount(S, p) { return MATGO.realCount(S, p); }
  function now() { return Date.now(); }
  function normLevel(lv) { return lv === 1 || lv === 3 ? lv : 2; }

  /* ---------------- 상태 복제 ----------------
     카드 객체의 동일성(같은 카드가 pending.cards 와 바닥 양쪽에 있는 경우)을 지켜야
     resolvePick 이 remove(floor, card) 로 찾을 수 있다. 그래서 카드 단위 메모 복제. */
  function cloneState(S) {
    var cm = new Map();
    function cc(c) {
      if (!c) return c;
      var x = cm.get(c);
      if (x) return x;
      x = { id: c.id, month: c.month, kind: c.kind, tti: c.tti == null ? null : c.tti, art: c.art == null ? null : c.art };
      if (c.gukjinAs) x.gukjinAs = c.gukjinAs;
      if (c.by) x.by = c.by;
      if (c.turn != null) x.turn = c.turn;
      cm.set(c, x);
      return x;
    }
    function cs(list) {
      var a = [], i;
      if (!list) return a;
      for (i = 0; i < list.length; i++) a.push(cc(list[i]));
      return a;
    }
    var o = {};
    for (var k in S) o[k] = S[k];           /* 원시값·읽기 전용 참조는 그대로 */
    o.deck = cs(S.deck);
    o.floor = cs(S.floor);
    o.hands = { me: cs(S.hands.me), ai: cs(S.hands.ai) };
    o.captured = { me: cs(S.captured.me), ai: cs(S.captured.ai) };
    o.peoks = (S.peoks || []).map(function (pk) {
      return { month: pk.month, by: pk.by == null ? null : pk.by, turn: pk.turn || 0, cards: cs(pk.cards) };
    });
    o.held = { me: (S.held && S.held.me ? S.held.me : []).slice(), ai: (S.held && S.held.ai ? S.held.ai : []).slice() };
    o.shaken = { me: (S.shaken && S.shaken.me ? S.shaken.me : []).slice(), ai: (S.shaken && S.shaken.ai ? S.shaken.ai : []).slice() };
    o.gukjinMode = { me: S.gukjinMode && S.gukjinMode.me, ai: S.gukjinMode && S.gukjinMode.ai };
    o.shakeN = { me: S.shakeN.me, ai: S.shakeN.ai };
    o.bombN = { me: S.bombN.me, ai: S.bombN.ai };
    o.go = { me: S.go.me, ai: S.go.ai };
    o.scoreAtGo = { me: S.scoreAtGo.me, ai: S.scoreAtGo.ai };
    o.bonusPts = { me: S.bonusPts.me, ai: S.bonusPts.ai };
    o.peokPts = { me: S.peokPts.me, ai: S.peokPts.ai };
    o.ttadakPts = { me: S.ttadakPts.me, ai: S.ttadakPts.ai };
    o.peokCount = { me: S.peokCount.me, ai: S.peokCount.ai };
    o.peokStack = { me: S.peokStack.me, ai: S.peokStack.ai };
    o.played = { me: S.played.me, ai: S.played.ai };
    o.log = [];
    o.pending = S.pending ? {
      p: S.pending.p, kind: S.pending.kind, month: S.pending.month, source: S.pending.source,
      cards: cs(S.pending.cards || []), flipCard: cc(S.pending.flipCard)
    } : null;
    return o;
  }

  /* ---------------- 가벼운 투시 판단(복제 없이) ---------------- */
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function baseWorth(c) {
    if (!c) return 0;
    return c.kind === 'gwang' ? 5 : c.kind === 'yeol' ? 3 : c.kind === 'tti' ? 2.5
      : c.kind === 'double' ? 4 : c.kind === 'bomb' ? 3 : 1;
  }
  /* 바닥 두 장 중 하나 고르기 — 먹는 값 + 남겨 둘 패의 위협(투시라 상대 손패까지 안다) */
  function pickByGain(S, p, cands) {
    if (!cands || !cands.length) return null;
    if (cands.length === 1) return cands[0];
    var opp = other(p), best = cands[0], bv = -1e9;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i], v = MATGO.gainOf(S, p, [c]) * 3 + baseWorth(c);
      for (var j = 0; j < cands.length; j++) {
        if (i === j) continue;
        var rest = cands[j];
        v -= MATGO.gainOf(S, opp, [rest]) * 2 + baseWorth(rest) * 0.5;
      }
      if (v > bv) { bv = v; best = c; }
    }
    return best;
  }
  /* 국진 — 열끗 1장 vs 쌍피(피 2장).
     · 당장 점수가 다르면 점수·배수가 높은 쪽
     · 동점이면(초·중반은 대개 0점 동점) evalAi로 비교하고, 그래도 같으면 'double'.
       열끗 1장은 고도리·멍따가 아니면 점수가 안 되지만 피 2장은 피 10장·피박에 직접 닿는다.
       단, 열끗을 남겨 멍따(7장)에 닿을 수 있는 패면 'yeol'을 우선한다. */
  function gukjinBest(S, p) {
    var c = MATGO.undecidedGukjin(S, p);
    if (!c) return 'yeol';
    var before = c.gukjinAs;
    function score(mode) {
      c.gukjinAs = mode;
      return MATGO.scoreDetail(S.captured[p]).total * MATGO.multProduct(S, p);
    }
    var y = score('yeol');
    var d = score('double');
    var pick;
    if (d > y) pick = 'double';
    else if (y > d) pick = 'yeol';
    else {
      /* 동점 — 투시 평가값으로 한 번 더 견준다 */
      c.gukjinAs = 'yeol'; var ey = evalAi(S);
      c.gukjinAs = 'double'; var ed = evalAi(S);
      if (p === 'ai' ? ey > ed : ey < ed) pick = 'yeol';
      else {
        /* 그래도 같으면 쌍피. 열끗 5장째·멍따에 닿는 경우만 열끗 */
        var yd = MATGO.scoreDetail(S.captured[p]);
        var yeolN = yd.yeol.length;                       /* gukjinAs='double' 기준 — 국진은 아직 열끗이 아니다 */
        var reach = (S.hands[p] || []).filter(function (x) { return x.kind === 'yeol' && x.month; }).length +
          (S.deck || []).filter(function (x) { return x.kind === 'yeol' && x.month; }).length * 0.5 +
          (S.floor || []).filter(function (x) { return x.kind === 'yeol' && x.month; }).length * 0.7;
        pick = (yeolN + 1 >= 5 || yeolN + 1 + reach >= 7) ? 'yeol' : 'double';
      }
    }
    c.gukjinAs = before || null;
    return pick;
  }
  /* 총통과 들고치기 — 이길 수 있으면 총통, 크게 앞서고 더미가 넉넉하면 들고치기 */
  function chongtongBest(S, p) {
    if (!S.deck || !S.deck.length) return 'take';
    var od = MATGO.scoreDetail(S.captured[other(p)]);
    if (od.total >= 7) return 'take';
    var eff = MATGO.scoreDetail(S.captured[p]).total * MATGO.multProduct(S, p);
    if (eff >= 12 && S.deck.length >= 8) return 'hold';
    return 'take';
  }

  /* ---------------- 점수판 ---------------- */
  function piOfHand(list) {
    var n = 0;
    (list || []).forEach(function (c) {
      if (c.gukjinAs === 'double' || c.kind === 'double') n += 2;
      else if (c.kind === 'pi') n += 1;
    });
    return n;
  }
  /* 손패 잠재력 — '앞으로 더 만들 수 있는' 점수만 센다.
     · 이미 먹어 확정된 광·단·열끗·피는 d.total에 이미 들어 있으므로 다시 주지 않는다(중복 집계 금지)
     · 상대가 이미 먹었거나 상대 손에 든 패로는 이룰 수 없는 족보는 죽은 족보로 보고 뺀다(투시)
     · 내 손패(확실) > 바닥(넘어올 수 있음) > 더미(뒤집히면) 순으로 무게를 둔다 */
  function handPotential(S, p) {
    var opp = other(p);
    var d = MATGO.scoreDetail(S.captured[p]);
    var od = MATGO.scoreDetail(S.captured[opp]);
    var hand = realCards(S.hands[p]);
    var v = 0, i, m;

    /* 손패 같은 달 3장 — 흔들기·폭탄 값(내 손에만 있는 잠재력) */
    var cnt = {};
    for (i = 0; i < hand.length; i++) {
      m = hand[i].month;
      if (!m) continue;
      cnt[m] = (cnt[m] || 0) + 1;
    }
    for (m in cnt) { if (cnt[m] >= 3) v += 9; else if (cnt[m] === 2) v += 2.4; }

    /* 내가 아직 가져올 수 있는 패 — 상대 손·상대 먹은 패는 영원히 못 먹는다 */
    var oppHas = {};
    (S.captured[opp] || []).forEach(function (c) { oppHas[c.id] = 1; });
    (S.hands[opp] || []).forEach(function (c) { oppHas[c.id] = 1; });
    var reach = [];
    (S.floor || []).forEach(function (c) { if (!oppHas[c.id]) reach.push({ c: c, w: 0.7 }); });
    (S.deck || []).forEach(function (c) { if (!oppHas[c.id]) reach.push({ c: c, w: 0.35 }); });
    (S.peoks || []).forEach(function (pk) {
      var can = cnt[pk.month] > 0;               /* 그 달 네 번째 장을 들고 있어야 뻑 더미를 먹는다 */
      pk.cards.forEach(function (c) { if (!oppHas[c.id]) reach.push({ c: c, w: can ? 0.8 : 0 }); });
    });
    function reachOf(fn) {
      var n = 0;
      reach.forEach(function (x) { if (fn(x.c)) n += x.w; });
      return n;
    }

    /* 단 — 상대가 같은 단 한 장이라도 먹었으면 영원히 불가능 */
    ['hong', 'cheong', 'cho'].forEach(function (col) {
      var dn = null;
      for (var k = 0; k < d.dans.length; k++) if (d.dans[k].col === col) dn = d.dans[k];
      if (!dn || dn.done) return;
      if (od.tti.some(function (c) { return c.tti === col; })) return;
      var hold = hand.filter(function (c) { return c.kind === 'tti' && c.tti === col; }).length;
      var rest = reachOf(function (c) { return c.kind === 'tti' && c.tti === col; });
      var need = 3 - dn.n;
      if (need <= 0) return;
      if (hold >= need) v += 6;                    /* 손에 있어 곧 완성 */
      else if (hold + rest >= need) v += 2.5 * Math.min(1, (hold + rest) / need);
    });

    /* 광 — 다음 문턱(3·4·5광)까지 남은 장수만 본다(이미 받은 광 점수는 d.total에 있다) */
    if (d.gwang.length < 5) {
      var gHold = hand.filter(function (c) { return c.kind === 'gwang'; }).length;
      var gRest = reachOf(function (c) { return c.kind === 'gwang'; });
      var gNeed = d.gwang.length < 3 ? 3 - d.gwang.length : 1;
      var gGain = d.gwang.length === 4 ? 10 : d.gwang.length === 3 ? 1.5 : 3.5;
      if (gHold + gRest >= gNeed) v += gGain * Math.min(1, (gHold + gRest) / gNeed);
    }

    /* 고도리 — 상대가 2·4·8월 열끗을 하나라도 먹었으면 죽은 족보 */
    if (!od.yeol.some(function (c) { return c.month === 2 || c.month === 4 || c.month === 8; })) {
      var haveGod = [2, 4, 8].filter(function (mm) {
        return d.yeol.some(function (c) { return c.month === mm; });
      }).length;
      if (haveGod < 3) {
        var hGod = [2, 4, 8].filter(function (mm) {
          return hand.some(function (c) { return c.month === mm && c.kind === 'yeol'; });
        }).length;
        var rGod = 0;
        [2, 4, 8].forEach(function (mm) {
          rGod += reachOf(function (c) { return c.month === mm && c.kind === 'yeol'; });
        });
        var nGod = 3 - haveGod;
        if (hGod >= nGod) v += 5;
        else if (hGod + rGod >= nGod) v += 2 * Math.min(1, (hGod + rGod) / nGod);
      }
    }

    /* 멍따 — 열끗 7장(×2). 아직 7장 미만일 때만 잠재력으로 본다 */
    if (d.yeol.length < 7) {
      var yHold = hand.filter(function (c) { return c.kind === 'yeol'; }).length;
      var yRest = reachOf(function (c) { return c.kind === 'yeol'; });
      if (d.yeol.length + yHold >= 7) v += 5;
      else if (d.yeol.length + yHold + yRest >= 7) v += 2;
    }

    /* 피 — 10장 문턱까지. 이미 10장이면 d.total의 피 점수로 계산됐다 */
    if (d.pi < 10) {
      var piHold = piOfHand(hand);
      var piRest = reachOf(function (c) { return c.kind === 'pi' || c.kind === 'double'; });
      var piNeed = 10 - d.pi;
      if (piHold >= piNeed) v += 4;
      else if (piHold + piRest >= piNeed) v += 2 * Math.min(1, (piHold + piRest) / piNeed);
      else if (d.pi + piHold >= 9) v += 1.2;
    }
    return v;
  }
  /* 다음 뒤집기에서 차례인 쪽이 가져갈 이득 — 맨 위가 보너스 쌍피면 그것도 먹고
     그 아래 실제 월패까지 이어서 뒤집으므로 두 장까지 본다 */
  function flipProspectBonus(S) {
    var d = S.deck || [];
    var bonus = 0, step = 0;
    for (var i = d.length - 1; i >= 0 && step < 3; i--, step++) {
      var c = d[i];
      if (c.month === 0) { bonus += 6; continue; }          /* 공짜 쌍피(피 2장) */
      if (S.floor.some(function (x) { return x.month === c.month; })) bonus += 4;
      else if (S.peoks.some(function (pk) { return pk.month === c.month; })) bonus += 5;
      break;
    }
    return bonus;
  }
  /* AI 관점 평가값. 종료면 승패·점수, 진행 중이면 점수·배수·잠재력·투시 이득 */
  function evalAi(S) {
    var tv = terminalValue(S);
    if (tv !== null) return tv;
    var ai = MATGO.scoreDetail(S.captured.ai);
    var me = MATGO.scoreDetail(S.captured.me);
    var aiMult = MATGO.multProduct(S, 'ai');
    var meMult = MATGO.multProduct(S, 'me');
    /* 7점 미만에서는 배수를 그대로 곱하지 않는다 — 아직 승부가 나지 않았는데 흔들기·폭탄
       배수만으로 형세값이 튀지 않게 1 + (mult-1)·0.25 로 누른다(7점 이상은 온전히 반영) */
    var aiW = ai.total >= 7 ? aiMult : 1 + (aiMult - 1) * 0.25;
    var meW = me.total >= 7 ? meMult : 1 + (meMult - 1) * 0.25;
    var v = (ai.total * aiW) * 14 - (me.total * meW) * 15;
    v += (ai.pi - me.pi) * 1.9;
    v += (ai.gwang.length - me.gwang.length) * 4.5;
    v += (ai.yeol.length - me.yeol.length) * 2.2;
    v += (ai.tti.length - me.tti.length) * 1.8;
    v += S.bombN.ai * 6 - S.bombN.me * 8;
    v += S.shakeN.ai * 6 - S.shakeN.me * 8;
    v += S.go.ai * 3 - S.go.me * 4;
    if (ai.total >= 6) v += 10;
    if (ai.total === 6) v += 12;              /* 6점 — 한 장이면 승부처 */
    if (me.total >= 6) v -= 14;
    if (me.total === 6) v -= 14;
    v += handPotential(S, 'ai') - handPotential(S, 'me') * 1.05;
    /* 투시 — 다음 뒤집힐 패(보너스 쌍피면 그 아래 월패까지)를 지금 차례인 쪽이 먹으면 이득 */
    var fb = flipProspectBonus(S);
    if (fb) v += (S.turn === 'ai' ? fb : -fb);
    return v;
  }
  /* 승부가 난 국면의 값 — 이긴 쪽 +BIG(+점수), 나가리는 점수차만 */
  function terminalValue(S) {
    if (!S || !S.over) return null;
    if (S.winner) {
      var pts = 7;
      try {
        var reason = S.overReason === 'peok3' ? 'peok3' : S.overReason === 'chongtong' ? 'chongtong' : 'stop';
        var r = MATGO.settle(S, S.winner, reason, { nagariMult: 1 });
        if (r && r.pts) pts = r.pts;
      } catch (e) { }
      var mag = BIG + Math.min(600, pts * 8);
      return S.winner === 'ai' ? mag : -mag;
    }
    var aiT = MATGO.scoreDetail(S.captured.ai).total;
    var meT = MATGO.scoreDetail(S.captured.me).total;
    return (aiT - meT) * 4;
  }
  function stopValueOf(S, p) {
    var pts = 7;
    try {
      var r = MATGO.settle(S, p, 'stop', { nagariMult: 1 });
      if (r && r.pts) pts = r.pts;
    } catch (e) { }
    var mag = BIG + Math.min(600, pts * 8);
    return p === 'ai' ? mag : -mag;
  }
  function winPctOf(v, who) {
    var ai = 100 / (1 + Math.exp(-v / 70));
    ai = Math.max(1, Math.min(99, Math.round(ai)));
    return who === 'ai' ? ai : 100 - ai;
  }
  /* 평가값 → 대략적인 점수 우위(점) — 종료 국면은 ±30점으로 묶어 보여 준다 */
  function marginOf(v) {
    if (v >= BIG) return 30;
    if (v <= -BIG) return -30;
    return Math.max(-30, Math.min(30, v / 14));
  }

  /* ---------------- 진행 시뮬레이션 (실제 엔진 함수) ---------------- */
  function cannotPlay(S, p) {
    return !MATGO.hasPlayable(S, p);       /* 일반 손패도, 뒤집을 폭탄 패도 없다 */
  }
  /* 낼 패가 없는 쪽은 건너뛰고, 양쪽 다 못 내면 나가리 */
  function passDeadTurns(S) {
    var guard = 0;
    while (!S.over && guard++ < 4) {
      var p = S.turn;
      if (!cannotPlay(S, p)) return;
      var o = other(p);
      if (cannotPlay(S, o)) { S.over = true; S.overReason = 'exhaust'; S.winner = null; return; }
      S.turn = o;
    }
  }
  /* 턴이 끝난 뒤 그 사람의 선택 — 'gostop'(고/스톱) | 'pass'(그냥 넘김) | 'stop'(강제 스톱) */
  function endTurnOutcome(S, p) {
    var d = MATGO.scoreDetail(S.captured[p]);
    if (d.total < 7) return 'pass';
    if (S.go[p] > 0 && d.total <= S.scoreAtGo[p]) return 'pass';   /* 고 후 점수 그대로 — 턴 넘김 */
    if (!MATGO.hasPlayable(S, p)) return 'stop';                   /* 낼 패도, 뒤집을 폭탄 패도 없으면 자동 스톱 */
    return 'gostop';
  }
  /* 액션 하나를 복제본에 적용하고 '다음 결정 지점'까지 진행한다 */
  function applyAct(S0, p, act) {
    var S = cloneState(S0);
    var st = MATGO.play(S, p, act, { autoPick: function (cands) { return pickByGain(S, p, cands); } });
    if (!st || (!st.events.length && !st.pending)) return null;      /* 불법수 — 버린다 */
    var events = st.events.slice(), guard = 0;
    while (S.pending && guard++ < 6) {
      var pend = S.pending;
      if (pend.kind === 'chongtong') {
        var sc = MATGO.resolveChongtong(S, chongtongBest(S, pend.p));
        if (sc && sc.events) events = events.concat(sc.events);
      } else if (pend.kind === 'gukjin') {
        var sg = MATGO.resolveGukjin(S, gukjinBest(S, pend.p));
        if (sg && sg.events) events = events.concat(sg.events);
      } else {
        var pc = pickByGain(S, pend.p, pend.cards);
        var sp = MATGO.resolvePick(S, pc ? pc.id : undefined);
        if (sp && sp.events) events = events.concat(sp.events);
        if (sp && sp.endTurn) st.endTurn = true;
      }
      if (S.over) break;
    }
    var res = { ns: S, events: events, goOptions: false, terminal: !!S.over };
    if (S.over) return res;
    if (st.endTurn) {
      var out = endTurnOutcome(S, p);
      if (out === 'gostop') { res.goOptions = true; return res; }
      if (out === 'stop') {
        S.over = true; S.overReason = 'stop'; S.winner = p;
        res.terminal = true;
        return res;
      }
      S.turn = other(p);
      passDeadTurns(S);
      res.terminal = !!S.over;
    } else {
      S.turn = p;                                                    /* 흔들기·보너스 — 같은 차례 계속 */
    }
    return res;
  }
  /* 고를 부른 상태로 넘긴다 */
  function withGo(S, p) {
    var t = cloneState(S);
    var d = MATGO.scoreDetail(t.captured[p]);
    t.go[p]++;
    t.scoreAtGo[p] = d.total;
    t.turn = other(p);
    passDeadTurns(t);
    return t;
  }

  /* ---------------- 후보수 ---------------- */
  /* engine.js legalActions 반환 구조 확인(2026-12-13):
     · 손에 폭탄 패(kind:'bomb')가 있으면 flipOnly=true + bombIds 만 — 일반 손패 수 없음
     · 손패가 0장일 때만 pass=true + stuck=true — 이때 cards 는 비어 있다(둘 다 가능한 경우 없음)
     · 보너스패(bonus)·일반 손패(cards)는 함께 온다 — 보너스를 쓰면 같은 차례가 이어진다
     그래서 pass 는 '손패 0장' 전용이며, cards 가 같이 오는 경우는 없다. 그래도 구조가 바뀌면
     손패 수를 버리지 않도록 la.cards 가 있으면 pass 와 함께 넣는다. */
  function enumerate(S, p) {
    var la = MATGO.legalActions(S, p);
    if (!la) return [];
    var acts = [];
    if (la.flipOnly) {
      if (la.bombIds && la.bombIds.length) acts.push({ type: 'flip', id: la.bombIds[0] });   /* 폭탄 패는 동치 — 한 장만 */
      return acts;
    }
    var passOnly = !!la.pass && !(la.cards && la.cards.length);
    if (la.pass) acts.push({ type: 'pass' });
    if (passOnly) return acts;
    (la.bonus || []).forEach(function (id) { acts.push({ type: 'bonus', id: id }); });
    (la.shake || []).forEach(function (m) { acts.push({ type: 'shake', month: m }); });
    (la.bomb || []).forEach(function (b) { acts.push({ type: 'bomb', month: b.month }); });
    /* 폭탄 패(뒤집기 전용)는 동치라 한 장만 — 같은 서브트리를 두 번 읽지 않는다 */
    if (la.bombIds && la.bombIds.length) acts.push({ type: 'flip', id: la.bombIds[0] });
    var seenCard = {};
    (la.cards || []).forEach(function (id) {
      var c0 = byId(S.hands[p], id);
      if (c0) {
        /* 같은 월·종류·단·국진 여부가 같은 패(예: 같은 달 단피 2장)는 서로 바꿔도 같은 수다 */
        var sig = c0.month + '|' + c0.kind + '|' + (c0.tti || '') + '|' + (c0.id === 'm09-01' ? 'g' : '');
        if (seenCard[sig]) return;
        seenCard[sig] = true;
      }
      var c = byId(S.hands[p], id);
      var ms = c ? S.floor.filter(function (f) { return f.month === c.month; }) : [];
      if (ms.length === 2) ms.forEach(function (m) { acts.push({ type: 'card', id: id, pick: m.id }); });
      else acts.push({ type: 'card', id: id });
    });
    return acts;
  }
  /* 다음에 뒤집힐 패(투시) — 도사는 더미 맨 위까지 본다 */
  function topFlip(S) {
    for (var i = (S.deck || []).length - 1; i >= 0; i--) {
      if (S.deck[i] && !isBomb(S.deck[i]) && S.deck[i].kind !== 'bonus') return S.deck[i];
    }
    return null;
  }
  /* 후보 정렬용 가벼운 휴리스틱 — 상태 복제 없이 지금 보이는 것만 본다(지연 전개의 1차 순서)
     값은 언제나 'p 본인 기준'(높을수록 p 에게 유리)이다. 누가 두는지와 무관하게
     내림차순으로 정렬한다(정렬 방향 반전 버그 수정). */
  function quickHeuristic(S, p, act) {
    if (act.type === 'shake') return 6;
    if (act.type === 'bonus') return 5.5;              /* 보너스 쌍피 — 같은 차례 + 상대 피 1장 강탈 */
    if (act.type === 'flip') return 0.5;               /* 폭탄 패 뒤집기 — 손패를 지키며 한 장 회수 */
    if (act.type === 'bomb') {
      var bo = MATGO.bombChoices(S, p).filter(function (b) { return b.month === +act.month; })[0];
      return bo && bo.type === 'bomb' ? 8 : 5;         /* 폭탄(최대 4장 회수) 8 · 수류탄 5 */
    }
    var c = byId(S.hands[p], act.id);
    if (!c) return -1e9;
    /* 뻑 더미 되살리기 — 내 뻑 더미를 먹어 7점 변동이 걸리면 크게 */
    if (S.peoks.some(function (pk) { return pk.month === c.month; })) return 7 + MATGO.gainOf(S, p, [c]) * 2;
    var ms = S.floor.filter(function (f) { return f.month === c.month; });
    var tgt = act.pick ? byId(S.floor, act.pick) : (ms.length === 1 ? ms[0] : null);
    if (!ms.length) {
      /* 바닥 매칭 0장 — 버리는 패. 뒤집을 패가 같은 달이면 쪽으로 2장 회수 */
      var top = topFlip(S);
      if (top && top.month === c.month) return 5;
      return -baseWorth(c) * 0.5;                      /* 아까운 패를 먼저 버리지 않도록 */
    }
    var v = 2 + MATGO.gainOf(S, p, tgt ? [c, tgt] : [c]) * 2;
    if (tgt) v += baseWorth(tgt) * 0.6;
    return v;
  }
  /* 복제 없이 후보를 휴리스틱 순으로 — 알파-베타가 일찍 컷하면 나머지는 복제하지 않는다.
     _q 는 p 본인 기준 값이므로 p 가 누구든 내림차순(가장 유리한 수 먼저)으로 통일한다. */
  function orderedActs(S, p) {
    var acts = enumerate(S, p), i;
    for (i = 0; i < acts.length; i++) acts[i]._q = quickHeuristic(S, p, acts[i]);
    acts.sort(function (a, b) { return b._q - a._q; });
    return acts;
  }
  /* 후보 하나를 실제로 진행시킨 뒤의 값 — 깊이가 남았으면 그 너머를 search로 읽는다 */
  function quickValue(kid, p) {
    var r = kid.res;
    if (r.terminal) { var tv = terminalValue(r.ns); return tv === null ? 0 : tv; }
    if (r.goOptions) {
      var sv = stopValueOf(r.ns, p);
      var gv = evalAi(withGo(r.ns, p));
      return p === 'ai' ? Math.max(sv, gv) : Math.min(sv, gv);
    }
    return evalAi(r.ns);
  }
  /* 대기(총통·국진·바닥 선택)를 가장 좋은 기본값으로 정리 — 평가 전에 판을 확정한다 */
  function clearPendings(S) {
    var guard = 0;
    while (S.pending && guard++ < 6) {
      var pend = S.pending;
      if (pend.kind === 'chongtong') MATGO.resolveChongtong(S, chongtongBest(S, pend.p));
      else if (pend.kind === 'gukjin') MATGO.resolveGukjin(S, gukjinBest(S, pend.p));
      else {
        var pc = pickByGain(S, pend.p, pend.cards);
        MATGO.resolvePick(S, pc ? pc.id : undefined);
      }
      if (S.over) break;
    }
  }
  /* 턴이 끝난 뒤의 값 — 스톱(확정 승리) / 고 선택 / 계속 진행 */
  function endTurnValue(S, p, cfg, depth) {
    var isMax = p === 'ai';
    var out = endTurnOutcome(S, p);
    if (out === 'stop') {
      S.over = true; S.overReason = 'stop'; S.winner = p;
      var tv = terminalValue(S);
      return tv === null ? 0 : tv;
    }
    if (out === 'gostop') {
      var sv = stopValueOf(S, p);
      if (depth <= 0 || budgetOut(cfg)) return isMax ? Math.max(sv, evalAi(S)) : Math.min(sv, evalAi(S));
      var gv = search(withGo(S, p), depth - 1, -Infinity, Infinity, cfg, 0);
      return isMax ? Math.max(sv, gv) : Math.min(sv, gv);
    }
    S.turn = other(p);
    passDeadTurns(S);
    return search(S, depth, -Infinity, Infinity, cfg, 0);
  }

  /* ---------------- 알파-베타 ----------------
     Lv.3(전수) 예산은 실측으로 정했다(2026-12-13, 500판 벤치 — tests/dosa_bench.js).
     여기 값은 `_internals.tune` 으로 열어 두어 벤치에서 예산만 바꿔 재측정할 수 있다. */
  var TUNE = {
    midDepth: 6, midBranch: 8, midRootBranch: 16, midMaxNodes: 1600, midMs: 60,
    fullRemain: 10, fullDeckRemain: 13, fullDepthMax: 12, fullMaxNodes: 6000, fullMs: 80
  };
  function makeCfg(level, S) {
    var cfg = { level: level, nodes: 0, deadline: 0, maxNodes: 20000, branch: 6, rootBranch: 10, depth: 3, full: false, ms: 300 };
    if (level === 1) { cfg.depth = 2; cfg.branch = 5; cfg.rootBranch = 10; cfg.maxNodes = 8000; cfg.ms = 120; }
    else if (level === 2) { cfg.depth = 3; cfg.branch = 6; cfg.rootBranch = 12; cfg.maxNodes = 30000; cfg.ms = 320; }
    else {
      var remain = realCount(S, 'me') + realCount(S, 'ai');
      cfg.full = (remain <= TUNE.fullRemain) ||
        (remain <= TUNE.fullDeckRemain && S.deck.length <= 4);
      cfg.depth = cfg.full ? Math.min(TUNE.fullDepthMax, Math.max(TUNE.midDepth, remain + 3)) : TUNE.midDepth;
      /* 진짜 전수 — 종반에는 후보를 자르지 않는다(노드·시간 예산이 안전장치) */
      cfg.branch = cfg.full ? Infinity : TUNE.midBranch;
      cfg.rootBranch = cfg.full ? Infinity : TUNE.midRootBranch;
      cfg.maxNodes = cfg.full ? TUNE.fullMaxNodes : TUNE.midMaxNodes;
      cfg.ms = cfg.full ? TUNE.fullMs : TUNE.midMs;
    }
    cfg.deadline = now() + cfg.ms;
    return cfg;
  }
  function budgetOut(cfg) {
    return cfg.nodes > cfg.maxNodes || now() > cfg.deadline;
  }
  /* 자식 하나의 값. 보너스·흔들기처럼 같은 차례가 이어지는 수(r.ns.turn === p)는
     깊이를 깎지 않고 연쇄 카운터(chain < 4)로만 막는다 — 실제 손패를 내기 전에 시야가 0이 되지 않게 */
  function valueOfChild(kid, p, depth, alpha, beta, cfg, chain) {
    var r = kid.res;
    if (r.terminal) {
      var tv = terminalValue(r.ns);
      return tv === null ? 0 : tv;
    }
    if (r.goOptions) {
      var sv = stopValueOf(r.ns, p);
      if (depth <= 0 || budgetOut(cfg)) return p === 'ai' ? Math.max(sv, evalAi(r.ns)) : Math.min(sv, evalAi(r.ns));
      var gs = withGo(r.ns, p);
      var gv = search(gs, depth - 1, alpha, beta, cfg, 0);
      return p === 'ai' ? Math.max(sv, gv) : Math.min(sv, gv);
    }
    var nd = depth - 1, nextChain = 0;
    if (r.ns.turn === p) { nd = depth; nextChain = (chain || 0) + 1; }
    if (nextChain >= 4) return evalAi(r.ns);
    return search(r.ns, nd, alpha, beta, cfg, nextChain);
  }
  function search(S, depth, alpha, beta, cfg, chain) {
    cfg.nodes++;
    var tv = terminalValue(S);
    if (tv !== null) return tv;
    if (depth <= 0 || budgetOut(cfg)) return evalAi(S);
    var p = S.turn;
    var isMax = p === 'ai';
    var acts = orderedActs(S, p);
    if (!acts.length) return evalAi(S);
    var n = cfg.branch === Infinity ? acts.length : Math.min(acts.length, cfg.branch);
    var best = isMax ? -Infinity : Infinity;
    for (var i = 0; i < n; i++) {
      if (budgetOut(cfg)) break;
      var r = applyAct(S, p, acts[i]);            /* 복제는 여기서 처음 — 컷오프되면 다음 후보는 복제하지 않는다 */
      if (!r) continue;
      var v = valueOfChild({ act: acts[i], res: r }, p, depth, alpha, beta, cfg, chain || 0);
      if (isMax) {
        if (v > best) best = v;
        if (best > alpha) alpha = best;
      } else {
        if (v < best) best = v;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
    }
    if (best === -Infinity || best === Infinity) return evalAi(S);
    return best;
  }

  /* ---------------- 이유 태그 ---------------- */
  function tagsFor(S, p, kid) {
    var tags = [], act = kid.act, r = kid.res, ev = r.events || [];
    var opp = other(p);
    var d0 = MATGO.scoreDetail(S.captured[p]), d1 = MATGO.scoreDetail(r.ns.captured[p]);
    var od1 = MATGO.scoreDetail(r.ns.captured[opp]);
    if (act.type === 'bonus') tags.push('보너스 피 강탈');
    if (act.type === 'shake') tags.push('흔들기 ×2');
    if (act.type === 'bomb') {
      var bo = MATGO.bombChoices(S, p).filter(function (b) { return b.month === +act.month; })[0];
      tags.push(bo && bo.type === 'bomb' ? '폭탄 ×2' : '수류탄');
    }
    if (act.type === 'pass') tags.push('손패 절약 패스');
    if (act.type === 'flip') tags.push('폭탄 패 뒤집기');
    var tookCap = 0;
    ev.forEach(function (e) {
      if (e.k === 'move' && e.to === 'cap') tookCap++;
      if (e.k === 'tag') {
        if (e.tag === '쪽' && tags.indexOf('쪽') < 0) tags.push('쪽');
        if (e.tag === '따닥' && tags.indexOf('따닥') < 0) tags.push('따닥');
        if ((e.tag === '뻑 먹기' || e.tag === '자뻑') && tags.indexOf('뻑 먹기') < 0) tags.push('뻑 먹기');
        if (e.tag === '판쓸이' && tags.indexOf('바닥 싹쓸이') < 0) tags.push('바닥 싹쓸이');
      }
    });
    if (d1.gwangPts > d0.gwangPts) tags.push(d1.gwang.length === 3 ? '3광 각' : d1.gwang.length === 5 ? '5광 완성' : '광 확보');
    if (tookCap >= 2 && tags.indexOf('바닥 싹쓸이') < 0) tags.push('+' + tookCap + '장 먹기');
    if (d1.total > d0.total && d1.total < 7) tags.push('+' + (d1.total - d0.total) + '점');
    if (d1.piPts > d0.piPts && d1.pi >= 10) tags.push('피 ' + d1.pi + '장');
    if (d1.piPts > 0 && od1.pi <= 7) tags.push('피박');
    if (d1.piPts === 0 && od1.piPts > 0 && d0.pi <= 7 && d1.pi > 7) tags.push('피박 면피');
    if (d1.godori && !d0.godori) tags.push('고도리');
    var doneDans = d1.dans.filter(function (x) { return x.done; }).map(function (x) { return x.col; });
    var done0 = d0.dans.filter(function (x) { return x.done; }).map(function (x) { return x.col; });
    doneDans.forEach(function (c) {
      if (done0.indexOf(c) < 0) tags.push(MATGO.DAN_NAMES[c]);
    });
    if (d1.total >= 7 && d0.total < 7) tags.push(d1.total + '점 스톱');
    if (S.go[opp] > 0 && d1.total >= 7) tags.push('상대 고 차단');
    if (!tags.length) tags.push(act.type === 'card' && !tookCap ? '버리기 — 상대 위협 최소' : '형세 최적');
    return tags.slice(0, 4);
  }

  /* ---------------- 대외 API ---------------- */
  function describeAct(S, p, act) {
    if (!act) return '';
    if (act.type === 'card') {
      var c = byId(S.hands[p], act.id);
      return c ? MATGO.cardName(c) : '패';
    }
    if (act.type === 'bonus') return '보너스 쌍피';
    if (act.type === 'shake') return MATGO.MONTH_NAMES[+act.month] + ' 흔들기';
    if (act.type === 'bomb') {
      var bo = MATGO.bombChoices(S, p).filter(function (b) { return b.month === +act.month; })[0];
      return MATGO.MONTH_NAMES[+act.month] + (bo && bo.type === 'bomb' ? ' 폭탄' : ' 수류탄');
    }
    if (act.type === 'flip') return '폭탄 패 뒤집기';
    if (act.type === 'pass') return '더미 뒤집기';
    return act.type;
  }
  function pickAction(S, p, level) {
    var lv = normLevel(level);
    var cfg = makeCfg(lv, S);
    var t0 = now();
    var acts = orderedActs(S, p);          /* 휴리스틱 순서 — 복제 없이 먼저 정렬 */
    if (!acts.length) return null;
    var isMax = p === 'ai', i;
    var n = cfg.rootBranch === Infinity ? acts.length : Math.min(acts.length, cfg.rootBranch);
    var kids = [], best = null, bestV = isMax ? -Infinity : Infinity, base = evalAi(S);
    var alpha = -Infinity, beta = Infinity;
    for (i = 0; i < n; i++) {
      if (budgetOut(cfg)) break;
      var r = applyAct(S, p, acts[i]);
      if (!r) continue;
      var kid = { act: acts[i], res: r };
      var v = valueOfChild(kid, p, cfg.depth - 1, alpha, beta, cfg, 0);
      kid.searched = v;
      kids.push(kid);
      if (isMax ? v > bestV : v < bestV) { bestV = v; best = kid; }
      /* 루트에서도 알파-베타 창을 좁혀 다음 후보를 더 싸게 읽는다 */
      if (isMax) { if (v > alpha) alpha = v; }
      else { if (v < beta) beta = v; }
    }
    if (!best) {                            /* 예산이 첫 수도 못 돌릴 만큼 빠듯하면 정렬 1순위 */
      var r0 = applyAct(S, p, acts[0]);
      if (!r0) return null;
      best = { act: acts[0], res: r0, quick: quickValue({ act: acts[0], res: r0 }, p) };
      bestV = best.quick;
    }
    var act = best.act;
    var out = { type: act.type };
    if (act.id) out.id = act.id;
    if (act.month != null) out.month = act.month;
    if (act.pick) out.pick = act.pick;
    out.kind = act.type;
    out.score = Math.round(bestV * 10) / 10;
    out.winPct = winPctOf(bestV, p);
    out.margin = Math.round((p === 'ai' ? marginOf(bestV) : -marginOf(bestV)) * 10) / 10;
    out.gain = Math.round((p === 'ai' ? marginOf(bestV) - marginOf(base) : marginOf(base) - marginOf(bestV)) * 10) / 10;
    out.advantage = out.margin;
    out.reasons = tagsFor(S, p, best);
    out.label = describeAct(S, p, act);
    out.level = lv;
    out.nodes = cfg.nodes;
    out.full = cfg.full;
    out.ms = Math.round((now() - t0) * 10) / 10;
    /* 후보 목록도 실제 탐색값(searched) 순 — AI가 고른 최선수가 1위로 나온다 */
    var top = kids.slice().sort(isMax ?
      function (a, b) { return b.searched - a.searched; } :
      function (a, b) { return a.searched - b.searched; });
    if (top.length < 3) {                   /* 컷오프·예산으로 못 읽은 후보는 뒤에 붙인다 */
      var usedAct = new Set(top.map(function (k) { return k.act; }));
      for (i = 0; i < acts.length && top.length < 3; i++) {
        if (usedAct.has(acts[i])) continue;
        top.push({ act: acts[i], searched: null, quick: acts[i]._q });
      }
    }
    out.top = top.slice(0, 3).map(function (k) {
      /* 탐색되지 않은 후보는 점수를 만들지 않는다(null) — 휴리스틱 값과
         실제 탐색값(다른 스케일)을 섞지 않기 위해서다 */
      return { label: describeAct(S, p, k.act), score: k.searched == null ? null : Math.round(k.searched * 10) / 10, act: k.act, searched: k.searched != null };
    });
    return out;
  }
  function chooseAction(S, who, level) {
    if (!S || S.over || S.pending) return null;
    var p = who || S.turn || 'ai';
    if (S.turn !== p) return null;
    return pickAction(S, p, level);
  }

  /* 리스크 0% 고/스톱 — 고를 불렀을 때 상대의 '모든' 합법 수에서 바로 7점 스톱·승리가
     가능한지 1수 앞 투시로 확인한다. 하나라도 있으면 절대 고를 부르지 않는다. */
  /* 상대의 '그 한 차례' 트리를 한 번만 순회해 세 위험을 동시에 본다 —
       win : 상대 즉시 승리(7점 스톱·총통 등) 또는 상대가 곧바로 7점 스톱할 선택지
       bad : 판이 끝나는데 내 승리가 아님(패배·나가리)
     보너스 쌍피·흔들기처럼 같은 차례가 이어지는 수(r.ns.turn === opp)는 재귀로 끝까지 본다. */
  function scanGoRisks(S, opp, me, chain, acc) {
    if (chain > 4) return acc;
    if (S.over) {
      if (S.winner === opp) acc.win = true;
      else if (S.winner !== me) acc.bad = true;
      return acc;
    }
    if (S.turn !== opp) return acc;
    var acts = enumerate(S, opp);
    for (var i = 0; i < acts.length; i++) {
      var r = applyAct(S, opp, acts[i]);
      if (!r) continue;
      var ns = r.ns;
      if (r.goOptions) { acc.win = true; continue; }        /* 상대가 곧바로 7점 스톱 가능 */
      if (ns.over) {
        if (ns.winner === opp) acc.win = true;
        else if (ns.winner !== me) acc.bad = true;
        continue;
      }
      if (ns.turn === opp) scanGoRisks(ns, opp, me, chain + 1, acc);
      if (acc.win && acc.bad) return acc;
    }
    return acc;
  }
  function goRisks(S, who) {
    var t = withGo(S, who);                 /* 내가 고를 부른 뒤 상대 차례 */
    if (t.over) return { win: false, bad: false };   /* 고 직후 끝났다면(나가리 등) 위험 계산 무의미 */
    return scanGoRisks(t, other(who), who, 0, { win: false, bad: false });
  }
  function goIsRisky(S, who) {
    return goRisks(S, who).win;
  }
  /* 고/스톱 — 스톱은 '지금 확정 승리'. 고는 그 승리를 미루고 더 크게 벌 때만 부른다.
     · 리스크 0%: 고를 부르면 상대의 모든 합법 수에서 즉시 7점 스톱·승리가 가능한지
       1수 앞 투시로 전수 확인 — 하나라도 있으면 절대 고 금지
     · 그 밖에도 확정 승리를 나가리(무)로 날리지 않도록 손패·더미·점수·상대 점수를 함께 본다 */
  function chooseGoStop(S, who, level) {
    if (!S || S.over) return 'stop';
    var lv = normLevel(level);
    var p = who || S.turn || 'ai';
    var isMax = p === 'ai';
    var d = MATGO.scoreDetail(S.captured[p]);
    if (d.total < 7) return 'stop';
    if (S.go[p] > 0 && d.total <= S.scoreAtGo[p]) return 'stop';   /* 고 후 점수 그대로 — 스톱도 못 함 */
    if (!MATGO.hasPlayable(S, p)) return 'stop';                  /* 낼 패도, 뒤집을 폭탄 패도 없다 — 자동 스톱 */
    /* 상대 1턴 트리를 한 번만 순회해 즉시 승·7점 스톱·나가리 위험을 함께 본다 */
    var risk = goRisks(S, p);
    if (risk.win) return 'stop';                                  /* 상대가 한 턴에 즉사시킬 수 있다 — 무조건 */

    var stopVal = stopValueOf(S, p);
    var goState = withGo(S, p);
    /* 고 직후 판이 끝났다 — 나가리(무)면 스톱, 내 승리면 비교 */
    if (goState.over) {
      var tv0 = terminalValue(goState);
      if (tv0 === null) return 'stop';
      return (isMax ? tv0 > stopVal : tv0 < stopVal) ? 'go' : 'stop';
    }
    /* 고 분기에서 상대 응수로 패배(−BIG)·나가리(0)가 날 수 있으면 스톱 */
    if (risk.bad) return 'stop';

    /* 실제 수읽기로 비교 — 안전하게 더 벌 수 있을 때만 고 */
    var cfg = makeCfg(lv, S);
    var goVal = search(goState, cfg.depth, -Infinity, Infinity, cfg, 0);
    var better = isMax ? goVal > stopVal : goVal < stopVal;
    return better ? 'go' : 'stop';
  }

  /* 후보를 여럿 비교할 때는 예산을 후보 수로 나눠 똑같이 준다 —
     먼저 읽은 후보가 시간·노드를 다 써 버려 뒤 후보가 얕게 읽히는 불공평을 막는다 */
  function splitCfg(level, S, n) {
    var cfg = makeCfg(level, S);
    var k = Math.max(1, n || 1);
    if (k > 1) {
      cfg.ms = Math.max(15, Math.round(cfg.ms / k));
      cfg.maxNodes = Math.max(300, Math.round(cfg.maxNodes / k));
    }
    cfg.deadline = now() + cfg.ms;
    return cfg;
  }

  function choosePick(S, who, cands, level) {
    if (!cands || !cands.length) return null;
    if (cands.length === 1) return cands[0];
    var lv = normLevel(level);
    var p = who || (S.pending ? S.pending.p : S.turn) || 'ai';
    if (lv < 2) return pickByGain(S, p, cands);      /* 1수 — 투시 휴리스틱 */
    var isMax = p === 'ai';
    var order = cands.slice().sort(function (a, b) {
      return (MATGO.gainOf(S, p, [b]) * 3 + baseWorth(b)) - (MATGO.gainOf(S, p, [a]) * 3 + baseWorth(a));
    });
    var best = order[0], bestV = null;
    for (var i = 0; i < order.length; i++) {
      var cfg = splitCfg(lv, S, order.length);      /* 후보마다 같은 예산 */
      var t = cloneState(S);
      MATGO.resolvePick(t, order[i].id);
      if (!t.over) clearPendings(t);        /* 뒤진 패로 국진이 들어왔으면 여기서 해소 — 양쪽을 gukjinBest로 견준다 */
      var v;
      if (t.over) { v = terminalValue(t); if (v === null) v = 0; }
      else v = endTurnValue(t, p, cfg, cfg.depth - 1);   /* 고른 뒤 턴이 끝난다 — 고/스톱까지 보고 비교 */
      if (bestV === null || (isMax ? v > bestV : v < bestV)) { bestV = v; best = order[i]; }
    }
    return best;
  }
  function chooseGukjin(S, who, level) {
    var p = who || (S.pending ? S.pending.p : 'me');
    var lv = normLevel(level);
    var greedy = gukjinBest(S, p);
    /* 1수는 동점 처리만, 3수·전수는 두 선택을 실제로 진행시켜 search로 비교한다 */
    if (lv < 2 || !S || !S.pending || S.pending.kind !== 'gukjin') return greedy;
    var isMax = p === 'ai', best = greedy, bestV = null;
    ['double', 'yeol'].forEach(function (mode) {
      var cfg = splitCfg(lv, S, 2);                  /* 열끗/쌍피 — 반반씩 같은 예산 */
      cfg.ms = Math.min(cfg.ms, 150);                 /* 국진 한 수 — 시간 안전장치 */
      cfg.deadline = now() + cfg.ms;
      var t = cloneState(S);
      MATGO.resolveGukjin(t, mode);
      var v;
      if (t.over) { v = terminalValue(t); if (v === null) v = 0; }
      else v = endTurnValue(t, p, cfg, cfg.depth - 1);
      if (bestV === null || (isMax ? v > bestV : v < bestV)) { bestV = v; best = mode; }
    });
    return best;
  }
  function chooseChongtong(S, who, level) {
    var p = who || (S.pending ? S.pending.p : 'ai');
    return chongtongBest(S, p);
  }
  /* 유저 훈수 — 유저가 두면 가장 좋은 수(패) 하나와 이유를 돌려준다 */
  function recommendForPlayer(S, level) {
    if (!S || S.over || S.pending) return null;
    var r = pickAction(S, 'me', level);
    if (!r) return null;
    r.forPlayer = true;
    return r;
  }

  return {
    LEVEL_NAME: LEVEL_NAME,
    levelName: function (lv) { return LEVEL_NAME[normLevel(lv)]; },
    cloneState: cloneState,
    evaluate: function (S) { return evalAi(S); },
    chooseAction: chooseAction,
    chooseGoStop: chooseGoStop,
    choosePick: choosePick,
    chooseGukjin: chooseGukjin,
    chooseChongtong: chooseChongtong,
    recommendForPlayer: recommendForPlayer,
    goIsRisky: goIsRisky,
    describeAct: describeAct,
    /* 시험용 내부 훅 — 정렬·휴리스틱 회귀 검증(tests/dosa_ai_test.js)에서만 쓴다 */
    _internals: {
      orderedActs: orderedActs,
      quickHeuristic: quickHeuristic,
      goRisks: goRisks,
      makeCfg: makeCfg,
      tune: TUNE                         /* Lv.3 예산 — 벤치에서 값을 바꿔 재측정 */
    }
  };
});
