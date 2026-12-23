// Streckenrechner, Ladungsvergleich und Tourenliste: alles, was hier Gewicht hat, bewegt sich auch so.
(()=>{
 const {spring,go}=motion,ruler=$('#ruler'),truck=$('#rig'),body=$('#rig div'),far=349;
 // Der Lkw steht mit der Stoßstange an seiner Strecke in km. Beim Anfahren hebt sich der Bug, beim Bremsen taucht er ein.
 const pitch=spring(13,.22,v=>body.style.transform=`rotate(${v.toFixed(3)}deg)`,0,.004);
 const drive=spring(2.6,1,(km,push)=>{truck.style.transform=`translateX(${(km/far*100).toFixed(3)}%)`;pitch.to(Math.max(-.8,Math.min(.8,-push/900)))},0,.05);
 addEventListener('rapido:lane',({detail:km})=>{drive.to(km);ruler.style.setProperty('--km',km/far)});
 // Tauschen: beide Felder gleiten aneinander vorbei an den Platz des anderen.
 const from=$('#from'),to=$('#to'),icon=$('#swap svg');let half=0;
 const turn=spring(11,.55,v=>icon.style.transform=`rotate(${v.toFixed(2)}deg)`,0,.05);
 const slide=spring(10,.72,v=>{from.style.transform=v?`translate(${gap.x*v}px,${gap.y*v}px)`:'';to.style.transform=v?`translate(${-gap.x*v}px,${-gap.y*v}px)`:''}),gap={x:0,y:0};
 $('#swap').addEventListener('click',()=>{slide.set(0);const a=from.getBoundingClientRect(),b=to.getBoundingClientRect();gap.x=b.left-a.left;gap.y=b.top-a.top;turn.to(half+=180);if(!reduced.matches){slide.set(1);slide.to(0)}});
 // Direktfahrt oder Sammelgut: Die Kiste bleibt stehen oder wird an jedem Depot abgesetzt.
 let trip=0;
 function haul(){
  const track=$('#compare .track');if(!track)return;
  const crate=track.querySelector('i'),stops=[...track.querySelectorAll('span')].map((s,i,l)=>i===l.length-1?1:i/(l.length-1)),id=++trip;
  let next=1,x=0,vx=0,y=0,vy=0,air=false;
  // Anteil statt Pixel: Die Kiste steht auch nach dem Drehen des Handys an ihrem Platz.
  const draw=()=>crate.style.transform=`translate(calc((100cqw - 100%)*${x.toFixed(5)}),${(-y).toFixed(2)}px)`;
  if(reduced.matches){x=1;draw();return}
  draw();let wait=.35;
  go(dt=>{
   if(id!==trip||!crate.isConnected)return false;
   if(wait>0){wait-=dt;return true}
   for(let left=dt;left>0;left-=1/480){const h=Math.min(left,1/480);
    if(air){vy-=1500*h;y+=vy*h;if(y<0){y=0;vy=-vy*.42;if(vy<34){vy=0;air=false;next++;wait=.12}}}
    else if(next<stops.length){
     const rest=stops[next]-x,max=.55,brake=Math.sqrt(2*.9*Math.max(0,rest));vx=Math.min(vx+.8*h,max,brake);x+=vx*h;
     if(rest<.0015){x=stops[next];vx=0;if(next<stops.length-1){air=true;vy=330}else next++}
    }
   }
   draw();return next<stops.length
  })
 }
 all('.tab').forEach(b=>b.addEventListener('click',haul));
 new IntersectionObserver(([e],watch)=>{if(e.isIntersecting){watch.disconnect();haul()}},{threshold:.6}).observe($('#compare'));
 // Tourenliste: eine Markierung wandert mit, statt zwischen den Zeilen zu springen.
 const list=$('#list'),mark=document.createElement('i'),slip=spring(13,.72,v=>mark.style.setProperty('--i',v.toFixed(4)));
 mark.className='mark';mark.setAttribute('aria-hidden','true');list.prepend(mark);
 addEventListener('rapido:route',({detail:i})=>slip.to(i));
})();
