// ---- ويست: bottom tab bar (one screen per section) and player photos
// Loaded before the main script: it defines window.Ph (photos) and window.Tabs (screens); the main script hooks into both.
(()=>{
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=n=>String(n||'').trim().replace(/\s+/g,' ');
const hue=n=>{let h=7;for(const c of n)h=(h*31+c.codePointAt(0))%360;return h};
const okUrl=u=>typeof u==='string'&&u.length<400000&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(u);

// ---------- photos: one small square JPEG per player name, kept in this phone
const PK='west-photos';
let P={};
try{const o=JSON.parse(localStorage.getItem(PK)||'{}');for(const k in o)if(okUrl(o[k]))P[norm(k)]=o[k]}catch(e){}
const store=()=>{try{localStorage.setItem(PK,JSON.stringify(P));return true}catch(e){return false}};
const inner=(n,u)=>u?`<img src="${u}" alt="" draggable="false">`:`<b>${esc([...n][0]||'؟')}</b>`;
const Ph={
  changed:null,names:null,
  get:n=>P[norm(n)]||'',
  all:()=>({...P}),
  load(o){if(!o||typeof o!=='object')return 0;let c=0;for(const k in o)if(okUrl(o[k])&&norm(k)){P[norm(k)]=o[k];c++}store();Ph.refresh();return c},
  set(n,u){n=norm(n);if(!n)return false;const old=P[n];if(u)P[n]=u;else delete P[n];if(!store()){if(old)P[n]=old;else delete P[n];return false}Ph.refresh();return true},
  refresh(){try{Ph.changed?.()}catch(e){}renderGrid()},
  split:s=>String(s||'').split(' و ').map(norm).filter(Boolean),
  // round avatar with a gold ring; a letter when there is no photo
  av(n,cls=''){n=norm(n);const u=P[n];return `<span class="pav ${cls}${u?' has':''}" style="--h:${hue(n)}">${inner(n,u)}</span>`},
  // two players side by side; with btn each one opens its photo sheet
  duo(names,cls='',btn){return `<span class="pduo ${cls}">${(names||[]).map(n=>btn&&norm(n)?`<button type="button" class="pbtn" data-ph="${esc(norm(n))}" aria-label="صورة ${esc(norm(n))}">${Ph.av(n,cls)}</button>`:Ph.av(n,cls)).join('')}</span>`},
  // a playing-card frame around the photo
  card(n,cls=''){n=norm(n);const u=P[n];return `<span class="pcard ${cls}${u?' has':''}" style="--h:${hue(n)}"><i class="c1">♠&#xFE0E;</i><span class="pi">${inner(n,u)}</span><i class="c2">♥&#xFE0E;</i><em>${esc(n)}</em></span>`},
  cards(names,cls=''){return (names||[]).filter(n=>norm(n)).map((n,k)=>Ph.card(n,cls).replace('class="pcard','style="--k:'+k+'" class="pcard')).join('')}
};
window.Ph=Ph;

// shrink a picked image to a 240px square, cropped a little above the middle where faces usually are
const shrink=f=>new Promise((res,rej)=>{
  const url=URL.createObjectURL(f), im=new Image();
  im.onload=()=>{try{const w=im.naturalWidth,h=im.naturalHeight,s=Math.min(w,h),c=document.createElement('canvas');c.width=c.height=240;
    const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,(w-s)/2,(h-s)*.3,s,s,0,0,240,240);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',.82))}catch(e){rej(e)}};
  im.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('img'))};
  im.src=url;
});

// the photo sheet
const sheet=document.createElement('div');sheet.id='phs';sheet.setAttribute('role','dialog');sheet.setAttribute('aria-modal','true');sheet.setAttribute('aria-label','صورة اللاعب');
sheet.innerHTML=`<div class="phbox"><button type="button" class="hdx" id="phx" aria-label="اقفل">✕</button><div class="phc" id="phc"></div><h3 id="phn"></h3><p class="phm" id="phm" aria-live="polite"></p>
  <div class="tools"><button type="button" class="gold" id="php">اختار صورة</button><button type="button" class="ghost" id="phr">شيل الصورة</button></div>
  <input type="file" id="phf" accept="image/*" hidden></div>`;
document.body.appendChild(sheet);
const $=id=>document.getElementById(id);
let cur='';
const paint=(pop)=>{$('phc').innerHTML=Ph.card(cur,'xl'+(pop?' pop':''));$('phn').textContent=cur;const has=!!Ph.get(cur);$('phr').hidden=!has;$('php').textContent=has?'غيّر الصورة':'اختار صورة'};
Ph.open=n=>{
  cur=norm(n);$('phm').textContent='';
  if(!cur){$('phc').innerHTML='';$('phn').textContent='اللاعب ده ما عندو اسم';$('phm').textContent='أكتب اسم اللاعب أول، وبعدين ضيف صورتو.';$('php').hidden=true;$('phr').hidden=true}
  else{$('php').hidden=false;paint()}
  sheet.classList.add('on');document.body.classList.add('modal');
};
const closeSheet=()=>{sheet.classList.remove('on');document.body.classList.remove('modal')};
$('phx').addEventListener('click',closeSheet);
sheet.addEventListener('click',e=>{if(e.target===sheet)closeSheet()});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet.classList.contains('on'))closeSheet()});
$('php').addEventListener('click',()=>{const f=$('phf');f.value='';f.click()});
$('phf').addEventListener('change',async e=>{
  const f=e.target.files&&e.target.files[0];if(!f||!cur)return;
  $('phm').textContent='بجهّز الصورة...';
  try{const u=await shrink(f);if(Ph.set(cur,u)){$('phm').textContent='الصورة اتحفظت.';paint(true);window.Sfx?.play('add')}else $('phm').textContent='الجوال مليان، ما قدرت أحفظ الصورة. شيل صور قديمة وجرّب تاني.'}
  catch(err){$('phm').textContent='ما قدرت أفتح الصورة دي. جرّب صورة تانية.'}
});
$('phr').addEventListener('click',()=>{Ph.set(cur,'');$('phm').textContent='الصورة اتشالت.';paint();window.Sfx?.play('del')});
// any avatar with data-ph (or data-pin: the name typed in that input) opens the sheet
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-ph],[data-pin]');if(!a)return;
  e.preventDefault();e.stopPropagation();
  Ph.open(a.dataset.ph!=null?a.dataset.ph:($(a.dataset.pin)?.value||''));
});
// the avatar on a score card follows the name while it is typed
document.addEventListener('input',e=>{
  const i=e.target;if(!i.id||!i.closest('.pl'))return;
  const b=document.querySelector(`[data-pin="${i.id}"]`);if(b)b.innerHTML=Ph.av(i.value,'lg');
});

// ---------- screens
const ICON={
  play:'<rect x="4" y="3.5" width="11" height="15" rx="2.2"/><path d="M9 21h9a2 2 0 0 0 2-2V8"/><path d="M9.5 8.2c1 .9 2 1.7 2 2.8a1.6 1.6 0 0 1-3 .8 1.6 1.6 0 0 1-3-.8c0-1.1 1-1.9 2-2.8l1-1z"/>',
  list:'<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.3"/><circle cx="4.5" cy="12" r="1.3"/><circle cx="4.5" cy="18" r="1.3"/>',
  hist:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  sik:'<path d="M3.5 8.5l4.2 3.6L12 5l4.3 7.1 4.2-3.6-1.8 10H5.3z"/><path d="M6 21h12"/>',
  more:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
};
const TABS=[['play','اللعب'],['list','اللستة'],['hist','السجل'],['sik','السيكات'],['more','الإعدادات']];
const HEAD={hist:['السجل','كل العشرات اللعبتوها، يوم بيوم. فتّش بالاسم أو أضغط على عشرة عشان تشوف تفاصيلها.'],
  sik:['السيكات','لوحة الشرف لأكتر ناس جابو سيك، وتحتها كل سيك اتسجّل.'],
  more:['الإعدادات','الصوت، صور اللاعبين، والنسخة الاحتياطية.']};
const low=document.querySelector('.low main');
const secs=[...document.querySelectorAll('.low section.hist')];
['play','hist','hist','sik','sik','more'].forEach((p,k)=>{if(secs[k])secs[k].dataset.pg=p});
// page title
const top=document.createElement('div');top.id='ptop';top.innerHTML='<h1 id="ptt"></h1><p id="pts"></p>';
low.prepend(top);
// settings: sound and music buttons move here, then the players' photos
const snd=document.createElement('section');snd.className='hist';snd.dataset.pg='more';
snd.innerHTML='<h2>الصوت والموسيقى</h2><div class="tools setb" id="setb"></div>';
const phs=document.createElement('section');phs.className='hist';phs.dataset.pg='more';
phs.innerHTML='<h2>صور اللاعبين</h2><p class="note">أضغط على أي لاعب عشان تضيف صورتو أو تغيّرها. بتقدر تضيفها كمان من صورة اللاعب في كروت اللعب أو في اللستة. الصور محفوظة في الجوال ده، وبتمشي مع النسخة الاحتياطية.</p><div class="phgrid" id="phgrid"></div>';
const bk=secs[5];
low.insertBefore(snd,bk||null);low.insertBefore(phs,bk||null);
['mus','sfx'].forEach(id=>{const b=$(id);if(b)$('setb').appendChild(b)});
const lb=$('lstb');if(lb)lb.hidden=true;
function renderGrid(){
  const g=$('phgrid');if(!g)return;
  const list=[...new Set([...(Ph.names?.()||[]),...Object.keys(P)].map(norm).filter(n=>n&&!/^لاعب \d+$/.test(n)))].sort((a,b)=>(!!P[b]-!!P[a])||a.localeCompare(b,'ar'));
  g.innerHTML=list.length?list.map(n=>`<button type="button" class="phtile" data-ph="${esc(n)}">${Ph.card(n,'md')}</button>`).join(''):'<p class="empty">لسه ما في لاعبين. أكتب أسماء الفرق في اللستة أو في كروت اللعب.</p>';
}
Ph.grid=renderGrid;

// tab bar
const bar=document.createElement('nav');bar.id='tabs';bar.setAttribute('aria-label','أقسام التطبيق');
bar.innerHTML='<i class="ind" aria-hidden="true"></i>'+TABS.map(([k,t])=>`<button type="button" data-tab="${k}" aria-label="${t}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg><span>${t}</span></button>`).join('');
document.body.appendChild(bar);
const hooks={};
let tab='play';
const moveInd=()=>{const b=bar.querySelector('button.on');if(b)bar.querySelector('.ind').style.transform=`translateX(${b.offsetLeft-6}px)`};
const Tabs={
  get cur(){return tab},
  on(k,f){(hooks[k]=hooks[k]||[]).push(f)},
  go(k,quiet){
    if(!TABS.some(t=>t[0]===k))k='play';
    const same=k===tab;tab=k;
    document.body.dataset.tab=k;
    bar.querySelectorAll('button').forEach(b=>{const on=b.dataset.tab===k;b.classList.toggle('on',on);b.setAttribute('aria-current',on?'page':'false')});
    moveInd();
    const lst=$('lst');
    (hooks[k]||[]).forEach(f=>{try{f()}catch(e){}});
    if(k==='list'){lst?.classList.add('on');if(lst)lst.scrollTop=0}else lst?.classList.remove('on');
    if(HEAD[k]){$('ptt').textContent=HEAD[k][0];$('pts').textContent=HEAD[k][1]}
    if(k==='more')renderGrid();
    if(!same){document.body.classList.remove('sw');void document.body.offsetWidth;document.body.classList.add('sw');window.scrollTo(0,0)}
    try{sessionStorage.setItem('west-tab',k)}catch(e){}
    if(!quiet)try{navigator.vibrate?.(8)}catch(e){}
  }
};
window.Tabs=Tabs;
bar.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(b)Tabs.go(b.dataset.tab)});
addEventListener('resize',moveInd);
let start='play';try{start=sessionStorage.getItem('west-tab')||'play'}catch(e){}
document.body.dataset.tab=start;
// the main script registers its hooks synchronously after this file; open the screen once it has
setTimeout(()=>Tabs.go(start,true),0);
requestAnimationFrame(moveInd);
})();
