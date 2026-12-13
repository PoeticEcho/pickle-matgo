#!/usr/bin/env python3
"""피클 맞고 — '전설의 타짜 형님' 정복 W 배지 회귀 검증(Playwright)

   사용: python3 tests/ui_tazza_win_test.py [--shot 파일경로]
        (준비: pip install playwright && playwright install chromium)

 성보 님 요청: "타짜형님을 이기게 된다면 그것을 기념하기 위해서 타짜형님 목록에서
                해당 대전에서 이겼다는 표시로 W윈표시를 달아줄 수 있겠니?"

 확인 항목
   A) 처음에는 W 배지가 없다 — localStorage 기록 없음 · 모달 어느 탭에도 .s-w 없음
   B) 5광 미끼(bait-gobak-5gwang-trap)를 실제 화면으로 끝까지 둬 스톱 승리하면
      그 행에 금빛 'W' 배지가 붙고 localStorage(pickle_matgo_tazza_wins_v1)에 1승·최고점이 남는다
      · 상단에 '정복 1/43' 요약 칩
   C) '타짜 선공' 탭의 프리셋(ai-01-5gwang-blitz)을 이기면 그 탭 목록의 해당 행에도 W 배지
      (실제 플레이로는 이길 수 없는 세트라, 기존 ui_go_stamp_test의 __craft 관례대로
       먹은 패를 채운 뒤 앱의 정산 함수 finishRound('me','stop')로 승리를 만든다 — 배지 기록 경로는 실제 승리와 같다)
   D) 새로고침(F5) 후에도 기록이 남아 배지·요약 칩이 그대로다
   E) 390x844 · 723x800 · 1440x900 모두 가로 스크롤 0 · 배지가 잘리거나 '도전'과 겹치지 않음 · 콘솔 에러 0
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8941'))
SHOT = sys.argv[sys.argv.index('--shot') + 1] if '--shot' in sys.argv else ''
LS_KEY = 'pickle_matgo_tazza_wins_v1'
BAIT = 'bait-gobak-5gwang-trap'
AI_01 = 'ai-01-5gwang-blitz'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

# ---- 모달 읽기: 행마다 W 배지 유무·자리·잘림, 요약 칩, 스크롤 ----
SHEET = r"""() => {
  const sh = document.querySelector('#sheet');
  const box = e => { const r = e.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const rows = [...document.querySelectorAll('#sheet .stage-row')].map(r => {
    const w = r.querySelector('.s-w'), go = r.querySelector('.s-go'), b = r.querySelector('.s-txt b'), sm = r.querySelector('.s-txt small');
    return {
      id: r.dataset.preset, won: r.classList.contains('won'), w: !!w,
      wText: w ? w.textContent : '', wTip: w ? (w.getAttribute('title') || '') : '',
      wBox: w ? box(w) : null, goBox: go ? box(go) : null, rowBox: box(r),
      rowOver: r.scrollWidth - r.clientWidth,
      titleW: b ? b.clientWidth : 0, tierW: sm ? sm.clientWidth : 0
    };
  });
  const conq = sh.querySelector('.tz-conq');
  const h3 = sh.querySelector('h3');
  const s = sh.getBoundingClientRect();
  return {
    tabs: [...sh.querySelectorAll('.tz-t')].map(t => ({ label: t.textContent.trim(), on: t.classList.contains('on') })),
    h3: h3 ? h3.textContent.trim() : '', conq: conq ? conq.textContent.trim() : '', conqBox: conq ? box(conq) : null,
    rows: rows,
    sheet: box(sh), h3Over: h3 ? (h3.scrollWidth - h3.clientWidth) : 0,
    sheetScroll: [sh.scrollWidth, sh.clientWidth],
    scroll: [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight, innerHeight],
    ls: localStorage.getItem('""" + LS_KEY + r"""')
  };
}"""

OPEN = "() => { closeSheet(); unlockTajja(); }"

# ---- 실제 대국: 유저 수는 봇이 고르고, 고/스톱은 화면 버튼을 누른다 ----
PLAY_SETUP = r"""async (pid) => {
  window.waitForMove = () => new Promise(r => setTimeout(() => r(MATGO.aiAction(S, 'me', 'hard', true)), 4));
  window.pickFloorPanel = (cards) => Promise.resolve(cards[0]);
  window.gukjinPanel = () => Promise.resolve('yeol');
  window.chongtongPanel = () => Promise.resolve('take');
  closeSheet();
  await startGame({ preset: TAZZA.every().find(p => p.id === pid) });
  return { preset: S.presetId, first: S.first, turn: S.turn };
}"""

POLL = r"""() => {
  const pop = document.querySelector('#goPop');
  return {
    pop: !!(pop && !pop.classList.contains('hidden')),
    canGo: !!document.querySelector('#goPop .gp-b.go[data-v="go"]'),
    canStop: !!document.querySelector('#goPop .gp-b.stop[data-v="stop"]'),
    me: MATGO.scoreDetail(S.captured.me).total,
    over: !!S.result, result: S.result ? { winner: S.result.winner, reason: S.result.reason, pts: S.result.pts } : null,
    preset: S.presetId
  };
}"""

RESULT_MODAL = r"""() => {
  const sh = document.querySelector('#sheet');
  return { open: !!sh && !!sh.innerHTML.trim(), text: sh ? sh.innerText.replace(/\s+/g, ' ').slice(0, 160) : '' };
}"""

# ---- ai 선공 프리셋 승리: 먹은 패를 채운 뒤 앱의 정산 함수로 끝낸다 ----
CRAFT_WIN = r"""() => {
  const pull = (id) => {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
    return null;
  };
  [S.captured.me, S.captured.ai].forEach(z => z.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); }));
  /* 5광(15) + 홍단(3) = 18점 */
  ['m01-01', 'm03-01', 'm08-01', 'm11-01', 'm12-01', 'm01-03', 'm02-03', 'm03-03'].forEach(id => { const c = pull(id); if (c) S.captured.me.push(c); });
  S.go = { me: 0, ai: 0 };
  S.turn = 'me'; S.pending = null; S.over = false; S.result = null; S.picking = false; S.awaiting = false;
  render();
  const before = { me: scoreDetail(S.captured.me).total, ai: scoreDetail(S.captured.ai).total };
  finishRound('me', 'stop');
  return { preset: S.presetId, before: before, result: S.result ? { winner: S.result.winner, pts: S.result.pts, playerWon: S.result.playerWon } : null };
}"""


def open_tazza(pg, first):
    pg.evaluate("(f) => { closeSheet(); unlockTajja(); openTajjaStages(f); }", first)
    pg.wait_for_selector('#sheet .stage-row', timeout=5000)
    pg.wait_for_timeout(120)


def w_ids(state):
    return sorted(r['id'] for r in state['rows'] if r['w'])


def layout_ok(state, tag):
    bad = []
    for r in state['rows']:
        if r['rowOver'] > 0:
            bad.append(('row-over', r['id'], r['rowOver']))
        if r['won'] != r['w']:
            bad.append(('won-class', r['id'], r['won'], r['w']))
        if r['w']:
            wb, gb, rb = r['wBox'], r['goBox'], r['rowBox']
            if not (rb[0] <= wb[0] < wb[2] <= rb[2]):
                bad.append(('w-outside-row', r['id'], wb, rb))
            if not (rb[0] <= gb[0] < gb[2] <= rb[2]):
                bad.append(('go-outside-row', r['id'], gb, rb))
            if wb[2] > gb[0]:
                bad.append(('w-go-overlap', r['id'], wb, gb))
            if wb[3] <= wb[1] or wb[2] - wb[0] < 14 or wb[3] - wb[1] < 14:
                bad.append(('w-size', r['id'], wb))
        if not r['w'] and r['goBox'] and r['goBox'][2] > r['rowBox'][2]:
            bad.append(('go-overflow', r['id']))
    if state['scroll'][0] != state['scroll'][1]:
        bad.append(('page-hscroll', state['scroll']))
    if state['sheetScroll'][0] > state['sheetScroll'][1] + 1:
        bad.append(('sheet-hscroll', state['sheetScroll']))
    if state['h3Over'] > 0:
        bad.append(('h3-clip', state['h3Over']))
    if state['conqBox'] and not (state['sheet'][0] <= state['conqBox'][0] and state['conqBox'][2] <= state['sheet'][2]):
        bad.append(('conq-outside', state['conqBox'], state['sheet']))
    print(f'  layout[{tag}]', 'ok' if not bad else bad)
    assert not bad, (tag, bad)


def main():
    errs = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)

        print('== A) 처음 — W 배지가 없다 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(300)
        open_tazza(pg, 'player')
        a1 = pg.evaluate(SHEET)
        print('  rows', len(a1['rows']), 'tabs', a1['tabs'], 'conq', repr(a1['conq']), 'ls', a1['ls'])
        assert len(a1['rows']) == 27, len(a1['rows'])            # 10단계 + 극한 보스 + 미끼 + 20탄 15(유저 선공)
        assert a1['ls'] is None and a1['conq'] == '', a1
        assert w_ids(a1) == [], w_ids(a1)
        assert not any(r['won'] for r in a1['rows']), 'no won rows yet'
        layout_ok(a1, 'init')
        open_tazza(pg, 'ai')
        a2 = pg.evaluate(SHEET)
        assert w_ids(a2) == [] and a2['ls'] is None, a2

        print('== B) 5광 미끼 — 스톱 승리 → 그 행에 W ==')
        print('  start', pg.evaluate(PLAY_SETUP, BAIT))
        t0 = pg.evaluate('() => Date.now()')
        clicked = 0
        over = None
        while True:
            st = pg.evaluate(POLL)
            if st['pop']:
                pg.click('#goPop .gp-b.stop[data-v="stop"]')     # 첫 고/스톱 창에서 바로 스톱 = 7점 승리
                clicked += 1
                pg.wait_for_timeout(80)
                continue
            if st['over']:
                over = st
                break
            pg.wait_for_timeout(80)
            if pg.evaluate('() => Date.now()') - t0 > 60000:
                break
        print('  over', json.dumps(over, ensure_ascii=False), 'stops', clicked)
        assert over and over['result'], over
        assert over['result']['winner'] == 'me' and over['result']['reason'] == 'stop', over
        assert over['preset'] == BAIT, over
        pg.wait_for_timeout(700)
        print('  result modal', pg.evaluate(RESULT_MODAL)['text'][:90])
        pg.click('#sheet .btns .btn2.ghost')                     # 결과창 → 로비로
        pg.wait_for_timeout(400)

        open_tazza(pg, 'player')
        b1 = pg.evaluate(SHEET)
        bait = [r for r in b1['rows'] if r['id'] == BAIT][0]
        print('  bait row', json.dumps(bait, ensure_ascii=False))
        print('  conq', repr(b1['conq']), 'ls', b1['ls'])
        assert bait['w'] and bait['won'], bait
        assert bait['wText'] == 'W', bait                         # 금빛 W — 그 판에 이겼다는 표시
        assert '1승' in bait['wTip'] and '최고' in bait['wTip'], bait
        assert w_ids(b1) == [BAIT], w_ids(b1)
        assert b1['conq'].endswith('정복 1/43'), b1['conq']
        assert json.loads(b1['ls'])[BAIT]['wins'] == 1, b1['ls']
        layout_ok(b1, 'player-after-bait')

        print('== C) 타짜 선공 탭 — ai-01 승리 → 그 탭 목록에 W ==')
        open_tazza(pg, 'ai')
        c0 = pg.evaluate(SHEET)
        assert w_ids(c0) == [BAIT], w_ids(c0)                    # 아직 ai-01 은 이긴 적 없다
        pg.evaluate("() => closeSheet()")
        print('  craft', pg.evaluate(PLAY_SETUP, AI_01))
        cw = pg.evaluate(CRAFT_WIN)
        print('  settle', json.dumps(cw, ensure_ascii=False))
        assert cw['preset'] == AI_01 and cw['result']['winner'] == 'me' and cw['result']['playerWon'], cw
        assert cw['result']['pts'] > 0, cw
        pg.wait_for_timeout(700)
        pg.click('#sheet .btns .btn2.ghost')
        pg.wait_for_timeout(400)

        open_tazza(pg, 'ai')
        c1 = pg.evaluate(SHEET)
        ai1 = [r for r in c1['rows'] if r['id'] == AI_01][0]
        print('  ai-01 row', json.dumps(ai1, ensure_ascii=False))
        print('  conq', repr(c1['conq']), 'ls', c1['ls'])
        assert ai1['w'] and ai1['wText'] == 'W', ai1
        assert ai1['wTip'] == '이 타짜를 이겼습니다 · 1승 · 최고 ' + str(cw['result']['pts']) + '점', ai1['wTip']
        assert w_ids(c1) == sorted([BAIT, AI_01]), w_ids(c1)
        assert c1['conq'].endswith('정복 2/43'), c1['conq']
        layout_ok(c1, 'ai-after-win')
        if SHOT:
            pg.wait_for_timeout(150)
            pg.screenshot(path=SHOT)                             # W 배지 두 개(ai-01 · 미끼)가 보이는 모달
            print('  shot', SHOT)
        # 유저 선공 탭에도 미끼 배지는 그대로
        open_tazza(pg, 'player')
        c2 = pg.evaluate(SHEET)
        assert w_ids(c2) == [BAIT], w_ids(c2)
        assert c2['conq'].endswith('정복 2/43'), c2['conq']
        layout_ok(c2, 'player-after-aiwin')

        print('== D) F5 새로고침 후에도 남는다 ==')
        pg.reload(wait_until='load')
        pg.wait_for_timeout(320)
        open_tazza(pg, 'ai')
        d1 = pg.evaluate(SHEET)
        print('  after F5 conq', repr(d1['conq']), 'w', w_ids(d1), 'ls', d1['ls'])
        assert w_ids(d1) == sorted([BAIT, AI_01]), w_ids(d1)
        assert d1['conq'].endswith('정복 2/43'), d1['conq']
        assert json.loads(d1['ls'])[AI_01]['wins'] == 1, d1['ls']
        layout_ok(d1, 'reload-ai')

        print('== E) 좁은 모달(723x800) · 데스크톱(1440x900) ==')
        for w, h in ((723, 800), (1440, 900)):
            c = b.new_context(viewport={'width': w, 'height': h})
            p2 = c.new_page()
            p2.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
            p2.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
            p2.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
            p2.wait_for_timeout(300)
            p2.evaluate("(v) => localStorage.setItem('" + LS_KEY + "', v)",
                        json.dumps({BAIT: {'wins': 1, 'best': 14, 'at': 1}, AI_01: {'wins': 3, 'best': 26, 'at': 1}}))
            p2.reload(wait_until='load')
            p2.wait_for_timeout(300)
            open_tazza(p2, 'ai')
            e1 = p2.evaluate(SHEET)
            print(f'  {w}x{h} conq', repr(e1['conq']), 'w', w_ids(e1), 'scroll', e1['scroll'])
            assert w_ids(e1) == sorted([BAIT, AI_01]), (w, w_ids(e1))
            assert e1['conq'].endswith('정복 2/43'), e1['conq']
            assert all(r['wText'] == 'W' for r in e1['rows'] if r['w']), e1['rows']
            layout_ok(e1, f'{w}x{h}')
            c.close()

        print('errors', errs)
        print('==== TAZZA WIN BADGE TEST', 'PASS' if not errs else 'FAIL')
        b.close()
        sys.exit(0 if not errs else 1)


main()
