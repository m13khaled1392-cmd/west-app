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

// ---------- player page, head-to-head, month board, game clock and the game picture (all read from the record)
(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=n=>String(n||'').trim().replace(/\s+/g,' ');
const hue=n=>{let h=7;for(const c of n)h=(h*31+c.codePointAt(0))%360;return h};
const ST=()=>{const s=Ph.state?.()||{};return{hist:s.hist||[],siks:s.siks||[],s}};
const real=n=>n&&!/^لاعب \d+$/.test(n);
const tk=a=>a.map(norm).filter(Boolean).sort((x,y)=>x.localeCompare(y,'ar')).join('|');
const tl=k=>k.split('|').join(' و ');
const tp=k=>k.split('|');
const sikPl=x=>(x.pl&&x.pl.length?x.pl:Ph.split(x.names)).map(norm);
const pct=(a,b)=>b?Math.round(a*100/b):0;
const mm=v=>v===1?'دقيقة':v===2?'دقيقتين':v<=10?v+' دقايق':v+' دقيقة';
const dur=ms=>{const m=Math.max(1,Math.round(ms/60000)),h=Math.floor(m/60),r=m%60;return h?`${h===1?'ساعة':h===2?'ساعتين':h+' ساعات'}${r?` و ${mm(r)}`:''}`:mm(m)};
const dayOf=ts=>new Date(ts).toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const dshort=ts=>new Date(ts).toLocaleDateString('ar',{day:'numeric',month:'short',year:'numeric'});
const tm=ts=>new Date(ts).toLocaleTimeString('ar',{hour:'numeric',minute:'2-digit'});
const when=x=>x.ts?dshort(x.ts)+' · '+tm(x.ts):(x.at||'');
const n10=(n,one,few,many)=>n===1?one:n===2&&few.two?few.two:n>2&&n<11?few.f||few:many;
const plural=(n,a,b)=>`${n} ${n===1||n>10?a:b}`;

// ======== 1. player page: inside the photo sheet
const box=document.querySelector('#phs .phbox'),pst=document.createElement('div');pst.id='phst';pst.className='phst';
box.insertBefore(pst,$('phm').nextSibling);
function pStats(n){
  const {hist,siks}=ST();let g=0,w=0,last=null,run=0,runW=null,best=0,bestRun=0;const part={},rival={};
  hist.forEach((x,k)=>{
    const t=[0,1].map(i=>Ph.split(x.names&&x.names[i]));const s=t.findIndex(a=>a.includes(n));if(s<0)return;
    g++;const won=x.w===s;if(won)w++;
    const m=t[s].find(v=>v!==n);if(real(m)){const p=part[m]=part[m]||{g:0,w:0};p.g++;if(won)p.w++}
    t[1-s].forEach(v=>{if(!real(v))return;const r=rival[v]=rival[v]||{g:0,w:0};r.g++;if(won)r.w++});
    if(runW===won)run++;else{runW=won;run=1}
    if(won){best++;bestRun=Math.max(bestRun,best)}else best=0;
    last={x,k,won};
  });
  const got=siks.filter(x=>sikPl(x).includes(n)).length,on=siks.filter(x=>Ph.split(x.opp).includes(n)).length;
  const pick=(o,f)=>Object.entries(o).filter(([,v])=>v.w>0).sort((a,b)=>f(b[1])-f(a[1])||b[1].g-a[1].g)[0];
  return{g,w,got,on,last,run,runW,bestRun,mate:pick(part,v=>v.w),mateMost:Object.entries(part).sort((a,b)=>b[1].g-a[1].g)[0],
    vic:pick(rival,v=>v.w)};
}
function renderPst(n){
  n=norm(n);if(!n){pst.innerHTML='';return}
  const s=pStats(n);
  if(!s.g&&!s.got&&!s.on){pst.innerHTML='<p class="pse">لسه ما لعب ولا عشرة مسجّلة.</p>';return}
  const P=pct(s.w,s.g),R=2*Math.PI*34;
  const tile=(v,l,c='')=>`<div class="pt ${c}"><b>${v}</b><small>${l}</small></div>`;
  const who=(e,txt)=>e?`<div class="pw">${Ph.av(e[0],'sm')}<div><small>${txt}</small><b>${esc(e[0])}</b><em>${e[1].w} من ${e[1].g}</em></div></div>`:'';
  pst.innerHTML=`<div class="psh"><svg class="pring" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><circle class="v" cx="40" cy="40" r="34" style="stroke-dasharray:${R};stroke-dashoffset:${R*(1-P/100)}"/></svg><div class="ppc"><b>${P}<i>%</i></b><small>نسبة الفوز</small></div></div>
  <div class="ptg">${tile(s.g,'عشرات لعبها')}${tile(s.w,'فاز بيها','ok')}${tile(s.g-s.w,'خسرها','bad')}${tile(s.got,'سيكات جابها','gd')}${tile(s.on,'اتسيّك','pk')}${tile(s.bestRun,'أطول سلسلة فوز')}</div>
  ${s.g&&s.run>1?`<p class="prun ${s.runW?'ok':'bad'}">${s.runW?'🔥 فايز':'خسران'} ${s.run} عشرات ورا بعض هسي</p>`:''}
  <div class="pws">${who(s.mate,'أكتر زول بيفوز معاهو')}${who(s.vic,'أكتر زول بيغلبو')}</div>
  ${s.last?`<button type="button" class="plast" data-oh="${s.last.k}"><small>آخر عشرة</small><b class="${s.last.won?'ok':'bad'}">${s.last.won?'فاز':'خسر'}</b><span>${esc(when(s.last.x))}</span><i>‹</i></button>`:''}
  ${s.g?`<button type="button" class="shotbtn pcbtn" data-pcard="${esc(n)}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>صوّر كارت اللاعب ورسّلو للقروب</span></button>`:''}`;
}
{const o=Ph.open;Ph.open=(n,f)=>{o(n,f);renderPst(n);box.scrollTop=0}}
Ph._kit=(...a)=>canvasKit(...a);Ph._pst=n=>pStats(n);
pst.addEventListener('click',e=>{const b=e.target.closest('[data-pcard]');if(!b)return;const n=b.dataset.pcard;$('phx').click();Ph.playerCard?.(n)});
pst.addEventListener('click',e=>{const b=e.target.closest('[data-oh]');if(!b)return;const k=+b.dataset.oh;$('phx').click();Ph.openHist?.(k,k+1)});

// ======== canvas helpers for the two pictures
const W=1080;
const loadIm=u=>new Promise(r=>{if(!u)return r(null);const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=u});
async function canvasKit(H,names){
  try{await document.fonts?.ready}catch(e){}
  const IM={};await Promise.all([...new Set(names)].map(async n=>{IM[n]=await loadIm(Ph.get(n))}));
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.direction='rtl';
  const rr=(x,y,w,h,r)=>{c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)};
  const T=(s,x,y,font,col,al='center',max=W-160)=>{let sz=+font.match(/(\d+)px/)[1],f=font;c.font=f;while(c.measureText(s).width>max&&sz>14){sz-=2;f=font.replace(/\d+px/,sz+'px');c.font=f}c.fillStyle=col;c.textAlign=al;const lt=/^[-\d\s:]+$/.test(s);if(lt)c.direction='ltr';c.fillText(s,x,y);c.direction='rtl';return c.measureText(s).width};
  const gold=(y0,y1)=>{const g=c.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#fff6e0');g.addColorStop(.45,'#ffc94a');g.addColorStop(1,'#ff7a3d');return g};
  // background, glows, faint suits, gold frame
  const bg=c.createRadialGradient(W/2,-100,80,W/2,H*.35,H*.95);bg.addColorStop(0,'#45229e');bg.addColorStop(.4,'#1a0f48');bg.addColorStop(1,'#05040f');c.fillStyle=bg;c.fillRect(0,0,W,H);
  [[160,380,'rgba(255,77,141,.22)',420],[W-120,H*.55,'rgba(79,240,200,.14)',460],[W*.3,H-260,'rgba(255,201,74,.12)',420]].forEach(([x,y,col,r])=>{const b=c.createRadialGradient(x,y,0,x,y,r);b.addColorStop(0,col);b.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=b;c.fillRect(0,0,W,H)});
  c.save();c.globalAlpha=.07;c.fillStyle='#fff';c.font='46px serif';c.textAlign='center';
  for(let y=70,k=0;y<H;y+=120)for(let x=60+(k++%2)*70;x<W;x+=140){c.save();c.translate(x,y);c.rotate((x*7+y)%60/60-.5);c.fillText('♠♥♣♦'[(x+y)/20%4|0],0,0);c.restore()}
  c.restore();
  rr(26,26,W-52,H-52,44);const fr=c.createLinearGradient(0,0,W,H);fr.addColorStop(0,'#fff1b8');fr.addColorStop(.3,'#ffc94a');fr.addColorStop(.6,'#ff7a3d');fr.addColorStop(1,'#ffc94a');c.lineWidth=5;c.strokeStyle=fr;c.stroke();
  rr(40,40,W-80,H-80,36);c.lineWidth=1.5;c.strokeStyle='rgba(255,201,74,.35)';c.stroke();
  // a photo in a playing-card frame, centred at x, top at y
  const card=(n,x,y,w,rot=0,dim)=>{const h=w*1.36,im=IM[n];c.save();c.translate(x,y+h/2);c.rotate(rot);c.translate(-w/2,-h/2);
    c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=30;c.shadowOffsetY=12;rr(0,0,w,h,w*.1);const pg=c.createLinearGradient(0,0,w,h);pg.addColorStop(0,'#fffaf0');pg.addColorStop(1,'#f1e2c0');c.fillStyle=pg;c.fill();c.restore();
    rr(0,0,w,h,w*.1);c.lineWidth=5;c.strokeStyle='#ffc94a';c.stroke();
    const p=w*.08,ph=w-2*p;c.save();rr(p,w*.15,ph,ph,w*.07);c.clip();
    if(im)c.drawImage(im,p,w*.15,ph,ph);else{const hh=hue(n),g=c.createLinearGradient(0,0,w,w);g.addColorStop(0,`hsl(${hh} 72% 52%)`);g.addColorStop(1,`hsl(${hh+60} 70% 24%)`);c.fillStyle=g;c.fillRect(p,w*.15,ph,ph);T([...n][0]||'؟',w/2,w*.15+ph*.68,`400 ${Math.round(ph*.5)}px Lalezar`,'#fff')}
    c.restore();
    c.font=`${Math.round(w*.13)}px serif`;c.textAlign='center';c.fillStyle='#1a0b1f';c.fillText('♠',w*.88,w*.13);c.save();c.translate(w*.12,h-w*.04);c.rotate(Math.PI);c.fillStyle='#d81b5a';c.fillText('♥',0,0);c.restore();
    T(n,w/2,w*.15+ph+w*.17,`700 ${Math.round(w*.12)}px "IBM Plex Sans Arabic"`,'#1a0b1f','center',w-2*p);
    if(dim){rr(0,0,w,h,w*.1);c.fillStyle='rgba(10,6,30,.35)';c.fill()}
    c.restore()};
  const chips=(list,y,sz=30)=>{c.font=`700 ${sz}px "IBM Plex Sans Arabic"`;const ws=list.map(t=>c.measureText(t).width+sz*2),tot=ws.reduce((a,b)=>a+b,0)+16*(list.length-1);let x=W/2+tot/2;
    list.forEach((t,i)=>{const w=ws[i];rr(x-w,y,w,sz*2,sz);c.fillStyle='rgba(255,255,255,.08)';c.fill();c.lineWidth=1.5;c.strokeStyle='rgba(255,201,74,.4)';c.stroke();T(t,x-w/2,y+sz*1.36,`700 ${sz}px "IBM Plex Sans Arabic"`,'#ffe7a0');x-=w+16})};
  const head=(y,title)=>{for(let i=0;i<4;i++){c.font='44px serif';c.fillStyle=i%2?'#ff4d8d':'#fff6e0';c.textAlign='center';c.fillText('♠♥♣♦'[i],W/2+(i-1.5)*60,y)}
    if(title){c.save();c.shadowColor='rgba(255,201,74,.55)';c.shadowBlur=30;T(title,W/2,y+110,'400 104px Lalezar',gold(y+20,y+120));c.restore()}};
  const foot=()=>{T('ويست',W/2,H-118,'400 46px Lalezar','rgba(255,231,160,.8)');T('صنع بواسطة Mohammed Khaled',W/2,H-72,'600 26px "IBM Plex Sans Arabic"','rgba(230,221,255,.6)')};
  return{cv,c,rr,T,gold,card,chips,head,foot};
}

// ======== 2. head-to-head
const vs=document.createElement('section');vs.className='hist vsx';vs.dataset.pg='hist';vs.dataset.hv='vs';
vs.innerHTML=`<div class="vsq" id="vsq"></div>
<div class="vsp"><select id="vsa" aria-label="الفريق الأول"></select><button type="button" class="vsw" id="vsw" aria-label="بدّل الجهتين">⇄</button><select id="vsb" aria-label="الفريق التاني"></select></div>
<div id="vsc"></div>`;
let sel=null;
function teamsAll(){
  const {hist}=ST(),cnt={},pairs={};
  hist.forEach((x,k)=>{if(!x.names)return;const a=tk(Ph.split(x.names[0])),b=tk(Ph.split(x.names[1]));if(!a||!b||a===b)return;
    cnt[a]=(cnt[a]||0)+1;cnt[b]=(cnt[b]||0)+1;const p=[a,b].sort().join('#');(pairs[p]=pairs[p]||[]).push(k)});
  return{cnt,pairs};
}
function curPair(){const s=ST().s;if(!s.teams)return null;const a=tk(s.teams[0].p||[]),b=tk(s.teams[1].p||[]);return a&&b&&a!==b&&tp(a).length===2&&tp(b).length===2?[a,b]:null}
function h2h(a,b){
  const {hist,siks}=ST();const L=[];
  hist.forEach((x,k)=>{if(!x.names)return;const t0=tk(Ph.split(x.names[0])),t1=tk(Ph.split(x.names[1]));
    let s=t0===a&&t1===b?0:t1===a&&t0===b?1:-1;if(s<0)return;
    const win=x.w===s?0:1,sc=x.sc?(s===0?x.sc:[x.sc[1],x.sc[0]]):null;L.push({x,k,win,sc})});
  const W2=[0,0],sk=[0,0],skv=[0,0];let big=[null,null],streak=[0,0],cur=[0,0],time=0,shots=0;
  L.forEach(m=>{W2[m.win]++;cur[m.win]++;cur[1-m.win]=0;streak[m.win]=Math.max(streak[m.win],cur[m.win]);
    if(m.sc){const d=m.sc[m.win]-m.sc[1-m.win];if(!big[m.win]||d>big[m.win].d)big[m.win]={d,sc:m.sc}}
    if(m.x.st&&m.x.ts&&m.x.ts>m.x.st&&m.x.ts-m.x.st<864e5)time+=m.x.ts-m.x.st;shots+=m.x.n||0});
  siks.forEach(x=>{const p=tk(sikPl(x)),o=tk(Ph.split(x.opp));const s=p===a&&o===b?0:p===b&&o===a?1:-1;if(s<0)return;sk[s]++;if(x.first)skv[s]++});
  const lastW=L.length?L[L.length-1].win:null;
  return{L,W:W2,sk,skv,big,streak,now:lastW==null?0:cur[lastW],lastW,time,shots};
}
function renderVs(){
  const {cnt,pairs}=teamsAll();
  const top=Object.entries(pairs).sort((a,b)=>b[1].length-a[1].length||b[1][b[1].length-1]-a[1][a[1].length-1]).slice(0,10);
  const cp=curPair();
  if(!sel||!cnt[sel[0]]&&!(cp&&cp.includes(sel[0]))){sel=cp&&pairs[[...cp].sort().join('#')]?cp:top[0]?top[0][0].split('#'):cp}
  // quick chips of the pairings you play most
  $('vsq').innerHTML=top.length?top.map(([p,l])=>{const [a,b]=p.split('#'),on=sel&&[...sel].sort().join('#')===p;
    return `<button type="button" class="vsch${on?' on':''}" data-vp="${esc(p)}">${Ph.duo(tp(a),'xs')}<i>VS</i>${Ph.duo(tp(b),'xs')}<em>${l.length}</em></button>`}).join(''):'';
  const all=Object.keys(cnt).sort((x,y)=>cnt[y]-cnt[x]);if(cp)cp.forEach(k=>{if(!all.includes(k))all.push(k)});
  const opts=v=>all.map(k=>`<option value="${esc(k)}"${k===v?' selected':''}>${esc(tl(k))}</option>`).join('');
  $('vsa').innerHTML=opts(sel?.[0]);$('vsb').innerHTML=opts(sel?.[1]);
  vs.querySelector('.vsp').hidden=all.length<2;
  const out=$('vsc');
  if(!sel||all.length<2){out.innerHTML='<p class="empty">لما تلعبو عشرات بيطلع هنا تاريخ كل فريقين مع بعض.</p>';return}
  const [a,b]=sel;
  if(a===b){out.innerHTML='<p class="empty">أختار فريقين مختلفين.</p>';return}
  const h=h2h(a,b),N=h.L.length,lead=h.W[0]===h.W[1]?-1:h.W[0]>h.W[1]?0:1,pa=N?pct(h.W[0],N):50;
  const side=(k,i)=>`<div class="vss s${i}${lead===i?' lead':''}">${lead===i?'<span class="vcr">👑</span>':''}<div class="vcards">${Ph.cards(tp(k),'vs')}</div><b class="vsn">${esc(tl(k))}</b></div>`;
  const line=(l,x,y,hi=1)=>`<div class="vrow"><b class="${hi&&x>y?'hi':''}">${x}</b><span>${l}</span><b class="${hi&&y>x?'hi':''}">${y}</b></div>`;
  const bg=m=>m?`<bdi dir="ltr">${m.sc[0]} : ${m.sc[1]}</bdi>`:'—';
  const status=!N?'لسه ما اتقابلو ولا مرة. العشرة الجاية بتكون الأولى!':lead<0?`متعادلين ${h.W[0]} – ${h.W[1]}`:`<b>${esc(tl(sel[lead]))}</b> متقدمين بـ ${plural(Math.abs(h.W[0]-h.W[1]),'عشرة','عشرات')}`;
  const L=h.L[N-1];
  out.innerHTML=`<div class="vsb">
    <div class="vstop">${side(a,0)}<div class="vsmid"><div class="vsv">VS</div><div class="vssc"><b class="${lead===0?'hi':''}">${h.W[0]}</b><i>–</i><b class="${lead===1?'hi':''}">${h.W[1]}</b></div><small>${N?plural(N,'عشرة','عشرات'):'ولا عشرة'}</small></div>${side(b,1)}</div>
    <div class="vbar" style="--p:${pa}%"><i></i><span>${N?pa+'%':''}</span><span>${N?100-pa+'%':''}</span></div>
    <p class="vstat">${status}</p>
    ${N?`<div class="vform"><small>آخر المواجهات (من القديمة للجديدة)</small><div>${h.L.slice(-10).map(m=>`<span class="f${m.win}" title="${esc(when(m.x))}">${m.win?'ب':'أ'}</span>`).join('')}</div><div class="vkey"><span class="f0">أ</span>${esc(tl(a))}<span class="f1">ب</span>${esc(tl(b))}</div></div>
    ${h.now>1?`<p class="vrun">🔥 <b>${esc(tl(sel[h.lastW]))}</b> فايزين ${h.now} مرات ورا بعض</p>`:''}
    <div class="vtab">${line('عشرات فازوها',h.W[0],h.W[1])}${line('سيكات',h.sk[0],h.sk[1])}${line('سيك وش',h.skv[0],h.skv[1])}${line('أطول سلسلة فوز',h.streak[0],h.streak[1])}<div class="vrow"><b>${bg(h.big[0])}</b><span>أكبر فوز</span><b>${bg(h.big[1])}</b></div></div>
    <button type="button" class="vlast" data-oh="${L.k}"><small>آخر مواجهة · ${esc(when(L.x))}</small><span>قامت لـ <b>${esc(tl(sel[L.win]))}</b></span>${L.sc?`<em><bdi dir="ltr">${L.sc[0]} : ${L.sc[1]}</bdi></em>`:''}<i>‹</i></button>
    <div class="vfoot">${h.time?`<span>⏱ لعبو مع بعض <b>${dur(h.time)}</b></span>`:''}<span>🂠 <b>${h.shots}</b> شوته</span>${h.L[0].x.ts?`<span>أول مواجهة <b>${dshort(h.L[0].x.ts)}</b></span>`:''}</div>
    <button type="button" class="shotbtn vshot" id="vshot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>صوّر المواجهة ورسّلها للقروب</span></button>`:''}
  </div>`;
  out.querySelector('.vsb').classList.add('in');
}
vs.addEventListener('click',e=>{
  const q=e.target.closest('[data-vp]');if(q){sel=q.dataset.vp.split('#');renderVs();window.Sfx?.play('tap');return}
  if(e.target.closest('#vsw')&&sel){sel=[sel[1],sel[0]];renderVs();window.Sfx?.play('tap');return}
  const o=e.target.closest('[data-oh]');if(o){Ph.openHist?.(+o.dataset.oh,+o.dataset.oh+1);return}
  if(e.target.closest('#vshot'))vsPic();
});
vs.addEventListener('change',e=>{if(e.target.id==='vsa'||e.target.id==='vsb'){sel=[$('vsa').value,$('vsb').value];renderVs()}});
async function vsPic(){
  if(!sel)return;const [a,b]=sel,h=h2h(a,b),N=h.L.length;if(!N)return;
  const H=1350,K=await canvasKit(H,[...tp(a),...tp(b)]),{c,T,gold,card,chips,head,foot,rr}=K;
  head(110,'المواجهات');
  const cw=190,lead=h.W[0]===h.W[1]?-1:h.W[0]>h.W[1]?0:1;
  // side a on the right, side b on the left (Arabic reads right to left)
  [[a,W-270,0],[b,270,1]].forEach(([k,x,i])=>{const p=tp(k);card(p[0],x+70,300,cw,.07);card(p[1]||'',x-70,316,cw,-.07);
    T(tl(k),x,640,'700 40px "IBM Plex Sans Arabic"',lead===i?'#ffe7a0':'#e6ddff','center',420);if(lead===i)T('👑',x,288,'60px serif','#fff')});
  c.save();c.shadowColor='rgba(255,77,141,.7)';c.shadowBlur=40;T('VS',W/2,470,'400 120px Lalezar','#ff4d8d');c.restore();
  c.save();c.shadowColor='rgba(255,201,74,.5)';c.shadowBlur=40;
  T(String(h.W[0]),W/2+150,830,'400 220px Lalezar',lead===0?gold(650,840):'#b9b2e0');T('–',W/2,800,'400 120px Lalezar','#8c84c0');T(String(h.W[1]),W/2-150,830,'400 220px Lalezar',lead===1?gold(650,840):'#b9b2e0');c.restore();
  T(N===1?'عشرة واحدة':`من ${plural(N,'عشرة','عشرات')}`,W/2,890,'700 36px "IBM Plex Sans Arabic"','#c9c0f0');
  // ratio bar
  const pa=h.W[0]/N,bx=140,bw=W-280,by=930;rr(bx,by,bw,22,11);c.fillStyle='rgba(255,77,141,.85)';c.fill();
  c.save();rr(bx,by,bw,22,11);c.clip();c.fillStyle='#4ff0c8';c.fillRect(bx+bw*(1-pa),by,bw*pa,22);c.restore();
  const rows=[['سيكات',h.sk[0],h.sk[1]],['أطول سلسلة فوز',h.streak[0],h.streak[1]]];
  rows.forEach(([l,x,y],i)=>{const yy=1030+i*62;T(String(x),W-200,yy,'400 50px Lalezar',x>y?'#ffe7a0':'#e6ddff');T(l,W/2,yy-6,'700 32px "IBM Plex Sans Arabic"','#c9c0f0');T(String(y),200,yy,'400 50px Lalezar',y>x?'#ffe7a0':'#e6ddff')});
  const L=h.L[N-1];chips([`آخر مواجهة: ${L.x.ts?dshort(L.x.ts):L.x.at||''}`,L.sc?`${L.sc[0]} : ${L.sc[1]}`:'',h.time?`⏱ ${dur(h.time)}`:''].filter(Boolean),1135,28);
  foot();
  Ph.shotCv?.(K.cv,'مواجهة');
}

// ======== 3. month board
const mo=document.createElement('section');mo.className='hist mox';mo.dataset.pg='hist';mo.dataset.hv='mo';
mo.innerHTML=`<div class="moh"><button type="button" class="mon" id="mop" aria-label="الشهر القبلو">›</button><div><h2 id="mot"></h2><small id="mos"></small></div><button type="button" class="mon" id="mon" aria-label="الشهر البعدو">‹</button></div><div id="moc"></div>`;
let mOff=0;
function renderMo(){
  const {hist,siks}=ST(),d=new Date();d.setDate(1);d.setMonth(d.getMonth()+mOff);
  const y=d.getFullYear(),m=d.getMonth(),inM=x=>{if(!x.ts)return false;const t=new Date(x.ts);return t.getFullYear()===y&&t.getMonth()===m};
  $('mot').textContent=d.toLocaleDateString('ar',{month:'long',year:'numeric'});
  $('mon').disabled=mOff>=0;
  const g=hist.filter(inM),sk=siks.filter(inM),P={};
  g.forEach(x=>{[0,1].forEach(i=>Ph.split(x.names&&x.names[i]).forEach(n=>{if(!real(n))return;const p=P[n]=P[n]||{g:0,w:0,sk:0};p.g++;if(x.w===i)p.w++}))});
  sk.forEach(x=>sikPl(x).forEach(n=>{if(P[n])P[n].sk++}));
  const R=Object.entries(P).sort((a,b)=>b[1].w-a[1].w||pct(b[1].w,b[1].g)-pct(a[1].w,a[1].g)||b[1].sk-a[1].sk||a[1].g-b[1].g);
  $('mos').textContent=g.length?`${plural(g.length,'عشرة','عشرات')} · ${plural(sk.length,'سيك','سيكات')}${mOff===0?' · بتبدا من الصفر أول الشهر':''}`:'';
  if(!R.length){$('moc').innerHTML=`<p class="empty">${mOff===0?'لسه ما في عشرات الشهر ده. أول عشرة بتفتح اللوحة!':'ما في عشرات في الشهر ده.'}</p>`;return}
  const pod=[R[1],R[0],R[2]].map((r,i)=>r?`<div class="pod p${[2,1,3][i]}">${i===1?'<span class="vcr">👑</span>':''}${Ph.av(r[0],'lg')}<b>${esc(r[0])}</b><em>${r[1].w} <small>فوز</small></em><div class="ped">${[2,1,3][i]}</div></div>`:'<div class="pod"></div>').join('');
  $('moc').innerHTML=`<div class="podium">${pod}</div><ol class="mol">${R.map(([n,v],i)=>`<li${i<3?' class="tp"':''}><span class="rk">${i+1}</span><button type="button" class="pbtn" data-ph="${esc(n)}">${Ph.av(n,'sm')}</button><div class="mi"><b>${esc(n)}</b><small>فاز ${v.w} من ${v.g}${v.sk?` · ${plural(v.sk,'سيك','سيكات')}`:''}</small><i style="--p:${pct(v.w,v.g)}%"></i></div><em>${pct(v.w,v.g)}<small>%</small></em></li>`).join('')}</ol>`;
}
mo.addEventListener('click',e=>{if(e.target.closest('#mop')){mOff--;renderMo()}else if(e.target.closest('#mon')&&mOff<0){mOff++;renderMo()}});

// sub-tabs inside the record screen: the games, head-to-head, the month
const seg=document.createElement('section');seg.className='hist hseg';seg.dataset.pg='hist';
seg.innerHTML='<div class="sgw" role="tablist"><i class="sgi"></i><button type="button" role="tab" data-hv="log">العشرات</button><button type="button" role="tab" data-hv="vs">المواجهات</button><button type="button" role="tab" data-hv="mo">لوحة الشهر</button><button type="button" role="tab" data-hv="rec">الأرقام</button></div>';
{const hs=[...document.querySelectorAll('.low section.hist[data-pg="hist"]')];hs.forEach(s=>s.dataset.hv='log');
 const first=hs[0];first.parentNode.insertBefore(seg,first);first.parentNode.insertBefore(vs,first);first.parentNode.insertBefore(mo,first)}
let hv='log';try{hv=sessionStorage.getItem('west-hv')||'log'}catch(e){}
const setHv=(k,anim)=>{hv=k;document.body.dataset.hv=k;const bs=[...seg.querySelectorAll('button')];const i=bs.findIndex(b=>b.dataset.hv===k);bs.forEach((b,j)=>b.setAttribute('aria-selected',j===i));seg.querySelector('.sgi').style.setProperty('--i',i);
  if(k==='vs')renderVs();if(k==='mo')renderMo();if(k==='rec')Ph.renderRec?.();try{sessionStorage.setItem('west-hv',k)}catch(e){}
  if(anim){document.body.classList.remove('hvsw');void document.body.offsetWidth;document.body.classList.add('hvsw')}};
seg.addEventListener('click',e=>{const b=e.target.closest('[data-hv]');if(b&&b.dataset.hv!==hv){setHv(b.dataset.hv,true);window.Sfx?.play('tap')}});
setHv(hv);
Tabs.on('hist',()=>setHv(hv));
// the head title follows the sub-tab
{const H={log:null,vs:['المواجهات','كل فريقين مع بعض: منو غالب منو، والسيكات، وآخر مرة اتقابلو.'],mo:['لوحة الشهر','ترتيب اللاعبين بالعشرات الفازو بيها الشهر ده. بتبدا من الصفر كل شهر.'],rec:['الأرقام القياسية','أسرع عشرة، أكبر فرق، أطول سلسلة فوز... أضغط على أي رقم عشان تشوف العشرة.']};
 const tt=()=>{if(Tabs.cur!=='hist')return;const v=H[hv];if(v){$('ptt').textContent=v[0];$('pts').textContent=v[1]}};
 Tabs.on('hist',()=>setTimeout(tt,0));seg.addEventListener('click',()=>setTimeout(()=>{if(hv==='log'){Tabs.go('hist',true)}else tt()},0))}

// ======== 4. game clock on the play screen
const db=$('dealbar');
if(db){const ck=document.createElement('div');ck.id='gclk';ck.className='gclk';ck.hidden=true;ck.setAttribute('aria-live','off');db.parentNode.insertBefore(ck,db);
  const two=v=>String(v).padStart(2,'0');
  const tick=()=>{const s=ST().s;const on=s.rounds&&s.rounds.length&&!s.done&&s.gStart;ck.hidden=!on;if(!on)return;
    const t=Math.max(0,Math.floor((Date.now()-s.gStart)/1000)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),sec=t%60;
    ck.innerHTML=`<span class="gdot"></span><span>العشرة دي ماشة ليها</span><b dir="ltr">${h?h+':'+two(m):m}:${two(sec)}</b>`};
  tick();setInterval(tick,1000)}

// ======== 5. picture of the game that just ended
const ov=$('over');
if(ov){const tl0=ov.querySelector('.tools'),pb=document.createElement('button');pb.type='button';pb.className='shotbtn wshot';pb.id='wshot';
  pb.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>صوّر العشرة دي ورسّلها للقروب</span>';
  tl0.parentNode.insertBefore(pb,tl0);
  pb.addEventListener('click',async()=>{const {hist}=ST(),x=hist[hist.length-1];if(!x)return;pb.disabled=true;try{await gamePic(x,hist.length)}finally{pb.disabled=false}});
}
async function gamePic(x,no){
  const w=x.w,l=1-w,win=Ph.split(x.names[w]),los=Ph.split(x.names[l]);
  const H=1350,K=await canvasKit(H,[...win,...los]),{c,T,gold,card,chips,head,foot}=K;
  head(100,'');
  T(x.sik?'سيك وش!':'قامت لـ',W/2,240,'400 96px Lalezar',x.sik?'#ff4d8d':'#e6ddff');
  c.save();c.shadowColor='rgba(255,201,74,.55)';c.shadowBlur=30;T(win.join(' و '),W/2,345,'400 92px Lalezar',gold(260,350),'center',W-180);c.restore();
  const cw=300;card(win[0]||'',W/2+170,400,cw,.06);card(win[1]||'',W/2-170,400,cw,-.06);
  T('👑',W/2,440,'84px serif','#fff');
  const s=x.sc||[0,0],ws=s[w],ls=s[l];
  c.save();c.shadowColor='rgba(255,201,74,.5)';c.shadowBlur=36;T(String(ws),W/2+170,1010,'400 170px Lalezar',gold(860,1010));c.restore();
  T(':',W/2,990,'400 120px Lalezar','#8c84c0');T(String(ls),W/2-170,1010,'400 170px Lalezar','#b9b2e0');
  T('على '+los.join(' و '),W/2,1080,'700 42px "IBM Plex Sans Arabic"','#c9c0f0');
  const d=x.st&&x.ts&&x.ts>x.st?x.ts-x.st:0;
  chips([`العشرة ${no}`,`${plural(x.n||0,'شوته','شوتات')}`,d?`⏱ ${dur(d)}`:'',x.ts?dshort(x.ts):x.at||''].filter(Boolean),1120,28);
  foot();
  Ph.shotCv?.(K.cv,'عشرة-'+no);
}
})();

// ---------- records, the night summary and the game chart
(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=n=>String(n||'').trim().replace(/\s+/g,' ');
const ST=()=>{const s=Ph.state?.()||{};return{hist:s.hist||[],siks:s.siks||[],s}};
const real=n=>n&&!/^لاعب \d+$/.test(n);
const tk=a=>a.map(norm).filter(Boolean).sort((x,y)=>x.localeCompare(y,'ar')).join('|');
const mm=v=>v===1?'دقيقة':v===2?'دقيقتين':v<=10?v+' دقايق':v+' دقيقة';
const dur=ms=>{const m=Math.max(1,Math.round(ms/60000)),h=Math.floor(m/60),r=m%60;return h?`${h===1?'ساعة':h===2?'ساعتين':h+' ساعات'}${r?` و ${mm(r)}`:''}`:mm(m)};
const dshort=ts=>new Date(ts).toLocaleDateString('ar',{day:'numeric',month:'short',year:'numeric'});
const gdur=x=>x.st&&x.ts&&x.ts>x.st&&x.ts-x.st<864e5?x.ts-x.st:0;
// a night runs past midnight: count a game before 6am with the day before
const nightOf=ts=>new Date(ts-6*36e5).toDateString();
const nightName=ts=>new Date(ts-6*36e5).toLocaleDateString('ar',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const plural=(n,a,b)=>`${n} ${n===1||n>10?a:b}`;
// how far behind the winner fell before coming back
const comeback=x=>{if(!x.r||!x.r.length)return 0;let a=[0,0],m=0;x.r.forEach(r=>{a=[a[0]+r[0],a[1]+r[1]];m=Math.max(m,a[1-x.w]-a[x.w])});return m};

// ======== 1. records
function recs(hist,siks){
  const R=[];const best=(id,ic,t,pick,val,fmt,ok=()=>true)=>{let b=null;hist.forEach((x,k)=>{if(!x.names||!ok(x))return;const v=val(x);if(v==null)return;if(!b||(pick==='min'?v<b.v:v>b.v))b={v,x,k}});
    if(b)R.push({id,ic,t,v:b.v,txt:fmt(b.v,b.x),who:b.x.names[b.x.w],x:b.x,k:b.k})};
  best('fast','⚡','أسرع عشرة','min',x=>{const d=gdur(x);return d>=60000?d:null},v=>dur(v));
  best('long','🐢','أطول عشرة','max',x=>gdur(x)||null,v=>dur(v));
  best('shots','🎯','أقل شوتات لعشرة','min',x=>x.n>0?x.n:null,v=>plural(v,'شوته','شوتات'));
  best('margin','💥','أكبر فرق نتيجة','max',x=>x.sc?x.sc[x.w]-x.sc[1-x.w]:null,(v,x)=>`${x.sc[x.w]} : ${x.sc[1-x.w]}`);
  best('back','🔄','أكبر رجعة','max',x=>{const c=comeback(x);return c>0?c:null},v=>`كانو متأخرين بفرق ${v}`);
  // longest run of games one team won one after the other
  {let run=0,prev='',b=null;hist.forEach((x,k)=>{if(!x.names)return;const w=tk(Ph.split(x.names[x.w]));run=w===prev?run+1:1;prev=w;if(run>1&&(!b||run>b.v))b={v:run,x,k}});
   if(b)R.push({id:'streak',ic:'🔥',t:'أطول سلسلة فوز',v:b.v,txt:`${b.v} عشرات ورا بعض`,who:b.x.names[b.x.w],x:b.x,k:b.k})}
  // nights
  const byN=(list,f)=>{const m={};list.forEach((x,k)=>{if(!x.ts)return;const n=nightOf(x.ts);(m[n]=m[n]||[]).push(k)});let b=null;for(const n in m)if(m[n].length>1&&(!b||m[n].length>b.length))b=m[n];return b};
  {const b=byN(hist);if(b){const x=hist[b[b.length-1]];R.push({id:'ngames',ic:'🌙',t:'أكتر عشرات في ليلة',v:b.length,txt:plural(b.length,'عشرة','عشرات'),who:'',day:nightName(x.ts),x,k:b[b.length-1]})}}
  {const b=byN(siks);if(b){const x=siks[b[b.length-1]];R.push({id:'nsiks',ic:'🃏',t:'أكتر سيكات في ليلة',v:b.length,txt:plural(b.length,'سيك','سيكات'),who:'',day:nightName(x.ts),x:null,k:-1})}}
  return R;
}
const rec=document.createElement('section');rec.className='hist recx';rec.dataset.pg='hist';rec.dataset.hv='rec';
rec.innerHTML='<div id="recc"></div>';
{const mo=document.querySelector('.mox');mo.parentNode.insertBefore(rec,mo.nextSibling)}
function renderRec(){
  const {hist,siks}=ST(),R=recs(hist,siks);
  if(!R.length){$('recc').innerHTML='<p class="empty">لما تلعبو عشرات بتطلع هنا الأرقام القياسية: أسرع عشرة، أكبر فرق، أطول سلسلة فوز...</p>';return}
  $('recc').innerHTML='<div class="rgrid">'+R.map((r,i)=>`<button type="button" class="rcard r-${r.id}" style="--n:${i}"${r.k>=0?` data-oh="${r.k}"`:''}>
    <span class="ric">${r.ic}</span><small>${r.t}</small><b class="rval">${esc(r.txt)}</b>
    ${r.who?`<span class="rwho">${Ph.duo(Ph.split(r.who),'xs')}<em>${esc(r.who)}</em></span>`:''}
    <span class="rdt">${esc(r.day||(r.x&&r.x.ts?dshort(r.x.ts):''))}</span></button>`).join('')+'</div>';
}
rec.addEventListener('click',e=>{const b=e.target.closest('[data-oh]');if(b)Ph.openHist?.(+b.dataset.oh,+b.dataset.oh+1)});
Ph.renderRec=renderRec;
// a new record on the win screen
const ov=$('over'),wrec=document.createElement('div');wrec.className='wrec';wrec.hidden=true;
if(ov){const w=$('wshot')||ov.querySelector('.tools');w.parentNode.insertBefore(wrec,w)}
const newRecs=()=>{const {hist,siks}=ST();if(hist.length<2)return[];const last=hist.length-1;
  const before=recs(hist.slice(0,-1),siks),after=recs(hist,siks);
  return after.filter(r=>{if(r.k!==last||r.id==='nsiks'||r.id==='ngames')return false;const o=before.find(b=>b.id===r.id);return o&&o.v!==r.v})};
let seen=-1;
if(ov)new MutationObserver(()=>{if(!ov.classList.contains('on'))return;const n=ST().hist.length;if(n===seen)return;seen=n;
  const R=newRecs();wrec.hidden=!R.length;
  wrec.innerHTML=R.map(r=>`<div><span>${r.ic}</span><b>رقم قياسي جديد!</b><small>${r.t}: ${esc(r.txt)}</small></div>`).join('')}).observe(ov,{attributes:true,attributeFilter:['class']});

// ======== 2. the night summary
const nightGames=()=>{const {hist}=ST();const L=[];for(let k=hist.length-1;k>=0;k--){const x=hist[k];if(!x.ts)break;if(L.length&&hist[L[0]].ts-x.ts>5*36e5)break;L.unshift(k)}
  if(L.length&&Date.now()-hist[L[L.length-1]].ts>18*36e5)return[];return L};
const ns=document.createElement('div');ns.id='ngs';ns.setAttribute('role','dialog');ns.setAttribute('aria-modal','true');ns.setAttribute('aria-label','ملخص الليلة');
ns.innerHTML='<div class="ngbox"><button type="button" class="hdx" id="ngx" aria-label="اقفل">✕</button><div id="ngc"></div></div>';
document.body.appendChild(ns);
const nb=document.createElement('button');nb.type='button';nb.className='ngbtn';nb.id='ngbtn';nb.hidden=true;nb.innerHTML='<span>🌙</span>ملخص الليلة';
{const ck=$('gclk');if(ck)ck.parentNode.insertBefore(nb,ck.nextSibling)}
const syncNb=()=>{nb.hidden=!nightGames().length};
syncNb();setTimeout(syncNb,400);setInterval(syncNb,5000);Tabs.on('play',syncNb);
function openNight(){
  const {hist,siks}=ST(),K=nightGames();if(!K.length)return;
  const G=K.map(k=>hist[k]),t0=G[0].ts,nk=nightOf(G[G.length-1].ts);
  const sk=siks.filter(x=>x.ts&&x.ts>=(G[0].st||t0)-36e5&&x.ts<=G[G.length-1].ts+36e5);
  const P={},T={};
  G.forEach(x=>{[0,1].forEach(i=>{const p=Ph.split(x.names[i]);p.forEach(n=>{if(!real(n))return;const o=P[n]=P[n]||{g:0,w:0};o.g++;if(x.w===i)o.w++});
    const t=tk(p),o=T[t]=T[t]||{g:0,w:0};o.g++;if(x.w===i)o.w++})});
  const rank=o=>Object.entries(o).sort((a,b)=>b[1].w-a[1].w||(b[1].w/b[1].g)-(a[1].w/a[1].g)||b[1].g-a[1].g);
  const pr=rank(P),tr=rank(T),star=pr[0],team=tr[0];
  const time=G.reduce((a,x)=>a+gdur(x),0),shots=G.reduce((a,x)=>a+(x.n||0),0);
  const timed=G.map((x,i)=>({x,k:K[i],d:gdur(x)})).filter(e=>e.d>=60000);
  const fast=timed.length>1?timed.reduce((a,b)=>b.d<a.d?b:a):null,long=timed.length>1?timed.reduce((a,b)=>b.d>a.d?b:a):null;
  // records set tonight
  const R=recs(hist,siks).filter(r=>K.includes(r.k));
  const chip=(v,l)=>`<div><b>${v}</b><small>${l}</small></div>`;
  $('ngc').innerHTML=`<div class="ngtop"><span class="ngm">🌙</span><h3>ملخص الليلة</h3><p>${esc(nightName(G[G.length-1].ts))}</p></div>
  <div class="ngch">${chip(G.length,G.length===1?'عشرة':'عشرات')}${chip(shots,'شوته')}${chip(sk.length,'سيكات')}${time?chip(dur(time),'زمن اللعب'):''}</div>
  ${star&&star[1].w?`<div class="ngstar"><small>نجم الليلة</small>${Ph.card(star[0],'ng')}<b>${esc(star[0])}</b><em>فاز ${star[1].w} من ${star[1].g}</em></div>`:''}
  ${team&&team[1].w?`<div class="ngteam"><small>أحسن فريق الليلة</small>${Ph.duo(team[0].split('|'),'md')}<b>${esc(team[0].split('|').join(' و '))}</b><em>${plural(team[1].w,'عشرة','عشرات')} من ${team[1].g}</em></div>`:''}
  ${R.length?`<div class="ngrec"><small>أرقام قياسية الليلة</small>${R.map(r=>`<div><span>${r.ic}</span><b>${r.t}</b><em>${esc(r.txt)}</em></div>`).join('')}</div>`:''}
  ${fast||long?`<div class="ngfl">${fast?`<div><small>⚡ أسرع عشرة</small><b>${dur(fast.d)}</b><em>${esc(fast.x.names[fast.x.w])}</em></div>`:''}${long?`<div><small>🐢 أطول عشرة</small><b>${dur(long.d)}</b><em>${esc(long.x.names[long.x.w])}</em></div>`:''}</div>`:''}
  <div class="ngpl"><small>اللاعبين الليلة</small>${pr.map(([n,v],i)=>`<div style="--n:${i}"><span class="rk">${i+1}</span>${Ph.av(n,'sm')}<b>${esc(n)}</b><i style="--p:${Math.round(v.w*100/v.g)}%"></i><em>${v.w}<small>/${v.g}</small></em></div>`).join('')}</div>
  <button type="button" class="shotbtn" id="ngshot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg><span>صوّر الليلة ورسّلها للقروب</span></button>`;
  ns.classList.add('on');ns.querySelector('.ngbox').scrollTop=0;document.body.classList.add('modal');window.Sfx?.play('tap');
}
const closeN=()=>{ns.classList.remove('on');document.body.classList.remove('modal')};
nb.addEventListener('click',openNight);
ns.addEventListener('click',e=>{if(e.target===ns||e.target.closest('#ngx')){closeN();return}if(e.target.closest('#ngshot')){closeN();$('shotLast')?.click()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&ns.classList.contains('on'))closeN()});

// ======== 3. the game chart, inside a game's details
Ph.chart=x=>{
  if(!x.r||x.r.length<2)return'';
  const pts=[[0,0]];let a=[0,0];x.r.forEach(r=>{a=[a[0]+r[0],a[1]+r[1]];pts.push(a.slice())});
  const lo=Math.min(-25,...pts.flat()),hi=Math.max(25,...pts.flat()),n=pts.length-1;
  const Wd=320,Hd=170,px=24,py=12,X=i=>px+(Wd-px-8)*i/n,Y=v=>py+(Hd-2*py)*(hi-v)/(hi-lo);
  const path=s=>pts.map((p,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(p[s]).toFixed(1)).join(' ');
  let lead=0,ch=0;pts.forEach(p=>{const l=Math.sign(p[0]-p[1]);if(l&&lead&&l!==lead)ch++;if(l)lead=l});
  const cb=comeback(x);
  const gl=[25,0,-25].map(v=>`<line x1="${px}" x2="${Wd-8}" y1="${Y(v)}" y2="${Y(v)}" class="${v?'g25':'g0'}"/><text x="${px-4}" y="${Y(v)+4}">${v}</text>`).join('');
  const dots=s=>pts.map((p,i)=>i?`<circle cx="${X(i).toFixed(1)}" cy="${Y(p[s]).toFixed(1)}" r="${i===n?4.5:2.4}" class="d${s}" style="--d:${(.15+i/n*1.2).toFixed(2)}s"/>`:'').join('');
  return `<div class="sub">النتيجة شوته بشوته</div><div class="gch"><svg viewBox="0 0 ${Wd} ${Hd}" role="img" aria-label="رسم النتيجة">${gl}
    <path d="${path(1)}" class="l1" pathLength="1"/><path d="${path(0)}" class="l0" pathLength="1"/>${dots(1)}${dots(0)}</svg>
    <div class="gkey"><span><i class="k0"></i>${esc(x.names[0])}</span><span><i class="k1"></i>${esc(x.names[1])}</span></div>
    <div class="gfacts">${ch?`<span>🔀 الأسبقية اتغيّرت <b>${ch===1?'مرة':ch===2?'مرتين':ch+' مرات'}</b></span>`:'<span>📈 الفايزين كانو قدام طول الوقت</span>'}${cb>0?`<span>🔄 الفايزين كانو متأخرين بفرق <b>${cb}</b> ورجعو</span>`:''}</div></div>`;
};
})();

// ---------- the player card: one player's numbers on a big card for the group chat
(()=>{
const W=1080,H=1350;
const plural=(n,a,b)=>`${n} ${n===1||n>10?a:b}`;
// a fun overall rating, 40 to 99: mostly the win rate, a little for games played and siks
const rating=s=>Math.max(40,Math.min(99,Math.round(45+(s.g?s.w/s.g:0)*40+Math.min(s.g,30)*.3+Math.min(s.got,10)*.6-Math.min(s.on,10)*.3)));
Ph.rating=n=>rating(Ph._pst(n));
Ph.playerCard=async n=>{
  const s=Ph._pst(n),r=rating(s),pct=s.g?Math.round(s.w*100/s.g):0;
  const tier=r>=85?{n:'أسطورة',a:'#2a1458',b:'#0d0626',ink:'#ffe7a0',sub:'#ffc94a',line:'#ffc94a'}:r>=72?{n:'دهبي',a:'#fff1b8',b:'#d99a1e',ink:'#2a1a05',sub:'#6b4300',line:'rgba(80,50,0,.35)'}:r>=60?{n:'فضي',a:'#f4f6ff',b:'#8790ad',ink:'#161a2b',sub:'#3c4463',line:'rgba(20,25,45,.3)'}:{n:'برونزي',a:'#ffd8b8',b:'#9a5530',ink:'#2a1206',sub:'#5a2a10',line:'rgba(60,25,5,.3)'};
  const K=await Ph._kit(H,[n]),{c,T,foot}=K;
  const x0=150,y0=130,w=780,h=1060,cut=110;
  const shape=()=>{c.beginPath();c.moveTo(x0+cut,y0);c.lineTo(x0+w-cut,y0);c.quadraticCurveTo(x0+w-cut*.4,y0+cut*.15,x0+w,y0+cut);c.lineTo(x0+w,y0+h-150);c.quadraticCurveTo(x0+w,y0+h-60,x0+w/2,y0+h);c.quadraticCurveTo(x0,y0+h-60,x0,y0+h-150);c.lineTo(x0,y0+cut);c.quadraticCurveTo(x0+cut*.4,y0+cut*.15,x0+cut,y0);c.closePath()};
  // card body with glow, then a shine
  c.save();c.shadowColor=r>=85?'rgba(255,77,141,.6)':'rgba(255,201,74,.55)';c.shadowBlur=80;shape();const g=c.createLinearGradient(x0,y0,x0+w,y0+h);g.addColorStop(0,tier.a);g.addColorStop(1,tier.b);c.fillStyle=g;c.fill();c.restore();
  c.save();shape();c.clip();
  const sh=c.createLinearGradient(x0,y0,x0+w,y0+h*.6);sh.addColorStop(.35,'rgba(255,255,255,0)');sh.addColorStop(.5,'rgba(255,255,255,.28)');sh.addColorStop(.65,'rgba(255,255,255,0)');c.fillStyle=sh;c.fillRect(x0,y0,w,h);
    // the photo, fading into the card at the bottom
  const im=await new Promise(res=>{const u=Ph.get(n);if(!u)return res(null);const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=u});
  const px=x0+300,py=y0+80,ps=440;
  if(im)c.drawImage(im,px,py,ps,ps);else{c.fillStyle='rgba(0,0,0,.12)';c.fillRect(px,py,ps,ps);T([...n][0]||'؟',px+ps/2,py+ps*.68,'400 260px Lalezar',tier.ink)}
  const fd=c.createLinearGradient(0,py+ps*.55,0,py+ps);fd.addColorStop(0,'rgba(0,0,0,0)');
  const mid=r>=85?'rgba(26,12,60,1)':tier.b;fd.addColorStop(1,mid);c.fillStyle=fd;c.fillRect(px-2,py+ps*.55,ps+4,ps*.45+2);
  const sd=c.createLinearGradient(px,0,px+90,0);sd.addColorStop(0,r>=85?'rgba(42,20,88,1)':tier.a);sd.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sd;c.fillRect(px-2,py,92,ps);
  c.restore();
  shape();c.lineWidth=8;c.strokeStyle=r>=85?'#ffc94a':'rgba(255,255,255,.75)';c.stroke();
  // rating column
  const lx=x0+150;
  T(String(r),lx,y0+250,'400 190px Lalezar',tier.ink,'center',260);
  T('التقييم',lx,y0+310,'700 34px "IBM Plex Sans Arabic"',tier.sub);
  c.fillStyle=tier.line;c.fillRect(lx-60,y0+345,120,4);
  T(tier.n,lx,y0+410,'400 48px Lalezar',tier.ink,'center',260);
  T('♠ ♥ ♣ ♦',lx,y0+475,'36px serif',tier.sub);
  // name
  T(n,x0+w/2,y0+600,'400 104px Lalezar',tier.ink,'center',w-120);
  c.fillStyle=tier.line;c.fillRect(x0+90,y0+640,w-180,4);
  // numbers, two rows of three
  const st=[[s.g,'لعب'],[s.w,'فاز'],[pct+'%','نسبة الفوز'],[s.got,'سيكات جابها'],[s.on,'اتسيّك'],[s.bestRun,'أطول سلسلة']];
  st.forEach(([v,l],i)=>{const cx=x0+w-150-(i%3)*(w-300)/2,cy=y0+745+Math.floor(i/3)*140;T(String(v),cx,cy,'400 84px Lalezar',tier.ink,'center',220);T(l,cx,cy+46,'700 30px "IBM Plex Sans Arabic"',tier.sub,'center',230)});
  if(s.mate)T(`أكتر زول بيفوز معاهو: ${s.mate[0]} · ${plural(s.mate[1].w,'عشرة','عشرات')}`,x0+w/2,y0+1010,'700 30px "IBM Plex Sans Arabic"',tier.sub,'center',w-200);
  foot();
  Ph.shotCv?.(K.cv,'كارت-'+n);
};
})();
