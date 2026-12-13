#!/usr/bin/env python3
"""피클 맞고 — 캐릭터 '고 도장' 회귀 검증(Playwright)

   사용: python3 tests/ui_go_stamp_test.py [--shots 폴더]
        (준비: pip install playwright && playwright install chromium)

 성보 님 요청: "고 할때마다 캐릭터 위에 몇 고인지 보여주면 좋을 것 같아. 도장이 쾅 찍히듯 고를 추가하는거지"
 확인 항목
   A) 0고 — 도장이 아예 없다(display:none). 판 시작 직후 · 새 판 시작에서도 남지 않는다
   B) 1고 — 캐릭터(아바타) 위에 '1고' 도장이 붉은 인주로 찍히고, 쾅 애니메이션이 처음부터 끝까지 돈다
   C) 2고 — 1고 → 2고 로 오를 때 텍스트가 바뀌고 애니메이션이 다시 찍힌다(1회 → 2회)
   D) AI 쪽도 1고 도장이 찍힌다
   E) 도장은 이름줄·점수칩·족보·점수판·손패를 가리지 않고, 화면 밖으로 나가지 않는다
   F) 모바일(390x844)·데스크톱(1440x900) 모두 가로/세로 스크롤 0 · 콘솔 에러 0
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8939'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else ''


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

HELPERS = r"""() => {
  /* 카드를 구역 사이에서 꺼내 온다 */
  window.__pull = (id) => {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones) {
      const i = z.findIndex(c => c.id === id);
      if (i >= 0) return z.splice(i, 1)[0];
    }
    return null;
  };
  /* 고를 부를 수 있는 판을 만든다 — 고른 패만 먹은 패로 두고, 점수·고 횟수는 넘겨받은 값으로 */
  window.__craft = (p, ids, opt) => {
    opt = opt || {};
    [S.captured.me, S.captured.ai].forEach(z => z.splice(0).forEach(c => {
      if (c.kind !== 'bomb') S.deck.push(c);
    }));
    ids.forEach(id => { const c = __pull(id); if (c) S.captured[p].push(c); });
    S.go = { me: opt.goMe || 0, ai: opt.goAi || 0 };
    S.scoreAtGo = { me: opt.scoreAtGoMe || 0, ai: opt.scoreAtGoAi || 0 };
    S.turn = p; S.pending = null; S.over = false; S.result = null; S.picking = false; S.awaiting = false;
    render();
    return { me: scoreDetail(S.captured.me).total, ai: scoreDetail(S.captured.ai).total,
             hand: S.hands.me.length, cards: MATGO.totalCards(S) };
  };
  window.__watchStamp = () => {
    window.__anim = [];
    ['#goTag', '#aiGoTag'].forEach(sel => {
      const el = document.querySelector(sel);
      if (!el) return;
      ['animationstart', 'animationend'].forEach(ev => el.addEventListener(ev, e => {
        if (e.animationName === 'goStampSlam') __anim.push([sel, ev, Math.round(e.elapsedTime * 1000)]);
      }));
    });
    return true;
  };
  window.__stamp = () => {
    const box = sel => { const e = document.querySelector(sel); if (!e) return null;
      const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
      return { x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom),
               w: Math.round(r.width), h: Math.round(r.height),
               text: e.textContent, hidden: e.classList.contains('hidden'), slam: e.classList.contains('slam'),
               display: cs.display, opacity: cs.opacity, transform: cs.transform, z: cs.zIndex }; };
    return { me: box('#goTag'), ai: box('#aiGoTag'), go: { me: S.go.me, ai: S.go.ai },
             anim: (window.__anim || []).slice(-8),
             flash: (() => { const f = document.querySelector('#flash'); const r = f.getBoundingClientRect();
               return { text: f.textContent, on: f.classList.contains('on'),
                        x: Math.round(r.left), y: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom) }; })(),
             scroll: [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight] };
  };
  window.__clearFlash = () => { const f = document.querySelector('#flash'); f.classList.remove('on'); f.textContent = ''; };
  return true;
}"""

GEO = r"""() => {
  const R = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const hit = (a, b) => !!a && !!b && !(a[2] <= b[0] || a[0] >= b[2] || a[3] <= b[1] || a[1] >= b[3]);
  const me = R('#goTag'), ai = R('#aiGoTag');
  const others = { myName: R('#myNameG'), myScore: R('#myScore'), myShake: R('#shakeTag'), aiName: R('#aiName'),
                   aiScore: R('#aiScore'), jokbo: R('#btnJokbo'), myCap: R('#myCap'), aiCap: R('#aiCap'),
                   back: R('#btnQuit'), title: R('#gTitle'), myHand: R('#myHand'), aiHand: R('#aiHand'),
                   logbar: R('.log-bar'), myBar: R('.my-bar') };
  const bad = Object.keys(others).filter(k => hit(me, others[k]) || hit(ai, others[k]));
  const off = [['me', me], ['ai', ai]].filter(([k, r]) => r && (r[0] < 0 || r[1] < 0 || r[2] > innerWidth || r[3] > innerHeight))
    .map(x => x[0]);
  return { me, ai, bad, off, avatarMe: R('#myAvatarG'), avatarAi: R('#aiAvatar'),
           myCap: R('#myCap'), aiCap: R('#aiCap'),
           headMe: R('.my-head'), headAi: R('.opp-head'),
           scroll: [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight] };
}"""

ME_CARDS_9 = ['m02-01', 'm04-01', 'm08-02', 'm05-01', 'm06-01', 'm01-01', 'm03-01', 'm11-01']
ME_CARDS_15 = ['m02-01', 'm04-01', 'm08-02', 'm05-01', 'm06-01', 'm01-01', 'm03-01', 'm11-01', 'm08-01', 'm12-01']
AI_CARDS_9 = ['m01-02', 'm02-02', 'm03-02', 'm06-02', 'm09-02', 'm10-02', 'm04-02', 'm05-02', 'm07-02']


def overlap(a, b):
    return not (a[2] <= b[0] or a[0] >= b[2] or a[3] <= b[1] or a[1] >= b[3])


def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)

        def fresh():
            pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
            pg.wait_for_timeout(320)
            pg.evaluate(HELPERS)
            pg.evaluate("() => { window.__ow = waitForMove; waitForMove = () => new Promise(() => {}); document.querySelector('#startBtn').click(); }")
            pg.wait_for_timeout(650)
            pg.evaluate("() => __watchStamp()")

        def go_me():
            """내 차례에 실제로 고/스톱 창을 띄우고 '고'를 누른다"""
            pg.evaluate("() => { goStopCheck('me'); }")
            pg.wait_for_selector('#goPop:not(.hidden) .gp-b.go', timeout=5000)
            pg.wait_for_timeout(120)
            pg.click('#goPop .gp-b.go')

        fresh()

        print('== A) 0고 — 도장이 없다 ==')
        a0 = pg.evaluate("() => __stamp()")
        print('init', json.dumps(a0, ensure_ascii=False)[:600])
        assert a0['me']['display'] == 'none' and a0['ai']['display'] == 'none', a0
        assert a0['me']['text'] == '' and a0['ai']['text'] == '', a0
        assert a0['scroll'][0] == a0['scroll'][1] and a0['scroll'][2] == a0['scroll'][3], a0['scroll']

        print('== B) 1고 — 캐릭터 위에 쾅 ==')
        print('craft', pg.evaluate(f"() => __craft('me', {json.dumps(ME_CARDS_9)})"))
        pg.wait_for_timeout(120)
        pg.evaluate("() => { window.__anim = []; __clearFlash(); }")
        go_me()
        pg.wait_for_timeout(260)
        mid = pg.evaluate("() => __stamp()")
        print('mid', json.dumps(mid, ensure_ascii=False)[:700])
        assert mid['me']['display'] == 'flex' and not mid['me']['hidden'], mid
        assert mid['me']['text'] == '1고', mid
        assert mid['me']['slam'], mid
        assert mid['go']['me'] == 1, mid['go']
        if SHOTS: pg.screenshot(path=f'{SHOTS}/B-1go-mid.png')
        pg.wait_for_timeout(900)
        b1 = pg.evaluate("() => __stamp()")
        print('after 1고', json.dumps(b1, ensure_ascii=False)[:700])
        starts = [x for x in b1['anim'] if x[0] == '#goTag' and x[1] == 'animationstart']
        ends = [x for x in b1['anim'] if x[0] == '#goTag' and x[1] == 'animationend']
        assert len(starts) == 1 and len(ends) == 1, b1['anim']          # 쾅 애니메이션이 한 번 끝까지 돌았다
        assert b1['me']['opacity'] == '1', b1
        assert b1['me']['transform'].startswith('matrix('), b1          # 회전한 도장 그대로 멈춰 있다
        assert b1['me']['text'] == '1고', b1
        # 고! 플래시와 자리가 겹치지 않는다
        if b1['flash']['text']:
            assert not overlap([b1['me']['x'], b1['me']['y'], b1['me']['r'], b1['me']['b']],
                               [b1['flash']['x'], b1['flash']['y'], b1['flash']['r'], b1['flash']['b']]), b1['flash']
        geo1 = pg.evaluate(GEO)
        print('geo 1고', json.dumps(geo1, ensure_ascii=False))
        assert not geo1['bad'] and not geo1['off'], geo1
        assert overlap(geo1['me'], geo1['avatarMe']), geo1              # 도장은 캐릭터 위에 얹혀 있다
        assert geo1['me'][1] >= geo1['headMe'][1] - 4, geo1             # 이름줄 위로 넘치지 않는다
        if SHOTS: pg.screenshot(path=f'{SHOTS}/B-1go.png')

        print('== C) 2고 — 다시 쾅, 텍스트 갱신 ==')
        print('craft', pg.evaluate(f"() => __craft('me', {json.dumps(ME_CARDS_15)}, {{goMe: 1, scoreAtGoMe: 9}})"))
        pg.wait_for_timeout(120)
        assert pg.evaluate("() => __stamp()['me']['text']") == '1고'
        pg.evaluate("() => { window.__anim = []; __clearFlash(); }")
        go_me()
        pg.wait_for_timeout(300)
        c_mid = pg.evaluate("() => __stamp()")
        assert c_mid['me']['text'] == '2고' and c_mid['me']['slam'], c_mid
        pg.wait_for_timeout(900)
        c1 = pg.evaluate("() => __stamp()")
        print('after 2고', json.dumps(c1, ensure_ascii=False)[:700])
        starts = [x for x in c1['anim'] if x[0] == '#goTag' and x[1] == 'animationstart']
        ends = [x for x in c1['anim'] if x[0] == '#goTag' and x[1] == 'animationend']
        assert len(starts) == 1 and len(ends) == 1, c1['anim']          # 2고에서도 새로 찍힌다
        assert c1['me']['text'] == '2고' and c1['go']['me'] == 2, c1
        geo2 = pg.evaluate(GEO)
        assert not geo2['bad'] and not geo2['off'], geo2
        if SHOTS: pg.screenshot(path=f'{SHOTS}/C-2go.png')

        print('== D) AI 1고 — 상대 캐릭터 위에도 찍힌다 ==')
        print('craft', pg.evaluate(f"() => {{ MATGO.aiGoStop = () => 'go'; return __craft('ai', {json.dumps(AI_CARDS_9)}); }}"))
        pg.wait_for_timeout(120)
        pg.evaluate("() => { window.__anim = []; __clearFlash(); goStopCheck('ai'); }")
        pg.wait_for_selector('#aiGoTag:not(.hidden)', timeout=5000)
        pg.wait_for_timeout(1000)
        d1 = pg.evaluate("() => __stamp()")
        print('ai 1고', json.dumps(d1, ensure_ascii=False)[:700])
        assert d1['ai']['text'] == '1고' and d1['ai']['display'] == 'flex', d1
        assert d1['go']['ai'] == 1, d1
        starts = [x for x in d1['anim'] if x[0] == '#aiGoTag' and x[1] == 'animationstart']
        ends = [x for x in d1['anim'] if x[0] == '#aiGoTag' and x[1] == 'animationend']
        assert len(starts) == 1 and len(ends) == 1, d1['anim']
        geod = pg.evaluate(GEO)
        print('geo ai', json.dumps(geod, ensure_ascii=False))
        assert not geod['bad'] and not geod['off'], geod
        assert overlap(geod['ai'], geod['avatarAi']), geod
        if SHOTS: pg.screenshot(path=f'{SHOTS}/D-ai-1go.png')

        print('== E) 새 판 — 도장이 깨끗이 사라진다 ==')
        pg.evaluate("() => { startGame(); }")
        pg.wait_for_timeout(900)
        e1 = pg.evaluate("() => __stamp()")
        print('new game', json.dumps(e1, ensure_ascii=False)[:600])
        assert e1['go'] == {'me': 0, 'ai': 0}, e1['go']
        assert e1['me']['display'] == 'none' and e1['ai']['display'] == 'none', e1
        assert e1['me']['text'] == '' and e1['ai']['text'] == '', e1
        assert e1['scroll'][0] == e1['scroll'][1] and e1['scroll'][2] == e1['scroll'][3], e1['scroll']

        print('== F) 데스크톱(1440x900) ==')
        ctx2 = b.new_context(viewport={'width': 1440, 'height': 900})
        pg2 = ctx2.new_page()
        pg2.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg2.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
        pg2.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='load')
        pg2.wait_for_timeout(320)
        pg2.evaluate(HELPERS)
        pg2.evaluate("() => { waitForMove = () => new Promise(() => {}); document.querySelector('#startBtn').click(); }")
        pg2.wait_for_timeout(650)
        pg2.evaluate(f"() => {{ __craft('me', {json.dumps(ME_CARDS_15)}, {{goMe: 2, scoreAtGoMe: 9}}); }}")
        pg2.wait_for_timeout(100)
        pg2.evaluate("() => { S.go.ai = 1; render(); }")
        pg2.wait_for_timeout(900)
        f1 = pg2.evaluate(GEO)
        print('desktop geo', json.dumps(f1, ensure_ascii=False))
        assert f1['bad'] == [] and f1['off'] == [], f1
        assert f1['me'] and f1['ai'], f1
        assert f1['scroll'][0] == f1['scroll'][1] and f1['scroll'][2] == f1['scroll'][3], f1['scroll']
        assert not overlap(f1['me'], f1['myCap']) and not overlap(f1['ai'], f1['aiCap']), f1
        st = pg2.evaluate("() => __stamp()")
        assert st['me']['text'] == '2고' and st['ai']['text'] == '1고', st
        if SHOTS: pg2.screenshot(path=f'{SHOTS}/F-desktop.png')
        ctx2.close()

        print('errors', errs)
        print('==== GO STAMP TEST', 'PASS' if not errs else 'FAIL')
        b.close()
        sys.exit(0 if not errs else 1)


main()
