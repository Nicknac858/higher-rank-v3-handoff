// Keep the URL independent of test flags, device settings and previous teams.
const $ = s => document.querySelector(s);
const invite = $('#invite');
const share = $('#share');
const form = $('#request');
const status = form.querySelector('.feedback');
const receipt = $('.receipt');
const email = $('.email-backup');
const send = form.querySelector('button');
const local = location.protocol === 'file:';
const link = new URL('./tournament.html?station=05',location.href).href;
const station = {title:'Higher Rank · Station 05', text:'Two open seats. Who’s your duo?', url:link};
const cardArt = new URL('./station-mobile.webp',import.meta.url).href;
let token;
let pending = false;

document.querySelectorAll('.hr-dialog .exit').forEach(el => {
  el.addEventListener('click',()=>el.closest('dialog').close());
});
for(const dialog of [invite,share]) {
  dialog.addEventListener('click',e=>{
    if (e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) dialog.close();
  });
}
$('.invite-open').addEventListener('click',()=>{
  invite.showModal();
  if (local) send.textContent='Open email app';
});
const values = () => Object.fromEntries(new FormData(form));
function backup() {
  const {handle,duo,email:address} = values();
  const pairing = duo === 'paired' ? 'I have a duo.' : duo === 'solo' ? 'I need a teammate.' : '';
  email.href = 'mailto:N.Young@HigherRankMedia.com?subject=Station%2005%20invite&body=' +
    encodeURIComponent(['I’d like to request an invite for Station 05.',handle, pairing,address].filter(Boolean).join('\n'));
}
form.addEventListener('input',()=>{token=null;backup();status.textContent='';});
form.addEventListener('submit',async e=>{
  e.preventDefault();
  if(pending) return;
  backup();
  if (local) {email.click();return;}
  const {handle,duo,email:address}=values();
  if (!handle.trim() || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(address)) {
    status.textContent='Check your handle and enter a complete email address.';
    return;
  }
  pending=true;
  status.textContent='';
  send.textContent='Sending…';
  const controls=[...form.elements];
  controls.forEach(c=>c.disabled=true);
  const timer=new AbortController();
  const timeout=setTimeout(()=>timer.abort(),10000);
  try {
    token ||= crypto.randomUUID();
    const response=await fetch('/api/invites',{
      method:'POST',headers:{'Content-Type':'application/json'},signal:timer.signal,
      body:JSON.stringify({receipt:token,station:5,handle:handle.trim(),duo,email:address})
    });
    if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) throw new Error();
    const ack = await response.json();
    if (!ack.received || ack.receipt!==token) throw new Error();
    form.hidden=true;
    $('#invite-title').textContent='Request received';
    receipt.hidden=false;
    receipt.querySelector('p').focus();
    form.reset();
    backup();
    token=null;
  } catch {
    status.textContent='Delivery couldn’t be confirmed. Retry or use the email link below.';
  } finally {
    clearTimeout(timeout);
    controls.forEach(c=>c.disabled=false);
    send.textContent='Send request';
    pending=false;
  }
});

// Typeset a 9:16 card on demand over a portrait frame from the live scene.
async function makeCard() {
  const picture = new Image();
  picture.src = cardArt;
  await Promise.all([picture.decode(),document.fonts.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1080;canvas.height=1920;
  const g=canvas.getContext('2d');
  g.drawImage(picture,0,0,1080,1920);
  const wash=g.createLinearGradient(0,0,0,1920);
  for (const [stop,c] of [[0,'#010d23ec'],[.16,'#04102300'],[.51,'#02091600'],[.74,'#020d21e6'],[1,'#010916']]) wash.addColorStop(stop,c);
  g.fillStyle=wash;g.fillRect(0,0,1080,1920);
  g.fillStyle='#60eaff';
  for (const y of [68,91]) {
    g.beginPath();
    for (const [x,h] of [[0,18],[28,0],[56,18],[56,31],[28,13],[0,31]]) g.lineTo(68+x,y+h);
    g.fill();
  }
  g.fillStyle='#f5faff';g.font='800 43px "Archivo HR"';g.fillText('HIGHER RANK',152,112);
  g.fillStyle='#6be8ff';g.font='500 36px "Plex Mono HR"';
  g.fillText('ZERO BUILD   /   INVITE ONLY',68,1432);
  g.save();
  g.translate(58,1618);g.transform(1,0,-.11,1,0,0);
  g.fillStyle='#f5faff';g.font='900 174px "Archivo HR"';g.fillText('STATION 05',0,0,935);
  g.restore();
  g.fillStyle='#f5faff';g.font='700 61px "Archivo HR"';
  g.fillText('Two seats. Who’s your duo?',66,1736,945);
  g.fillStyle='#62e3ff';g.fillRect(68,1817,942,5);
  const blob = await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if (!blob) throw new Error();
  const src=URL.createObjectURL(blob);
  const art=share.querySelector('img');
  art.src=src;art.hidden=false;
  $('.save').href=src;$('.save').hidden=false;
}
const hint=share.querySelector('.feedback');
const url=share.querySelector('.url');
const copy=$('.copy');
const native=$('.native');
let card;
$('.share-open').addEventListener('click',()=>{
  share.showModal();
  hint.textContent='';
  copy.hidden=url.hidden=local;
  native.hidden=local || !navigator.share;
  if (!local) url.value=link;
  else hint.textContent='Open the hosted preview to share a link.';
  card ||= makeCard().catch(()=>{
    card=null;
    hint.textContent='The story card is unavailable. You can still share the link.';
  });
});
url.addEventListener('click',()=>url.select());
copy.addEventListener('click',async()=>{
  try {
    await navigator.clipboard.writeText(link);
    hint.textContent='Link copied.';
  } catch {
    url.focus();url.select();
    hint.textContent='Select Copy to share the highlighted link.';
  }
});
native.addEventListener('click',async()=>{
  try { await navigator.share(station); }
  catch(e) { if (e.name!=='AbortError') hint.textContent='Use Copy link to share this station.'; }
});
