#!/usr/bin/env python3
"""피클 맞고 — 브라우저 스모크 검증(Playwright)

   사용: python3 tests/browser_smoke.py [--shots 출력폴더]
        (준비: pip install playwright && playwright install chromium)

   확인 항목
     1) 콘솔 에러·페이지 예외·실패한 요청·404 응답 0건
     2) 화투패 50장(PNG) 전부 로드
     3) 웹폰트(Pretendard Variable · Jua · JetBrains Mono)가 실제로 적용되는지
     4) 데스크톱(1440x900)·모바일(390x844) 양쪽에서 대국 시작 → 패 내기 → 결과 창까지 정상 진행
     5) 남은 더미 숫자가 연출 뒤 실제 장수와 어긋나지 않는지
     6) 가로 스크롤·화면 밖으로 넘치는 요소 없음
     7) canonical · 파비콘 6종(SVG·PNG 3·ICO·애플 터치) · robots.txt · sitemap.xml이 200으로 실려 오는지
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_TEST_PORT', '8936'))
SHOTS = sys.argv[sys.argv.index('--shots') + 1] if '--shots' in sys.argv else ''


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    h = functools.partial(Quiet, directory=ROOT)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(('127.0.0.1', PORT), h)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


CARD_LIST = r"""async () => {
  const names = MATGO.PAK.map(p => p[3]).concat(['bonus1', 'bonus2']);
  const bad = [];
  await Promise.all(names.map(n => new Promise(res => {
    const im = new Image();
    im.onload = () => (im.naturalWidth > 0 ? res() : (bad.push(n), res()));
    im.onerror = () => { bad.push(n); res(); };
    im.src = 'cards/' + n + '.png';
  })));
  return { total: names.length, bad };
}"""

FONTS = r"""async () => {
  await document.fonts.ready;
  const want = ['16px "Pretendard Variable"', '16px "Jua"', '16px "JetBrains Mono"'];
  const got = {};
  want.forEach(f => { got[f] = document.fonts.check(f); });
  const cs = getComputedStyle(document.body).fontFamily;
  const title = getComputedStyle(document.querySelector('.logo')).fontFamily;
  return { check: got, body: cs, title: title, loaded: Array.from(document.fonts).map(f => f.family + ':' + f.status) };
}"""

# 게임 화면 상태 — 손패·더미·점수판이 화면과 실제 상태로 맞는지
STATE = r"""() => {
  if (!S) return { ok: false };
  const shown = parseInt(document.querySelector('#deckCount').textContent, 10);
  const handCards = document.querySelectorAll('#myHand .hcard').length;
  const aiCards = document.querySelectorAll('#aiHand .back').length;
  const myCaps = document.querySelectorAll('#myCap img').length;
  return {
    ok: true, deck: S.deck.length, deckShown: shown, hand: handCards, handReal: S.hands.me.length,
    ai: aiCards, aiReal: S.hands.ai.length, myCaps: myCaps, capReal: S.captured.me.length,
    score: document.querySelector('#myScore').textContent, awaiting: !!S.awaiting, over: !!S.over,
    result: !!S.result, animating: !!(typeof FXT !== 'undefined' && FXT)
  };
}"""

# 한 수 진행 — 낼 수 있는 패(또는 폭탄 패·덱)를 누르고 고/스톱·선택 창을 처리한다
STEP = r"""async () => {
  const q = (s) => document.querySelector(s);
  const stop = q('#goPop:not(.hidden) .gp-b.stop') || q('#goPop:not(.hidden) .gp-b[data-v="stop"]');
  if (stop) { stop.click(); return 'gostop-stop'; }
  const pick = q('#goPop:not(.hidden) .gp-card') || q('#goPop:not(.hidden) .gp-b[data-v]');
  if (pick) { pick.click(); return 'choice'; }
  if (!S || S.over) return 'over';
  if (!S.awaiting) return 'wait';
  const a = legalFor('me');
  if (a && a.flipOnly) {
    const bomb = q('#myHand .hcard.bombcard') || q('#deck');
    if (bomb) { bomb.click(); return 'flip'; }
    return 'stuck';
  }
  const card = q('#myHand .hcard.playable') || q('#myHand .hcard:not(:disabled)');
  if (card) { card.click(); return 'play'; }
  return 'stuck';
}"""

# SEO — canonical · 파비콘(모든 크기) · robots.txt · sitemap.xml이 실제로 200으로 실려 오는지
SEO = r"""async () => {
  const one = async (url) => {
    try { const r = await fetch(url, { cache: 'no-store' });
      return { status: r.status, text: r.ok ? await r.text() : '' }; }
    catch (e) { return { status: 0, text: '', error: String(e) }; }
  };
  const out = { canonical: (document.querySelector('link[rel="canonical"]') || {}).href || null, icons: [] };
  for (const l of Array.from(document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]'))) {
    const r = await fetch(l.href, { cache: 'no-store' }).catch(() => null);
    const b = r && r.ok ? await r.blob() : null;
    out.icons.push({ href: l.getAttribute('href'), rel: l.rel, sizes: l.getAttribute('sizes') || '',
                     status: r ? r.status : 0, type: b ? b.type : '', bytes: b ? b.size : 0 });
  }
  out.robots = await one('robots.txt');
  out.sitemap = await one('sitemap.xml');
  return out;
}"""

OVERFLOW = r"""() => {
  const de = document.documentElement;
  const wide = de.scrollWidth - de.clientWidth;
  const out = [];
  document.querySelectorAll('#app *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width && (r.right > window.innerWidth + 1.5 || r.left < -1.5)) {
      out.push((el.id ? '#' + el.id : el.className || el.tagName) + ' ' + Math.round(r.left) + '~' + Math.round(r.right));
    }
  });
  return { scrollOverflow: wide, overflowing: out.slice(0, 8), vw: window.innerWidth, vh: window.innerHeight };
}"""


def shoot(pg, name):
    if not SHOTS:
        return None
    os.makedirs(SHOTS, exist_ok=True)
    p = os.path.join(SHOTS, name + '.png')
    pg.screenshot(path=p)
    return p


def run(pg, label, vp, fast=True):
    res = {'label': label, 'viewport': vp, 'errors': [], 'requests': [], 'shots': []}
    pg.on('pageerror', lambda e: res['errors'].append('pageerror: ' + str(e)))
    pg.on('console', lambda m: res['errors'].append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('requestfailed', lambda r: res['requests'].append('failed: ' + r.url + ' ' + str(r.failure)))
    pg.on('response', lambda r: res['requests'].append('HTTP ' + str(r.status) + ' ' + r.url) if r.status >= 400 else None)

    pg.goto(f'http://127.0.0.1:{PORT}/index.html' + ('?fast=1' if fast else ''), wait_until='load')
    pg.wait_for_timeout(400)
    res['shots'].append(shoot(pg, f'1-home-{label}'))

    res['fonts'] = pg.evaluate(FONTS)
    res['cards'] = pg.evaluate(CARD_LIST)
    res['homeOverflow'] = pg.evaluate(OVERFLOW)
    res['seo'] = pg.evaluate(SEO)

    # 대국 시작
    pg.click('#startBtn')
    pg.wait_for_selector('#game:not(.hidden)', timeout=8000)
    pg.wait_for_timeout(500)
    res['start'] = pg.evaluate(STATE)
    res['shots'].append(shoot(pg, f'2-game-{label}'))

    # 한 수 진행 직후의 남은 더미 숫자 확인(연출 중 고정 → 턴 종료 후 실제 값)
    res['turns'] = []
    for i in range(400):
        st = pg.evaluate(STEP)
        pg.wait_for_timeout(90 if fast else 260)
        if st in ('over', 'stuck', 'wait') and st != 'choice':
            s = pg.evaluate(STATE)
            if not s.get('awaiting') and not s.get('over'):
                pg.wait_for_timeout(120)
                continue
            if st == 'over' or s.get('over'):
                break
        if i % 12 == 0:
            s = pg.evaluate(STATE)
            if s.get('ok'):
                res['turns'].append({'deck': s['deck'], 'shown': s['deckShown'],
                                     'hand': s['hand'], 'handReal': s['handReal'],
                                     'ai': s['ai'], 'aiReal': s['aiReal']})
        if pg.evaluate("() => !!S && !!S.result"):
            break

    pg.wait_for_timeout(400)
    res['end'] = pg.evaluate(STATE)
    res['resultVisible'] = pg.evaluate("() => { const s = document.querySelector('.sheet'); return !!s && /승리|패배|나가리/.test(s.textContent || ''); }")
    res['logMeta'] = pg.evaluate("() => (document.querySelector('#logMeta') || {}).textContent")
    res['shots'].append(shoot(pg, f'3-end-{label}'))

    # 검증 로그 JSON 다운로드 — 스키마·라운드·단계가 그대로 들어 있는지
    try:
        with pg.expect_download(timeout=8000) as dl:
            pg.click('.sheet .js-log-dl')
        path = dl.value.path()
        data = json.load(open(path, encoding='utf-8'))
        rounds = data.get('rounds') or []
        res['log'] = {
            'schema': (data.get('meta') or {}).get('schema'),
            'rounds': len(rounds),
            'steps': sum(len(r.get('steps') or []) for r in rounds),
            'invariantFails': sum(r.get('invariantFails') or 0 for r in rounds),
            'bytes': os.path.getsize(path),
            'hasZones': all(all(k in (r['steps'][0] if r.get('steps') else {}) for k in ('deck', 'hands', 'floor', 'captured')) for r in rounds)
        }
    except Exception as e:
        res['log'] = {'error': str(e)}

    # 결과 창 위 안내 토스트가 '한 판 더' 버튼을 가리지 않는지 (검증 로그 토스트가 방금 떠 있다)
    res['toastPlacement'] = pg.evaluate("""() => {
      const t = document.querySelector('#toast');
      const btn = document.querySelector('.sheet .btns .btn2');
      if (!t || !btn) return { ok: false };
      const tr = t.getBoundingClientRect(), br = btn.getBoundingClientRect();
      const overlap = !(tr.bottom <= br.top + 0.5 || tr.top >= br.bottom - 0.5 || tr.right <= br.left + 0.5 || tr.left >= br.right - 0.5);
      return { ok: true, on: t.classList.contains('on'), overlap, toastBottom: Math.round(tr.bottom), btnTop: Math.round(br.top) };
    }""")

    # 저장(localStorage) — 새로고침해도 전적·프로필이 그대로인지
    res['store'] = pg.evaluate("() => ({ p: localStorage.getItem('pickle_matgo_profile'), s: localStorage.getItem('pickle_matgo_stats'), set: localStorage.getItem('pickle_matgo_settings') })")
    pg.reload(wait_until='load')
    pg.wait_for_timeout(400)
    res['store2'] = pg.evaluate("() => ({ p: localStorage.getItem('pickle_matgo_profile'), s: localStorage.getItem('pickle_matgo_stats'), set: localStorage.getItem('pickle_matgo_settings') })")
    res['homeAfterReload'] = pg.evaluate("() => ({ wins: (document.querySelector('#statW') || {}).textContent, losses: (document.querySelector('#statL') || {}).textContent, nick: (document.querySelector('#editNick') || {}).textContent })")

    # 결과 창을 열어 둔 채로 화면이 넘치지 않는지
    res['endOverflow'] = pg.evaluate(OVERFLOW)
    return res


def main():
    httpd = serve()
    out = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--no-sandbox'])
        for label, vp, mob in (('desktop', {'width': 1440, 'height': 900}, False),
                               ('mobile', {'width': 390, 'height': 844}, True)):
            ctx = b.new_context(viewport=vp, is_mobile=mob, has_touch=mob, device_scale_factor=2 if mob else 1)
            pg = ctx.new_page()
            out.append(run(pg, label, vp))
            ctx.close()
        b.close()
    httpd.shutdown()

    ok = True
    for r in out:
        print('==', r['label'], r['viewport'])
        print('  console/page errors:', len(r['errors']), r['errors'][:5])
        print('  bad requests      :', len(r['requests']), r['requests'][:5])
        print('  cards             :', r['cards']['total'], '실패', r['cards']['bad'])
        print('  fonts             :', json.dumps(r['fonts']['check'], ensure_ascii=False))
        print('  body font         :', r['fonts']['body'])
        print('  start             :', json.dumps({k: r['start'].get(k) for k in ('deck','deckShown','hand','handReal','ai','aiReal','score')}, ensure_ascii=False))
        print('  end               :', json.dumps({k: r['end'].get(k) for k in ('deck','deckShown','hand','capReal','result','over')}, ensure_ascii=False))
        print('  result visible    :', r['resultVisible'], '| log:', r['logMeta'])
        print('  log json          :', json.dumps(r.get('log'), ensure_ascii=False))
        print('  toast on result    :', json.dumps(r['toastPlacement'], ensure_ascii=False))
        print('  storage           :', r['store'])
        print('  storage after F5  :', r['store2'] == r['store'], '| home:', json.dumps(r['homeAfterReload'], ensure_ascii=False))
        print('  deck mismatches   :', [t for t in r['turns'] if t['deck'] != t['shown']])
        print('  hand mismatches   :', [t for t in r['turns'] if t['hand'] != t['handReal']])
        print('  overflow(home/end):', r['homeOverflow']['scrollOverflow'], r['endOverflow']['scrollOverflow'],
              r['endOverflow']['overflowing'])
        seo = r['seo']
        print('  canonical         :', seo['canonical'])
        print('  icons             :', len(seo['icons']), [(i['href'], i['sizes'], i['status'], i['bytes']) for i in seo['icons']])
        print('  robots/sitemap    :', seo['robots']['status'], 'sitemap:', seo['sitemap']['status'],
              '| Sitemap 줄:', 'Sitemap: https://poeticecho.github.io/pickle-matgo/sitemap.xml' in seo['robots']['text'],
              '| loc:', '<loc>https://poeticecho.github.io/pickle-matgo/</loc>' in seo['sitemap']['text'])
        print('  shots             :', r['shots'])
        if r['errors'] or r['requests'] or r['cards']['bad']:
            ok = False
        # 내 손패 10장 · 화면에 그린 장수 = 실제 장수 (상대는 이미 한 수 둘 수 있어 9~10장)
        if r['start'].get('handReal') != 10 or r['start'].get('aiReal') not in (9, 10):
            ok = False
        if r['start'].get('hand') != r['start'].get('handReal') or r['start'].get('ai') != r['start'].get('aiReal'):
            ok = False
        if r['start'].get('deck') != r['start'].get('deckShown'):
            ok = False
        if any(t['deck'] != t['shown'] or t['hand'] != t['handReal'] or t['ai'] != t['aiReal'] for t in r['turns']):
            ok = False
        if not r['resultVisible']:
            ok = False
        log = r.get('log') or {}
        if log.get('error') or log.get('schema') != 'pickle-matgo-verify-log/1' or not log.get('steps') or log.get('invariantFails'):
            ok = False
        if not log.get('hasZones'):
            ok = False
        tp = r.get('toastPlacement') or {}
        if not tp.get('ok') or not tp.get('on') or tp.get('overlap'):
            ok = False          # 결과 창의 토스트가 '한 판 더' 버튼을 덮으면 실패
        if r['store2'] != r['store'] or not r['store'].get('s'):
            ok = False
        if r['homeOverflow']['scrollOverflow'] > 0 or r['endOverflow']['scrollOverflow'] > 0:
            ok = False
        # canonical · 파비콘 5종(SVG·PNG 3종·ICO) + 애플 터치 아이콘 모두 200, robots·sitemap 정상
        if seo['canonical'] != 'https://poeticecho.github.io/pickle-matgo/':
            ok = False
        want_icons = {'./favicon.svg', './favicon-32.png', './favicon-48.png', './favicon-16.png',
                      './apple-touch-icon.png', './favicon.ico'}
        got_icons = {i['href'] for i in seo['icons'] if i['status'] == 200 and i['bytes'] > 0}
        if not want_icons <= got_icons:
            ok = False
        if seo['robots']['status'] != 200 or 'Sitemap: https://poeticecho.github.io/pickle-matgo/sitemap.xml' not in seo['robots']['text']:
            ok = False
        if seo['sitemap']['status'] != 200 or '<loc>https://poeticecho.github.io/pickle-matgo/</loc>' not in seo['sitemap']['text']:
            ok = False
    print('\n==== BROWSER SMOKE', 'PASS' if ok else 'FAIL')
    sys.exit(0 if ok else 1)


main()
