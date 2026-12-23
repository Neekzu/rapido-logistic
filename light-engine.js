// Ein Lichtzustand für alles: Film, Himmel, Scheinwerfer und Seitenfarben folgen derselben Kurve.
// Tag und Nacht liegen untereinander im selben Videobild und können dadurch nie auseinanderlaufen.
(()=>{
 const scene=$('.scene'),ruler=$('#ruler'),pause=$('#motion'),screen=$('#road'),film=$('#drive'),draw=screen.getContext('2d',{alpha:false});
 const size=matchMedia('(max-width:800px)').matches?'m':innerWidth*devicePixelRatio>2000&&!navigator.connection?.saveData?'2560':'1920',url='media/fahrt-'+size;
 const now={dark:0,gold:0,blue:0,lamps:0,ui:0,x:50},goal={...now},soft={...now};
 let ready=false,active=false,held=false,loop=0,callback=0,last=0,worn='';
 const posters=['Tag','Nacht'].map(name=>Object.assign(new Image(),{src:url+name+'.webp'}));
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
  // Glanz auf Karten und Schatten am Lkw nehmen dieselbe Sonne.
  css+=`--glow:${blend(blend([255,250,240],[255,176,96],Math.min(1,now.gold*1.2)),[178,204,255],now.dark*(1-Math.min(1,now.gold))).map(Math.round).join(' ')};`;
  ruler.style.setProperty('--dark',now.dark.toFixed(2));ruler.style.setProperty('--sun',now.x.toFixed(0));
  if(css!==worn)root.style.cssText=worn=css;
 }
 function paint(){
  if(!active||document.hidden)return;
  const live=film.readyState>=2&&!reduced.matches;
  if(!live&&(film.currentTime>0&&!reduced.matches||!posters.every(p=>p.complete&&p.naturalWidth)))return;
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
 function update(){
  pause.hidden=reduced.matches;pause.setAttribute('aria-label',held?'Fahrt starten':'Fahrt anhalten');
  pause.querySelector('use').setAttribute('href',held?'#i-play':'#i-pause');
  if(!active||document.hidden||held||reduced.matches){film.pause();paint();return}
  if(!film.src)film.src=url+'.mp4';
  paint();film.play().then(()=>callback||frame()).catch(e=>{if(e.name!=='AbortError'){held=true;update()}});
 }
 // Manche Browser spielen Filme nur mit Teilabrufen; dann wird die Datei am Stück geladen.
 film.onerror=()=>film.src.startsWith('blob:')||fetch(url+'.mp4').then(r=>r.ok?r.blob():Promise.reject()).then(b=>{film.src=URL.createObjectURL(b);held=false;update()}).catch(()=>{});
 pause.onclick=()=>{held=!held;update()};
 addEventListener('rapido:atmosphere',({detail:d})=>{
  for(const key in goal)goal[key]=d[key];
  if(!ready||reduced.matches){Object.assign(now,goal);Object.assign(soft,goal);ready=true;dress()}
  if(!loop){last=performance.now();loop=requestAnimationFrame(follow)}
 });
 Promise.all(posters.map(p=>p.decode())).then(paint,()=>{});
 new IntersectionObserver(([e])=>{active=e.isIntersecting;update()}).observe(scene);
 reduced.addEventListener('change',update);document.addEventListener('visibilitychange',update);
})();
