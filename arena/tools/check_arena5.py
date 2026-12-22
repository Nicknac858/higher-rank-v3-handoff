"""Build verification with local responses only. Set CHROME to an installed Chromium browser.
Usage: python3 tools/check_arena5.py dist [--render] [--public] [--shots PATH]
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import os,sys
root=Path(sys.argv[1]).resolve()
def respond(route):
    url=urlparse(route.request.url)
    f=(root/url.path.lstrip('/')).resolve()
    if url.hostname!='arena.test' or root not in f.parents or not f.is_file():return route.abort()
    route.fulfill(path=f)
chairs=[[(581,344),(640,342)],[(391,367),(431,345)],[(234,397),(279,385)],[(202,462),(203,510)],[(439,648),(561,692)],[(1055,343),(1104,351)],[(1259,362),(1300,369)],[(1422,396),(1464,399)],[(1493,481),(1450,491)],[(1220,659),(1324,632)]]
def shot(s):
    if '--shots' not in sys.argv:return
    folder=Path(sys.argv[sys.argv.index('--shots')+1])
    folder.mkdir(exist_ok=True,parents=True)
    pg.screenshot(path=folder/(str(s)+'.jpg'),quality=93)
def page(w,h,query='',mobile=False):
    p=b.new_page(viewport={'width':w,'height':h},has_touch=mobile,is_mobile=mobile)
    p.route('**/*',respond)
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.on('console',lambda e: print(e.text[:500]) if e.type in ('error','warning') else None)
    p.set_default_timeout(150000 if '--render' in sys.argv else 5000)
    p.goto('https://arena.test/arena.html?'+query)
    p.wait_for_selector('main[data-view]')
    p.evaluate('async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))}')
    return p
def view():return pg.locator('main').get_attribute('data-view')
def act(i):
    pg.locator('nav button').nth(i).click()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'])
    errors=[]
    if '--render' in sys.argv:
        phone='--phone' in sys.argv
        pg=page(390 if phone else 1024,844 if phone else 576,'tour=1&test&q=light&dpr=.68&reduced',phone)
        pg.wait_for_function("window.__tour?.frame().count>0")
        print('3D active',pg.evaluate('__tour.frame()'))
        shot('stage')
        pts=pg.evaluate('__tour.frame().points')
        pg.mouse.move(165,300);pg.mouse.down();pg.mouse.move(240,301);pg.mouse.up()
        pg.wait_for_function('__tour.frame().count>1')
        assert pts!=pg.evaluate('__tour.frame().points')
        pt=pg.evaluate('__tour.frame().points[4]')
        pg.mouse.click(*pt)
        assert view()=='duo'
        for i,n in enumerate(['duo','seat','prize'],1):
            if i!=1:act(i)
            pg.wait_for_function('n=>__tour.frame().view===n',arg=i)
            pg.evaluate('__tour.sample(90)')
            shot('live-'+n)
            print(n,pg.evaluate('__tour.frame().camera'))
        pg.locator('#back').click();assert view()=='seat'
        pg.locator('#switch').click()
        assert not pg.locator('main.live').count()
        pg.close()
    else:
        if '--public' in sys.argv:
            for f in root.rglob('*'):
                if f.suffix in ('.js','.html'):
                    for s in ['mailto:','/api/invites','Request an invite','<form','@higherrankmedia.com']:
                        assert s not in f.read_text(),(f,s)
        for w,h in [(390,844),(667,375),(360,800),(320,568),(768,1024),(1440,900),(1920,1080),(1366,768),(1024,768),(844,390)]:
            mobile=w<1000
            pg=page(w,h,'reduced',mobile)
            assert pg.locator('#zones .area').count()==10
            assert not pg.get_by_text('View station').count()
            shot(str(w)+'-0')
            sels=[];empty=[]
            for i,pair in enumerate(chairs):
                for x,y in pair:sels.append([i,x,y])
            tested=pg.evaluate("""a=>{const r=document.querySelector('#frame').getBoundingClientRect();return a.map(([i,x,y])=>{let px=x*r.width/1672+r.left,py=y*r.height/941+r.top;return [i,document.elementFromPoint(px,py)?.closest('[data-desk]')?.dataset.desk,px,py]})}""",sels)
            for i,j,x,y in tested:
                assert str(i)==j,(w,h,i,j,x,y)
            for i,j,x,y in tested[::2]:
                if mobile:pg.touchscreen.tap(x,y)
                else:pg.mouse.click(x,y)
                assert view()=='duo' and 'pair='+str(i+1) in pg.url,(pg.url,i)
                assert pg.locator('.tile:visible').inner_text()==('Duo confirmed' if i<4 else 'Two open seats')
                if i==4:
                    shot(str(w)+'-1')
                    pg.get_by_role('button',name='Take a seat with the headset').click()
                    assert view()=='seat'
                    shot(str(w)+'-2')
                    pg.get_by_role('button',name='Inspect the trophy').click()
                    assert view()=='prize'
                    shot(str(w)+'-3')
                    pg.locator('#back').click()
                    assert view()=='seat'
                    pg.keyboard.press('Escape')
                    assert view()=='duo'
                    pg.locator('#next').click()
                    assert 'pair=10' in pg.url
                    pg.locator('#prev').click()
                    assert 'pair=5' in pg.url
                act(0)
            pg.keyboard.press('ArrowRight');pg.keyboard.press('Enter')
            assert view()=='duo'
            pg.go_back();assert view()=='floor'
            pg.locator('.menu').click();pg.locator('#pause').click()
            assert pg.locator('#pause').inner_text()=='Pause motion'
            assert not errors,errors
            print('PASS',w,h,'20 chair targets, 10 duos, status, headset, POV, trophy, controls and history')
            pg.close()
    assert not errors,errors
    b.close()
