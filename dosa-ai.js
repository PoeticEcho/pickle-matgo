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
     3 — 전수 읽기     : 중반 depth 4, 종반(남은 실제 패 적음) 끝까지(depth ≤ 12)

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
  /* 국진 — 열끗 1장 vs 쌍피(피 2장). 배수까지 반영한 유효점수로 고른다 */
  function gukjinBest(S, p) {
    var c = MATGO.undecidedGukjin(S, p);
    if (!c) return 'yeol';
    var before = c.gukjinAs;
    c.gukjinAs = 'yeol';
    var y = MATGO.scoreDetail(S.captured[p]).total * MATGO.multProduct(S, p);
    c.gukjinAs = 'double';
    var d = MATGO.scoreDetail(S.captured[p]).total * MATGO.multProduct(S, p);
    c.gukjinAs = before || null;
    return d > y ? 'double' : 'yeol';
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
  /* 손패 잠재력 — 같은 달 3장(흔들기·폭탄), 단·광·고도리·피 10장 완성도 */
  function handPotential(S, p) {
    var d = MATGO.scoreDetail(S.captured[p]);
    var hand = realCards(S.hands[p]), v = 0, cnt = {}, m;
    for (var i = 0; i < hand.length; i++) {
      m = hand[i].month;
      if (!m) continue;
      cnt[m] = (cnt[m] || 0) + 1;
    }
    for (m in cnt) { if (cnt[m] >= 3) v += 9; else if (cnt[m] === 2) v += 2.4; }
    ['hong', 'cheong', 'cho'].forEach(function (col) {
      var have = d.tti.filter(function (x) { return x.tti === col; }).length;
      var hold = hand.filter(function (c) { return c.kind === 'tti' && c.tti === col; }).length;
      if (have + hold >= 3) v += 6; else if (have + hold === 2) v += 2.5;
    });
    var gw = d.gwang.length + hand.filter(function (c) { return c.kind === 'gwang'; }).length;
    if (gw >= 5) v += 12; else if (gw === 4) v += 7; else if (gw === 3) v += 4.5;
    var god = [2, 4, 8].filter(function (mm) {
      return d.yeol.some(function (c) { return c.month === mm; }) ||
        hand.some(function (c) { return c.month === mm && c.kind === 'yeol'; });
    }).length;
    if (god >= 3) v += 5; else if (god === 2) v += 2;
    var pi = d.pi + piOfHand(hand);
    if (pi >= 10) v += 4; else if (pi === 9) v += 2.5;
    return v;
  }
  function nextFlipCard(S) {
    var d = S.deck || [];
    for (var i = d.length - 1; i >= 0; i--) {
      if (d[i].month !== 0) return d[i];
    }
    return null;
  }
  /* AI 관점 평가값. 종료면 승패·점수, 진행 중이면 점수·배수·잠재력·투시 이득 */
  function evalAi(S, cfg) {
    var tv = terminalValue(S);
    if (tv !== null) return tv;
    var ai = MATGO.scoreDetail(S.captured.ai);
    var me = MATGO.scoreDetail(S.captured.me);
    var aiMult = MATGO.multProduct(S, 'ai');
    var meMult = MATGO.multProduct(S, 'me');
    var v = (ai.total * aiMult) * 14 - (me.total * meMult) * 15;
    v += (ai.pi - me.pi) * 1.9;
    v += (ai.gwang.length - me.gwang.length) * 4.5;
    v += (ai.yeol.length - me.yeol.length) * 2.2;
    v += (ai.tti.length - me.tti.length) * 1.8;
    v += S.bombN.ai * 6 - S.bombN.me * 8;
    v += S.shakeN.ai * 6 - S.shakeN.me * 8;
    v += S.go.ai * 3 - S.go.me * 4;
    if (ai.total >= 6) v += 10;
    if (me.total >= 6) v -= 14;
    if (me.total >= 5) v -= 5;
    v += handPotential(S, 'ai') - handPotential(S, 'me') * 1.05;
    /* 투시 — 다음 뒤집힐 패를 지금 차례인 쪽이 먹으면 이득 */
    var nf = nextFlipCard(S);
    if (nf) {
      var bonus = 0;
      if (nf.month === 0) bonus = 6;
      else if (S.floor.some(function (x) { return x.month === nf.month; })) bonus = 4;
      else if (S.peoks.some(function (pk) { return pk.month === nf.month; })) bonus = 5;
      if (bonus) v += (S.turn === 'ai' ? bonus : -bonus);
    }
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
    if (realCount(S, p) > 0) return false;
    return !(S.hands[p].some(isBomb) && S.deck.length > 0);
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
    if (realCount(S, p) === 0) return 'stop';                       /* 낼 패가 없으면 자동 스톱 */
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
  function enumerate(S, p) {
    var la = MATGO.legalActions(S, p);
    if (!la) return [];
    var acts = [];
    if (la.flipOnly) {
      la.bombIds.forEach(function (id) { acts.push({ type: 'flip', id: id }); });
      return acts;
    }
    if (la.pass) { acts.push({ type: 'pass' }); return acts; }
    (la.bonus || []).forEach(function (id) { acts.push({ type: 'bonus', id: id }); });
    (la.shake || []).forEach(function (m) { acts.push({ type: 'shake', month: m }); });
    (la.bomb || []).forEach(function (b) { acts.push({ type: 'bomb', month: b.month }); });
    (la.cards || []).forEach(function (id) {
      var c = byId(S.hands[p], id);
      var ms = c ? S.floor.filter(function (f) { return f.month === c.month; }) : [];
      if (ms.length === 2) ms.forEach(function (m) { acts.push({ type: 'card', id: id, pick: m.id }); });
      else acts.push({ type: 'card', id: id });
    });
    return acts;
  }
  function children(S, p, cfg) {
    var acts = enumerate(S, p), out = [], i;
    for (i = 0; i < acts.length; i++) {
      if (cfg && cfg.nodes > cfg.maxNodes) break;
      var r = applyAct(S, p, acts[i]);
      if (r) out.push({ act: acts[i], res: r });
    }
    return out;
  }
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

  /* ---------------- 알파-베타 ---------------- */
  function makeCfg(level, S) {
    var cfg = { level: level, nodes: 0, deadline: 0, maxNodes: 20000, branch: 6, rootBranch: 10, depth: 3, full: false, ms: 300 };
    if (level === 1) { cfg.depth = 2; cfg.branch = 5; cfg.rootBranch = 10; cfg.maxNodes = 8000; cfg.ms = 120; }
    else if (level === 2) { cfg.depth = 3; cfg.branch = 6; cfg.rootBranch = 12; cfg.maxNodes = 30000; cfg.ms = 320; }
    else {
      var remain = realCount(S, 'me') + realCount(S, 'ai');
      cfg.full = (remain <= 6) || (remain <= 9 && S.deck.length <= 4);
      cfg.depth = cfg.full ? Math.min(12, Math.max(6, remain + 3)) : 4;
      cfg.branch = cfg.full ? 7 : 6;
      cfg.rootBranch = 14;
      cfg.maxNodes = cfg.full ? 90000 : 50000;
      cfg.ms = cfg.full ? 1400 : 700;
    }
    cfg.deadline = now() + cfg.ms;
    return cfg;
  }
  function budgetOut(cfg) {
    return cfg.nodes > cfg.maxNodes || now() > cfg.deadline;
  }
  function valueOfChild(kid, p, depth, alpha, beta, cfg) {
    var r = kid.res;
    if (r.terminal) {
      var tv = terminalValue(r.ns);
      return tv === null ? 0 : tv;
    }
    if (r.goOptions) {
      var sv = stopValueOf(r.ns, p);
      if (depth <= 0 || budgetOut(cfg)) return p === 'ai' ? Math.max(sv, evalAi(r.ns, cfg)) : Math.min(sv, evalAi(r.ns, cfg));
      var gs = withGo(r.ns, p);
      var gv = search(gs, depth - 1, alpha, beta, cfg);
      return p === 'ai' ? Math.max(sv, gv) : Math.min(sv, gv);
    }
    return search(r.ns, depth - 1, alpha, beta, cfg);
  }
  function search(S, depth, alpha, beta, cfg) {
    cfg.nodes++;
    var tv = terminalValue(S);
    if (tv !== null) return tv;
    if (depth <= 0 || budgetOut(cfg)) return evalAi(S, cfg);
    var p = S.turn;
    var isMax = p === 'ai';
    var kids = children(S, p, cfg);
    if (!kids.length) return evalAi(S, cfg);
    var i;
    for (i = 0; i < kids.length; i++) kids[i].quick = quickValue(kids[i], p);
    kids.sort(isMax ? function (a, b) { return b.quick - a.quick; } : function (a, b) { return a.quick - b.quick; });
    var n = Math.min(kids.length, cfg.branch);
    var best = isMax ? -Infinity : Infinity;
    for (i = 0; i < n; i++) {
      var v = valueOfChild(kids[i], p, depth, alpha, beta, cfg);
      if (isMax) {
        if (v > best) best = v;
        if (best > alpha) alpha = best;
      } else {
        if (v < best) best = v;
        if (best < beta) beta = best;
      }
      if (beta <= alpha) break;
      if (budgetOut(cfg)) break;
    }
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
    var tookCap = 0, fromHand = 0;
    ev.forEach(function (e) {
      if (e.k === 'move' && e.to === 'cap') {
        tookCap++;
        if (!e.fromDeck) fromHand++;
      }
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
    var kids = children(S, p, cfg);
    if (!kids.length) return null;
    var isMax = p === 'ai';
    var i;
    for (i = 0; i < kids.length; i++) kids[i].quick = quickValue(kids[i], p);
    kids.sort(isMax ? function (a, b) { return b.quick - a.quick; } : function (a, b) { return a.quick - b.quick; });
    var n = Math.min(kids.length, cfg.rootBranch);
    var best = null, bestV = isMax ? -Infinity : Infinity, base = evalAi(S, cfg);
    for (i = 0; i < n; i++) {
      var v = valueOfChild(kids[i], p, cfg.depth - 1, -Infinity, Infinity, cfg);
      if (isMax ? v > bestV : v < bestV) { bestV = v; best = kids[i]; }
      if (budgetOut(cfg)) break;
    }
    if (!best) { best = kids[0]; bestV = best.quick; }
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
    out.top = kids.slice(0, 3).map(function (k) {
      return { label: describeAct(S, p, k.act), score: Math.round(k.quick * 10) / 10, act: k.act };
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
  function goIsRisky(S, who) {
    var t = withGo(S, who);                 /* 내가 고를 부른 뒤 상대 차례 */
    if (t.over) return false;               /* 고 직후 끝났다면(나가리 등) 위험 계산 무의미 */
    var opp = other(who);
    if (t.turn !== opp) return false;       /* 상대가 낼 패가 없어 내가 이어 간다 */
    var acts = enumerate(t, opp);
    for (var i = 0; i < acts.length; i++) {
      var r = applyAct(t, opp, acts[i]);
      if (!r) continue;
      var ns = r.ns;
      if (ns.over && ns.winner === opp) return true;            /* 상대 즉시 승리 */
      if (r.goOptions) return true;                            /* 상대가 곧바로 7점 스톱 */
      if (ns.over && ns.winner === null && false) return true;
    }
    return false;
  }
  /* 고/스톱 — 스톱은 '지금 확정 승리'. 고는 그 승리를 미루고 더 크게 벌 때만 부른다.
     · 리스크 0%: 고를 부르면 상대의 모든 합법 수에서 즉시 7점 스톱·승리가 가능한지
       1수 앞 투시로 전수 확인 — 하나라도 있으면 절대 고 금지
     · 그 밖에도 확정 승리를 나가리(무)로 날리지 않도록 손패·더미·점수·상대 점수를 함께 본다 */
  function chooseGoStop(S, who, level) {
    if (!S || S.over) return 'stop';
    var lv = normLevel(level);
    var p = who || S.turn || 'ai';
    var d = MATGO.scoreDetail(S.captured[p]);
    var od = MATGO.scoreDetail(S.captured[other(p)]);
    if (d.total < 7) return 'stop';
    if (S.go[p] > 0 && d.total <= S.scoreAtGo[p]) return 'stop';
    if (realCount(S, p) === 0) return 'stop';
    if (goIsRisky(S, p)) return 'stop';                        /* 리스크 0% 규칙 */
    var handN = realCount(S, p), deckN = S.deck.length, goN = S.go[p];
    var stopPts = 7;
    try { var r = MATGO.settle(S, p, 'stop', { nagariMult: 1 }); if (r && r.pts) stopPts = r.pts; } catch (e) { }
    if (p === 'me') {                                          /* 훈수용 — AI 기준값의 반대 */
      if (goN >= 2 || handN <= 2 || deckN <= 4 || od.total >= 5) return 'stop';
      return d.total * MATGO.multProduct(S, p) < 10 ? 'go' : 'stop';
    }
    /* 확정 승리를 미룰 만한가 — 실제 대국에서 고 이후 점수가 늘지 않으면 스톱도 못 하고
       판이 나가리로 끝난다. 그래서 '더 벌 수 있는 여지'가 뚜렷할 때만 고를 부른다. */
    if (goN >= 2) return 'stop';
    if (handN <= 2) return 'stop';
    if (deckN <= 4) return 'stop';
    if (od.total >= 5) return 'stop';                          /* 상대가 7점 근처 — 위험 */
    if (stopPts >= (lv === 3 ? 14 : lv === 2 ? 11 : 8)) return 'stop';
    var pot = handPotential(S, p);
    if (pot < (lv === 3 ? 5 : 7)) return 'stop';
    var margin = (d.total * MATGO.multProduct(S, p)) - (od.total * MATGO.multProduct(S, other(p)));
    if (margin < 4) return 'stop';
    return 'go';
  }

  function choosePick(S, who, cands, level) {
    if (!cands || !cands.length) return null;
    if (cands.length === 1) return cands[0];
    var lv = normLevel(level);
    var p = who || (S.pending ? S.pending.p : S.turn) || 'ai';
    var cfg = makeCfg(lv, S);
    var isMax = p === 'ai';
    var best = cands[0], bestV = isMax ? -Infinity : Infinity;
    for (var i = 0; i < cands.length; i++) {
      var t = cloneState(S);
      var st = MATGO.resolvePick(t, cands[i].id);
      var v;
      if (t.over) v = terminalValue(t);
      else {
        if (st && st.endTurn) {
          var out = endTurnOutcome(t, p);
          if (out === 'stop') { t.over = true; t.overReason = 'stop'; t.winner = p; v = terminalValue(t); }
          else if (out === 'gostop') {
            var sv = stopValueOf(t, p);
            var gv = search(withGo(t, p), cfg.depth - 1, -Infinity, Infinity, cfg);
            v = isMax ? Math.max(sv, gv) : Math.min(sv, gv);
          } else { t.turn = other(p); passDeadTurns(t); v = evalAi(t, cfg); }
        } else { v = evalAi(t, cfg); }
      }
      if (isMax ? v > bestV : v < bestV) { bestV = v; best = cands[i]; }
    }
    return best;
  }
  function chooseGukjin(S, who, level) {
    var p = who || (S.pending ? S.pending.p : 'me');
    return gukjinBest(S, p);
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
    evaluate: function (S) { return evalAi(S, null); },
    chooseAction: chooseAction,
    chooseGoStop: chooseGoStop,
    choosePick: choosePick,
    chooseGukjin: chooseGukjin,
    chooseChongtong: chooseChongtong,
    recommendForPlayer: recommendForPlayer,
    goIsRisky: goIsRisky,
    describeAct: describeAct
  };
});
