import {pairs} from './map.js';
import {TEAMS,TEAM_ANGLE} from '../tournament/teams.js';
import {house} from './house.js';

const $=q=>document.querySelector(q),all=q=>[...document.querySelectorAll(q)];
const shell=$('main'),zones=$('#zones'),tabs=all('nav button'),shots=all('#frame img');
const params=new URLSearchParams(location.search);
const names=['floor','duo','seat','prize'];
const order=TEAMS.map((_,i)=>i).sort((a,b)=>TEAM_ANGLE[a]-TEAM_ANGLE[b]);
const confirmed=i=>!!TEAMS[i].confirmed;
const counts=[TEAMS.filter(t=>t.confirmed).length,TEAMS.filter(t=>!t.confirmed&&t.seats.includes(null)).length];
const side=i=>(i<5?'Left':'Right')+' · '+['rear','rear middle','center','front middle','front'][i%5];
const description=i=>confirmed(i)?'Duo confirmed':TEAMS[i].seats.filter(Boolean).length?'One open seat':'Two open seats';
const fine=matchMedia('(pointer:fine)').matches;
const houseLights=house($('#lighting'));
const gl=$('#world');
let paused=params.has('reduced')||matchMedia('(prefers-reduced-motion:reduce)').matches;
let mode=0,chosen=4,hot=-1,prior=0,live=false,tour,loading=false,timer,swiped=-Infinity;
const gold='#ffca6b',ice='#77e3ff';

for(const j of order){
  const light=document.createElement('i');
  light.classList.toggle('done',confirmed(j));
  light.dataset.pair=j;
  $('#dial').append(light);
}
function status(i=-1){
 const tiles=all('#summary .tile');
 tiles[0].hidden=i>=0&&!confirmed(i);
 tiles[1].hidden=i>=0&&confirmed(i);
 const roster=i<0?'':TEAMS[i].seats.filter(Boolean).join(' + ');
 const label=i<0?'':description(i);
 tiles[0].querySelector('span').textContent=i<0?counts[0]+' confirmed':label;
 tiles[1].querySelector('span').textContent=i<0?counts[1]+' open':label;
 const info=$('#detail');
 info.hidden=i<0;
 if(i>=0)info.textContent=side(i)+(roster?'  /  '+roster:'');
}
function beam(i){
 if(mode!==0)return;
 hot=i;status(i);
 if(i<0){$('#lamp').classList.remove('on');return}
 const [,x,y,r]=pairs[i],a=x*.64+304;
 $('#beamPath').setAttribute('d','M'+(a-17)+' -30 L'+(a+17)+' -30 L'+(x+r*.63)+' '+y+' L'+(x-r*.63)+' '+y+' Z');
 const oval=$('#spill');
 for(const [k,v] of Object.entries({cx:x,cy:y,rx:r,ry:r*.33}))oval.setAttribute(k,v);
 $('#center').setAttribute('stop-color',confirmed(i)?gold:ice);
 $('#end').setAttribute('stop-color',confirmed(i)?'#ffa84c':'#319bfa');
 $('#lamp').classList.add('on')
}
function makeButton(label,fn){
 const b=document.createElement('button');b.setAttribute('aria-label',label);b.onclick=()=>{if(performance.now()-swiped>350)fn()};zones.append(b);return b
}
function desk(i){
 const b=makeButton((confirmed(i)?'Confirmed duo':'Open duo')+', '+(i<5?'left':'right')+' side, '+['rear','rear middle','middle','front middle','front'][i%5],()=>{chosen=i;go(1)});
 b.className='area';b.dataset.desk=i;
 const p=pairs[i][0],a=[];for(let k=0;k<p.length;k+=2)a.push(p[k]/16.72+'% '+p[k+1]/9.41+'%');
 b.style.setProperty('--poly','polygon('+a.join(',')+')');
 b.onpointerenter=b.onfocus=()=>beam(i);
 b.onpointerleave=b.onblur=()=>{if(hot===i)beam(-1)}
}
function spot(name,x,y,w,h,dest){
 let b=makeButton(name,()=>go(dest));b.className='spot';
 Object.assign(b.style,{left:x/16.72+'%',top:y/9.41+'%',width:w/16.72+'%',height:h/9.41+'%'})
}
function message(text){
 clearTimeout(timer);$('#notice').textContent=text;$('#notice').hidden=false;
 timer=setTimeout(()=>$('#notice').hidden=true,3500);
}
function storePosition(method){
 if(location.protocol==='file:')return;
 const u=new URL(location.href);
 if(mode===0)u.searchParams.delete('view');
 else u.searchParams.set('view',names[mode]);
 if(mode===1||mode===2)u.searchParams.set('pair',String(chosen+1));
 else u.searchParams.delete('pair');
 if(live)u.searchParams.set('tour','1');else u.searchParams.delete('tour');
 history[method+'State']({prior,chosen},'',u);
}
function go(n,write='push'){
 if(n===3&&mode!==3)prior=mode;
 const old=mode;
 mode=n;hot=-1;
 shell.dataset.view=names[n];
 shell.classList.toggle('live',live);
 shell.classList.toggle('paused',paused);
 $('#pause').textContent=paused?'Resume motion':'Pause motion';
 $('#lamp').classList.remove('on');zones.replaceChildren();
 shots.forEach((img,j)=>{img.classList.toggle('active',j===n);img.setAttribute('aria-hidden',String(n!==j||live))});
 tabs.forEach((b,j)=>b.setAttribute('aria-pressed',String(n===j)));
 $('#trophyText').hidden=n!==3;
 $('#hint').hidden=n===3;
 $('#back').hidden=n!==3;
 $('#back span').textContent='Back to '+['arena','duo','player view'][prior];
 $('#switch').setAttribute('aria-pressed',String(live));
 $('#switch span').textContent=live?'Cinematic':'3D tour';
 $('#move').hidden=n===0||n===3;
 $('#dial').querySelectorAll('i').forEach(el=>el.classList.toggle('selected',Number(el.dataset.pair)===chosen));
 const touch=fine?'Click':'Tap';
 $('#hint span').textContent=live?['Drag to orbit · Pick a duo',touch+' the chairs to sit',touch+' the trophy',''][n]:
  ['Choose a pair of chairs',touch+' the headset to sit',touch+' the trophy',''][n];
 status(n===0||n===3?-1:chosen);
 if(!live){
  if(n===0){
   order.forEach(desk);spot('Inspect the trophy',743,138,220,410,3);
  }else if(n===1){
   spot('Take a seat with the headset',735,225,459,659,2);
   spot('Take a seat at the second chair',1271,277,362,634,2);
   spot('Inspect the trophy',342,102,214,327,3)
  }else if(n===2){
   spot('Inspect the trophy',734,119,257,366,3);
   spot('Return to the duo',0,626,330,262,1)
  }else{spot('Return to previous view',941,65,636,809,prior)}
 }
 houseLights(n,paused||live);
 tour?.set(live,n,chosen,paused);
 gl.setAttribute('aria-hidden',String(!live));
 $('output').textContent=tabs[n].textContent+' view. '+(n===1||n===2?side(chosen)+'. '+description(chosen)+'. ':'')+(n===3?$('#back span').textContent:$('#hint span').textContent);
 if(write)storePosition(old===n?'replace':write);
}
async function toggleTour(){
 if(loading||params.has('nogl'))return;
 if(live){live=false;go(mode,'replace');return}
 if(!tour){
  loading=true;
  $('#switch span').textContent='Loading 3D…';
  $('#switch').disabled=true;
  try{
   const {buildTour}=await import('./tour.js');
   tour=await buildTour(gl,params,{
    pick:(i)=>{if(i===-2)go(3);else if(mode===0&&i>=0){chosen=i;go(1)}else if(mode===1)go(2);else if(mode===3)go(prior)},
    hover:i=>{if(mode===0){hot=i;status(i)}},
    failed:()=>{live=false;tour=null;go(mode,'replace');message('3D paused. Cinematic cameras are available.')}
   });
  }catch(e){
   console.warn('3D unavailable',e);
   message('3D needs WebGL 2 and hardware acceleration. Cinematic cameras are available.');
   $('#switch span').textContent='3D tour';
   storePosition('replace');
   return;
  }finally{loading=false;$('#switch').disabled=false}
 }
 live=true;go(mode,'replace');
}
function step(d){
 if(mode===3)return;
 chosen=order[(order.indexOf(hot>=0?hot:chosen)+d+10)%10];
 if(mode===0){
  if(live){hot=chosen;status(chosen);tour.preview(chosen)}
  else zones.querySelector('[data-desk="'+chosen+'"]').focus();
 }else go(mode,'replace');
}
function closeMenu(){ $('#links').hidden=true;$('.menu').setAttribute('aria-expanded','false') }
$('.menu').onclick=()=>{
 const open=$('#links').hidden;
 $('#links').hidden=!open;
 $('.menu').setAttribute('aria-expanded',String(open))
};
document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside,.menu'))closeMenu()});
$('#pause').onclick=()=>{closeMenu();paused=!paused;go(mode,false)};
$('#share').onclick=async()=>{
 closeMenu();
 if(location.protocol==='file:'){message('Open the online preview to share a camera link.');return}
 try{
  if(navigator.share)await navigator.share({title:document.title,url:location.href});
  else{await navigator.clipboard.writeText(location.href);message('Link copied.')}
 }catch(e){if(e.name!=='AbortError')window.prompt('Copy your view link',location.href)}
};
tabs.forEach((b,i)=>b.onclick=()=>{if(i!==mode)go(i)});
$('#back').onclick=()=>go(prior);
$('#prev').onclick=()=>step(-1);
$('#next').onclick=()=>step(1);
$('#switch').onclick=toggleTour;
let at=0,sum=0,stepped=false;
addEventListener('wheel',e=>{
 if(![1,2].includes(mode)||e.ctrlKey||!$('#links').hidden)return;
 const t=performance.now();
 if(t-at>220){sum=0;stepped=false}
 at=t;
 if(stepped)return;
 sum+=(Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY)*(e.deltaMode?32:1);
 if(Math.abs(sum)>39){step(Math.sign(sum));stepped=true}
},{passive:true});
let start;
addEventListener('touchstart',e=>{
 start=e.touches.length===1&&[1,2].includes(mode)&&!e.target.closest('header,.tour')?e.touches[0]:null
},{passive:true});
addEventListener('touchend',e=>{
 if(!start)return;
 const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
 if(Math.abs(dx)>Math.max(42,Math.abs(dy)*1.3)){swiped=performance.now();step(dx<0?1:-1)}
 start=null;
},{passive:true});
addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return;
 if(!$('#links').hidden){
  if(e.key==='Escape'){closeMenu();$('.menu').focus()}
  return;
 }
 if(e.key==='Escape'){
  if(mode===0&&live)toggleTour();else go(mode===3?prior:mode===2?1:0)
 }else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  if(!e.repeat)step(e.key==='ArrowRight'?1:-1)
 }else if(e.key==='Enter'&&(e.target===document.body||live&&mode===0&&hot>=0)){
  if(mode===0&&hot>=0)chosen=hot;
  go(mode===3?prior:mode+1)
 }else return;
 e.preventDefault()
});
function route(){
 const u=new URL(location.href).searchParams;
 chosen=TEAMS[Number(u.get('pair'))-1]?Number(u.get('pair'))-1:history.state?.chosen??4;
 const view=names.indexOf(u.get('view'));
 live=Boolean(tour&&u.has('tour'));
 go(Math.max(0,view),false);
 if(u.has('tour')&&!live)toggleTour()
}
addEventListener('popstate',route);
if(params.has('nogl'))$('#switch').hidden=true;
if(location.protocol==='file:')$('#share').hidden=true;
route();
