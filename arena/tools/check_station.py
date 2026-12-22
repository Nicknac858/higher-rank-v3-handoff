"""Regression checks for V4. Usage: CHROME=/path/to/chrome python3 tools/check_station.py dist [output-folder]"""
import os, sys, socket, subprocess, time, json, pathlib
from playwright.sync_api import sync_playwright
out=pathlib.Path(sys.argv[2]) if len(sys.argv)>2 else None
if out: out.mkdir(exist_ok=True,parents=True)
with socket.socket() as sock:
    sock.bind(('127.0.0.1',0))
    port=sock.getsockname()[1]
root=f'http://127.0.0.1:{port}'
server=subprocess.Popen([sys.executable,'-m','http.server',str(port),'--directory',sys.argv[1],'--bind','127.0.0.1'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
time.sleep(.7)
def check(name, condition):
    assert condition, name
    print('PASS',name,flush=True)
def snap(pg,name):
    if out: pg.screenshot(path=str(out/(name+'.png')))
def mock(route):
    data=route.request.post_data_json
    assert data['station']==5 and data['duo']=='solo'
    route.fulfill(status=201,json={'received':True,'receipt':data['receipt']})
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/google-chrome'),headless=True)
    ctx=b.new_context(viewport={'width':384,'height':824},is_mobile=True,has_touch=True,reduced_motion='reduce',permissions=['clipboard-write','clipboard-read'])
    pg=ctx.new_page()
    pg.set_default_timeout(15000)
    errors=[]
    pg.on('pageerror',lambda e: errors.append(str(e)))
    pg.goto(root+'/tournament.html?station=05&nogl&reduced')
    pg.wait_for_selector('.invite-open')
    check('direct link bypasses intro',not pg.is_visible('.gate') and pg.is_visible('.five-hero'))
    for w,h in [(384,824),(360,740),(320,568),(428,926),(844,390),(667,375),(768,1024),(1024,768),(1536,864)]:
        pg.set_viewport_size({'width':w,'height':h})
        pg.wait_for_timeout(280)
        snap(pg,f'layout-{w}')
        check(f'{w}x{h} hit targets',pg.evaluate("""()=>['.invite-open','.share-open','.all-teams','.team-prev','.team-next'].every(s=>{
          const el=document.querySelector(s), r=el.getBoundingClientRect();
          return r.left>=0 && r.right<=innerWidth+.5 && r.bottom<=innerHeight+.5 && r.top>=0 &&
            el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))})"""))
    pg.set_viewport_size({'width':384,'height':824})
    pg.click('.share-open')
    pg.wait_for_selector('.save')
    snap(pg,'share')
    pg.click('.copy')
    clean=pg.evaluate('navigator.clipboard.readText()')
    check('clean shared URL',clean==root+'/tournament.html?station=05')
    with pg.expect_download() as saved:
        pg.click('.save')
    raw=saved.value.path().read_bytes()
    check('1080x1920 PNG',raw[:4]==b'\x89PNG' and int.from_bytes(raw[16:20],'big')==1080 and int.from_bytes(raw[20:24],'big')==1920)
    if out: (out/'card.png').write_bytes(raw)
    pg.keyboard.press('Escape')
    check('Escape closes modal only',pg.is_visible('.invite-open') and not pg.is_visible('#share'))
    other=b.new_context(viewport={'width':412,'height':915},is_mobile=True,has_touch=True)
    visitor=other.new_page()
    visitor.goto(clean)
    visitor.wait_for_selector('.invite-open',timeout=15000)
    check('second phone context opens Station 05',visitor.is_visible('.five-hero'))
    other.close()
    pg.click('.invite-open')
    snap(pg,'invite')
    pg.fill('[name=handle]','Player test')
    pg.keyboard.press('ArrowRight')
    pg.locator('[value=solo]').check()
    pg.fill('[name=email]','test@example.invalid')
    check('navigation locked in form',pg.is_visible('.five-hero') and 'test%40example.invalid' in pg.get_attribute('.email-backup','href'))
    pg.route('**/api/invites',lambda route:route.fulfill(status=503,body='Unavailable'))
    pg.click('#request button')
    pg.wait_for_selector('#request .feedback:not(:empty)')
    check('failure keeps form and fallback',pg.is_visible('.email-backup') and not pg.is_visible('.receipt'))
    pg.unroute('**/api/invites')
    pg.route('**/api/invites',mock)
    pg.click('#request button')
    pg.wait_for_selector('.receipt')
    check('receipt after matching acknowledgement',not pg.is_visible('#request'))
    pg.click('.receipt .exit')
    pg.click('.all-teams')
    pg.wait_for_selector('.grid .card')
    check('all teams',len(pg.query_selector_all('.grid .card'))==10)
    pg.locator('.card').nth(4).click()
    pg.go_back()
    check('Back returns to grid',not pg.is_visible('.five-hero'))
    pg.go_forward()
    check('Forward reopens desk',pg.is_visible('.five-hero'))
    session=ctx.new_cdp_session(pg)
    for action,x in [('touchStart',300),('touchMove',180),('touchMove',100),('touchEnd',0)]:
        session.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':[{'x':x,'y':320}] if x else []})
    pg.wait_for_timeout(800)
    check('one swipe moves one position around stage',pg.inner_text('.team-view h3').lower()=='team 10')
    pg.keyboard.press('Escape')
    check('Escape returns to grid in fallback',not pg.is_visible('.team-view'))
    check('no page errors',not errors)
    b.close()
finally:
    server.terminate()
