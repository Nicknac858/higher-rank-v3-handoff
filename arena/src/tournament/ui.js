// Project real chair pairs onto one interactive map. The numbered targets stay
// still under the pointer while their lead lines follow the camera.
import * as THREE from 'three';
import { TEAMS } from './teams.js';

const two = n => String(n).padStart(2, '0');
const names = team => team.seats.filter(Boolean).join(' + ');
const status = team => team.confirmed ? 'Duo confirmed'
  : ['Two open seats', 'One open seat', 'Seats filled'][team.seats.filter(Boolean).length];
export function teamSummary(team) {
  return [names(team), status(team), !team.confirmed && 'Invite only'].filter(Boolean).join(' · ');
}

// Coordinates in the two reference renders. Only the still-image fallback
// uses the seat coordinates. Live rendering projects each world-space anchor.
const wideSeats = [[728,336],[600,371],[528,438],[558,561],[694,651],[1062,340],[1218,380],[1311,453],[1341,562],[1230,667]];
const tallSeats = [[151,364],[81,393],[32,443],[39,509],[90,559],[297,376],[360,416],[394,469],[369,530],[294,579]];
const marks = [[708,238],[568,270],[467,389],[455,526],[619,747],[1090,244],[1227,290],[1340,367],[1364,548],[1244,766]];
const vector = new THREE.Vector3();
const svg = 'http://www.w3.org/2000/svg';

export function buildGrid({ onHover, onPick, start }) {
  const area = document.querySelector('.lineup');
  const $ = sel => area.querySelector(sel);
  const list = $('.grid'), pin = $('.seat-pin'), visit = $('.visit');
  const confirmed = TEAMS.filter(t => t.confirmed).length;
  $('.locked').textContent = confirmed + ' confirmed';
  $('.open').textContent = TEAMS.filter(t => !t.confirmed && t.seats.includes(null)).length + ' open';
  let current = -1, tall = false, width, height, scale, ox, oy;
  let fallback = true;
  function choose(i) {
    if (!TEAMS[i] || i === current) return;
    current = i;
    const team = TEAMS[i];
    $('.number').textContent = pin.textContent = two(team.id);
    $('.handles').textContent = names(team) || 'Station';
    $('.availability').textContent = status(team);
    visit.setAttribute('aria-label','View station ' + two(team.id));
    entries.forEach(({button,lead,dot},j) => {
      button.setAttribute('aria-pressed',String(i === j));
      lead.classList.toggle('hot',i === j);
      dot.classList.toggle('hot',i === j);
    });
    onHover(i);
    if (fallback) locate();
  }

  const entries = TEAMS.map((team,i) => {
    const li = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = two(team.id);
    button.className = team.confirmed ? 'card confirmed' : 'card';
    button.setAttribute('aria-label', 'Station '+team.id+'. '+teamSummary(team));
    li.append(button);
    list.append(li);
    const desk = document.createElement('span');
    desk.className = 'desk-target';
    $('.desks').append(desk);
    for (const node of [button,desk]) {
      node.addEventListener('pointerenter', e => { if (e.pointerType==='mouse') choose(i); });
      node.addEventListener('click', e => {
        if (current === i || e.detail === 0 || e.pointerType === 'mouse') onPick(i);
        else choose(i);
      });
    }
    button.addEventListener('focus', () => { if (button.matches(':focus-visible')) choose(i); });
    const lead = document.createElementNS(svg,'line'), dot = document.createElementNS(svg,'circle');
    $('.leads').append(lead,dot);
    return {li,button,desk,lead,dot,px:0,py:0};
  });
  function layout() {
    width = area.clientWidth || innerWidth;
    height = area.clientHeight || innerHeight;
    tall = width / height < .9;
    scale = tall ? Math.min(width/430,height/932) : Math.min(width/1440,height/900);
    ox = tall ? (width-430*scale)/2 : (width-1440*scale)*.64;
    oy = tall ? height * (height<705 ? .424 : .471) - 466*scale : (height-900*scale)/2;
    const style = document.documentElement.style;
    style.setProperty('--still-box', (tall?430:1440)*scale+'px '+(tall?932:900)*scale+'px');
    style.setProperty('--still-pos', ox+'px '+oy+'px');
    entries.forEach((item,i) => {
      const [u,v] = marks[i];
      item.px = Math.min(width - Math.min(52, width*.046),Math.max(width*.317, ox+scale*u));
      item.py = oy+v*scale;
      item.li.style.setProperty('--px', item.px+'px');
      item.li.style.setProperty('--py', item.py+'px');
    });
    if (current >= 0 && fallback) locate();
  }
  function locate(camera, anchors) {
    entries.forEach(({desk,lead,dot,px,py},i) => {
      let x,y;
      if (camera) {
        vector.copy(anchors[i]).project(camera);
        x = width*(vector.x*.5+.5);
        y = height*(.5-vector.y*.5);
      } else {
        const [a,b] = (tall?tallSeats:wideSeats)[i];
        x = a*scale+ox; y = b*scale+oy;
      }
      const left = x.toFixed(1), top = y.toFixed(1);
      desk.style.transform = 'translate('+left+'px,'+top+'px) translate(-50%,-50%)';
      if (tall && i !== current) return;
      if (tall) {
        px = THREE.MathUtils.clamp(x + (x<width/2?20:-20),34,width-34);
        py = y + (y<height*.46 ? -1:1)*Math.min(48,height*.048);
        py = Math.min(py,height - Math.max(226, height*.335));
        if (Math.abs(py-y)<27) py = y-42;
        pin.style.transform = 'translate('+px+'px,'+py+'px) translate(-50%,-50%)';
      }
      lead.setAttribute('x1',px); lead.setAttribute('y1',py);
      lead.setAttribute('x2',left); lead.setAttribute('y2',top);
      dot.setAttribute('cx',left); dot.setAttribute('cy',top);
    });
  }

  layout();
  choose(start);
  visit.addEventListener('click',() => onPick(current));
  list.addEventListener('keydown',e=>{
    const d = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-5,ArrowDown:5}[e.key];
    if (!d || e.metaKey || e.altKey || e.ctrlKey) return;
    e.preventDefault();
    choose((current+d+entries.length)%entries.length);
    entries[current].button.focus({preventScroll:true});
  });
  addEventListener('resize',layout);
  new ResizeObserver(layout).observe(area);
  return {
    choose, step(d) { choose((current+d+entries.length)%entries.length); },
    get current() { return current; },
    update({ camera, anchors }={}) {
      fallback = !camera;
      locate(camera,anchors);
    }
  };
}
