#!/usr/bin/env python3
"""피클 맞고 — 도사(투시) 난이도 · 수읽기 · 훈수 해금 UI 회귀 검증(Playwright)

   사용: python3 tests/ui_dosa_test.py [--shots]
        (준비: pip install playwright && playwright install chromium)

 확인 항목
   A) 홈 난이도 토글 — 초보 · 고수 · 도사 3단계 + 도사를 고르면 1수 · 3수 · 전수 칩
      · 기존 저장값 호환: 'easy'→초보 · 'normal'/'hard'→고수 · 'dosa'→도사
      · 390x844 스크롤 0
   B) 도사 대국 — DOSA_AI 가 실제로 수를 고르고, 말풍선은 '다 보인다' 계열 도사 대사만
      · 게임 화면에 '투시 AI' 같은 시스템 설명 문구가 없다 · 50장 불변식 · 콘솔 에러 0
   C) 도사 1승 → 🔮 훈수 해금(localStorage) · 내 차례에 클릭하면 손패 하이라이트 + 이유 토스트
      · F5 새로고침 후에도 해금 유지
   D) 모바일 390x844 · 데스크톱 1440x900 가로 스크롤 0 · 콘솔 에러 0
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8953'))
SHOTS = '--shots' in sys.argv
LS_SETTINGS = 'pickle_matgo_settings'
LS_DOSA = 'pickle_matgo_dosa_unlocked_v1'
SHOT_HOME = '/workspace/downloads/dosa-home-toggle.png'
SHOT_GAME = '/workspace/downloads/dosa-hint-game.png'


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

# ---- 홈 상태 ----
HOME_STATE = r"""() => {
  const box = e => { if (!e) return null; const r = e.getBoundingClientRect();
    return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; };
  const chips = [...document.querySelectorAll('#diffPick .dchip')].map(b => ({
    label: b.textContent.trim(), diff: b.dataset.diff, on: b.classList.contains('on'), box: box(b) }));
  const lvRow = document.querySelector('#dosaLv');
  const lv = lvRow ? [...lvRow.querySelectorAll('.dchip')].map(b => ({
    label: b.textContent.trim(), lv: b.dataset.lv, on: b.classList.contains('on'), box: box(b) })) : [];
  const de = document.documentElement;
  return {
    chips: chips, lv: lv,
    lvHidden: lvRow ? lvRow.classList.contains('hidden') : true,
    lvBox: lvRow && !lvRow.classList.contains('hidden') ? box(lvRow) : null,
    diff: settings.diff, dosaLevel: settings.dosaLevel, opp: settings.opp,
    settingsBox: box(document.querySelector('.settings')),
    heroBox: box(document.querySelector('.hero')),
    startBox: box(document.querySelector('#startBtn')),
    footBox: box(document.querySelector('.foot')),
    pageScrollW: de.scrollWidth, innerW: innerWidth,
    pageScrollH: de.scrollHeight, innerH: innerHeight,
    homeScroll: [document.querySelector('#home').scrollHeight, document.querySelector('#home').clientHeight],
    ls: localStorage.getItem('__LS__')
  };
}""".replace('__LS__', LS_SETTINGS)

# ---- 대국 상태 ----
GAME_STATE = r"""() => {
  const de = document.documentElement;
  const bubble = document.querySelector('#bubble');
  return {
    diff: S && S.diff, level: S && S.dosaLevel,
    title: (document.querySelector('#gTitle') || {}).textContent,
    aiTag: (document.querySelector('#aiTag') || {}).textContent,
    bubble: bubble ? bubble.textContent : '',
    bubbleOn: !!(bubble && bubble.classList.contains('on')),
    dosaLines: Object.keys(LINES.dosa || {}).length,
    hasDosaStart: !!(LINES.dosa && LINES.dosa.start && LINES.dosa.start.some(t => t.indexOf('다 보인다') >= 0)),
    hintText: (document.querySelector('#btnHint') || {}).textContent,
    hintDisabled: !!(document.querySelector('#btnHint') || {}).disabled,
    hinted: [...document.querySelectorAll('#myHand .hcard.hinted')].map(b => b.dataset.id),
    hintedActBomb: !!(document.querySelector('#btnBomb') || {}).classList.contains('hinted-act'),
    hintedActShake: !!(document.querySelector('#btnShake') || {}).classList.contains('hinted-act'),
    toast: (document.querySelector('#toast') || {}).textContent,
    toastOn: !!(document.querySelector('#toast') || {}).classList.contains('on'),
    cards: S ? MATGO.totalCards(S) : 0,
    turn: S && S.turn, awaiting: !!(S && S.awaiting),
    pageScrollW: de.scrollWidth, innerW: innerWidth,
    gameBox: (() => { const r = document.querySelector('#game').getBoundingClientRect();
      return [Math.round(r.left), Math.round(r.top), Math.round(r.right), Math.round(r.bottom)]; })(),
    dosaCalls: window.__dosaCalls || 0,
    doc: de.innerText.indexOf('투시') >= 0
  };
}"""

BOT = r"""() => {
  window.waitForMove = () => new Promise(r => setTimeout(() => r(MATGO.aiAction(S, 'me', 'hard')), 4));
  window.pickFloorPanel = (c) => Promise.resolve(c[0]);
  window.gukjinPanel = () => Promise.resolve('yeol');
  window.chongtongPanel = () => Promise.resolve('take');
  if (typeof DOSA_AI !== 'undefined' && !window.__dosaWrapped) {
    window.__dosaWrapped = true; window.__dosaCalls = 0;
    const orig = DOSA_AI.chooseAction;
    DOSA_AI.chooseAction = function (...a) { window.__dosaCalls++; return orig.apply(DOSA_AI, a); };
  }
}"""

# 내 차례에서 멈춘다 — 대국 루프가 입력을 기다리게 한다
PAUSE_AT_MY_TURN = r"""() => {
  window.__pause = true;
  window.waitForMove = () => new Promise(() => { if (S) { S.awaiting = true; render(); } });
}"""

# 내 차례를 만든다(멈춘 루프) — 손패·바닥·먹은 패를 지정해 훈수 결과를 결정적으로
CRAFT_TURN = r"""() => {
  const pull = (id) => {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
    return null;
  };
  [S.captured.me, S.captured.ai].forEach(z => z.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); }));
  S.hands.me.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); });
  S.hands.ai.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); });
  S.floor.splice(0).forEach(c => S.deck.push(c));
  ['m02-01', 'm04-01', 'm05-01', 'm06-01', 'm07-01', 'm08-02', 'm10-01'].forEach(id => { const c = pull(id); if (c) S.captured.ai.push(c); });
  ['m01-01', 'm03-01', 'm11-01', 'm01-02'].forEach(id => { const c = pull(id); if (c) S.captured.me.push(c); });
  ['m05-02', 'm05-03', 'm05-04', 'm04-02', 'm09-02'].forEach(id => { const c = pull(id); if (c) S.hands.ai.push(c); });
  ['m12-01', 'm02-02', 'm03-02', 'm06-02', 'm11-03', 'm07-01', 'm10-04'].forEach(id => { const c = pull(id); if (c) S.hands.me.push(c); });
  ['m01-03', 'm12-02', 'm07-02'].forEach(id => { const c = pull(id); if (c) S.floor.push(c); });
  MATGO.sortHand(S.hands.me); MATGO.sortHand(S.hands.ai);
  S.turn = 'me'; S.awaiting = true; S.picking = false; S.over = false; S.pending = null; S.result = null;
  S.go = { me: 0, ai: 0 }; S.scoreAtGo = { me: 0, ai: 0 };
  render();
  return { cards: MATGO.totalCards(S), hand: S.hands.me.length, floor: S.floor.length };
}"""

# 도사 모드 1승 정산 — 앱의 정산 함수 그대로(해금 기록 경로가 실제 승리와 같다)
CRAFT_WIN = r"""() => {
  const pull = (id) => {
    const zones = [S.deck, S.floor, S.hands.me, S.hands.ai, S.captured.me, S.captured.ai].concat(S.peoks.map(p => p.cards));
    for (const z of zones) { const i = z.findIndex(c => c.id === id); if (i >= 0) return z.splice(i, 1)[0]; }
    return null;
  };
  [S.captured.me, S.captured.ai].forEach(z => z.splice(0).forEach(c => { if (c.kind !== 'bomb') S.deck.push(c); }));
  ['m01-01', 'm03-01', 'm08-01', 'm11-01', 'm12-01'].forEach(id => { const c = pull(id); if (c) S.captured.me.push(c); });
  S.over = false; S.result = null; S.pending = null; S.awaiting = false; S.turn = 'me';
  S.go = { me: 0, ai: 0 };
  S.diff = 'dosa';
  render();
  const before = MATGO.scoreDetail(S.captured.me).total;
  finishRound('me', 'stop');
  return {
    score: before, result: S.result ? { winner: S.result.winner, pts: S.result.pts, playerWon: S.result.playerWon, unlock: !!S.result.dosaUnlock } : null,
    ls: localStorage.getItem('pickle_matgo_dosa_unlocked_v1'), cards: MATGO.totalCards(S)
  };
}"""


def main():
    errs = []
    fails = []

    def check(cond, msg, detail=''):
        if not cond:
            fails.append(msg + (' :: ' + str(detail) if detail else ''))
            print('  ✗', msg, detail)

    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        ctx = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
        pg.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)

        print('== A) 홈 난이도 토글 — 초보 · 고수 · 도사 + 1수 · 3수 · 전수 ==')
        pg.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
        pg.wait_for_timeout(300)
        a0 = pg.evaluate(HOME_STATE)
        print('  chips', [(c['label'], c['on']) for c in a0['chips']], '· diff', a0['diff'], '· lvHidden', a0['lvHidden'])
        check([c['label'] for c in a0['chips']] == ['초보', '고수', '도사'], '홈 난이도 칩은 초보·고수·도사 3개', [c['label'] for c in a0['chips']])
        check(a0['diff'] == 'hard' and [c for c in a0['chips'] if c['on']][0]['label'] == '고수', '기본 난이도 고수', a0['diff'])
        check(a0['lvHidden'], '난이도 칩 아래 수읽기 줄은 도사일 때만', a0['lvHidden'])
        check(a0['pageScrollW'] == a0['innerW'] and a0['homeScroll'][0] <= a0['homeScroll'][1], '390x844 홈 가로/세로 스크롤 0', a0['homeScroll'])

        pg.click('#diffPick .dchip[data-diff="dosa"]')
        pg.wait_for_timeout(220)
        a1 = pg.evaluate(HOME_STATE)
        print('  도사 선택 →', a1['diff'], '· lv', [(x['label'], x['on']) for x in a1['lv']], '· lvBox', a1['lvBox'])
        check(a1['diff'] == 'dosa', '도사 선택이 settings.diff=dosa 로 저장', a1['diff'])
        check(not a1['lvHidden'] and [x['label'] for x in a1['lv']] == ['1수', '3수', '전수'], '도사일 때 1수·3수·전수 칩이 나타난다', a1['lv'])
        check([x for x in a1['lv'] if x['on']][0]['label'] == '3수', '수읽기 기본값 3수', a1['lv'])
        check(a1['pageScrollW'] == a1['innerW'] and a1['homeScroll'][0] <= a1['homeScroll'][1], '390x844 수읽기 줄까지 스크롤 0', a1['homeScroll'])
        check(json.loads(a1['ls'])['diff'] == 'dosa', 'localStorage settings.diff=dosa', a1['ls'])
        if SHOTS:
            pg.wait_for_timeout(2900)     # 토스트가 사라진 뒤 홈을 찍는다
            pg.screenshot(path=SHOT_HOME)
            print('  shot', SHOT_HOME)

        pg.click('#dosaLv .dchip[data-lv="1"]')
        pg.wait_for_timeout(150)
        a2 = pg.evaluate(HOME_STATE)
        check(a2['dosaLevel'] == 1 and [x for x in a2['lv'] if x['on']][0]['label'] == '1수', '1수 선택 반영', a2['dosaLevel'])
        pg.click('#dosaLv .dchip[data-lv="3"]')
        pg.wait_for_timeout(150)
        a3 = pg.evaluate(HOME_STATE)
        check(a3['dosaLevel'] == 3 and [x for x in a3['lv'] if x['on']][0]['label'] == '전수', '전수 선택 반영', a3['dosaLevel'])
        check(json.loads(a3['ls'])['dosaLevel'] == 3, 'localStorage settings.dosaLevel=3', a3['ls'])

        print('== A-2) 기존 저장값 호환 ==')
        for old, want in (('normal', 'hard'), ('hard', 'hard'), ('easy', 'easy'), ('dosa', 'dosa')):
            pg.evaluate("(v) => localStorage.setItem('" + LS_SETTINGS + "', v)", json.dumps({'diff': old, 'stake': 100}))
            pg.reload(wait_until='load')
            pg.wait_for_timeout(220)
            st = pg.evaluate(HOME_STATE)
            label = [c['label'] for c in st['chips'] if c['on']][0]
            print(f'  저장 diff={old} → {st["diff"]} ({label})')
            check(st['diff'] == want, f'기존 저장값 {old} → {want}', st['diff'])
        # 다시 도사로
        pg.evaluate("(v) => localStorage.setItem('" + LS_SETTINGS + "', v)", json.dumps({'diff': 'dosa', 'dosaLevel': 2, 'stake': 100, 'sound': True, 'opp': 'magic'}))
        pg.reload(wait_until='load')
        pg.wait_for_timeout(250)

        print('== B) 도사 대국 — DOSA_AI 수 선택 · 도사 대사 · 콘솔 에러 0 ==')
        dosa_all = pg.evaluate("() => { const o = LINES.dosa || {}; return [].concat.apply([], Object.keys(o).map(k => o[k])); }")
        pg.evaluate(BOT)
        pg.click('#startBtn')
        # 대국 시작 직후 — 도사 첫 대사는 '다 보인다, 다 보인다...' 로 고정
        first_bubble = None
        for _ in range(14):
            pg.wait_for_timeout(60)
            bub = pg.evaluate("() => document.querySelector('#bubble').textContent")
            if bub:
                first_bubble = bub
                break
        print('  first bubble', repr(first_bubble))
        check(first_bubble == '다 보인다, 다 보인다...', "도사 첫 대사 — '다 보인다, 다 보인다...'", first_bubble)
        # 대국이 도는 동안 말풍선을 여러 번 샘플
        seen = [first_bubble] if first_bubble else []
        for _ in range(20):
            pg.wait_for_timeout(70)
            g = pg.evaluate(GAME_STATE)
            if g['bubble']:
                seen.append(g['bubble'])
        print('  bubbles', json.dumps(seen[:6], ensure_ascii=False), '…', len(seen))
        g1 = pg.evaluate(GAME_STATE)
        print('  game', json.dumps({k: g1[k] for k in ('diff', 'level', 'title', 'aiTag', 'cards', 'dosaCalls', 'doc')}, ensure_ascii=False))
        check(g1['diff'] == 'dosa' and g1['level'] in (1, 2, 3), '도사 대국 — S.diff=dosa', g1['diff'])
        check(g1['dosaCalls'] > 0, '도사 대국 — DOSA_AI.chooseAction 이 실제로 수를 고른다', g1['dosaCalls'])
        check(g1['cards'] == 50, '도사 대국 — 50장 불변식', g1['cards'])
        check(g1['hasDosaStart'], "도사 대사에 '다 보인다' 계열이 있다", g1['hasDosaStart'])
        check(all(t in dosa_all for t in seen), '말풍선은 도사 대사만 쓴다', [t for t in seen if t not in dosa_all][:3])
        check(not g1['doc'], "게임 화면에 '투시' 같은 시스템 설명 문구가 없다", g1['doc'])
        check('도사' in (g1['title'] or '') and '도사' in (g1['aiTag'] or ''), '상단에 도사 난이도 표시', (g1['title'], g1['aiTag']))

        print('== C) 도사 1승 → 🔮 훈수 해금 · 손패 하이라이트 ==')
        # 해금 기록을 지우고 잠금 상태부터 확인한다(이전 판 승리와 섞이지 않게)
        pg.evaluate("() => { closeSheet(); goHome(); localStorage.removeItem('" + LS_DOSA + "'); }")
        pg.reload(wait_until='load')
        pg.wait_for_timeout(300)
        c0 = pg.evaluate("() => ({ ls: localStorage.getItem('" + LS_DOSA + "'), unlocked: dosaUnlocked })")
        print('  before unlock', json.dumps(c0, ensure_ascii=False))
        check(c0['ls'] is None and c0['unlocked'] is False, '해금 전 — 기록 없음', c0)

        def enter_my_turn(tag):
            ok = False
            for attempt in range(3):
                pg.evaluate(BOT)
                pg.evaluate(PAUSE_AT_MY_TURN)
                pg.click('#startBtn')
                for _ in range(30):
                    pg.wait_for_timeout(100)
                    st = pg.evaluate("() => ({ awaiting: !!(S && S.awaiting), turn: S && S.turn, over: !!(S && S.over) })")
                    if st['awaiting'] and st['turn'] == 'me':
                        ok = True
                        break
                    if st['over']:
                        break
                if ok:
                    break
                pg.evaluate("() => { closeSheet(); goHome(); }")
                pg.wait_for_timeout(250)
            check(ok, tag, ok)
            return ok

        enter_my_turn('내 차례에서 대기(해금 전)')
        c1 = pg.evaluate(GAME_STATE)
        print('  locked button', c1['hintText'], c1['hintDisabled'])
        check(c1['hintText'].strip() == '🔒 훈수' and c1['hintDisabled'], '해금 전 🔒 훈수 잠금', (c1['hintText'], c1['hintDisabled']))
        # 잠겨 있으면 눌러도 아무 일이 없다
        check(pg.evaluate("() => { const b = document.querySelector('#btnHint'); return b.disabled; }"), '해금 전 버튼 비활성', True)

        # 이 판에서 1승 정산 — 앱의 정산 함수 그대로(해금 경로가 실제 승리와 같다)
        cw = pg.evaluate(CRAFT_WIN)
        print('  settle', json.dumps(cw, ensure_ascii=False))
        check(cw['result'] and cw['result']['playerWon'] and cw['result']['winner'] == 'me', '도사 모드에서 유저 승리 정산', cw['result'])
        check(cw['result'] and cw['result']['unlock'], '승리 결과에 훈수 해금 표시', cw['result'])
        check(cw['ls'] and json.loads(cw['ls'])['unlocked'] is True, 'localStorage 에 훈수 해금 기록', cw['ls'])
        pg.wait_for_timeout(300)
        pg.evaluate("() => { closeSheet(); goHome(); }")
        pg.wait_for_timeout(300)

        # 새 판 — 같은 판에서 훈수 받기
        enter_my_turn('내 차례에서 대기(해금 후)')
        crafted = pg.evaluate(CRAFT_TURN)
        print('  craft', json.dumps(crafted, ensure_ascii=False))
        check(crafted['cards'] == 50, '훈수 국면 50장 불변식', crafted['cards'])
        c2 = pg.evaluate(GAME_STATE)
        check(c2['hintText'].strip() == '🔮 훈수' and not c2['hintDisabled'], '해금 뒤 🔮 훈수 버튼 활성', (c2['hintText'], c2['hintDisabled']))

        pg.click('#btnHint')
        pg.wait_for_timeout(500)
        c3 = pg.evaluate(GAME_STATE)
        print('  hint', json.dumps({k: c3[k] for k in ('hinted', 'hintedActBomb', 'hintedActShake', 'toast', 'toastOn')}, ensure_ascii=False))
        check(len(c3['hinted']) >= 1 or c3['hintedActBomb'] or c3['hintedActShake'], '훈수 — 손패 하이라이트(또는 폭탄·흔들 버튼)', (c3['hinted'], c3['hintedActBomb'], c3['hintedActShake']))
        check(c3['toastOn'] and c3['toast'].startswith('🔮'), '훈수 이유 토스트', c3['toast'])
        if SHOTS:
            pg.screenshot(path=SHOT_GAME)
            print('  shot', SHOT_GAME)
        # 하이라이트는 수를 내면 지워진다
        if c3['hinted']:
            pg.evaluate("(id) => { const b = document.querySelector('#myHand .hcard[data-id=\"' + id + '\"]'); if (b) b.click(); }", c3['hinted'][0])
            pg.wait_for_timeout(400)
            left = pg.evaluate("() => [...document.querySelectorAll('#myHand .hcard.hinted')].length + (document.querySelector('#btnBomb').classList.contains('hinted-act') ? 1 : 0)")
            check(left == 0, '수를 내면 훈수 표시가 지워진다', left)

        print('== C-2) F5 후에도 해금 유지 ==')
        pg.reload(wait_until='load')
        pg.wait_for_timeout(300)
        kept = pg.evaluate("() => ({ ls: localStorage.getItem('" + LS_DOSA + "'), unlocked: (typeof dosaUnlocked !== 'undefined') ? dosaUnlocked : null })")
        print('  after F5', json.dumps(kept, ensure_ascii=False))
        check(kept['unlocked'] is True and kept['ls'] and json.loads(kept['ls'])['unlocked'] is True, 'F5 후에도 훈수 해금 유지', kept)
        pg.evaluate(BOT)
        pg.click('#startBtn')
        pg.wait_for_timeout(900)
        k2 = pg.evaluate("() => ({ t: document.querySelector('#btnHint').textContent, d: document.querySelector('#btnHint').disabled })")
        check(k2['t'].strip() == '🔮 훈수', 'F5 후 새 판에서도 🔮 훈수', k2)

        print('== D) 레이아웃 — 390x844 · 1440x900 ==')
        for w, h in ((390, 844), (1440, 900)):
            c = b.new_context(viewport={'width': w, 'height': h}, is_mobile=(w < 500), has_touch=(w < 500))
            p2 = c.new_page()
            p2.on('pageerror', lambda e: errs.append('pageerror:' + str(e)))
            p2.on('console', lambda m: errs.append('console:' + m.text) if m.type == 'error' else None)
            p2.goto(f'http://127.0.0.1:{PORT}/index.html?fast=1', wait_until='load')
            p2.wait_for_timeout(300)
            p2.evaluate("(v) => localStorage.setItem('" + LS_SETTINGS + "', v)", json.dumps({'diff': 'dosa', 'dosaLevel': 3, 'stake': 100, 'sound': True, 'opp': 'magic'}))
            p2.reload(wait_until='load')
            p2.wait_for_timeout(300)
            hs = p2.evaluate(HOME_STATE)
            print(f'  {w}x{h} home scroll', hs['pageScrollW'], hs['innerW'], hs['homeScroll'])
            check(hs['pageScrollW'] == hs['innerW'], f'{w}x{h} 홈 가로 스크롤 0', (hs['pageScrollW'], hs['innerW']))
            check(hs['homeScroll'][0] <= hs['homeScroll'][1], f'{w}x{h} 홈 세로 넘침 없음', hs['homeScroll'])
            check(len(hs['lv']) == 3 and not hs['lvHidden'], f'{w}x{h} 수읽기 칩 3개 표시', hs['lv'])
            p2.evaluate(BOT)
            p2.click('#startBtn')
            p2.wait_for_timeout(900)
            gs = p2.evaluate(GAME_STATE)
            print(f'  {w}x{h} game scroll', gs['pageScrollW'], gs['innerW'], 'cards', gs['cards'])
            check(gs['pageScrollW'] == gs['innerW'], f'{w}x{h} 대국 화면 가로 스크롤 0', (gs['pageScrollW'], gs['innerW']))
            c.close()

        print('errors', errs)
        check(not errs, '콘솔 에러 0', errs[:3])
        b.close()

    print('==== DOSA UI TEST', 'PASS' if not fails else 'FAIL', '(' + str(len(fails)) + ' fails) ====')
    sys.exit(0 if not fails else 1)


main()
