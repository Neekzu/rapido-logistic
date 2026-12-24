// Ein Lichtzustand für alles: Film, Himmel, Scheinwerfer und Seitenfarben folgen derselben Kurve.
// Tag und Nacht liegen untereinander im selben Videobild und können dadurch nie auseinanderlaufen.
// Beim Öffnen fährt der Actros einmal ein, danach läuft die Fahrt nahtlos als Schleife weiter.
(()=>{
 const scene=$('.scene'),pause=$('#motion'),screen=$('#road'),drive=$('#drive'),arrive=$('#arrive'),draw=screen.getContext('2d',{alpha:false});
 const tall=matchMedia('(max-width:800px) and (max-aspect-ratio:1/1)'),pick=()=>'media/fahrt-'+(tall.matches?'m':innerWidth*devicePixelRatio>2000&&!navigator.connection?.saveData?'2560':'1920');
 let url=pick();
 const now={dark:0,gold:0,blue:0,lamps:0,ui:0,x:50},goal={...now},soft={...now};
 let film=arrive,ready=false,active=false,held=false,loop=0,callback=0,last=0,worn='',shown=false,lost=false;
 const still=part=>['Tag','Nacht'].map(name=>Object.assign(new Image(),{src:url+part+name+'.webp'}));
 let posters=still(reduced.matches?'':'-ein');if(reduced.matches)film=drive;
 function show(){posters=still('');Promise.all(posters.map(p=>p.decode())).then(paint,()=>{})}
 // Wechsel von der Einfahrt in die Schleife: das letzte Bild bleibt stehen, bis das nächste da ist.
 function settle(){if(film===drive)return;if(callback)arrive.cancelVideoFrameCallback?arrive.cancelVideoFrameCallback(callback):cancelAnimationFrame(callback);callback=0;film=drive;arrive.pause();if(!arrive.currentTime)show();update()}
 // Helle und dunkle Seitenfarben, jeweils mit ihrer Stimmung bei tiefer Sonne.
 const wear={
  paper:['eff1f2','f5ece2','0b0d10','141b2a'],surface:['ffffff','fffaf5','121519','1b2436'],ink:['14171a','1a1613','f3f5f6','f5f3f1'],
  muted:['50565c','5b5047','b3bac1','bcc4d1'],rule:['c8cdd1','dacabb','343a41','3c4860'],field:['e4e7e9','ecdfd3','1b2026','25304a'],
  red:['931523','931523','c81e30','c81e30'],route:['931523','931523','f0606e','ff7d85']
 };
 for(const key in wear)wear[key]=wear[key].map(c=>[0,2,4].map(i=>parseInt(c.slice(i,i+2),16)));
 const blend=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),step=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 function dress(){
  const warm=Math.min(1,now.gold*1.1),evening=1-step((now.dark-.5)*2.1),flip=step((now.ui-.45)/.1);let css='';
  // Texte springen im kürzesten Moment um, Nebentexte ziehen dafür kurz auf die Hauptfarbe.
  const strong=step((.5-Math.abs(now.ui-.5))*5),tone=(key,k)=>blend(blend(wear[key][0],wear[key][1],warm),blend(wear[key][2],wear[key][3],evening),k);
  for(const key in wear)css+=`--${key}:rgb(${(key==='ink'?tone(key,flip):key==='muted'?blend(tone(key,flip),tone('ink',flip),strong):tone(key,now.ui)).map(Math.round)});`;
  // Glanz auf Karten nimmt dieselbe Sonne.
  css+=`--glow:${blend(blend([255,250,240],[255,176,96],Math.min(1,now.gold*1.2)),[178,204,255],now.dark*(1-Math.min(1,now.gold))).map(Math.round).join(' ')};`;
  if(css!==worn)root.style.cssText=worn=css;
 }
 function paint(){
  if(!active||document.hidden)return;
  const live=film.readyState>=2&&!reduced.matches;
  if(!live&&(shown&&!reduced.matches||!posters.every(p=>p.complete&&p.naturalWidth)))return;
  if(live)shown=true;
  const w=live?film.videoWidth:posters[0].naturalWidth,h=live?film.videoHeight/2:posters[0].naturalHeight;
  if(w!==screen.width||h!==screen.height){screen.width=w;screen.height=h}
  const night=()=>draw.drawImage(live?film:posters[1],0,live?h:0,w,h,0,0,w,h);
  if(now.dark<1)draw.drawImage(live?film:posters[0],0,0,w,h,0,0,w,h);
  if(now.dark>0){draw.globalAlpha=now.dark;night()}
  // Scheinwerfer gehen vor der Dunkelheit an: nur was nachts heller ist, kommt dazu.
  const early=now.lamps-now.dark;
  if(early>.01){draw.globalCompositeOperation='lighten';draw.globalAlpha=early;night()}
  if(now.gold>.01){
   const sun=draw.createRadialGradient(w*now.x/100,h*.12,0,w*now.x/100,h*.12,w*.95);
   sun.addColorStop(0,'#ffb35c');sun.addColorStop(.45,'#f0763c');sun.addColorStop(1,'#5c3d63');
   draw.globalCompositeOperation='soft-light';draw.globalAlpha=Math.min(1,now.gold*1.05);draw.fillStyle=sun;draw.fillRect(0,0,w,h);
  }
  draw.globalCompositeOperation='source-over';draw.globalAlpha=1;
 }
 // Zweistufiger Nachlauf statt fester Blende: beginnt und endet weich, folgt auch einem gezogenen Regler.
 function follow(t){
  const dt=Math.min(60,t-last);last=t;let rest=0;
  for(const key in goal){
   const k=1-Math.exp(-dt/(key==='ui'?130:65)),tiny=key==='x'?.05:.002;
   soft[key]+=(goal[key]-soft[key])*k;now[key]+=(soft[key]-now[key])*k;
   if(Math.abs(goal[key]-now[key])<tiny&&Math.abs(goal[key]-soft[key])<tiny)now[key]=soft[key]=goal[key];else rest=1
  }
  scene.style.cssText=`--gold:${now.gold.toFixed(3)};--blue:${now.blue.toFixed(3)};--sun-x:${now.x.toFixed(1)}%`;
  dress();paint();loop=rest?requestAnimationFrame(follow):0;
 }
 function frame(){
  callback=0;if(!active||document.hidden||held||reduced.matches)return;
  if(!loop)paint();
  callback=film.requestVideoFrameCallback?film.requestVideoFrameCallback(frame):requestAnimationFrame(frame);
 }
 const load=v=>{if(!v.src){v.preload='auto';v.src=url+(v===arrive?'-ein':'')+'.mp4'}};
 function update(){
  pause.hidden=reduced.matches||lost;pause.setAttribute('aria-label',held?'Fahrt starten':'Fahrt anhalten');
  pause.querySelector('use').setAttribute('href',held?'#i-play':'#i-pause');
  if(!active||document.hidden||held||lost||reduced.matches){film.pause();paint();return}
  load(film);paint();const v=film;
  v.play().then(()=>{if(v===film&&!callback)frame()}).catch(e=>{if(e.name==='NotAllowedError'){held=true;if(!shown)show();update()}});
 }
 arrive.onplaying=()=>load(drive);arrive.onended=settle;
 // Manche Browser spielen Filme nur mit Teilabrufen; dann wird die Datei am Stück geladen.
 for(const v of [arrive,drive])v.onerror=()=>{
  const fail=()=>{if(v===arrive)settle();else{lost=true;shown=false;show();update()}};
  if(v.src.startsWith('blob:'))return fail();
  fetch(v.src).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{v.src=URL.createObjectURL(b);if(v===film)update()}).catch(fail)
 };
 // Handy gedreht: Der Bildausschnitt fürs Hochformat passt nicht ins Querformat und umgekehrt.
 tall.addEventListener('change',()=>{
  const at=drive.currentTime;url=pick();shown=false;show();settle();if(!drive.src)return;
  drive.src=url+'.mp4';drive.onloadedmetadata=()=>{drive.onloadedmetadata=null;drive.currentTime=at};drive.onseeked=()=>{drive.onseeked=null;paint()};update()
 });
 pause.onclick=()=>{held=!held;update()};
 addEventListener('rapido:atmosphere',({detail:d})=>{
  for(const key in goal)goal[key]=d[key];
  if(!ready||reduced.matches){Object.assign(now,goal);Object.assign(soft,goal);ready=true;dress()}
  if(!loop){last=performance.now();loop=requestAnimationFrame(follow)}
 });
 Promise.all(posters.map(p=>p.decode())).then(paint,()=>{});
 new IntersectionObserver(([e])=>{active=e.isIntersecting;update()}).observe(scene);
 reduced.addEventListener('change',()=>{if(reduced.matches){settle();shown=false;show()}update()});document.addEventListener('visibilitychange',update);
})();
