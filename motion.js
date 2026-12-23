// Federn und Zeigerlicht. Die Feder wird je Bild exakt gelöst, nicht schrittweise genähert:
// dieselbe Bewegung bei 60, 240 und 1000 Hz, ohne Aufschaukeln nach einem Hänger.
const motion=(()=>{
 const active=new Set();let loop=0,last=0;
 function run(t){
  const dt=Math.min(.064,Math.max(0,t-last)/1000);last=t;
  for(const job of active)if(!job(dt))active.delete(job);
  loop=active.size?requestAnimationFrame(run):0
 }
 // job(dt) läuft je Bild, bis er false liefert.
 function go(job){active.add(job);if(!loop){last=performance.now();loop=requestAnimationFrame(run)}}
 // pace: Kreisfrequenz, damp: 1 schwingt nicht über, darunter federt es nach.
 function spring(pace,damp,draw,x=0,tiny=.001){
  let v=0,goal=x;const w=pace,z=Math.min(damp,.9999),d=w*Math.sqrt(1-z*z);
  function job(dt){
   const o=x-goal,e=Math.exp(-z*w*dt),c=Math.cos(d*dt),s=Math.sin(d*dt),was=v;
   x=goal+e*(o*c+(v+z*w*o)/d*s);v=e*(v*c-(z*w*v+w*w*o)/d*s);
   const rest=Math.abs(x-goal)<tiny&&Math.abs(v)<tiny*w;if(rest){x=goal;v=0}
   draw?.(x,dt?(v-was)/dt:0);return !rest
  }
  return {
   to(next){goal=next;if(reduced.matches)this.set(next);else if(x!==goal||v)go(job)},
   set(next){x=goal=next;v=0;active.delete(job);draw?.(x,0)},
   kick(speed){if(!reduced.matches){v+=speed;go(job)}},
   get value(){return x},get goal(){return goal}
  }
 }
 return {go,spring}
})();
(()=>{
 // Startbild: Die Fahrt weicht dem Zeiger minimal aus und bekommt dadurch Tiefe.
 const road=$('#road'),hero=$('.hero'),at={x:0,y:0},place=()=>road.style.translate=`${at.x.toFixed(2)}px ${at.y.toFixed(2)}px`;
 const hx=motion.spring(5,.9,v=>{at.x=v;place()},0,.01),hy=motion.spring(5,.9,v=>{at.y=v;place()},0,.01);
 hero.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;hx.to((.5-e.clientX/innerWidth)*22);hy.to((.5-e.clientY/innerHeight)*12)},{passive:true});
 hero.addEventListener('pointerleave',()=>{hx.to(0);hy.to(0)});
 // Karten: ein Licht in der Farbe der aktuellen Tageszeit folgt dem Zeiger, das Foto liegt dahinter.
 for(const card of all('.photo,.quick,.desk')){
  const img=card.matches('.photo')&&card.querySelector('img'),p={x:0,y:0,a:0};let box;
  const show=()=>{card.style.setProperty('--x',p.x.toFixed(1)+'px');card.style.setProperty('--y',p.y.toFixed(1)+'px');if(img&&box)img.style.translate=`${((.5-p.x/box.width)*p.a*1.6).toFixed(3)}% ${((.5-p.y/box.height)*p.a*1.6).toFixed(3)}%`};
  const x=motion.spring(14,.85,v=>{p.x=v;show()},0,.05),y=motion.spring(14,.85,v=>{p.y=v;show()},0,.05),a=motion.spring(9,1,v=>{p.a=v;card.style.setProperty('--shine',v.toFixed(3));show()});
  const track=e=>{if(e.pointerType==='touch')return;box=card.getBoundingClientRect();const X=e.clientX-box.left,Y=e.clientY-box.top;if(e.type==='pointerenter'&&p.a<.02){x.set(X);y.set(Y)}x.to(X);y.to(Y);a.to(1)};
  card.addEventListener('pointerenter',track);card.addEventListener('pointermove',track,{passive:true});card.addEventListener('pointerleave',()=>a.to(0));
 }
})();
