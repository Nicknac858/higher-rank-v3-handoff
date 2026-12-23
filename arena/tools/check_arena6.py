"""Verify V6 with real local WebGL frames. CHROME=/path/to/chrome python3 tools/check_arena6.py dist [--phone] [--public] [--shots dir]"""
from pathlib import Path
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import os,sys
root=Path(sys.argv[1]).resolve()
phone='--phone' in sys.argv
errors=[]
if '--public' in sys.argv:
 for file in root.rglob('*'):
  if file.suffix not in ('.js','.html'):continue
  s=file.read_text().lower()
  for word in ['mailto:','/api/invites','<form','@higherrankmedia','request an invite','vercel.app']:
   assert word not in s,(file,word)
 print('PASS public copy has no form or submission endpoint')
def route(r):
 u=urlparse(r.request.url)
 f=(root/u.path.lstrip('/')).resolve()
 if u.hostname=='arena.test' and root in f.parents and f.is_file():r.fulfill(path=f)
 else:r.abort()
def scene(q):
 pg=b.new_page(viewport={'width':390 if phone else 1240,'height':844 if phone else 720},has_touch=phone,is_mobile=phone)
 pg.route('**/*',route)
 pg.on('pageerror',lambda e: errors.append(str(e)))
 pg.on('console',lambda e:errors.append(e.text[:240]) if e.type=='error' else None)
 pg.set_default_timeout(120000)
 pg.goto('https://arena.test/arena.html?'+q)
 pg.wait_for_selector('main[aria-busy=false]')
 pg.evaluate('async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))}')
 return pg
def shot(name):
 if '--shots' not in sys.argv:return
 d=Path(sys.argv[sys.argv.index('--shots')+1]);d.mkdir(exist_ok=True,parents=True)
 pg.screenshot(path=d/(name+'.jpg'),quality=95)
def advance(ms=2900):
 pg.evaluate('n=>__tour.advance(n)',ms)
 return pg.evaluate('__tour.frame()')
def tap(pt):
 (pg.touchscreen.tap if phone else pg.mouse.click)(*pt)
def check(v,i=None):
 frame=advance()
 assert frame['view']==v,(v,frame)
 if i!=None:
  assert frame['selected']==i,(i,frame['selected'])
  if v in ['duo','seat','gear']:
   name='TEAM %02d'%(i+1)
   assert name in pg.locator('h1' if v=='duo' else '#info').inner_text().upper(),name
 return frame
def visible():
 return pg.evaluate("""()=>{const r=['header','h1','#back','#strip','#actions','#info','#eyebrow'];
 const a=r.map(s=>[s,document.querySelector(s).getBoundingClientRect()]).filter(x=>x[1].width>0&&x[1].height>0);
 const errs=[];
 for(const [k,b] of a){
 if(b.left<-2||b.right>innerWidth+2||b.top<0||b.bottom>innerHeight+2)errs.push(k+' clipped');
 for(const [j,c] of a)if(k<j&&c.x<b.right-2&&b.x<c.right-2&&c.y<b.bottom-2&&b.y<c.bottom-2)errs.push([j,k]);
 }
 return errs}""")
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),headless=True,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--enable-webgl'])
 pg=scene('test&q='+('mid' if phone else 'high')+'&dpr='+('1' if '--shots' in sys.argv else '.42'))
 assert not pg.locator('main.limited').count(),errors
 start=pg.evaluate('__tour.frame().camera')
 mid=advance(750)['camera']
 first=check('floor')
 assert start!=mid and mid!=first['camera']
 assert not pg.get_by_text('Cinematic',exact=True).count() and not pg.locator('#switch').count()
 print('PASS automatic continuous arrival',start,mid,first['camera'])
 shot('floor')
 hit=pg.evaluate('()=>__tour.frame().seats.map(g=>g.map(([x,y])=>__tour.hit(x,y)))')
 print('Seat ray hits',hit)
 assert hit==[[i,i] for i in range(10)]
 assert not visible(),visible()
 tap(first['seats'][4][0])
 duo=check('duo',4)
 assert not visible(),visible()
 shot('duo')
 tap(duo['gear'])
 check('gear',4)
 shot('gear')
 pg.locator('#advance').click()
 check('seat',4)
 shot('seat')
 pg.locator('#advance').click()
 check('prize',4)
 assert not visible(),visible()
 shot('prize')
 print('PASS click or tap chair, headset, player view and trophy')
 pg.locator('#back').click()
 check('seat',4)
 pg.keyboard.press('Escape');check('duo',4)
 if phone:
  c=pg.context.new_cdp_session(pg)
  for x in [301,248,158,89]:
   c.send('Input.dispatchTouchEvent',{'type':'touchStart' if x==301 else 'touchMove','touchPoints':[{'x':x,'y':455}]})
  c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
 else:
  pg.evaluate("()=>{for(let n=0;n<23;n++)window.dispatchEvent(new WheelEvent('wheel',{deltaY:90}))}")
 turn=advance(434)
 nextshot=check('duo',9)
 shot('ten')
 assert turn['camera']!=nextshot['camera'] and turn['camera']!=duo['camera']
 pg.locator('#prev').click();check('duo',4)
 pg.locator('#next').click();check('duo',9)
 print('PASS one neighbouring duo per gesture and both navigation buttons')
 pg.locator('header .lineup').click()
 assert pg.locator('#list button').count()==10
 assert [t.split('\n')[0] for t in pg.locator('#list button').all_inner_texts()]==['Team %02d'%j for j in range(1,11)]
 shot('lineup')
 pg.locator('#list button[data-i="0"]').click()
 check('duo',0)
 assert 'pair=1' in pg.url and pg.locator('main').get_attribute('data-locked')=='true'
 pg.locator('#back').click()
 before=check('floor')
 pg.mouse.move(140,345);pg.mouse.down();pg.mouse.move(290,369);pg.mouse.up()
 after=check('floor')
 assert before['camera']!=after['camera']
 pg.evaluate("window.dispatchEvent(new WheelEvent('wheel',{deltaY:120}))")
 assert check('floor')['camera']!=after['camera']
 print('PASS roster, deep link, status, back, drag and wheel orbit')
 pg.close()
 pg=scene('nogl')
 assert pg.locator('#fallback').is_visible()
 pg.locator('header .lineup').click()
 assert pg.locator('#list button').count()==10
 print('PASS lineup available without WebGL 2')
 assert not errors,errors
 b.close()
