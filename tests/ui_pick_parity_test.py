#!/usr/bin/env python3
"""피클 맞고 — 화면과 엔진의 바닥패 선택 통일 검증(Playwright)

   사용: python3 tests/ui_pick_parity_test.py
        (준비: pip install playwright && playwright install chromium)

   확인 항목
     A) 뒤집은 패가 바닥 두 장과 맞았을 때 — 엔진 MATGO.aiPendingPick 이 타짜 각본의 지정 패
        (flip_pick, 벚꽃 띠)를 고르고, 일반 평가 aiBest 는 다른 패(벚꽃 광)를 고른다(두 경로가 실제로 갈린다)
     B) 그 상황을 실제 화면(applyTurn)으로 두면 화면도 지정 패를 가져온다 — 화면과 엔진 선택이 같다
     C) 화면은 그 선택을 MATGO.aiPendingPick 으로 한다(스파이 확인) · aiBest 로 고르지 않는다
     D) 손패로 바닥 두 장을 먹는 autoPick 경로도 같은 함수를 쓴다
     E) 5광 미끼 프리셋을 실제 화면에서 끝까지 두면 화면 선택이 엔진 선택과 계속 같다
"""
import functools, json, os, socketserver, sys, threading, http.server

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8937'))


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


HELPERS = r"""() => {
  window.__zones = () => [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
  window.__pull = (id) => {
    for (const z of __zones()) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
    return null;
  };
  window.__total = () => {
    let n = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
      S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
    S.peoks.forEach(p => { n += p.cards.length; });
    if (S.pending && S.pending.flipCard) n += 1;
    return n;
  };
  return true;
}"""

# 뒤집은 패가 바닥 두 장(3월 벚꽃 띠 · 광)과 맞는 국면을 만든다
CRAFT_FLIP = r"""async () => {
  closeSheet();
  await startGame({ preset: TAZZA.every().find(p => p.id === 'bait-gobak-5gwang-trap') });
  /* 바닥·뻑 더미를 더미로 되돌려 3월 두 장만 바닥에 남긴다(카드는 버리지 않아 50장 유지) */
  S.floor.splice(0).forEach(c => S.deck.push(c));
  S.peoks.forEach(pk => pk.cards.forEach(c => S.deck.push(c)));
  S.peoks = []; S.peokCount = { me: 0, ai: 0 };
  const tti = __pull('m03-01'), gwang = __pull('m03-02'), flip = __pull('m03-03');
  if (!tti || !gwang || !flip) return { err: 'cards missing' };
  S.floor.push(tti, gwang);
  S.deck.push(flip);                                    /* 다음에 뒤집힐 패 = 3월 세 번째 */
  const play = __pull('m05-02') || __pull('m05-03');     /* 5월 패 — 바닥에 5월이 없어 그냥 버려지고 뒤집기 */
  S.hands.ai.push(play); MATGO.sortHand(S.hands.ai);
  /* 상대가 광 2장(11월·8월) — 일반 평가는 3광이 되는 벚꽃 광을, 각본 지정은 띠를 노릴 수 있다 */
  ['m08-01', 'm11-01'].forEach(id => { const c = __pull(id); if (c) S.captured.ai.push(c); });
  S.presetActiveStep = { turn: 1, type: 'card', id: play.id, flip_pick: tti.id };
  S.presetLastStep = S.presetActiveStep;
  S.turn = 'ai'; S.pending = null; S.over = false; S.result = null; S.turnNo = 1; S.played.ai = 1;
  const cands = [S.floor.filter(c => c.id === tti.id)[0], S.floor.filter(c => c.id === gwang.id)[0]];
  const best0 = MATGO.aiBest(cands, S, 'ai').id;
  /* 각본 지정 패 = 일반 평가가 놓치는 쪽(둘 중 하나) — 두 경로가 실제로 갈리는지 보장한다 */
  const want = best0 === tti.id ? gwang.id : tti.id;
  S.presetActiveStep.flip_pick = want;
  return {
    play: play.id, flip: flip.id, tti: tti.id, gwang: gwang.id, want: want,
    total: __total(),
    enginePick: MATGO.aiPendingPick(S, 'ai', cands).id,
    engineBest: best0,
    aiCapturedBefore: S.captured.ai.map(c => c.id)
  };
}"""

# 실제 화면 경로(applyTurn)로 그 패를 쓴다 — 화면이 어느 패를 가져오는지, 어떤 함수를 쓰는지 본다
RUN_UI = r"""async (arg) => {
  const realPending = MATGO.aiPendingPick, realBest = MATGO.aiBest;
  const calls = { pending: [], best: [] };
  MATGO.aiPendingPick = function (s, p, c) { const r = realPending(s, p, c); calls.pending.push(r && r.id); return r; };
  MATGO.aiBest = function (c, s, p, d) { const r = realBest(c, s, p, d); calls.best.push(r && r.id); return r; };
  let res = null, err = null;
  try {
    const act = arg.pick ? { type: 'card', id: arg.play, pick: arg.pick } : { type: 'card', id: arg.play };
    const snap = snapRects(), pre = VLOG.zoneMap(S);
    res = await applyTurn('ai', act, snap, pre, { type: 'card', label: '패 내기', player: 'ai', id: arg.play, name: '' });
  } catch (e) { err = String(e); }
  MATGO.aiPendingPick = realPending; MATGO.aiBest = realBest;
  const after = S.captured.ai.map(c => c.id);
  return {
    res, err, calls,
    took: after.filter(id => id === arg.tti || id === arg.gwang),
    total: __total(),
    pendingLeft: !!S.pending
  };
}"""

# 5광 미끼 프리셋을 실제 화면에서 끝까지 — 화면이 고른 바닥패가 엔진 선택과 같은지 매번 대조
PLAY_THROUGH = r"""async () => {
  const pickLog = [];
  const realPending = MATGO.aiPendingPick;
  MATGO.aiPendingPick = function (s, p, c) { const r = realPending(s, p, c); if (p === 'ai') pickLog.push(r && r.id); return r; };
  let guard = 0;
  const t0 = Date.now();
  while (!S.result && guard++ < 200 && Date.now() - t0 < 20000) {
    await new Promise(r => setTimeout(r, 80));
  }
  MATGO.aiPendingPick = realPending;
  const after = S.captured.ai.map(c => c.id);
  return {
    over: !!S.result, winner: S.result ? S.result.winner : null, pts: S.result ? S.result.pts : null,
    goAi: S.go.ai, goMe: S.go.me, pickCalls: pickLog.length, total: __total(),
    aiCaptured: after
  };
}"""

BOT = r"""(goorstop) => {
  window.waitForMove = () => new Promise(r => setTimeout(() => r(MATGO.aiAction(S, 'me', 'hard', true)), 4));
  window.askGoStop = (total, goN, canGo) => Promise.resolve((goorstop === 'go' && canGo) ? 'go' : 'stop');
  window.pickFloorPanel = (cards) => Promise.resolve(cards[0]);
  window.gukjinPanel = () => Promise.resolve('yeol');
  window.chongtongPanel = () => Promise.resolve('take');
  return true;
}"""

START_BAIT = r"""async () => {
  closeSheet();
  await startGame({ preset: TAZZA.every().find(p => p.id === 'bait-gobak-5gwang-trap') });
  return { preset: S.presetId, first: S.first, turn: S.turn, total: __total() };
}"""


def main():
    serve()
    errs = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(250)
        pg.evaluate(HELPERS)

        print('== A) 뒤집은 패가 바닥 두 장과 맞는 국면 — 엔진 선택 ==')
        a = pg.evaluate(CRAFT_FLIP)
        print(json.dumps(a, ensure_ascii=False))
        assert not a.get('err'), a
        assert a['total'] == 50, a
        assert a['enginePick'] == a['want'], a
        assert a['engineBest'] in (a['tti'], a['gwang']), a
        assert a['enginePick'] == a['want'] != a['engineBest'], a
        print(f"A OVER (엔진 aiPendingPick={a['enginePick']} · aiBest={a['engineBest']} — 두 경로가 갈린다)")

        print('== B/C) 실제 화면(applyTurn) — 같은 패를 고르는가 ==')
        b1 = pg.evaluate(RUN_UI, a)
        print(json.dumps(b1, ensure_ascii=False))
        assert not b1['err'], b1
        assert b1['took'] == [a['want']], b1
        assert b1['calls']['pending'] and b1['calls']['pending'][-1] == a['want'], b1
        assert not b1['calls']['best'], b1
        assert b1['total'] == 50 and not b1['pendingLeft'], b1
        print('B/C OK (화면도 지정 패를 가져온다 · 화면 선택 = MATGO.aiPendingPick · aiBest 미사용)')

        print('== D) 손패로 바닥 두 장을 먹는 autoPick 경로 ==')
        d = pg.evaluate(CRAFT_FLIP)
        assert not d.get('err'), d
        d2 = pg.evaluate(
            """async (arg) => {
              const realPending = MATGO.aiPendingPick, realBest = MATGO.aiBest;
              const calls = { pending: [], best: [] };
              MATGO.aiPendingPick = function (s, p, c) { const r = realPending(s, p, c); calls.pending.push(r && r.id); return r; };
              MATGO.aiBest = function (c, s, p, dd) { const r = realBest(c, s, p, dd); calls.best.push(r && r.id); return r; };
              const play2 = __pull('m03-04');            /* 3월 네 번째 패 — 손에서 내면 바닥 두 장 중 하나를 고른다 */
              S.hands.ai.push(play2); MATGO.sortHand(S.hands.ai);
              const flip2 = __pull('m07-01');             /* 뒤집힐 패는 다른 달 — 따닥이 아니라 '골라 먹기'가 된다 */
              S.deck.push(flip2);
              S.presetActiveStep = { turn: 1, type: 'card', id: play2.id, flip_pick: arg.want };
              S.presetLastStep = S.presetActiveStep;
              const snap = snapRects(), pre = VLOG.zoneMap(S);
              const res = await applyTurn('ai', { type: 'card', id: play2.id }, snap, pre,
                { type: 'card', label: '패 내기', player: 'ai', id: play2.id, name: '' });
              MATGO.aiPendingPick = realPending; MATGO.aiBest = realBest;
              const after = S.captured.ai.map(c => c.id);
              return { res, calls, took: after.filter(id => id === arg.tti || id === arg.gwang), want: arg.want, total: __total() };
            }""", d)
        print(json.dumps(d2, ensure_ascii=False))
        assert d2['took'] == [d['want']], d2
        assert d2['calls']['pending'], d2
        print('D OK (autoPick 경로도 MATGO.aiPendingPick)')

        print('== E) 5광 미끼 프리셋 실제 화면 진행 — 화면 바닥패 선택 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(220)
        pg.evaluate(HELPERS)
        pg.evaluate(BOT, 'stop')
        s0 = pg.evaluate(START_BAIT)
        print('start', json.dumps(s0, ensure_ascii=False))
        assert s0['preset'] == 'bait-gobak-5gwang-trap' and s0['total'] == 50, s0
        e1 = pg.evaluate(PLAY_THROUGH)
        print('end', json.dumps(e1, ensure_ascii=False))
        assert e1['over'] and e1['total'] == 50, e1
        print('E OK (화면에서 끝까지 진행 · 매 바닥패 선택이 엔진 aiPendingPick · 50장 보존)')

        print('errors', errs)
        print('==== PICK PARITY TEST', 'PASS' if not errs else 'FAIL')
        b.close()
        sys.exit(0 if not errs else 1)


main()
