import {TEAMS,TEAM_ANGLE} from '../tournament/teams.js';
import {buildTour} from './world.js';

const $=s=>document.querySelector(s);
const main=$('main'),canvas=$('#world'),menu=$('#menu'),links=$('#links'),panel=$('dialog');
const params=new URLSearchParams(location.search),local=location.protocol==='file:';
const views=['floor','duo','gear','seat','prize'];
const order=TEAMS.map((_,i)=>i).sort((a,b)=>TEAM_ANGLE[a]-TEAM_ANGLE[b]);
const locked=TEAMS.filter(t=>t.confirmed).length;
const side=i=>(i<5?'Left':'Right')+' · '+['Rear','Rear middle','Center','Front middle','Front'][i%5];
const status=i=>TEAMS[i].confirmed?'Duo confirmed':TEAMS[i].seats.filter(Boolean).length?'One open seat':'Two open seats';
const players=i=>TEAMS[i].seats.some(Boolean)?TEAMS[i].seats.map(s=>s||'Open').join('  /  '):'Two open seats';
const touch=matchMedia('(pointer:coarse)').matches;
let world,view='floor',chosen=4,hot=-1,prior='floor',limited=false;
let paused=params.has('reduced')||matchMedia('(prefers-reduced-motion:reduce)').matches;
const isDesk=()=>['duo','gear','seat'].includes(view);
const announce=s=>$('output').textContent=s;
function info(i){
 const current=i>=0&&view!=='prize';
 main.dataset.locked=!!(current&&TEAMS[i].confirmed);
 $('#eyebrow span').textContent=current?status(i):view==='prize'?'Higher Rank':'Invite only';
 const title=current?side(i).split(' · ').reverse():view==='prize'?['Championship','Trophy']:['Zero Build','Duos'];
 if(current&&view==='seat')title.splice(0,2,'Player','POV');
 if(current&&view==='gear')title.splice(0,2,'Stage','Headset');
 const accent=document.createElement('span');accent.textContent=title[1];
 $('h1').replaceChildren(title[0]+' ',accent);
 const instructions=touch?'Swipe to switch duos':'Scroll to switch duos';
 const roster=current&&TEAMS[i].seats.some(Boolean)?players(i):instructions;
 $('#info').textContent=current?(view==='gear'||view==='seat'?side(i):roster):view==='prize'?'Ten duos. One trophy.':locked+' confirmed   ·   '+(TEAMS.length-locked)+' open';
}
function paint(){
 main.dataset.view=view;
 const desk=isDesk(),floor=view==='floor',cup=view==='prize';
 $('#back').hidden=floor;
 $('#back span').textContent=({gear:'Back to duo',seat:'Back to duo',prize:'Back to '+({floor:'arena',duo:'duo',gear:'headset',seat:'player view'}[prior])})[view]||'Back to arena';
 $('#strip').hidden=!desk;
 $('#guide').hidden=!floor&&!cup;
 $('#guide span').textContent=cup?'Drag to rotate':touch?'Drag to rotate · Tap a duo':'Scroll or drag to rotate';
 $('#detail').hidden=view!=='duo';
 $('#advance').textContent=({floor:'Explore duos',duo:'Take a seat',gear:'Take a seat',seat:'See trophy',prize:'Back to arena'})[view];
 $('#advance').hidden=cup&&prior==='floor';
 $('#pause').textContent=paused?'Resume motion':'Pause motion';
 $('#trophy').hidden=cup||limited;
 $('#recenter').hidden=limited;
 for(const e of $('#dial').children)e.classList.toggle('current',+e.dataset.i===chosen);
 for(const e of $('#list').children)e.setAttribute('aria-current',String(desk&&+e.dataset.i===chosen));
 info(desk?chosen:-1);
 announce($('h1').innerText+' '+$('#info').textContent);
}
function navigate(n,i=chosen,method='push',first=false){
 if(limited)return;
 if(n==='prize'&&view!=='prize')prior=view;
 chosen=i;hot=-1;view=n;paint();
 world?.set(view,chosen,paused,first);
 if(local||!method)return;
 const u=new URL(location.href);
 if(view==='floor')u.searchParams.delete('view');else u.searchParams.set('view',view);
 if(isDesk())u.searchParams.set('pair',chosen+1);else u.searchParams.delete('pair');
 history[method+'State']({chosen,prior},'',u);
}
function route(first=false){
 const u=new URLSearchParams(location.search),q=u.get('view');
 const i=Number(u.get('pair'))-1;
 const next=views.includes(q)?q:'floor';
 navigate(next,TEAMS[i]?i:history.state?.chosen??4,null,first);
 if(next==='prize'){prior=history.state?.prior||'floor';paint()}
}
function step(d){
 if(limited)return;
 if(view==='prize'){world?.orbit(d*.63);return}
 const from=hot>=0?hot:chosen;
 const i=order[(order.indexOf(from)+d+order.length)%order.length];
 navigate(view==='floor'?'duo':view,i,isDesk()?'replace':'push');
}
function back(){
 if(view==='floor')return;
 navigate(view==='prize'?prior:view==='gear'||view==='seat'?'duo':'floor');
}
function advance(){
 if(view==='floor')navigate('duo',hot>=0?hot:world?.nearest()??chosen);
 else navigate(view==='seat'?'prize':view==='prize'?'floor':'seat');
}
function pick(i){
 if(view==='prize')return back();
 if(i===-2)return navigate('prize');
 if(view==='floor'){if(i>=0)navigate('duo',i);return}
 if(view==='duo'&&i===-3)return navigate('gear');
 if(view==='seat'){navigate('duo');return}
 advance();
}
function select(i){
 if(view!=='floor'||hot===i)return;
 hot=i;world?.hover(i);info(i);
}
function close(){links.hidden=true;menu.setAttribute('aria-expanded','false')}
menu.onclick=()=>{const open=links.hidden;links.hidden=!open;menu.setAttribute('aria-expanded',String(open))};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#links,#menu'))close()});
$('#back').onclick=back;
$('#advance').onclick=advance;
$('#detail').onclick=()=>navigate('gear');
$('#prev').onclick=()=>step(-1);
$('#next').onclick=()=>step(1);
$('#recenter').onclick=()=>{close();navigate('floor',4,'replace');world?.center()};
$('#trophy').onclick=()=>{close();navigate('prize')};
$('#pause').onclick=()=>{paused=!paused;close();navigate(view,chosen,null)};
$('#share').hidden=local;
$('#share').onclick=async()=>{
 close();
 try{
   if(navigator.share)await navigator.share({url:location.href,title:document.title});
   else{await navigator.clipboard.writeText(location.href);notify('Link copied')}
 }catch(e){if(e.name!=='AbortError')window.prompt('Share this link',location.href)}
};
let timer;
function notify(s){
 clearTimeout(timer);const out=$('output');announce(s);out.classList.add('show');timer=setTimeout(()=>out.classList.remove('show'),1800)
}
$('#expand').hidden=!document.fullscreenEnabled;
$('#expand').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await main.requestFullscreen()}
 catch{notify('Full screen is unavailable in this browser.')}
};
document.onfullscreenchange=()=>$('#expand').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen');
for(const i of order){
 const b=document.createElement('button'),tag=document.createElement('span'),mark=document.createElement('i');
 mark.dataset.i=b.dataset.i=i;tag.textContent=status(i);
 b.append(side(i),tag);
 b.setAttribute('aria-label',side(i)+', '+status(i)+', '+players(i));
 if(TEAMS[i].confirmed)mark.className=b.className='locked';
 b.onclick=()=>{if(!limited){panel.close();navigate('duo',i)}};
 $('#dial').append(mark);$('#list').append(b)
}
for(const button of document.querySelectorAll('.lineup'))button.onclick=()=>{close();panel.showModal()};
$('#close').onclick=()=>panel.close();
panel.onclick=e=>{const r=panel.getBoundingClientRect();if(e.target===panel&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))panel.close()};
let last=0,dist=0,latched=false;
addEventListener('wheel',e=>{
 if(!world||panel.open||!links.hidden||limited||e.ctrlKey)return;
 const d=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?32:1);
 if(!isDesk()){select(-1);world.orbit(Math.max(-.55,Math.min(.55,d*.0034)));return}
 const t=performance.now();
 if(t-last>220){dist=0;latched=false}
 last=t;
 if(latched)return;
 dist+=d;
 if(Math.abs(dist)>37){latched=true;step(Math.sign(dist))}
},{passive:true});
let drag=null,pinch=0;
const pointers=new Map();
function spread(){const [a,b]=[...pointers.values()];return Math.hypot(a.x-b.x,a.y-b.y)}
canvas.onpointerdown=e=>{
 if(!world||e.button!==0||limited||main.getAttribute('aria-busy')==='true')return;
 canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);
 if(pointers.size===2){drag=null;pinch=spread();return}
 drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,held:false,id:e.pointerId};
};
canvas.onpointermove=e=>{
 if(!world||limited)return;
 if(pointers.has(e.pointerId))pointers.set(e.pointerId,e);
 if(pointers.size>1){
   const next=spread();
   if(view==='floor'&&pinch&&next)world.scale(pinch/next);
   pinch=next;return
 }
 if(drag){
   if(drag.id!==e.pointerId)return;
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
   if(Math.hypot(dx,dy)>7)drag.held=true;
   if(drag.held){
     select(-1);
     if(!isDesk())world.orbit((drag.px-e.clientX)*5.2/innerWidth,(e.clientY-drag.py)*7/innerHeight,true);
     else world.look(-dx/innerWidth,dy/innerHeight);
   }
   drag.px=e.clientX;drag.py=e.clientY;
 }else if(e.pointerType!=='touch'){
   const i=world.hit(e.clientX,e.clientY);
   canvas.style.cursor=i===-1?'grab':'pointer';select(i);
   if(isDesk())world.look(.72*(e.clientX/innerWidth-.5),.55*(.5-e.clientY/innerHeight));
 }
};
canvas.onpointerleave=()=>{if(!drag){select(-1);world?.look(0,0)}};
canvas.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null;world?.look(0,0)};
canvas.onpointerup=e=>{
 pointers.delete(e.pointerId);
 if(!drag||drag.id!==e.pointerId)return;
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y,tap=!drag.held&&Math.hypot(dx,dy)<10;
 drag=null;
 if(tap)return pick(world.hit(e.clientX,e.clientY));
 world.look(0,0);
 if(isDesk()){
   if(Math.abs(dx)>Math.max(45,Math.abs(dy)*1.22))step(dx<0?1:-1);
   else if(dy>74&&dy>Math.abs(dx)*1.25)back()
 }
};
addEventListener('keydown',e=>{
 if(panel.open||e.altKey||e.metaKey||e.ctrlKey||limited)return;
 if(!links.hidden){if(e.key==='Escape'){close();menu.focus()}return}
 if(e.key==='Escape'||e.key==='ArrowUp')back();
 else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){if(!e.repeat)step(e.key==='ArrowLeft'?-1:1)}
 else if(e.key==='ArrowDown'||(e.key==='Enter'&&e.target===document.body))advance();
 else return;
 e.preventDefault()
});
function ready(){main.setAttribute('aria-busy','false')}
function failed(e){
 console.warn('Arena rendering unavailable',e);
 limited=true;world=null;main.classList.add('limited');
 $('#fallback').hidden=false;$('#pause').hidden=true;
 for(const b of $('#list').children){b.disabled=true;b.querySelector('span').textContent=players(+b.dataset.i)}
 ready();paint();
}
addEventListener('popstate',()=>route());
route();
buildTour(canvas,params,{ready,failed}).then(w=>{if(!limited){world=w;world.set(view,chosen,paused,true)}}).catch(failed);
