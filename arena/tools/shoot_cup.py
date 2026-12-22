"""Close-ups of the trophy without the page words. usage: python3 -I tools/shoot_cup.py <dist> <out> [query]"""
import sys, os, time, subprocess, socket
from playwright.sync_api import sync_playwright
dist, out = sys.argv[1], sys.argv[2]
extra = sys.argv[3] if len(sys.argv) > 3 else ''
os.makedirs(out, exist_ok=True)
s = socket.socket(); s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]; s.close()
srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '--bind', '127.0.0.1', '--directory', dist], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome', headless=True, args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-webgl'])
        pg = b.new_context(viewport={'width': 1280, 'height': 720}).new_page()
        pg.set_default_timeout(600000)
        pg.on('pageerror', lambda e: print('PAGEERROR', e))
        pg.on('console', lambda m: print('CONSOLE', m.text[:300]) if m.type == 'error' else None)
        pg.goto(f'http://127.0.0.1:{port}/tournament.html?test&msaa=0{extra}', wait_until='load')
        pg.wait_for_function('window.__hrReady === true')
        pg.add_style_tag(content='.arena-ui, header, .gate, .skip-dive { display: none !important; }')
        pg.evaluate('__hr.renderAt({ seq: 9, frames: 2 })')
        shots = [('close', '__hr.shot(0.35, 8.4, 4.4, [0, 3.2, 0], 40)', 12), ('close2', '__hr.shot(0.35, 5.2, 4.6, [0, 4.1, 0], 40)', 14.6), ('low', '__hr.shot(-0.5, 5.6, 2.2, [0, 3.6, 0], 44)', 13), ('wide', "__hr.view('stage')", 12)]
        for name, js, seq in shots:
            pg.evaluate(js)
            pg.evaluate(f'__hr.renderAt({{ seq: {seq}, frames: 3 }})')
            pg.screenshot(path=f'{out}/{name}.png')
        b.close()
finally:
    srv.terminate()
