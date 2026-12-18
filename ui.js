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
// players added by hand in settings, and players taken off the settings list (their games stay in the record)
const RK='west-roster';const RS={add:[],hide:[]};
try{const o=JSON.parse(localStorage.getItem(RK)||'{}');RS.add=(o.add||[]).map(norm).filter(Boolean);RS.hide=(o.hide||[]).map(norm).filter(Boolean)}catch(e){}
const rstore=()=>{try{localStorage.setItem(RK,JSON.stringify(RS))}catch(e){}};
const inner=(n,u)=>u?`<img src="${u}" alt="" draggable="false">`:`<b>${esc([...n][0]||'؟')}</b>`;
const Ph={
  changed:null,names:null,
  get:n=>P[norm(n)]||'',
  all:()=>({...P}),
  load(o){if(!o||typeof o!=='object')return 0;let c=0;for(const k in o)if(okUrl(o[k])&&norm(k)){P[norm(k)]=o[k];c++}store();Ph.refresh();return c},
  set(n,u){n=norm(n);if(!n)return false;if(u&&RS.hide.includes(n)){RS.hide=RS.hide.filter(x=>x!==n);rstore()}const old=P[n];if(u)P[n]=u;else delete P[n];if(!store()){if(old)P[n]=old;else delete P[n];return false}Ph.refresh();return true},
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
  <button type="button" class="x phd" id="phd" hidden>أمسح اللاعب من القائمة</button>
  <input type="file" id="phf" accept="image/*" hidden></div>`;
document.body.appendChild(sheet);
const $=id=>document.getElementById(id);
let cur='';
const paint=(pop)=>{$('phc').innerHTML=Ph.card(cur,'xl'+(pop?' pop':''));$('phn').textContent=cur;const has=!!Ph.get(cur);$('phr').hidden=!has;$('php').textContent=has?'غيّر الصورة':'اختار صورة'};
Ph.open=(n,fromList)=>{
  cur=norm(n);$('phm').textContent='';
  {const d=$('phd');d.hidden=!(fromList&&cur);delete d.dataset.sure;d.textContent='أمسح اللاعب من القائمة';d.classList.remove('sure')}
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
$('phd').addEventListener('click',()=>{
  const d=$('phd');if(!cur)return;
  if(!d.dataset.sure){d.dataset.sure='1';d.textContent='متأكد؟ أضغط تاني عشان تمسحو';d.classList.add('sure');return}
  const n=cur;RS.add=RS.add.filter(x=>x!==n);if(!RS.hide.includes(n))RS.hide.push(n);rstore();
  if(P[n])Ph.set(n,'');else renderGrid();
  closeSheet();window.Sfx?.play('del');
});
$('phr').addEventListener('click',()=>{Ph.set(cur,'');$('phm').textContent='الصورة اتشالت.';paint();window.Sfx?.play('del')});
// any avatar with data-ph (or data-pin: the name typed in that input) opens the sheet
document.addEventListener('click',e=>{
  const a=e.target.closest('[data-ph],[data-pin]');if(!a)return;
  e.preventDefault();e.stopPropagation();
  Ph.open(a.dataset.ph!=null?a.dataset.ph:($(a.dataset.pin)?.value||''),!!a.closest('#phgrid'));
});
// the avatar on a score card follows the name while it is typed
document.addEventListener('input',e=>{
  const i=e.target;if(!i.id||!i.closest('.pl'))return;
  const b=document.querySelector(`[data-pin="${i.id}"]`);if(b)b.innerHTML=Ph.av(i.value,'lg');
});

// ---------- the night picture (for the group chat): canvas 1080 wide with the players' photos
Ph.night=async({g,sk,day})=>{
  try{await Promise.all(['400 80px Lalezar','700 40px "IBM Plex Sans Arabic"','600 30px "IBM Plex Sans Arabic"'].map(f=>document.fonts.load(f)))}catch(e){}
  const wins={};g.forEach(x=>x.names.forEach(n=>wins[n]=wins[n]||0));g.forEach(x=>wins[x.names[x.w]]++);
  const rows=Object.entries(wins).sort((a,b)=>b[1]-a[1]), mx=Math.max(1,...rows.map(r=>r[1]));
  const top=rows.length?rows.filter(r=>r[1]===rows[0][1]):[], tie=top.length>1;
  const kings=top.flatMap(r=>Ph.split(r[0])).slice(0,4);
  const skShow=sk.slice(-6);
  const load=u=>new Promise(r=>{if(!u)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
  const names=new Set([...rows.flatMap(r=>Ph.split(r[0])),...skShow.flatMap(x=>x.pl||Ph.split(x.names))]);
  const IM={};await Promise.all([...names].map(async n=>{IM[n]=await load(P[norm(n)])}));
  const W=1080, cw=kings.length>2?210:270;
  let H=470+(rows.length?cw*1.42+300:260)+(rows.length?110+rows.length*150:0)+(sk.length?120+skShow.length*124+(sk.length>skShow.length?50:0):0)+170;
  H=Math.max(1350,Math.round(H));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.direction='rtl';
  const rr=(x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};
  const T=(str,x,y,font,col,al='center',max=W-160)=>{let sz=+font.match(/(\d+)px/)[1],f=font;c.font=f;while(c.measureText(str).width>max&&sz>14){sz-=2;f=font.replace(/\d+px/,sz+'px');c.font=f}c.fillStyle=col;c.textAlign=al;c.fillText(str,x,y);return c.measureText(str).width};
  const gold=(y0,y1)=>{const gr=c.createLinearGradient(0,y0,0,y1);gr.addColorStop(0,'#fff6e0');gr.addColorStop(.45,'#ffc94a');gr.addColorStop(1,'#ff7a3d');return gr};
  const hueOf=n=>hue(norm(n));
  // background
  const bg=c.createRadialGradient(W/2,-100,80,W/2,H*.35,H*.95);bg.addColorStop(0,'#45229e');bg.addColorStop(.4,'#1a0f48');bg.addColorStop(1,'#05040f');c.fillStyle=bg;c.fillRect(0,0,W,H);
  [[160,380,'rgba(255,77,141,.22)',420],[W-120,H*.55,'rgba(79,240,200,.14)',460],[W*.3,H-260,'rgba(255,201,74,.12)',420]].forEach(([x,y,col,r])=>{const b=c.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,col);b.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=b;c.fillRect(0,0,W,H)});
  c.save();c.globalAlpha=.07;c.fillStyle='#fff';c.font='46px serif';c.textAlign='center';
  for(let y=70,k=0;y<H;y+=120)for(let x=60+(k++%2)*70;x<W;x+=140){c.save();c.translate(x,y);c.rotate((x*7+y)%60/60-.5);c.fillText('♠♥♣♦'[(x+y)/20%4|0],0,0);c.restore()}
  c.restore();
  // gold frame
  rr(26,26,W-52,H-52,44);const fr=c.createLinearGradient(0,0,W,H);fr.addColorStop(0,'#fff1b8');fr.addColorStop(.3,'#ffc94a');fr.addColorStop(.6,'#ff7a3d');fr.addColorStop(1,'#ffc94a');c.lineWidth=5;c.strokeStyle=fr;c.stroke();
  rr(40,40,W-80,H-80,36);c.lineWidth=1.5;c.strokeStyle='rgba(255,201,74,.35)';c.stroke();
  // header
  const suits='♠♥♣♦';for(let i=0;i<4;i++){c.font='50px serif';c.fillStyle=i%2?'#ff4d8d':'#fff6e0';c.textAlign='center';c.fillText(suits[i],W/2+(i-1.5)*68,120)}
  c.save();c.shadowColor='rgba(255,201,74,.55)';c.shadowBlur=40;T('ويست',W/2,262,'400 150px Lalezar',gold(150,270));c.restore();
  T(day,W/2,330,'700 38px "IBM Plex Sans Arabic"','#e6ddff');
  const shots=g.reduce((a,x)=>a+(x.n||0),0);
  const chips=[`${g.length} ${g.length===1?'عشرة':g.length<11?'عشرات':'عشرة'}`,`${shots} ${shots===1?'شوته':shots<11?'شوتات':'شوته'}`,`${sk.length} ${sk.length===1?'سيك':'سيكات'}`];
  c.font='700 28px "IBM Plex Sans Arabic"';const cwid=chips.map(t=>c.measureText(t).width+56), tot=cwid.reduce((a,b)=>a+b,0)+16*(chips.length-1);
  let cx=W/2+tot/2;chips.forEach((t,i)=>{const w=cwid[i];rr(cx-w,368,w,56,28);c.fillStyle='rgba(255,255,255,.08)';c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(255,201,74,.4)';c.stroke();T(t,cx-w/2,406,'700 28px "IBM Plex Sans Arabic"','#ffe7a0');cx-=w+16});
  let y=470;
  // photo helpers
  const disc=(n,x,y,r)=>{const im=IM[n];
    const ring=c.createLinearGradient(x-r,y-r,x+r,y+r);ring.addColorStop(0,'#fff6e0');ring.addColorStop(.4,'#ffc94a');ring.addColorStop(.7,'#a8650f');ring.addColorStop(1,'#ffe7a0');
    c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=18;c.shadowOffsetY=6;c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=ring;c.fill();c.restore();
    c.beginPath();c.arc(x,y,r*.9,0,7);c.fillStyle='#120b30';c.fill();
    c.save();c.beginPath();c.arc(x,y,r*.84,0,7);c.clip();
    if(im)c.drawImage(im,x-r*.84,y-r*.84,r*1.68,r*1.68);
    else{const h=hueOf(n),gr=c.createLinearGradient(x-r,y-r,x+r,y+r);gr.addColorStop(0,`hsl(${h} 72% 52%)`);gr.addColorStop(1,`hsl(${h+60} 70% 24%)`);c.fillStyle=gr;c.fillRect(x-r,y-r,2*r,2*r);T([...norm(n)][0]||'؟',x,y+r*.36,`400 ${Math.round(r*.95)}px Lalezar`,'#fff')}
    c.restore()};
  const card=(n,x,y,w,rot)=>{const h=w*1.4,im=IM[n];c.save();c.translate(x,y);c.rotate(rot);
    c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=40;c.shadowOffsetY=16;rr(-w/2,-h/2,w,h,w*.11);c.fillStyle='#1a0b1f';c.fill();c.shadowColor='transparent';
    rr(-w/2+6,-h/2+6,w-12,h-12,w*.09);c.fillStyle='#ffc94a';c.fill();
    rr(-w/2+10,-h/2+10,w-20,h-20,w*.08);const cr=c.createLinearGradient(0,-h/2,0,h/2);cr.addColorStop(0,'#fffaf0');cr.addColorStop(1,'#f1e2c0');c.fillStyle=cr;c.fill();
    const p=w*.1,ps=w-2*p-4,py=-h/2+w*.2;
    c.save();rr(-ps/2,py,ps,ps,w*.07);c.clip();
    if(im)c.drawImage(im,-ps/2,py,ps,ps);else{const hh=hueOf(n),gr=c.createLinearGradient(-ps/2,py,ps/2,py+ps);gr.addColorStop(0,`hsl(${hh} 72% 52%)`);gr.addColorStop(1,`hsl(${hh+60} 70% 24%)`);c.fillStyle=gr;c.fillRect(-ps/2,py,ps,ps);T([...norm(n)][0]||'؟',0,py+ps*.68,`400 ${Math.round(ps*.5)}px Lalezar`,'#fff')}
    c.restore();
    c.font=`${Math.round(w*.13)}px serif`;c.textAlign='center';c.fillStyle='#1a0b1f';c.fillText('♠',w/2-w*.11,-h/2+w*.17);c.fillStyle='#d81b5a';c.save();c.translate(-w/2+w*.11,h/2-w*.07);c.rotate(Math.PI);c.fillText('♥',0,0);c.restore();
    T(norm(n),0,py+ps+w*.17,`700 ${Math.round(w*.12)}px "IBM Plex Sans Arabic"`,'#1a0b1f','center',w-30);
    c.restore()};
  const crown=(x,y,s)=>{c.save();c.translate(x,y);c.scale(s,s);c.shadowColor='rgba(255,201,74,.8)';c.shadowBlur=24;c.beginPath();c.moveTo(-60,22);c.lineTo(-44,-28);c.lineTo(-20,4);c.lineTo(0,-46);c.lineTo(20,4);c.lineTo(44,-28);c.lineTo(60,22);c.closePath();c.fillStyle=gold(-46,22);c.fill();c.shadowColor='transparent';c.lineWidth=5;c.strokeStyle='#1a0b1f';c.stroke();c.beginPath();c.arc(0,4,7,0,7);c.fillStyle='#d81b5a';c.fill();c.restore()};
  // the kings of the night
  if(!rows.length){rr(90,y,W-180,200,36);c.fillStyle='rgba(255,255,255,.06)';c.fill();T('ما في عشرة قامت الليلة دي',W/2,y+118,'400 60px Lalezar','#eef1ff');y+=260}
  else{
    const ch=cw*1.4, cy=y+90+ch/2;
    const glow=c.createRadialGradient(W/2,cy,20,W/2,cy,ch*.95);glow.addColorStop(0,'rgba(255,201,74,.45)');glow.addColorStop(.5,'rgba(255,77,141,.15)');glow.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=glow;c.fillRect(0,y,W,ch+200);
    c.save();c.translate(W/2,cy);c.globalAlpha=.14;c.fillStyle='#ffc94a';for(let i=0;i<16;i++){c.rotate(Math.PI/8);c.beginPath();c.moveTo(0,0);c.lineTo(-40,-ch);c.lineTo(40,-ch);c.closePath();c.fill()}c.restore();
    crown(W/2,y+26,1);
    T(tie?'الليلة انتهت تعادل':'ملوك الليلة',W/2,y+90,'600 34px "IBM Plex Sans Arabic"','#ffc94a');
    const n=kings.length, gap=cw*.78, x0=W/2+(n-1)*gap/2;
    kings.forEach((k,i)=>card(k,x0-i*gap,cy+40,cw,(i-(n-1)/2)*.12));
    y=cy+40+ch/2+80;
    c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=20;T(top.map(r=>r[0]).join(' · '),W/2,y,`400 ${tie?56:74}px Lalezar`,'#fff');c.restore();
    const v=top[0][1],lbl=`شالوا ${v} ${v===1?'عشرة':v<11?'عشرات':'عشرة'}`;c.font='400 38px Lalezar';const lw=c.measureText(lbl).width+70;
    rr(W/2-lw/2,y+28,lw,66,33);c.fillStyle=gold(y+28,y+94);c.fill();T(lbl,W/2,y+75,'400 38px Lalezar','#1a0b1f');
    y+=150;
    // ranking
    T('ترتيب الليلة',W-96,y+40,'400 52px Lalezar','#fff6e0','right');y+=80;
    const medal=['#ffc94a','#dfe6f5','#e0905a'];
    rows.forEach(([nm,v],k)=>{
      rr(80,y,W-160,128,30);const pg=c.createLinearGradient(80,0,W-80,0);pg.addColorStop(0,'rgba(255,255,255,.05)');pg.addColorStop(1,k===0&&!tie?'rgba(255,201,74,.16)':'rgba(255,255,255,.09)');c.fillStyle=pg;c.fill();
      c.lineWidth=k===0&&!tie?2.5:1.5;c.strokeStyle=k===0&&!tie?'rgba(255,201,74,.7)':'rgba(255,255,255,.12)';c.stroke();
      const rk=W-128;c.beginPath();c.arc(rk,y+64,28,0,7);c.fillStyle=medal[k]||'#6a2cff';c.fill();T(String(k+1),rk,y+78,'400 36px Lalezar',k<3?'#1a0b1f':'#fff');
      const ps=Ph.split(nm);ps.slice(0,2).forEach((p,i)=>disc(p,W-218-i*62,y+64,46));
      const tx=W-218-(Math.min(ps.length,2)-1)*62-70;
      T(nm,tx,y+58,'700 34px "IBM Plex Sans Arabic"','#fff','right',tx-260);
      rr(250,y+80,tx-250,14,7);c.fillStyle='rgba(255,255,255,.1)';c.fill();
      const bw=(tx-250)*v/mx;if(bw>0){const bg2=c.createLinearGradient(tx-bw,0,tx,0);bg2.addColorStop(0,'#ff4d8d');bg2.addColorStop(1,'#ffc94a');rr(tx-bw,y+80,bw,14,7);c.fillStyle=bg2;c.fill()}
      T(String(v),150,y+84,'400 64px Lalezar',k===0&&!tie?'#ffc94a':'#4ff0c8');
      T(v===1?'عشرة':'عشرات',150,y+112,'600 20px "IBM Plex Sans Arabic"','#bdb5e8');
      y+=150;
    });
  }
  // the siks of the night
  if(sk.length){
    y+=20;T('سيكات الليلة',W-96,y+44,'400 56px Lalezar','#ff4d8d','right');y+=90;
    skShow.forEach(x=>{
      rr(80,y,W-160,108,28);const sg=c.createLinearGradient(80,0,W-80,0);sg.addColorStop(0,'rgba(255,77,141,.08)');sg.addColorStop(1,'rgba(255,122,61,.22)');c.fillStyle=sg;c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(255,122,61,.45)';c.stroke();
      const ps=(x.pl||Ph.split(x.names)).filter(Boolean);ps.slice(0,2).forEach((p,i)=>disc(p,W-140-i*58,y+54,40));
      const tx=W-140-(Math.min(ps.length,2)-1)*58-66;
      T(`سيييك من ${x.names}`,tx,y+50,'700 30px "IBM Plex Sans Arabic"','#ffe2d8','right',tx-(x.first?330:130));
      if(x.opp)T(`على ${x.opp}`,tx,y+88,'600 24px "IBM Plex Sans Arabic"','#ffb3a0','right',tx-(x.first?330:130));
      if(x.first){rr(110,y+32,190,46,23);c.fillStyle=gold(y+32,y+78);c.fill();T('سيك وش',205,y+64,'700 24px "IBM Plex Sans Arabic"','#1a0b1f')}
      y+=124;
    });
    if(sk.length>skShow.length){T(`و${sk.length-skShow.length} سيكات تانية`,W/2,y+20,'600 26px "IBM Plex Sans Arabic"','#bdb5e8');y+=50}
  }
  // footer
  for(let i=0;i<4;i++){c.font='30px serif';c.fillStyle=i%2?'#ff4d8d':'#ffc94a';c.textAlign='center';c.fillText(suits[i],W/2+(i-1.5)*46,H-118)}
  T('اتسجّلت بـ ويست',W/2,H-70,'600 26px "IBM Plex Sans Arabic"','#bdb5e8');
  return cv;
};

// ---------- while the draw runs, everything under it is hidden so phones only paint the draw itself
{const d=document.getElementById('draw');if(d)new MutationObserver(()=>document.body.classList.toggle('drawing',d.classList.contains('on'))).observe(d,{attributes:true,attributeFilter:['class']})}
// a shot with no score: a stamp over the score cards
Ph.stamp=t=>{const tm=document.getElementById('teams');if(!tm||matchMedia('(prefers-reduced-motion: reduce)').matches)return;const e=document.createElement('div');e.className='fdk';e.textContent=t;tm.appendChild(e);setTimeout(()=>e.remove(),1600)};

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
phs.innerHTML='<h2>صور اللاعبين</h2><p class="note">أضغط على أي لاعب عشان تضيف صورتو أو تغيّرها أو تمسحو من القائمة. وبتقدر تضيف لاعب جديد من تحت. بتقدر تضيفها كمان من صورة اللاعب في كروت اللعب أو في اللستة. الصور محفوظة في الجوال ده، وبتمشي مع النسخة الاحتياطية.</p><form class="phadd" id="phadd"><input id="phan" placeholder="اسم لاعب جديد" autocomplete="off" aria-label="اسم لاعب جديد"><button type="submit" class="gold">ضيف لاعب</button></form><div class="phgrid" id="phgrid"></div>';
const bk=secs[5];
low.insertBefore(snd,bk||null);low.insertBefore(phs,bk||null);
// maker's mark: on the splash, faint over every screen, and at the foot of settings
{const N='Mohammed Khaled',T='صنع بواسطة';
const sp=$('splash'),sc=sp&&sp.querySelector('.spc');if(sc){const m=document.createElement('div');m.className='mksp';m.innerHTML=T+' <b dir="ltr">'+N+'</b>';sc.appendChild(m)}
const wm=document.createElement('div');wm.className='mkwm';wm.setAttribute('aria-hidden','true');wm.innerHTML='<div>'+Array.from({length:60},()=>'<span dir="ltr">'+N+'</span>').join('')+'</div>';document.body.appendChild(wm);
const cr=document.createElement('section');cr.className='hist mkcr';cr.dataset.pg='more';cr.innerHTML='<div class="mkc"><span class="mks">♠♥♣♦</span><p>'+T+'</p><b dir="ltr">'+N+'</b><small>ويست © '+new Date().getFullYear()+'</small></div>';low.appendChild(cr)}
['mus','sfx'].forEach(id=>{const b=$(id);if(b)$('setb').appendChild(b)});
const lb=$('lstb');if(lb)lb.hidden=true;
// the "last night's result" picture button also sits at the top of the sik screen
{const src=$('shotLast'),sk=document.querySelector('.low section.hist[data-pg="sik"]');
if(src&&sk){const c=src.cloneNode(true);c.id='shotLast2';sk.prepend(c);c.addEventListener('click',()=>src.click());
const sync=()=>{c.hidden=src.hidden};sync();new MutationObserver(sync).observe(src,{attributes:true,attributeFilter:['hidden']})}}
function renderGrid(){
  const g=$('phgrid');if(!g)return;
  const list=[...new Set([...(Ph.names?.()||[]),...Object.keys(P),...RS.add].map(norm).filter(n=>n&&!/^لاعب \d+$/.test(n)&&!RS.hide.includes(n)))].sort((a,b)=>(!!P[b]-!!P[a])||a.localeCompare(b,'ar'));
  g.innerHTML=list.length?list.map(n=>`<button type="button" class="phtile" data-ph="${esc(n)}">${Ph.card(n,'md')}</button>`).join(''):'<p class="empty">لسه ما في لاعبين. أكتب أسماء الفرق في اللستة أو في كروت اللعب.</p>';
}
Ph.grid=renderGrid;
$('phadd').addEventListener('submit',e=>{
  e.preventDefault();const f=$('phan'),n=norm(f.value);if(!n){f.focus();return}
  RS.hide=RS.hide.filter(x=>x!==n);if(!RS.add.includes(n))RS.add.push(n);rstore();
  f.value='';renderGrid();window.Sfx?.play('add');Ph.open(n,true);
});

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
