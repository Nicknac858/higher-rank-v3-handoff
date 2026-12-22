"""Run CHROME=/path/to/chrome python3 tools/check_lineup.py dist [--public] [--render]."""
import os,sys,threading,http.server,functools
from playwright.sync_api import sync_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=sys.argv[1]))
threading.Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)+'/tournament.html?lineup'
public='--public' in sys.argv
errors=[]
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/google-chrome'),headless=True,
        args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'])
    def new_page(w,h):
        pg=b.new_page(viewport={'width':w,'height':h},has_touch=w<850,is_mobile=w<850)
        pg.set_default_timeout(12000)
        pg.on('pageerror',lambda e:errors.append(str(e)))
        pg.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' else None)
        return pg
    for w,h in [(1440,900),(1366,768),(1024,768),(900,900),(844,390),(667,375),(390,844),(320,568),(375,667),(360,740),(768,1024)]:
        page=new_page(w,h)
        page.goto(base+'&nogl&reduced')
        page.wait_for_selector('.card')
        assert page.locator('.card').count()==10
        assert page.locator('.card.confirmed').count()==4
        assert page.locator('.number').inner_text()=='05'
        assert not page.is_visible('.gate') and not page.is_visible('.preparing')
        if public:
            assert page.locator('form,.invite-open,[href^="mailto:"]').count()==0
        def fits():
            return page.evaluate("""()=>[...document.querySelectorAll('.card,.drop,.visit,.availability,.handles,.lineup h2')].every(el=>{
              const r=el.getBoundingClientRect();
              return r.top>=0 && r.left>=0 && r.right<=innerWidth+1 && r.bottom<=innerHeight+1 &&
                (!el.matches('.availability,.handles')||el.scrollWidth<=el.clientWidth+1) &&
                (!el.matches('button')||document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el)
            })""")
        assert fits(),('open layout',w,h)
        if w<850:
            page.locator('.card').nth(1).tap()
        else:
            page.locator('.card').nth(1).hover()
        assert page.locator('.number').inner_text()=='02',('preview',w)
        assert fits(),('confirmed layout',w,h)
        if w==390:
            cdp=page.context.new_cdp_session(page)
            for action,x in [('touchStart',300),('touchMove',200),('touchMove',115),('touchEnd',0)]:
                cdp.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':[{'x':x,'y':330}] if x else []})
            assert page.locator('.number').inner_text()=='03'
        page.click('.visit')
        assert page.is_visible('.team-view') and 'station=0' in page.url
        page.click('.team-view .back-grid')
        page.wait_for_selector('.card')
        assert 'station=' not in page.url
        if w in [1440,390]:
            for i in range(10):
                page.locator('.card').nth(i).focus()
                page.keyboard.press('Enter')
                assert 'station='+str(i+1).zfill(2) in page.url
                if i==4:
                    page.click('.share-open')
                    page.wait_for_selector('#share .save')
                    assert page.locator('#share .url').input_value().endswith('tournament.html?station=05')
                    page.keyboard.press('Escape')
                page.keyboard.press('Escape')
                page.wait_for_selector('.card')
                assert page.locator('.number').inner_text()==str(i+1).zfill(2)
            page.click('.drop')
            page.click('.drop-view .back-grid')
            page.wait_for_selector('.card')
        page.close()
        print('PASS',w,h,flush=True)
    if '--render' in sys.argv:
        pg=new_page(880,550)
        pg.set_default_timeout(120000)
        pg.goto(base+'&test&dpr=.4&msaa=0&q=light')
        pg.wait_for_function('window.__hrReady')
        def frame(seq):
            return pg.evaluate('''s=>{__hr.renderAt({seq:s,frames:1});return __hr.frame()}''',seq)
        start=frame(8)
        pg.wait_for_selector('.visit')
        assert start['selected']==4 and not pg.is_visible('.gate') and not pg.is_visible('.preparing')
        pg.click('.visit')
        middle=frame(8.68)
        end=frame(9.6)
        assert start['position'][1]>middle['position'][1]>end['position'][1]
        assert end['hot'][4]>start['hot'][4] and end['wash']>start['wash']
        assert pg.is_visible('.five-hero')
        pg.click('.all-teams')
        frame(11.5)
        pg.locator('.card').nth(2).hover()
        assert frame(12)['selected']==2
        pg.click('.visit')
        assert frame(14)['hot'][2]>0
        assert pg.locator('.team-view h3').inner_text().lower()=='team 3'
        print('PASS angled camera, station light, return and second selection')
    b.close()
    assert not errors,errors
finally:
    server.shutdown()
