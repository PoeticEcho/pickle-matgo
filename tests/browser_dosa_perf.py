#!/usr/bin/env python3
"""피클 맞고 — 도사 Lv.3 브라우저 실측 (즉답성 · timeMs 캡 · 모바일 스로틀)

   사용: python3 tests/browser_dosa_perf.py [--games=40] [--throttle=1]

   실제 Chromium 페이지(index.html)에서 engine.js·dosa-ai.js 그대로 돌려
   Lv.2 / Lv.3 의 수당 응답시간을 잰다. CDP CPU 스로틀(예: 4 = 4배 느린 폰)로
   모바일 체감을 흉내 내고, timeMs 캡이 실제로 지켜지는지(최대 지연)를 본다.

   판정
     · Lv.3 평균 ≤ 30ms(스로틀 없음) · 최대 ≤ 150ms / 스로틀 배수 보정
     · 불법수 0 · 50장 불변식
"""
import functools, http.server, json, os, socketserver, sys, threading

_extra = [p for p in ('/workspace/.chromium-libs/usr/lib/x86_64-linux-gnu', '/workspace/.chromium-libs/usr/lib',
                      '/workspace/tmp/libs/root/usr/lib/x86_64-linux-gnu', '/workspace/tmp/libs/root/usr/lib',
                      '/workspace/tmp/syslibs') if os.path.isdir(p)]
if _extra:
    os.environ['LD_LIBRARY_PATH'] = ':'.join(_extra + [os.environ.get('LD_LIBRARY_PATH', '')])
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = int(os.environ.get('MATGO_PERF_PORT', '8971'))
ARG = lambda k, d: next(((x.split('=', 1)[1]) for x in sys.argv if x.startswith('--' + k + '=')), d)
GAMES = int(ARG('games', '40'))
THROTTLE = float(ARG('throttle', '1'))
TUNE = ARG('tune', None)

HARNESS = r"""(args) => {
  const G = args.games, lv = args.lv, throttle = args.throttle;
  const hasPlayable = (S, p) => MATGO.hasPlayable(S, p);
  const other = p => (p === 'me' ? 'ai' : 'me');
  const seedRng = seed => { let x = seed >>> 0; return () => { x = (x * 1664525 + 1013904223) >>> 0; return x / 4294967296; }; };
  const lat = []; let w = 0, l = 0, d = 0, bad = 0, illegal = 0, moves = 0, gos = 0;

  function playOne(seed) {
    const S = MATGO.createGame({ rng: seedRng(seed) });
    S.diff = 'hard';
    const askGoStop = p => {
      if (!S || S.over) return;
      const det = MATGO.scoreDetail(S.captured[p]);
      const canGo = !(S.go[p] > 0 && det.total <= S.scoreAtGo[p]);
      if (det.total < 7 || !canGo) return;
      const noCards = !hasPlayable(S, p);
      const choice = noCards ? 'stop' : (p === 'ai' ? DOSA_AI.chooseGoStop(S, p, lv) : MATGO.aiGoStop(S, p, 'hard'));
      if (choice === 'go') { S.go[p]++; S.scoreAtGo[p] = det.total; if (p === 'ai') gos++; }
      else { S.over = true; S.overReason = 'stop'; S.winner = p; S.result = MATGO.settle(S, p, 'stop', { nagariMult: 1 }); }
    };
    const endTurn = p => { askGoStop(p); if (!S.over) S.turn = other(p); };
    let guard = 0;
    while (!S.over && guard++ < 900) {
      if (S.pending) {
        const pend = S.pending, p = pend.p;
        if (pend.kind === 'chongtong') {
          const stc = MATGO.resolveChongtong(S, p === 'ai' ? DOSA_AI.chooseChongtong(S, p, lv) : MATGO.aiChongtong(S, p, 'hard'));
          if (S.over) break;
          if (stc.endTurn) endTurn(p);
          continue;
        }
        if (pend.kind === 'gukjin') {
          MATGO.resolveGukjin(S, p === 'ai' ? DOSA_AI.chooseGukjin(S, p, lv) : MATGO.aiGukjinMode(S, p, 'hard'));
        } else {
          const c = p === 'ai' ? DOSA_AI.choosePick(S, p, pend.cards, lv) : MATGO.aiPendingPick(S, p, pend.cards);
          if (p === 'ai' && !c) illegal++;
          MATGO.resolvePick(S, c ? c.id : undefined);
        }
        if (S.over) break;
        if (S.pending) continue;
        endTurn(p);
        continue;
      }
      const p = S.turn;
      if (!hasPlayable(S, p)) {
        const o = other(p);
        if (!hasPlayable(S, o)) { S.over = true; S.overReason = 'exhaust'; break; }
        S.turn = o; continue;
      }
      let act = null;
      if (p === 'ai') {
        const t0 = performance.now();
        const mv = DOSA_AI.chooseAction(S, p, lv);
        const dt = performance.now() - t0;
        lat.push(dt); moves++; if (!mv) illegal++;
        act = mv ? { type: mv.type, id: mv.id, month: mv.month, pick: mv.pick } : null;
      } else {
        act = MATGO.aiAction(S, p, 'hard');
      }
      if (!act) { illegal++; break; }
      const before = MATGO.totalCards(S);
      const res = MATGO.play(S, p, act, { autoPick: cc => p === 'ai' ? DOSA_AI.choosePick(S, p, cc, lv) : MATGO.aiPendingPick(S, p, cc) });
      if (!res.events.length && !res.pending) { illegal++; break; }
      if (before !== MATGO.totalCards(S)) bad++;
      if (res.pending) continue;
      if (res.endTurn) endTurn(p);
    }
    if (!S.over) { S.over = true; S.overReason = 'guard'; }
    if (MATGO.totalCards(S) !== 50) bad++;
    if (S.winner === 'ai') w++; else if (S.winner === 'me') l++; else d++;
  }
  for (let i = 1; i <= G; i++) playOne(90000 + i * 991 + lv * 13);
  const s = lat.slice().sort((a, b) => a - b);
  const q = t => s.length ? Math.round(s[Math.min(s.length - 1, Math.max(0, Math.ceil(t * s.length) - 1))] * 100) / 100 : 0;
  const sum = lat.reduce((a, b) => a + b, 0);
  return {
    lv: lv, games: G, throttle: throttle, wins: w, losses: l, draws: d,
    winRate: (w + l) ? Math.round(w / (w + l) * 1000) / 10 : 0,
    avgMs: moves ? Math.round(sum / moves * 100) / 100 : 0,
    p50: q(0.5), p95: q(0.95), p99: q(0.99), maxMs: Math.round((s[s.length - 1] || 0) * 100) / 100,
    over50: lat.filter(x => x > 50).length, over100: lat.filter(x => x > 100).length,
    moves: moves, illegal: illegal, bad: bad, gos: gos,
    tune: JSON.parse(JSON.stringify(DOSA_AI._internals.tune || {}))
  };
}"""


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


socketserver.TCPServer.allow_reuse_address = True
httpd = socketserver.TCPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()

fails = []


def main():
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage'])
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=3)
        page = ctx.new_page()
        errs = []
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        page.goto('http://127.0.0.1:%d/index.html' % PORT, wait_until='load')
        page.wait_for_function('() => typeof DOSA_AI !== "undefined" && typeof MATGO !== "undefined"')
        if TUNE:
            page.evaluate("t => { const tune = DOSA_AI._internals.tune; t.split(',').forEach(kv => { const [k, v] = kv.split('='); if (!(k in tune)) throw new Error('tune 키 없음: ' + k); tune[k] = Number(v); }); }", TUNE)
            print('  [tune override] ' + TUNE)
        if THROTTLE > 1:
            cdp = ctx.new_cdp_session(page)
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': THROTTLE})
        rows = []
        for lv in (2, 3):
            r = page.evaluate(HARNESS, {'games': GAMES, 'lv': lv, 'throttle': THROTTLE})
            rows.append(r)
            print('  Lv.%d 브라우저 — %d승 %d패 %d무 · 승률 %.1f%% · 평균 %.2fms/수 · p95 %.2f / p99 %.2f · 최대 %.2fms · 50ms↑ %d · 100ms↑ %d · 불법 %d · 50장밖 %d'
                  % (lv, r['wins'], r['losses'], r['draws'], r['winRate'], r['avgMs'], r['p95'], r['p99'],
                     r['maxMs'], r['over50'], r['over100'], r['illegal'], r['bad']))
        tune = rows[0].get('tune', {})
        print('  [tune] ' + json.dumps(tune, ensure_ascii=False) + ('  (CPU x%.1f)' % THROTTLE if THROTTLE > 1 else ''))
        # 판정 — 최종 Lv.3 행
        r3 = rows[-1]
        capMs = max(tune.get('midMs', 0), tune.get('fullMs', 0)) * THROTTLE + 30
        if r3['illegal'] or r3['bad']:
            fails.append('Lv.3 불법수/50장 불변식 위반: illegal=%d bad=%d' % (r3['illegal'], r3['bad']))
        if r3['maxMs'] > capMs:
            fails.append('Lv.3 최대 지연 %.1fms > 캡 여유 %.0fms' % (r3['maxMs'], capMs))
        if not THROTTLE > 1 and r3['avgMs'] > 30:
            fails.append('Lv.3 평균 %.2fms > 30ms' % r3['avgMs'])
        if errs:
            fails.append('콘솔 에러: ' + ' | '.join(errs[:3]))
        browser.close()
    print('==== DOSA BROWSER PERF', 'PASS' if not fails else 'FAIL', '(' + str(len(fails)) + ' fails) ====')
    for f in fails:
        print('  ✗ ' + f)


if __name__ == '__main__':
    main()
