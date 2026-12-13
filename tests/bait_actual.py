#!/usr/bin/env python3
"""피클 맞고 — 5광 미끼 프리셋(bait-gobak-5gwang-trap) 화면 기준 실측(Playwright)

   사용: python3 tests/bait_actual.py [--out downloads] [--mode=stop,go1,gogo]
        (준비: pip install playwright && playwright install chromium)

   실제 화면(app.js applyTurn · 연출 · 정산 · 결과창)으로 5광 미끼 프리셋을 끝까지 둔다.
     · 유저 수는 테스트 봇(waitForMove = MATGO.aiAction hard)이 대신 고른다
     · 고/스톱은 화면의 진짜 버튼(#goPop .gp-b)을 누른다 — 미끼 국면(유저 7점)에서
         stop : 스톱을 누른다 → 유저 스톱 승리 정산
         go1  : 1고를 누르고, 이후 다시 물으면 스톱
         gogo : 물을 때마다 계속 고
     · 미끼 국면(첫 7점 프롬프트)의 상태(턴·점수·피·손패·더미)와 최종 정산(점수·고·배수·금액)을 기록하고
       결과창 스크린샷을 저장한다.
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8938'))
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else '/workspace/downloads'
MODES = (sys.argv[sys.argv.index('--mode') + 1] if '--mode' in sys.argv else 'stop,go1').split(',')
os.makedirs(OUT, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


START = r"""async () => {
  window.__rec = { userTurns: [], prompts: [] };
  window.waitForMove = () => new Promise(r => setTimeout(() => {
    const mv = MATGO.aiAction(S, 'me', 'hard', true);
    __rec.userTurns.push({
      turnNo: S.turnNo, me: MATGO.scoreDetail(S.captured.me).total, ai: MATGO.scoreDetail(S.captured.ai).total,
      hand: MATGO.realCount(S, 'me'), deck: S.deck.length, act: mv.type, id: mv.id || '', month: mv.month == null ? '' : mv.month
    });
    r(mv);
  }, 4));
  window.pickFloorPanel = (cards) => Promise.resolve(cards[0]);
  window.gukjinPanel = () => Promise.resolve('yeol');
  window.chongtongPanel = () => Promise.resolve('take');
  closeSheet();
  await startGame({ preset: TAZZA.every().find(p => p.id === 'bait-gobak-5gwang-trap') });
  return {
    preset: S.presetId, title: S.presetTitle, first: S.first, turn: S.turn,
    deck: S.deck.length, floor: S.floor.length, meHand: S.hands.me.length, aiHand: S.hands.ai.length,
    peoks: S.peoks.length,
    total: S.deck.length + S.floor.length + S.hands.me.length + S.hands.ai.length + S.captured.me.length + S.captured.ai.length
  };
}"""

POLL = r"""() => {
  const pop = document.querySelector('#goPop');
  const popOn = !!(pop && !pop.classList.contains('hidden'));
  const goBtn = document.querySelector('#goPop .gp-b.go[data-v="go"]');
  const stopBtn = document.querySelector('#goPop .gp-b.stop[data-v="stop"]');
  const d = (l) => MATGO.scoreDetail(l);
  const mePi = MATGO.piCount(S.captured.me), aiPi = MATGO.piCount(S.captured.ai);
  let total = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
    S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
  S.peoks.forEach(p => { total += p.cards.length; });
  if (S.pending && S.pending.flipCard) total += 1;
  const md = d(S.captured.me), ad = d(S.captured.ai);
  return {
    pop: popOn, canGo: !!goBtn, canStop: !!stopBtn,
    turnNo: S.turnNo, me: md.total, ai: ad.total, meHand: MATGO.realCount(S, 'me'), aiHand: MATGO.realCount(S, 'ai'),
    mePi: mePi, aiPi: aiPi, deck: S.deck.length, goMe: S.go.me, goAi: S.go.ai,
    over: !!S.result, total: total,
    popTxt: popOn ? (document.querySelector('#goPopInner') || {}).textContent : ''
  };
}"""

DUMP_STATE = r"""() => {
  const c = JSON.parse(JSON.stringify(S));
  delete c.preset;
  return c;
}"""

RECORD_PROMPT = r"""() => {
  const d = (l) => MATGO.scoreDetail(l);
  const md = d(S.captured.me), ad = d(S.captured.ai);
  const rec = {
    turnNo: S.turnNo, me: md.total, ai: ad.total, meGwang: md.gwang.length, meYeol: md.yeol.length,
    meTti: md.tti.length, mePi: MATGO.piCount(S.captured.me), aiPi: MATGO.piCount(S.captured.ai),
    meHand: MATGO.realCount(S, 'me'), aiHand: MATGO.realCount(S, 'ai'), deck: S.deck.length,
    goMe: S.go.me, goAi: S.go.ai,
    meHandCards: S.hands.me.map(c => c.id), aiHandCards: S.hands.ai.map(c => c.id),
    floorCards: S.floor.map(c => c.id), mults: MATGO.multListOf(S, 'me').map(m => m[0] + '×' + m[1]),
    popTxt: (document.querySelector('#goPopInner') || {}).textContent
  };
  __rec.prompts.push(rec);
  return rec;
}"""

RESULT = r"""() => {
  const r = S.result || {};
  const meD = MATGO.scoreDetail(S.captured.me), aiD = MATGO.scoreDetail(S.captured.ai);
  let total = S.deck.length + S.floor.length + S.captured.me.length + S.captured.ai.length +
    S.hands.me.filter(c => c.kind !== 'bomb').length + S.hands.ai.filter(c => c.kind !== 'bomb').length;
  S.peoks.forEach(p => { total += p.cards.length; });
  if (S.pending && S.pending.flipCard) total += 1;
  return {
    winner: r.winner, reason: r.reason, base: r.base, goN: r.goN, goLabel: r.goLabel, goAdd: r.goAdd,
    goMult: r.goMult, afterGo: r.afterGo, mult: r.mult, mults: (r.mults || []).map(m => m[0] + '×' + m[1]),
    pts: r.pts, amount: r.amount, bonusNet: r.bonusNet, playerWon: r.playerWon,
    meTotal: meD.total, aiTotal: aiD.total, mePi: meD.pi, aiPi: aiD.pi,
    meGwang: meD.gwang.length, meYeol: meD.yeol.length, meTti: meD.tti.length,
    goMe: S.go.me, goAi: S.go.ai, deckLeft: S.deck.length, total,
    meCaptured: S.captured.me.map(c => c.id), aiCaptured: S.captured.ai.map(c => c.id),
    modalTitle: (document.querySelector('#overlay .m-title, #overlay h2, #overlay .title') || {}).textContent || '',
    body: (document.querySelector('#overlay') || {}).innerText || '',
    rec: __rec
  };
}"""


def run_mode(b, mode):
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    pg = ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
    pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
    pg.wait_for_timeout(250)
    start = pg.evaluate(START)
    moment = None
    shot_moment = os.path.join(OUT, f'bait-{mode}-moment.png')
    shot_result = os.path.join(OUT, f'bait-{mode}-actual.png')
    clicked = 0
    t0 = pg.evaluate('() => Date.now()')
    while True:
        st = pg.evaluate(POLL)
        if st['pop']:
            rec = pg.evaluate(RECORD_PROMPT)
            if moment is None:
                moment = rec
                state = pg.evaluate(DUMP_STATE)
                with open(os.path.join(OUT, 'bait-moment-state.json'), 'w', encoding='utf-8') as f:
                    json.dump(state, f, ensure_ascii=False)
                pg.wait_for_timeout(120)
                pg.screenshot(path=shot_moment)
            if mode == 'stop':
                choice = 'stop'
            elif mode == 'go1':
                choice = 'go' if clicked == 0 and st['canGo'] else 'stop'
            else:
                choice = 'go' if st['canGo'] else 'stop'
            sel = '#goPop .gp-b.go[data-v="go"]' if choice == 'go' else '#goPop .gp-b.stop[data-v="stop"]'
            pg.click(sel)
            clicked += 1
            pg.wait_for_timeout(80)
            continue
        if st['over']:
            break
        pg.wait_for_timeout(90)
        now = pg.evaluate('() => Date.now()')
        if (now - t0) > 60000:
            break
    pg.wait_for_timeout(700)          # 결과창(모달) 연출
    res = pg.evaluate(RESULT)
    pg.screenshot(path=shot_result)
    ctx.close()
    return {'mode': mode, 'start': start, 'moment': moment, 'result': res,
            'shots': {'moment': shot_moment, 'result': shot_result}, 'errors': errs}


def main():
    serve()
    summary = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        for mode in MODES:
            r = run_mode(b, mode)
            summary[mode] = r
            print('\n===== MODE', mode, '=====')
            print('start  ', json.dumps(r['start'], ensure_ascii=False))
            print('moment ', json.dumps(r['moment'], ensure_ascii=False)[:1200])
            res = dict(r['result'])
            print('result ', json.dumps({k: v for k, v in res.items() if k not in ('rec', 'body', 'meCaptured', 'aiCaptured')}, ensure_ascii=False))
            print('turns  ', json.dumps(res['rec']['userTurns'], ensure_ascii=False)[:1500])
            print('shots  ', r['shots'], 'errors', r['errors'])
        b.close()
    with open(os.path.join(OUT, 'bait-actual.json'), 'w', encoding='utf-8') as f:
        json.dump(summary, f, ensure_ascii=False, indent=1)
    print('\nsaved', os.path.join(OUT, 'bait-actual.json'))


main()
