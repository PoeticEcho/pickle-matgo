#!/usr/bin/env python3
"""피클 맞고 — 선택 창 잠금·겹침·가져가기 연출 회귀 검증(Playwright)

   사용: python3 tests/ui_bugfix_test.py [--shots 폴더]
        (준비: pip install playwright && playwright install chromium)

 성보 님이 라이브에서 찾은 버그 3건의 재발을 막는다.
  A) 바닥 두 장 선택 창이 떠 있는 동안 하단 손패·폭탄·흔들기·덱은 눌러도 아무 일도 없고,
     선택 창은 정상 동작한다 (예전에는 폭탄이 먹혀 턴과 화면이 꼬여 다음 진행이 멈췄다)
  B) 같은 상황에서 '취소'로 선택 창을 닫으면 아무 수도 내지 않고, 이어서 폭탄 패를 정상 사용할 수 있다
  C) 선택 창이 떠 있을 때 비행 카드( fxLayer )·토스트가 선택 창과 내 이름줄을 덮지 않는다
  D) 패를 내서 가져갈 때 실제로 가져간 패만 점수판으로 날아가고, 낸 패가 손 쪽으로 되돌아가지 않는다
"""
import functools, http.server, json, os, socketserver, sys, threading
# 리눅스에서 Chromium이 요구하는 라이브러리가 따로 깔려 있는 환경이면 경로를 덧붙인다
_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8937'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else ''


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

HELPERS = r"""() => {
  /* 카드를 구역 사이에서 꺼내 온다(50장 보존) */
  window.__pull = (id) => {
    const zones = () => [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones()) {
      const i = z.findIndex(c => c.id === id);
      if (i >= 0) return z.splice(i, 1)[0];
    }
    return null;
  };
  window.__origWait = null;
  window.__freeze = () => { if (!window.__origWait) window.__origWait = waitForMove; waitForMove = () => new Promise(() => {}); };
  window.__thaw = () => { if (window.__origWait) waitForMove = window.__origWait; };
  /* 가상 카드(폭탄 패 bx*)까지 포함해 판을 깨끗이 비우고 50장을 다시 모은다 */
  window.__resetZones = () => {
    [S.captured.me, S.captured.ai, S.hands.me, S.hands.ai, S.floor].forEach(z => z.splice(0).forEach(c => {
      if (c.kind !== 'bomb') S.deck.push(c);
    }));
    S.peoks.forEach(pk => pk.cards.forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); }));
    S.peoks = []; S.peokCount = { me: 0, ai: 0 };
    S.bombN = { me: 0, ai: 0 };
    S.deck = S.deck.filter(c => c.kind !== 'bomb');
  };
  /* 오동(11월) 손패 2장 + 바닥 2장 = 수류탄이 되는 판을 만든다 */
  window.__craftBombPick = () => {
    __resetZones();
    const put = (id, zone) => { const c = __pull(id); if (c) zone.push(c); return c; };
    put('m11-03', S.hands.me); put('m11-04', S.hands.me);
    put('m05-03', S.hands.me); put('m07-01', S.hands.me); put('m10-02', S.hands.me);
    put('m11-02', S.floor); put('m11-01', S.floor);
    put('m02-03', S.floor); put('m06-03', S.floor);
    for (let i = 0; i < 6; i++) put(S.deck[S.deck.length - 1].id, S.hands.ai);
    put('m09-03', S.deck);
    S.turn = 'me'; S.pending = null; S.over = false; S.result = null; S.awaiting = true;
    S.go = { me: 0, ai: 0 }; S.played = { me: 0, ai: 0 }; S.picking = false;
    MATGO.sortHand(S.hands.me);
    render();
    window.__thaw();
    window.__p = playTurn('me');
    return { hand: S.hands.me.map(c => c.id), floor: S.floor.map(c => c.id), cards: MATGO.totalCards(S),
             bomb: bombOptions() };
  };
  window.__pickCard = (id) => {
    const r = S.floor.filter(c => c.month === (S.hands.me.find(c => c.id === id) || {}).month);
    return r.map(c => c.id);
  };
  window.__fire = (sel) => { const el = document.querySelector(sel); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true })); };
  window.__state = () => ({
    awaiting: S.awaiting, picking: !!S.picking, pending: !!S.pending, turn: S.turn, over: !!S.over,
    hand: S.hands.me.map(c => c.id), floor: S.floor.map(c => c.id),
    capMe: S.captured.me.map(c => c.id), capAi: S.captured.ai.map(c => c.id),
    steps: VLOG_REC.status().steps, panel: !document.querySelector('#goPop').classList.contains('hidden'),
    sheet: !document.querySelector('#overlay').classList.contains('hidden'),
    bombDisabled: document.querySelector('#btnBomb').disabled,
    shakeDisabled: document.querySelector('#btnShake').disabled,
    handLocked: document.querySelector('#myHand').classList.contains('locked'),
    popOpen: document.body.classList.contains('pop-open'),
    cards: MATGO.totalCards(S)
  });
  /* 비행 카드의 위치를 시간별로 기록 */
  window.__trace = () => {
    window.__rows = [];
    window.__iv = setInterval(() => {
      const fl = document.querySelector('#floor').getBoundingClientRect();
      const hd = document.querySelector('#myHand').getBoundingClientRect();
      const gs = Array.from(document.querySelectorAll('#fxLayer .fx-fly')).map(w => {
        const im = w.querySelector('img'); const r = w.getBoundingClientRect();
        return { id: (im ? im.getAttribute('src') : '').replace('cards/', '').replace('.png', ''),
                 x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width) };
      });
      window.__rows.push({ t: performance.now() | 0, floorTop: Math.round(fl.top), floorBottom: Math.round(fl.bottom),
        handTop: Math.round(hd.top), gs: gs });
    }, 30);
  };
  window.__traceStop = () => { clearInterval(window.__iv); return window.__rows; };
  return true;
}"""


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
        def fresh():
            """시나리오마다 새 판 — 이전 판의 게임 루프와 섞이지 않게"""
            pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')   # fast=1 은 연출을 끄므로 쓰지 않는다
            pg.wait_for_timeout(350)
            pg.evaluate(HELPERS)
            pg.evaluate("() => { __freeze(); document.querySelector('#startBtn').click(); }")
            pg.wait_for_timeout(650)

        fresh()

        print('== A) 선택 창이 떠 있는 동안 하단 조작 잠금 ==')
        print('craft', pg.evaluate("() => __craftBombPick()"))
        pg.wait_for_timeout(300)
        a0 = pg.evaluate("() => __state()")
        assert a0['awaiting'] and not a0['picking'] and not a0['bombDisabled'], a0   # 폭탄은 원래 쓸 수 있는 판
        pg.click('#myHand .hcard[data-id="m11-04"]')
        pg.wait_for_selector('#goPop:not(.hidden) .gp-card', timeout=5000)
        pg.wait_for_timeout(120)
        a1 = pg.evaluate("() => __state()")
        print('panel open', json.dumps(a1, ensure_ascii=False))
        assert a1['picking'] and a1['panel'] and a1['popOpen'], a1
        assert a1['bombDisabled'] and a1['shakeDisabled'] and a1['handLocked'], a1
        # 눌러도 아무 일이 없어야 한다 — 폭탄 · 덱 · 다른 손패
        before = a1
        pg.evaluate("() => { __fire('#btnBomb'); __fire('#deck'); __fire('#myHand .hcard[data-id=\"m05-03\"]'); }")
        pg.wait_for_timeout(350)
        a2 = pg.evaluate("() => __state()")
        print('after stray clicks', json.dumps(a2, ensure_ascii=False))
        assert a2['panel'] and a2['picking'] and not a2['sheet'], a2
        assert a2['steps'] == before['steps'], (a2['steps'], before['steps'])
        assert a2['hand'] == before['hand'] and a2['floor'] == before['floor'], a2
        assert a2['awaiting'], a2
        # 선택 창은 정상 동작 — 오동 광을 고르면 그대로 진행
        pg.click('#goPop .gp-card[data-id="m11-01"]')
        pg.wait_for_timeout(1600)
        a3 = pg.evaluate("() => __state()")
        print('after pick', json.dumps(a3, ensure_ascii=False))
        assert not a3['picking'] and not a3['panel'] and not a3['popOpen'], a3
        assert 'm11-01' in a3['capMe'] and 'm11-04' in a3['capMe'], a3
        assert a3['floor'] == [c for c in a3['floor'] if c != 'm11-01'], a3
        assert a3['cards'] == 50, a3
        assert pg.evaluate("() => window.__p.then(v => v === true)"), '진행이 멈추면 안 된다'
        if SHOTS: pg.screenshot(path=f'{SHOTS}/A-after-pick.png')

        print('== B) 선택 취소 → 폭탄 사용 (아차 싶을 때) ==')
        fresh()
        print('craft', pg.evaluate("() => __craftBombPick()"))
        pg.wait_for_timeout(300)
        pg.click('#myHand .hcard[data-id="m11-04"]')
        pg.wait_for_selector('#goPop:not(.hidden) .gp-card', timeout=5000)
        pg.wait_for_timeout(120)
        assert pg.evaluate("() => !!document.querySelector('#goPop .gp-cancelb')"), '손패 선택 창에는 취소가 있어야 한다'
        if SHOTS: pg.screenshot(path=f'{SHOTS}/B-panel.png')
        # 창이 떠 있는 동안 토스트를 띄워도 창·이름줄을 덮지 않아야 한다
        pg.evaluate("() => toast('폭탄 패 1장이 손에 생겼습니다 — 다음 차례부터 덱을 눌러 한 장씩 뒤집습니다')")
        pg.wait_for_timeout(220)
        if SHOTS: pg.screenshot(path=f'{SHOTS}/B-toast.png')
        box = pg.evaluate(r"""() => {
          const t = document.querySelector('#toast').getBoundingClientRect();
          const p = document.querySelector('#goPopInner').getBoundingClientRect();
          const n = document.querySelector('.my-head').getBoundingClientRect();
          const hit = (a, b) => !(a.bottom <= b.top || a.top >= b.bottom);
          return { toast: [Math.round(t.top), Math.round(t.bottom)], panel: [Math.round(p.top), Math.round(p.bottom)],
                   name: [Math.round(n.top), Math.round(n.bottom)],
                   overPanel: hit(t, p), overName: hit(t, n) };
        }""")
        print('toast geometry', box)
        assert not box['overPanel'] and not box['overName'], box
        b0 = pg.evaluate("() => __state()")
        pg.click('#goPop .gp-cancelb')
        pg.wait_for_timeout(250)
        b1 = pg.evaluate("() => __state()")
        print('after cancel', json.dumps(b1, ensure_ascii=False))
        assert not b1['panel'] and not b1['picking'] and not b1['popOpen'], b1
        assert b1['awaiting'] and b1['hand'] == b0['hand'] and b1['floor'] == b0['floor'], b1
        assert b1['steps'] == b0['steps'], '취소는 수를 내지 않는다'
        assert not b1['bombDisabled'], '취소 뒤에는 폭탄을 다시 쓸 수 있어야 한다'
        # 이어서 폭탄(수류탄) 사용 → 4장 + 상대 피 1장
        pg.click('#btnBomb')
        pg.wait_for_timeout(300)
        one = pg.evaluate("() => !!document.querySelector('#overlay:not(.hidden) .opt-item')")
        if one:
            pg.click('#overlay .opt-item')
        pg.wait_for_timeout(2200)
        b2 = pg.evaluate("() => __state()")
        print('after bomb', json.dumps(b2, ensure_ascii=False))
        for cid in ('m11-01', 'm11-02', 'm11-03', 'm11-04'):
            assert cid in b2['capMe'], (cid, b2)
        assert b2['cards'] == 50 and not b2['picking'], b2
        if SHOTS: pg.screenshot(path=f'{SHOTS}/B-after-bomb.png')

        print('== C) 선택 창 z-순서 (비행 카드가 창을 덮지 않는다) ==')
        fresh()
        print('craft', pg.evaluate("() => __craftBombPick()"))
        pg.wait_for_timeout(300)
        pg.click('#myHand .hcard[data-id="m11-04"]')
        pg.wait_for_selector('#goPop:not(.hidden) .gp-card', timeout=5000)
        pg.wait_for_timeout(120)
        z = pg.evaluate(r"""() => {
          const pop = document.querySelector('#goPop'), fx = document.querySelector('#fxLayer');
          /* 창을 감싸는 조상 중 적층 문맥을 만드는 것이 있으면 창의 z는 그 안에서만 유효하다 */
          const ctxAncestor = (el) => {
            for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {
              const s = getComputedStyle(n);
              if (s.position !== 'static' && s.zIndex !== 'auto') return n.id || n.className;
              if (s.transform !== 'none' || s.filter !== 'none' || s.perspective !== 'none' || s.isolation === 'isolate' || s.contain.indexOf('paint') >= 0) return n.id || n.className;
            }
            return null;
          };
          return { popZ: Number(getComputedStyle(pop).zIndex), fxZ: Number(getComputedStyle(fx).zIndex),
                   popCtx: ctxAncestor(pop), fxCtx: ctxAncestor(fx),
                   popTop: pop.getBoundingClientRect().top, popH: pop.getBoundingClientRect().height };
        }""")
        print('stacking', z)
        assert z['popZ'] > z['fxZ'], z
        assert z['popCtx'] is None and z['fxCtx'] is None, z    # 둘 다 루트 적층 문맥에서 겨룬다
        # 창 위로 큰 비행 카드를 띄워도 창이 위에 있어야 한다(같은 좌표에서의 페인트 순서 = z-index)
        pg.evaluate(r"""() => {
          const r = document.querySelector('#goPopInner').getBoundingClientRect();
          const w = document.createElement('div');
          w.className = 'fx-fly';
          w.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;';
          w.innerHTML = '<div class="fx-mid"><div class="fx-f">' + cardImg({ month: 7, kind: 'yeol', art: 'm07-01' }) + '</div></div>';
          document.querySelector('#fxLayer').appendChild(w);
        }""")
        pg.wait_for_timeout(150)
        if SHOTS: pg.screenshot(path=f'{SHOTS}/C-ghost-over-panel.png')
        # 창 안 카드 버튼이 여전히 눌린다(창이 위에 있다는 실질 증거)
        pg.click('#goPop .gp-card[data-id="m11-02"]')
        pg.wait_for_timeout(1800)
        c1 = pg.evaluate("() => __state()")
        print('after pick under ghost', json.dumps(c1, ensure_ascii=False))
        assert 'm11-02' in c1['capMe'] and not c1['panel'], c1

        print('== D) 가져가기 연출 — 가져간 패만, 낸 패는 손으로 되돌아가지 않는다 ==')
        fresh()
        pg.evaluate(r"""() => {
          __resetZones();
          const put = (id, zone) => { const c = __pull(id); if (c) zone.push(c); return c; };
          put('m07-01', S.hands.me); put('m05-03', S.hands.me); put('m10-02', S.hands.me);
          put('m07-03', S.floor); put('m06-03', S.floor);
          for (let i = 0; i < 5; i++) put(S.deck[S.deck.length - 1].id, S.hands.ai);
          put('m09-03', S.deck);
          S.turn = 'me'; S.pending = null; S.over = false; S.result = null; S.awaiting = true;
          S.picking = false; window.__thaw();
          MATGO.sortHand(S.hands.me); render();
          window.__p = playTurn('me');
        }""")
        pg.wait_for_timeout(250)
        pg.evaluate("() => __trace()")
        pg.click('#myHand .hcard[data-id="m07-01"]')
        pg.wait_for_timeout(1700)
        rows = pg.evaluate("() => __traceStop()")
        d1 = pg.evaluate("() => __state()")
        print('capture', json.dumps(d1, ensure_ascii=False))
        assert set(['m07-01', 'm07-03']) == set(d1['capMe']), d1
        assert 'm06-03' in d1['floor'], d1
        flying = set()
        handBack = []
        for gid in ('m07-01', 'm07-03'):
            onFloor = None
            for r in rows:
                g = next((x for x in r['gs'] if x['id'] == gid), None)
                if not g:
                    continue
                flying.add(gid)
                if onFloor is None:
                    if g['y'] <= r['floorTop'] + 24:
                        onFloor = r['t']
                    continue
                # 바닥에 내려앉은 뒤에 손패 줄까지 되돌아가면 카드가 한 장 더 오가는 것처럼 보인다
                if g['y'] >= r['handTop'] - 12:
                    handBack.append((r['t'], gid, g['y'], r['handTop']))
                # 손패 줄보다 아래로는 가지 않는다(점수판은 손패 줄 위쪽에 있다)
                if g['y'] > r['handTop'] - 12:
                    handBack.append((r['t'], gid, g['y'], r['handTop']))
        print('flying cards', sorted(flying), 'handBack', handBack[:6], 'frames', len(rows))
        assert flying <= set(['m07-01', 'm07-03']), flying                 # 가져온 2장만 난다(뒤집을 패는 따로)
        assert 'm06-03' not in flying, flying                              # 바닥에 남는 패는 날지 않는다
        assert not handBack, handBack[:6]                                  # 손 쪽으로 되돌아가는 비행이 없다
        assert d1['cards'] == 50, d1
        if SHOTS: pg.screenshot(path=f'{SHOTS}/D-capture.png')

        print('== E) 낼 수 없는 수가 들어와도 판이 멈추지 않는다 ==')
        fresh()
        pg.evaluate("() => __craftBombPick()")
        pg.wait_for_timeout(300)
        # 게임 루프를 실제 루프로 돌려, 거절된 수 뒤에 다시 물어보는지 본다
        pg.evaluate("() => { gameLoop(); }")
        pg.wait_for_timeout(600)
        e0 = pg.evaluate("() => __state()")
        assert e0['awaiting'] and not e0['over'], e0
        steps0 = e0['steps']
        pg.evaluate("() => submitMove({ kind: 'card', id: 'mXX-nope' })")   # 이미 없는 패
        pg.wait_for_timeout(700)
        e1 = pg.evaluate("() => __state()")
        print('after bogus move', json.dumps(e1, ensure_ascii=False))
        assert e1['steps'] == steps0 + 1, (e1['steps'], steps0)   # 거절 1스텝만 남고
        assert e1['awaiting'] and not e1['over'], e1              # 다시 내 차례를 물어본다
        assert e1['hand'] == e0['hand'] and e1['floor'] == e0['floor'], e1
        # 이어서 정상 수를 내면 그대로 진행된다
        pg.click('#myHand .hcard[data-id="m11-04"]')
        pg.wait_for_selector('#goPop:not(.hidden) .gp-card', timeout=5000)
        pg.click('#goPop .gp-card[data-id="m11-01"]')
        pg.wait_for_timeout(1600)
        e2 = pg.evaluate("() => __state()")
        print('after real move', json.dumps(e2, ensure_ascii=False))
        assert 'm11-01' in e2['capMe'] and 'm11-04' in e2['capMe'], e2
        assert e2['cards'] == 50, e2

        print('errors', errs)
        print('==== BUGFIX TEST', 'PASS' if not errs else 'FAIL')
        b.close()
        sys.exit(0 if not errs else 1)


main()
