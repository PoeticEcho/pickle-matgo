#!/usr/bin/env python3
"""피클 맞고 — 화면에서 실제로 도는 룰 검증(Playwright)

   사용: python3 tests/ui_rules_test.py
        (준비: pip install playwright && playwright install chromium)

 A) 고를 부른 뒤 점수가 오르지 않으면 고도 스톱도 못 하고 턴이 넘어간다 (app.js goStopCheck)
 B) 쪽/따닥/뻑 먹기로 피를 뺀 같은 수에 바닥까지 비우면 판쓸이 피 1장 추가 (engine.js awardSweep)
 C) 3장 뻑더미를 만든 수에는 판쓸이가 붙지 않는다 / 뻑 먹기로 바닥이 비면 붙는다
"""
import functools, json, os, sys, threading, http.server, socketserver
# 리눅스에서 Chromium이 요구하는 라이브러리가 따로 깔려 있는 환경이면 경로를 덧붙인다
_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # 저장소 루트(index.html이 있는 곳)
PORT = int(os.environ.get('MATGO_TEST_PORT', '8935'))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
h = functools.partial(Q, directory=ROOT)
socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), h)
threading.Thread(target=httpd.serve_forever, daemon=True).start()

# G) 5연승 → 타짜 형님 복수전 난입 / H) 5초 롱프레스 해금 + 단계 선택 + 868,352점 쇼케이스(뻑 2묶음)
# I) 대국하기(무작위 타짜) + '한 판 더'가 타짜 모드를 유지 / J) 타짜 AI가 시나리오 고를 밟는다
TEST_G_PREP = r"""async () => {
  winStreak = 5; writeNum(LS_STREAK, 5); nextFirst = 'me';
  const p = bossPresetFor(expectedFirst(), bossCycle);
  return { first: expectedFirst(), presetId: p ? p.id : null, variant: p ? p.variant : null, stage: p ? p.stage : null };
}"""
TEST_G_START = r"""async () => {
  startGame();
  await new Promise(r => setTimeout(r, 120));
  return {
    presetId: S ? S.presetId : null, boss: !!(S && S.boss), oppId: S ? S.oppId : null,
    first: S ? S.first : null, diff: S ? S.diff : null,
    aiName: document.querySelector('#aiName').textContent,
    title: document.querySelector('#gTitle').textContent,
    introStage: document.querySelector('#bossStage') ? document.querySelector('#bossStage').textContent : '',
    gameShown: !document.querySelector('#game').classList.contains('hidden'),
    repertoire: TAZZA.REPERTOIRE, cards: S ? (S.deck.length + S.floor.length + S.hands.me.length + S.hands.ai.length + S.captured.me.length + S.captured.ai.length) : 0
  };
}"""
TEST_G_END = r"""async () => {
  finishRound('ai', 'stop');
  return { streak: winStreak, stored: readNum(LS_STREAK, -1), preset: S ? S.presetId : null };
}"""
TEST_G_PLAIN = r"""async () => {
  winStreak = 4; writeNum(LS_STREAK, 4);
  startGame();
  await new Promise(r => setTimeout(r, 100));
  const out = { preset: S ? !!S.preset : null, boss: !!(S && S.boss), first: S ? S.first : null };
  S.over = true;
  return out;
}"""
TEST_H_START = r"""async () => {
  try { localStorage.removeItem('pickle_matgo_tajja_unlock'); } catch (e) {}
  tazzaUnlocked = false; winStreak = 0; nextFirst = null;
  goHome();
  renderHome();
  const c = document.querySelector('.opp[data-id="tajja"]');
  return { hasCard: !!c, gate: !document.querySelector('#tajjaGate').classList.contains('hidden'), holdMs: HOLD_MS, first: expectedFirst() };
}"""
TEST_H_GAUGE = r"""async () => {
  const c = document.querySelector('.opp[data-id="tajja"]');
  const bar = c.querySelector('.hold-bar > i');
  return { holding: c.classList.contains('holding'), w: bar ? parseFloat(bar.style.width) : -1, ring: !!c.querySelector('.hold-ring') };
}"""
TEST_H_AFTER_UP = r"""async () => {
  const c = document.querySelector('.opp[data-id="tajja"]');
  return { holding: c.classList.contains('holding'), bar: !!c.querySelector('.hold-bar'), unlocked: tazzaUnlocked, sheet: !document.querySelector('#overlay').classList.contains('hidden') };
}"""
TEST_H_DONE = r"""async () => {
  return {
    unlocked: tazzaUnlocked,
    stored: (() => { try { return JSON.parse(localStorage.getItem('pickle_matgo_tajja_unlock') || '{}').unlocked === true; } catch (e) { return false; } })(),
    sheet: !document.querySelector('#overlay').classList.contains('hidden'),
    rows: document.querySelectorAll('#sheet .stage-row').length,
    gate: !document.querySelector('#tajjaGate').classList.contains('hidden'),
    ids: Array.from(document.querySelectorAll('#sheet .stage-row')).map(b => b.dataset.preset),
    showcase: !!document.querySelector('#showcaseBtn'),
    extreme: !!document.querySelector('#sheet .stage-row[data-preset^="boss-"]')
  };
}"""
TEST_H_PICK = r"""async () => {
  const out = { clicked: false };
  const want = TAZZA.byStage(expectedFirst(), 5);
  const btn = document.querySelector('#sheet .stage-row[data-preset="' + want.id + '"]');
  if (btn) { btn.click(); out.clicked = true; out.id = want.id; out.first = want.first; }
  await new Promise(r => setTimeout(r, 140));
  out.presetId = S ? S.presetId : null; out.boss = !!(S && S.boss); out.aiName = document.querySelector('#aiName').textContent;
  return out;
}"""
TEST_H_SHOWCASE = r"""async () => {
  tazzaUnlocked = true; goHome(); renderHome();
  document.querySelector('#tajjaGate').click();
  await new Promise(r => setTimeout(r, 30));
  const btn = document.querySelector('#showcaseBtn');
  if (!btn) return { ok: false };
  btn.click();
  await new Promise(r => setTimeout(r, 30));
  const rows = document.querySelectorAll('#sheet .sc-row');
  const last = rows[rows.length - 1];
  const piles = Array.from(document.querySelectorAll('#sheet .sc-floor .peok-pile'));
  const fl = document.querySelector('#sheet .sc-floor');
  const fr = fl ? fl.getBoundingClientRect() : null;
  return {
    ok: true, rows: rows.length,
    last: last ? last.textContent : '',
    title: document.querySelector('#sheet h3') ? document.querySelector('#sheet h3').textContent : '',
    pts: TAZZA.showcase.pts, mult: TAZZA.showcase.result.totalMultiplier, base: TAZZA.showcase.result.base, goN: TAZZA.showcase.result.goN,
    floorCards: document.querySelectorAll('#sheet .sc-floor > .card').length,
    piles: piles.length,
    pileCards: piles.map(pk => pk.querySelectorAll('.card').length),
    pileTags: piles.map(pk => (pk.querySelector('.peok-tag') || {}).textContent || ''),
    pileMonths: piles.map(pk => pk.getAttribute('data-month')),
    caption: document.querySelector('#sheet .sc-bd-f') ? document.querySelector('#sheet .sc-bd-f').textContent : '',
    sub: document.querySelector('#sheet .sub') ? document.querySelector('#sheet .sub').textContent : '',
    /* 두 뻑 묶음이 시트 밖으로 잘리거나 서로 겹치지 않는지 */
    clipped: piles.some(pk => { const b = pk.getBoundingClientRect(); return !fr || b.left < fr.left - 1 || b.right > fr.right + 1; }),
    overlap: piles.length === 2 && (() => { const a = piles[0].getBoundingClientRect(), b = piles[1].getBoundingClientRect(); return a.right > b.left + 1; })(),
    scrollW: { doc: document.documentElement.scrollWidth, iw: innerWidth }
  };
}"""

TEST_I_STAGES = r"""async () => {
  tazzaUnlocked = true; winStreak = 0; goHome(); renderHome();
  document.querySelector('#tajjaGate').click();
  await new Promise(r => setTimeout(r, 30));
  const bait = document.querySelector('#sheet .stage-row[data-preset="bait-gobak-5gwang-trap"]');
  return {
    dae: !!document.querySelector('#randomTazzaBtn'),
    daeLabel: document.querySelector('#randomTazzaBtn') ? document.querySelector('#randomTazzaBtn').textContent : '',
    rows: document.querySelectorAll('#sheet .stage-row').length,
    bait: !!bait, baitTag: bait ? bait.querySelector('.s-go').textContent : '',
    note: !!document.querySelector('#sheet .bait-note'),
    noteTxt: document.querySelector('#sheet .bait-note') ? document.querySelector('#sheet .bait-note').textContent : '',
    pool: TAZZA.every().length,
    sheet: (() => { const s = document.querySelector('#sheet'); return { sh: s.scrollHeight, ch: s.clientHeight }; })()
  };
}"""
TEST_I_RANDOM = r"""async () => {
  let picked = 0;
  const seen = {};
  for (let i = 0; i < 12; i++) {
    goHome(); renderHome();
    document.querySelector('#tajjaGate').click();
    await new Promise(r => setTimeout(r, 20));
    document.querySelector('#randomTazzaBtn').click();
    await new Promise(r => setTimeout(r, 60));
    if (S && S.presetId) { picked++; seen[S.presetId] = 1; }
    S.over = true;
  }
  return { picked, distinct: Object.keys(seen).length, ids: Object.keys(seen) };
}"""
TEST_I_AGAIN = r"""async (arg) => {
  /* arg = { mode: 'random' | 'stage', id } */
  tazzaUnlocked = true; winStreak = 0; goHome(); renderHome();
  document.querySelector('#tajjaGate').click();
  await new Promise(r => setTimeout(r, 20));
  if (arg.mode === 'random') document.querySelector('#randomTazzaBtn').click();
  else {
    let row = document.querySelector('#sheet .stage-row[data-preset="' + arg.id + '"]');
    if (!row) {   /* 선공 토글이 반대 풀이면 유저 선공으로 바꿔 단계 목록을 다시 연다 */
      closeSheet(); openTajjaStages('player');
      await new Promise(r => setTimeout(r, 20));
      row = document.querySelector('#sheet .stage-row[data-preset="' + arg.id + '"]');
    }
    row.click();
  }
  await new Promise(r => setTimeout(r, 80));
  const firstId = S ? S.presetId : null;
  const realModal = modal;
  modal = async () => 'again';
  finishRound('ai', 'stop');
  await showResult();
  await new Promise(r => setTimeout(r, 120));
  modal = realModal;
  return { firstId, nextId: S ? S.presetId : null, nextOpp: S ? S.oppId : null, valid: !!(S && TAZZA.every().some(p => p.id === S.presetId)), session: tazzaSession, game: !document.querySelector('#game').classList.contains('hidden') };
}"""
TEST_I_HOME_RESET = r"""async () => {
  goHome();
  startGame();
  await new Promise(r => setTimeout(r, 80));
  const out = { session: tazzaSession, preset: S ? S.presetId : null };
  S.over = true;
  return out;
}"""
BOT = r"""(goorstop) => {
  window.waitForMove = () => new Promise(r => setTimeout(() => r(MATGO.aiAction(S, 'me', 'hard', true)), 4));
  window.askGoStop = (total, goN, canGo) => Promise.resolve((goorstop === 'go' && canGo) ? 'go' : 'stop');
  window.pickFloorPanel = (cards) => Promise.resolve(cards[0]);
  window.gukjinPanel = () => Promise.resolve('yeol');
  window.chongtongPanel = () => Promise.resolve('take');
  return true;
}"""
TEST_J_PLAY = r"""async (arg) => {
  const p = TAZZA.every().find(x => x.id === arg.id);
  closeSheet();
  await startGame({ preset: p });
  const t0 = Date.now();
  let goTrail = [];
  while (Date.now() - t0 < 25000) {
    await new Promise(r => setTimeout(r, 100));
    if (S && S.go && S.go.ai > (goTrail[goTrail.length - 1] || 0)) goTrail.push(S.go.ai);
    if (S && S.result) break;
  }
  return {
    over: S ? !!S.result : false, preset: S ? S.presetId : null,
    winner: S && S.result ? S.result.winner : null,
    pts: S && S.result ? S.result.pts : null,
    goAi: S ? S.go.ai : null, goMe: S ? S.go.me : null,
    goTrail, aiScore: S ? MATGO.scoreDetail(S.captured.ai).total : null,
    meScore: S ? MATGO.scoreDetail(S.captured.me).total : null,
    mults: S && S.result ? S.result.mults : null,
    inv: S ? VLOG.invariantsOf(S) : null
  };
}"""

HELPERS = r"""() => {
  window.__pull = (id) => {
    const zones = () => [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones()) {
      const i = z.findIndex(c => c.id === id);
      if (i >= 0) return z.splice(i, 1)[0];
    }
    return null;
  };
  window.__clearFloorAndPeok = () => {
    S.floor.splice(0).forEach(c => S.captured.ai.push(c));
    S.peoks.forEach(pk => pk.cards.forEach(c => S.captured.ai.push(c)));
    S.peoks = []; S.peokCount = { me: 0, ai: 0 };
  };
  window.__piOf = (list) => { let n = 0; list.forEach(c => { if (c.kind === 'double') n += 2; else if (c.kind === 'pi') n += 1; }); return n; };
  window.__freeze = () => { window.waitForMove = () => new Promise(() => {}); };
  return true;
}"""

# A) 고/스톱 룰
TEST_A = r"""async () => {
  const out = { steps: [] };
  const calls = [];
  window.__goCalls = calls;
  let answer = 'stop';
  window.askGoStop = (total, goN, canGo) => { calls.push({ total, goN, canGo }); return Promise.resolve(answer); };

  /* 5광(15점)을 내 먹은 패로 모은다 — 카드는 다른 구역에서 꺼내므로 50장 보존 */
  const ids = ['m01-01', 'm03-01', 'm08-01', 'm11-01', 'm12-01'];
  ids.forEach(id => { const c = __pull(id); if (c) S.captured.me.push(c); });
  const total = MATGO.scoreDetail(S.captured.me).total;
  out.total = total;
  out.invBefore = VLOG.invariantsOf(S).ok;

  /* (a) 고 1회 · 직전 고 점수 = 현재 점수 → 고도 스톱도 못 하고 턴 넘김 */
  S.go.me = 1; S.scoreAtGo.me = total;
  const c0 = calls.length;
  await goStopCheck('me');
  out.a = {
    askCalls: calls.length - c0, over: !!S.over, result: !!S.result,
    lastStep: VLOG_REC.status(),
    lastAction: (() => { const rd = VLOG_REC.build().rounds.slice(-1)[0]; const s = rd && rd.steps[rd.steps.length - 1]; return s ? { phase: s.phase, action: s.action, inv: s.invariants.ok } : null; })()
  };

  /* (b) 직전 고 점수보다 높아지면 정상적으로 고를 부를 수 있다 */
  S.scoreAtGo.me = total - 1;
  answer = 'go';
  const c1 = calls.length;
  await goStopCheck('me');
  out.b = { askCalls: calls.length - c1, goN: S.go.me, scoreAtGo: S.scoreAtGo.me, over: !!S.over };

  /* (c) 다시 점수가 그대로면 또 막힌다 */
  answer = 'go';
  const c2 = calls.length;
  await goStopCheck('me');
  out.c = { askCalls: calls.length - c2, over: !!S.over };

  /* (d) 점수가 직전 고보다 높으면 스톱이 정상 동작 */
  S.scoreAtGo.me = 10;
  answer = 'stop';
  const c3 = calls.length;
  await goStopCheck('me');
  out.d = { askCalls: calls.length - c3, over: !!S.over, winner: S.winner, pts: S.result && S.result.pts, reason: S.result && S.result.reason };
  out.invAfter = VLOG.invariantsOf(S).ok;
  return out;
}"""

# B) 쪽 + 판쓸이
TEST_B = r"""() => {
  const craft = (oppPi) => {
    __clearFloorAndPeok();
    /* 모든 피 카드를 모아 상대(captured.ai)가 정확히 oppPi장만 들고 있게 맞춘다 */
    const zones = () => [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    const pis = [];
    zones().forEach(z => z.slice().forEach(c => { if (c.kind === 'pi') pis.push(c); }));
    /* 쌍피는 2장으로 세므로 상대에게서 모두 빼앗아 두고 피 카드로만 맞춘다 */
    const doubles = [];
    /* 쌍피로 세는 패 — 11·12월 쌍피와 함께, 국진을 쌍피로 정한 경우(gukjinAs)도 포함해야
       '상대 피 1장' 국면이 흔들리지 않는다(랜덤 배분에서 국진 쌍피가 상대 먹은 패에 남으면 판쓸이가 그것까지 뺏는다) */
    zones().forEach(z => z.slice().forEach(c => { if (c.kind === 'double' || c.gukjinAs === 'double') doubles.push(c); }));
    doubles.forEach(c => { const got = __pull(c.id); if (got) S.captured.me.push(got); });
    pis.forEach(c => { const got = __pull(c.id); if (got) S.captured.me.push(got); });
    let need = oppPi;
    pis.forEach(c => { if (need <= 0) return; const got = __pull(c.id); if (got) { S.captured.ai.push(got); need--; } });
    /* 모란 5월: 손패에 m05-03, 뒤집힐 패로 m05-01을 덱 맨 뒤에 */
    const play = __pull('m05-03');
    const flip = __pull('m05-01');
    S.hands.me.push(play);
    MATGO.sortHand(S.hands.me);
    S.deck.push(flip);
    S.turn = 'me'; S.pending = null; S.over = false; S.result = null;
    S.played.me = 0; S.shakeN.me = 0;
    return { play: play.id, flip: flip.id, piBefore: __piOf(S.captured.ai), meBefore: __piOf(S.captured.me), inv: VLOG.invariantsOf(S).ok };
  };

  const run = (oppPi) => {
    const pre = craft(oppPi);
    const events = [];
    const st = MATGO.play(S, 'me', { type: 'card', id: 'm05-03' }, { autoPick: (c) => MATGO.aiBest(c, S, 'me') });
    (st.events || []).forEach(e => {
      if (e.k === 'steal') events.push({ from: e.from, to: e.to, tag: e.tag, card: e.card.id });
      if (e.k === 'tag') events.push({ tag: e.tag });
    });
    return {
      pre,
      steals: events.filter(x => x.from),
      tags: events.filter(x => x.tag).map(x => x.tag),
      piAfterAi: __piOf(S.captured.ai),
      piAfterMe: __piOf(S.captured.me),
      inv: VLOG.invariantsOf(S).ok,
      capturedMe: S.captured.me.filter(c => c.id === 'm05-01' || c.id === 'm05-03').map(c => c.id),
      floor: S.floor.map(c => c.id)
    };
  };
  return { two: run(3), one: run(1) };
}"""

# C) 뻑 생성 시 판쓸이 없음 / 뻑 먹기 시 판쓸이 붙음
TEST_C = r"""() => {  const setPi = (n) => {
    const zones = () => [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    const pis = [], doubles = [];
    zones().forEach(z => z.slice().forEach(c => { if (c.kind === 'pi') pis.push(c); if (c.kind === 'double') doubles.push(c); }));
    doubles.forEach(c => { const g = __pull(c.id); if (g) S.captured.me.push(g); });
    pis.forEach(c => { const g = __pull(c.id); if (g) S.captured.me.push(g); });
    let need = n;
    pis.forEach(c => { if (need <= 0) return; const g = __pull(c.id); if (g) { S.captured.ai.push(g); need--; } });
  };
  const reset = () => { __clearFloorAndPeok(); S.pending = null; S.over = false; S.result = null; S.turn = 'me'; S.played.me = 0; S.goBlocked = null; };
  const tagsOf = (st) => st.events.filter(e => e.k === 'tag').map(e => e.tag);
  const stealsOf = (st) => st.events.filter(e => e.k === 'steal').map(e => e.tag);

  /* (1) 뻑 만들기: 바닥 1장 + 손패 1장 + 뒤집힌 1장 = 3장이 뻑 더미로 → 판쓸이 없어야 */
  reset();
  const f7 = __pull('m07-01'); S.floor.push(f7);
  const h7 = __pull('m07-02'); S.hands.me.push(h7); MATGO.sortHand(S.hands.me);
  const d7 = __pull('m07-03'); S.deck.push(d7);
  const st1 = MATGO.play(S, 'me', { type: 'card', id: 'm07-02' }, { autoPick: (c) => MATGO.aiBest(c, S, 'me') });
  const make = { tags: tagsOf(st1), steals: stealsOf(st1), peoks: S.peoks.length, peokCards: S.peoks.map(p => p.cards.length), floor: S.floor.length, inv: VLOG.invariantsOf(S).ok };

  /* (2) 뻑 먹기: 뻑 더미의 4번째 장을 내면 더미를 먹고 피 1장(뻑 먹기)을 뺏는다.
     판쓸이는 턴이 최종 종료될 때 판정하므로, 뒤집을 패가 남아 있으면 그 패가 바닥에 깔려
     바닥이 비지 않는다 → 판쓸이 없음. 더미가 비어 뒤집을 패가 없으면 바닥이 비어 판쓸이까지 붙는다. */
  const craftTake = () => {
    reset();
    setPi(3);
    S.peoks = [{ month: 6, cards: [__pull('m06-01'), __pull('m06-02'), __pull('m06-03')], by: 'ai', turn: 1 }];
    S.peokCount = { me: 0, ai: 1 };
    const h6 = __pull('m06-04'); S.hands.me.push(h6); MATGO.sortHand(S.hands.me);
    /* setPi 가 손패의 피·쌍피를 모두 걷어 가면 손패가 0장이 되어 '마지막 손패 판쓸이(피 안 뺏기)'가 된다.
       이검증은 일반 턴의 판쓸이를 보는 것이므로, 손패가 비었으면 김짝(열극) 한 장을 남겨 일반 턴으로 만든다. */
    if (MATGO.realCount(S, 'me') <= 1) {
      const spare = __pull('m11-01') || __pull('m12-02') || __pull('m10-01');
      if (spare) S.hands.me.push(spare);
    }
    const dOther = __pull('m09-01'); S.deck.push(dOther);   /* 뒤집힐 패는 다른 달 */
    return __piOf(S.captured.ai);
  };
  const runTake = (emptyDeck) => {
    const piBefore = craftTake();
    if (emptyDeck) S.hands.ai.push.apply(S.hands.ai, S.deck.splice(0));   /* 더미를 비운다 — 카드 50장은 그대로 */
    const deckBefore = S.deck.length;
    const st2 = MATGO.play(S, 'me', { type: 'card', id: 'm06-04' }, { autoPick: (c) => MATGO.aiBest(c, S, 'me') });
    return {
      tags: tagsOf(st2), steals: stealsOf(st2), piBefore: piBefore, piAfter: __piOf(S.captured.ai),
      peoks: S.peoks.length, floor: S.floor.map(c => c.id), deckBefore: deckBefore,
      cards: MATGO.totalCards(S), inv: VLOG.invariantsOf(S).ok
    };
  };
  const take = runTake(false);
  const takeNoDeck = runTake(true);

  return { peokMake: make, peokTake: take, peokTakeNoDeck: takeNoDeck };
}"""


# D) 나가리여도 그 판의 뻑·따닥 보너스 금액은 정산된다
TEST_D = r"""() => {
  const before = stats.money;
  S.bonusPts.me = 14; S.bonusPts.ai = 0;   /* 3연뻑·첫따닥 등으로 받은 금액 */
  S.stake = 100;
  S.hands.me.slice(0, 2).forEach(c => { const g = __pull(c.id); if (g) S.hands.ai.push(g); });
  S.hands.ai.slice(0, 2).forEach(c => { const g = __pull(c.id); if (g) S.hands.me.push(g); });
  endExhaust();
  return {
    before: before, after: stats.money, delta: stats.money - before,
    draws: stats.draws, result: S.result && {
      type: S.result.type, bonusNet: S.result.bonusNet, bonusMoney: S.result.bonusMoney,
      nagariMult: S.result.nagariMult, cards: MATGO.totalCards(S)
    },
    sheet: !document.querySelector('#overlay').classList.contains('hidden')
  };
}"""

# E) 총통/들고치기 선택 창 — 들고치면 계속, 총통이면 10점 승리
TEST_E_OPEN = r"""() => {
  ['m05-01', 'm05-02', 'm05-03', 'm05-04'].forEach(id => { const c = __pull(id); if (c) S.hands.me.push(c); });
  MATGO.sortHand(S.hands.me);
  S.pending = { p: 'me', kind: 'chongtong', month: 5, source: 'bonus', cards: S.hands.me.filter(c => c.month === 5) };
  S.over = false; S.result = null; S.awaiting = false; S.held = { me: [], ai: [] };
  render();
  window.__cc = resolveChongtongChoice();
  return { cards: MATGO.totalCards(S), hand: S.hands.me.length };
}"""
TEST_E_HOLD = r"""() => ({
  over: !!S.over, pending: !!S.pending, held: S.held.me.slice(), shakeN: S.shakeN.me,
  over5: S.hands.me.filter(c => c.month === 5).length, panel: !document.querySelector('#goPop').classList.contains('hidden'),
  popOpen: document.body.classList.contains('pop-open'), cards: MATGO.totalCards(S),
  steps: VLOG_REC.status().steps
})"""
TEST_E_TAKE_OPEN = r"""() => {
  S.pending = { p: 'me', kind: 'chongtong', month: 5, source: 'hand', cards: S.hands.me.filter(c => c.month === 5) };
  S.over = false; S.result = null;
  window.__cc2 = resolveChongtongChoice();
  return true;
}"""
TEST_E_TAKE = r"""() => ({
  over: !!S.over, reason: S.overReason, winner: S.winner, type: S.chongtongType,
  pts: S.result && S.result.pts, playerWon: S.result && S.result.playerWon, cards: MATGO.totalCards(S)
})"""

# F) 홈에서 고른 난이도(초보·고수·도사)가 실제 AI(S.diff)에 적용된다
TEST_F = r"""async () => {
  const out = { steps: [] };
  const pick = (sel) => { const el = document.querySelector(sel); if (el) el.click(); };
  /* 매직 상대를 고르면 기본 난이도(고수)로 돌아온다 */
  pick('#oppGrid .opp[data-id="magic"]');
  await new Promise(r => setTimeout(r, 60));
  out.diffHome = settings.diff;
  /* 초보 칩 선택 */
  pick('#diffPick .dchip[data-diff="easy"]');
  await new Promise(r => setTimeout(r, 60));
  out.diffAfterPick = settings.diff;
  const on = document.querySelector('#diffPick .dchip.on');
  out.diffLabel = on ? on.textContent.trim() : '';
  /* 대국 시작 — S.diff가 홈 설정을 따라야 한다 */
  window.waitForMove = () => new Promise(() => {});
  pick('#startBtn');
  await new Promise(r => setTimeout(r, 700));
  out.gameDiff = S && S.diff;
  out.aiTag = (document.querySelector('#aiTag') || {}).textContent;
  out.gTitle = (document.querySelector('#gTitle') || {}).textContent;
  return out;
}"""


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(250)

        # S를 만들기 위해 대국 시작 후 루프를 멈춘다
        pg.evaluate(HELPERS)
        pg.evaluate("() => { __freeze(); document.querySelector('#startBtn').click(); }")
        pg.wait_for_timeout(700)
        print('S ready:', pg.evaluate("() => !!S && S.hands.me.length > 0"))

        print('== A) 고 후 점수 미증가 → 턴 넘김 ==')
        a = pg.evaluate(TEST_A)
        print(json.dumps(a, ensure_ascii=False, indent=1))
        assert a['total'] >= 7 and a['invBefore'] and a['invAfter']
        assert a['a']['askCalls'] == 0 and not a['a']['over'] and not a['a']['result'], a['a']
        assert a['a']['lastAction']['action']['type'] == 'blocked', a['a']['lastAction']
        assert a['a']['lastAction']['inv'], a['a']['lastAction']
        assert a['b']['askCalls'] == 1 and a['b']['goN'] == 2 and a['b']['scoreAtGo'] == a['total'] and not a['b']['over'], a['b']
        assert a['c']['askCalls'] == 0 and not a['c']['over'], a['c']
        assert a['d']['askCalls'] == 1 and a['d']['over'] and a['d']['winner'] == 'me' and a['d']['pts'] > 0, a['d']
        print('A OK')

        print('== B) 쪽 + 판쓸이 ==')
        bres = pg.evaluate(TEST_B)
        print(json.dumps(bres, ensure_ascii=False, indent=1))
        t = bres['two']
        assert t['pre']['inv'] and t['inv'], t
        assert '쪽' in t['tags'] and '판쓸이' in t['tags'], t
        assert len([s for s in t['steals'] if s['tag'] == 'jok']) == 1, t
        assert len([s for s in t['steals'] if s['tag'] == 'sweep']) == 1, t
        assert t['piAfterAi'] == t['pre']['piBefore'] - 2, t
        assert sorted(t['capturedMe']) == ['m05-01', 'm05-03'], t
        o = bres['one']
        assert len(o['steals']) == 1 and o['piAfterAi'] == 0, o   # 상대 피가 1장뿐이면 판쓸이로 더 뺏을 것이 없다
        print('B OK (피 2장: 쪽 1 + 판쓸이 1)')

        print('== C) 뻑 생성 / 뻑 먹기 ==')
        c = pg.evaluate(TEST_C)
        print(json.dumps(c, ensure_ascii=False, indent=1))
        assert '판쓸이' not in c['peokMake']['tags'], c['peokMake']
        assert c['peokMake']['peoks'] == 1 and c['peokMake']['inv'], c['peokMake']
        # 더미가 남아 있으면 뒤집힌 패가 바닥에 깔려 판쓸이 없음(피는 뻑 먹기 1장만)
        assert '뻑 먹기' in c['peokTake']['tags'] and '판쓸이' not in c['peokTake']['tags'], c['peokTake']
        assert c['peokTake']['piAfter'] == c['peokTake']['piBefore'] - 1, c['peokTake']
        assert c['peokTake']['floor'] and c['peokTake']['inv'], c['peokTake']
        # 뒤집을 패가 없으면 바닥이 비어 판쓸이까지 붙음(피 2장)
        assert '뻑 먹기' in c['peokTakeNoDeck']['tags'] and '판쓸이' in c['peokTakeNoDeck']['tags'], c['peokTakeNoDeck']
        assert c['peokTakeNoDeck']['piAfter'] == c['peokTakeNoDeck']['piBefore'] - 2, c['peokTakeNoDeck']
        assert c['peokTakeNoDeck']['cards'] == 50 and c['peokTakeNoDeck']['inv'], c['peokTakeNoDeck']
        print('C OK (뻑 먹기 1 · 더미 비면 판쓸이까지 2)')

        print('== D) 나가리에서도 뻑·따닥 보너스 금액 정산 ==')
        d = pg.evaluate(TEST_D)
        print(json.dumps(d, ensure_ascii=False, indent=1))
        assert d['result']['type'] == 'nagari', d
        assert d['result']['bonusNet'] == 14 and d['result']['bonusMoney'] == 1400, d
        assert d['delta'] == 1400, d
        assert d['result']['cards'] == 50, d

        print('== E) 총통 선택 창 — 들고치기 / 총통 ==')
        e0 = pg.evaluate(TEST_E_OPEN)
        print('open', json.dumps(e0, ensure_ascii=False))
        pg.wait_for_selector('#goPop:not(.hidden) .gp-b[data-v=\"hold\"]', timeout=5000)
        pg.click('#goPop .gp-b[data-v=\"hold\"]')
        pg.wait_for_timeout(700)
        e1 = pg.evaluate(TEST_E_HOLD)
        print('after hold', json.dumps(e1, ensure_ascii=False))
        assert not e1['over'] and not e1['pending'] and not e1['panel'] and not e1['popOpen'], e1
        assert e1['held'] == [5] and e1['over5'] == 4, e1
        assert e1['cards'] == 50, e1
        pg.evaluate(TEST_E_TAKE_OPEN)
        pg.wait_for_selector('#goPop:not(.hidden) .gp-b[data-v=\"take\"]', timeout=5000)
        pg.click('#goPop .gp-b[data-v=\"take\"]')
        pg.wait_for_timeout(900)
        e2 = pg.evaluate(TEST_E_TAKE)
        print('after take', json.dumps(e2, ensure_ascii=False))
        assert e2['over'] and e2['reason'] == 'chongtong' and e2['winner'] == 'me', e2
        assert e2['pts'] == 10 and e2['playerWon'] is True and e2['cards'] == 50, e2
        print('D OK (나가리 보너스 +1400원)')
        print('E OK (들고치기 → 계속 / 총통 → 10점 승리)')

        print('== F) 난이도 토글이 실제 AI에 적용 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(300)
        f = pg.evaluate(TEST_F)
        print(json.dumps(f, ensure_ascii=False))
        assert f['diffHome'] == 'hard', f
        assert f['diffAfterPick'] == 'easy' and f['diffLabel'] == '초보', f
        assert f['gameDiff'] == 'easy', f
        assert '초보' in (f['aiTag'] or '') and '초보' in (f['gTitle'] or ''), f
        print('F OK (홈 초보 → S.diff 초보)')

        print('== G) 5연승 → 타짜 형님 복수전 난입 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(200)
        g0 = pg.evaluate(TEST_G_PREP)
        print('prep', json.dumps(g0, ensure_ascii=False))
        assert g0['presetId'] and g0['variant'] == ('aiFirst' if g0['first'] == 'ai' else 'playerFirst'), g0
        assert g0['stage'] in [1, 4, 5, 8, 10], g0
        g1 = pg.evaluate(TEST_G_START)
        print('start', json.dumps(g1, ensure_ascii=False))
        assert g1['boss'] and g1['presetId'] == g0['presetId'], g1
        assert g1['oppId'] == 'tajja' and g1['diff'] == 'hard', g1
        assert g1['first'] == ('ai' if g0['variant'] == 'aiFirst' else 'me'), g1
        assert g1['cards'] == 50 and g1['gameShown'], g1
        assert '타짜' in g1['aiName'] or '형님' in g1['aiName'], g1
        assert g1['introStage'], g1
        g2 = pg.evaluate(TEST_G_END)
        print('end', json.dumps(g2, ensure_ascii=False))
        assert g2['streak'] == 0 and g2['stored'] == 0, g2
        g3 = pg.evaluate(TEST_G_PLAIN)
        print('4연승', json.dumps(g3, ensure_ascii=False))
        assert not g3['preset'] and not g3['boss'], g3
        print('G OK (5연승 → 레퍼토리 난입 · 타짜 판 종료 후 연승 0)')

        print('== H) 5초 롱프레스 → 숨겨진 타짜 형님 모드 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1&hold=500', wait_until='load')
        pg.wait_for_timeout(250)
        h0 = pg.evaluate(TEST_H_START)
        print('start', json.dumps(h0, ensure_ascii=False))
        assert h0['hasCard'] and not h0['gate'] and h0['holdMs'] == 500, h0
        box = pg.locator('.opp[data-id="tajja"]')
        box.hover()
        pg.mouse.down()
        pg.wait_for_timeout(220)
        h1 = pg.evaluate(TEST_H_GAUGE)
        print('gauge', json.dumps(h1, ensure_ascii=False))
        assert h1['holding'] and h1['ring'] and 5 < h1['w'] < 100, h1
        pg.mouse.up()
        pg.wait_for_timeout(120)
        h2 = pg.evaluate(TEST_H_AFTER_UP)
        print('up early', json.dumps(h2, ensure_ascii=False))
        assert not h2['holding'] and not h2['bar'] and not h2['unlocked'] and not h2['sheet'], h2
        box.hover()
        pg.mouse.down()
        pg.wait_for_timeout(780)
        pg.mouse.up()
        pg.wait_for_timeout(200)
        h3 = pg.evaluate(TEST_H_DONE)
        print('done', json.dumps(h3, ensure_ascii=False))
        assert h3['unlocked'] and h3['stored'], h3
        assert h3['sheet'] and h3['rows'] >= 11, h3
        assert h3['showcase'] and h3['extreme'], h3
        assert len([i for i in h3['ids'] if i.startswith('pl-') or i.startswith('ai-')]) == 10, h3
        h4 = pg.evaluate(TEST_H_PICK)
        print('pick', json.dumps(h4, ensure_ascii=False))
        assert h4['clicked'] and h4['presetId'] == h4['id'], h4
        assert not h4['boss'], h4
        h5 = pg.evaluate(TEST_H_SHOWCASE)
        print('showcase', json.dumps(h5, ensure_ascii=False))
        assert h5['ok'] and h5['rows'] == 36, h5
        assert h5['pts'] == 868352 and h5['mult'] == 16384 and h5['base'] == 44 and h5['goN'] == 9, h5
        assert '868,352' in h5['sub'] and '16,384' in h5['sub'], h5
        assert h5['floorCards'] == 2 and h5['piles'] == 2 and h5['pileCards'] == [3, 3], h5
        assert h5['pileTags'] == ['뻑', '뻑'] and sorted(h5['pileMonths']) == ['10', '9'], h5
        assert '뻑 2묶음' in h5['caption'] and ('단풍' in h5['caption'] or '국화' in h5['caption']), h5['caption']
        assert not h5['clipped'] and not h5['overlap'], h5
        assert h5['scrollW']['doc'] <= h5['scrollW']['iw'] + 1, h5['scrollW']
        pg.evaluate("() => closeSheet()")
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(220)
        hold_default = pg.evaluate("() => HOLD_MS")
        print('hold default', hold_default)
        assert hold_default == 5000, hold_default
        print('H OK (5초 롱프레스 해금 · 단계 10종 + 20탄 + 극한 보스 + 5광 미끼 + 쇼케이스 36단계/뻑 2묶음)')

        print('== I) 대국하기(무작위 타짜) · 한 판 더가 타짜 모드를 유지 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1&hold=500', wait_until='load')
        pg.wait_for_timeout(220)
        i0 = pg.evaluate(TEST_I_STAGES)
        print('stages', json.dumps(i0, ensure_ascii=False))
        assert i0['dae'] and i0['pool'] == 43 and i0['rows'] == 27, i0   # 10단계 + 보스 + 미끼 + 20탄 15(유저 선공)
        assert i0['bait'] and i0['baitTag'] == '미끼' and i0['note'], i0
        assert '5광 미끼' in i0['noteTxt'] and '고박' in i0['noteTxt'] and '×16' in i0['noteTxt'] and '336' in i0['noteTxt'] and '480' not in i0['noteTxt'], i0['noteTxt']
        assert i0['sheet']['ch'] <= 844 and i0['sheet']['sh'] >= i0['sheet']['ch'], i0['sheet']   # 모달은 뷰포트 안에서 세로 스크롤
        i1 = pg.evaluate(TEST_I_RANDOM)
        print('random', json.dumps(i1, ensure_ascii=False))
        assert i1['picked'] == 12 and i1['distinct'] >= 3, i1
        i2 = pg.evaluate(TEST_I_AGAIN, {'mode': 'random'})
        print('again(random)', json.dumps(i2, ensure_ascii=False))
        assert i2['firstId'] and i2['nextId'] and i2['valid'], i2
        assert i2['nextOpp'] == 'tajja' and i2['session'] and i2['game'], i2
        stage_id = pg.evaluate("() => TAZZA.byStage('player', 5).id")
        i3 = pg.evaluate(TEST_I_AGAIN, {'mode': 'stage', 'id': stage_id})
        print('again(stage)', json.dumps(i3, ensure_ascii=False))
        assert i3['firstId'] == stage_id and i3['nextId'] == stage_id and i3['nextOpp'] == 'tajja', i3
        i4 = pg.evaluate(TEST_I_HOME_RESET)
        print('home reset', json.dumps(i4, ensure_ascii=False))
        assert i4['session'] is None and not i4['preset'], i4
        print('I OK (대국하기 43종 무작위 · 한 판 더 타짜 유지 · 로비로 나가면 해제)')

        print('== J) 타짜 AI가 시나리오 고를 밟는다(조기 스톱 금지) ==')
        for target, mode in (('ai-05-double-bonus-5gwang-1go', 'stop'), ('bait-gobak-5gwang-trap', 'go')):
            pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
            pg.wait_for_timeout(220)
            pg.evaluate(BOT, mode)
            j = pg.evaluate(TEST_J_PLAY, {'id': target})
            print(target, json.dumps(j, ensure_ascii=False))
            assert j['over'] and j['preset'] == target, j
            assert j['inv'] and j['inv']['ok'], j
            assert j['goAi'] >= 1, j
            if mode == 'go':
                assert j['goMe'] >= 1, j
                assert j['winner'] == 'ai', j
                assert '독박' in ''.join([m[0] for m in (j['mults'] or [])]), j
            else:
                assert j['pts'] >= 100, j
        print('J OK (ai-05 1고 · 5광 미끼 고박 역전 — 유저가 1고하면 타짜가 이긴다)')

        print('errors', errs)
        print('==== RULES TEST', 'PASS' if not errs else 'FAIL')
        b.close()
        sys.exit(0 if not errs else 1)


main()
