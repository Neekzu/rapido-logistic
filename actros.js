// Bühne: Der Scrollweg führt den Lkw durch Tag, Abendrot und Nacht. Tippen auf ein Detail holt es heran.
(()=>{
 const section=$('#actros'),stage=$('.stage'),lens=$('.lens'),layer=name=>$('.lens [data-layer='+name+']');
 const golden=layer('golden'),night=layer('night'),lamps=layer('lamps'),macro=$('.stage>img'),beam=$('#beam'),moods=all('#mood button'),spots=all('.spot'),story=$('#story'),detail=$('#detail');
 const soft=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 let mood=0,goal=0,glow=0,wish=null,loop=0,last=0,near=false,shown=-1,spot=null;
 const stops=[0,.48,1];
 function read(){
  if(reduced.matches)return;
  const box=section.getBoundingClientRect(),p=Math.max(0,Math.min(1,-box.top/(box.height-innerHeight)));
  goal=soft((p-.1)/.3)+soft((p-.56)/.3);wake();
 }
 function wake(){if(!loop&&near){last=performance.now();loop=requestAnimationFrame(run)}}
 function run(t){
  const k=reduced.matches?1:1-Math.exp(-Math.min(60,t-last)/120);last=t;
  const light=wish??soft((goal-.55)/.4);
  close();mood+=(goal-mood)*k;glow+=(light-glow)*k;
  if(Math.abs(goal-mood)<.002)mood=goal;if(Math.abs(light-glow)<.002)glow=light;
  golden.style.opacity=Math.min(1,mood);night.style.opacity=Math.max(0,mood-1);lamps.style.opacity=glow;
  const at=Math.round(mood);if(at!==shown){shown=at;moods.forEach((b,i)=>b.setAttribute('aria-pressed',i===at))}
  beam.setAttribute('aria-checked',light>.5);
  loop=mood!==goal||glow!==light?requestAnimationFrame(run):0;
 }
 moods.forEach((b,i)=>b.onclick=()=>{
  wish=null;if(reduced.matches){goal=i;wake();return}
  scrollTo({top:section.offsetTop+stops[i]*(section.offsetHeight-innerHeight),behavior:'smooth'})
 });
 beam.onclick=()=>{wish=beam.getAttribute('aria-checked')==='true'?0:1;wake()};
 // Die Nahaufnahme gibt es nur bei Tageslicht, sonst zoomt die Bühne selbst.
 const close=()=>macro.style.opacity=spot?.dataset.macro!==undefined&&goal<.5?1:0;
 function look(next){
  spot=next;stage.classList.toggle('close',!!next);story.hidden=!!next;detail.hidden=!next;
  spots.forEach(b=>{b.setAttribute('aria-expanded',b===next);b.inert=!!next});close();
  if(!next){lens.style.transform='';return}
  const w=lens.offsetWidth,h=lens.offsetHeight,W=stage.clientWidth,H=stage.clientHeight,left=lens.offsetLeft,top=lens.offsetTop,wide=W>800,s=+next.dataset.zoom;
  const x=next.offsetLeft+next.offsetWidth/2,y=parseFloat(next.style.top)/100*h,bottom=wide?H:Math.min(H,top+h);
  const fit=(v,min,max)=>Math.max(min,Math.min(max,v));
  const tx=fit(W*(W<H&&next.dataset.tall||.6)-left-x*s,W-left-w*s,-left),ty=fit(bottom*(wide?.44:.5)-top-y*s,bottom-top-h*s,-top);
  lens.style.transform=`translate(${tx}px,${ty}px) scale(${s})`;
  detail.querySelector('h3').textContent=next.getAttribute('aria-label');detail.querySelector('p').innerHTML=next.nextElementSibling.innerHTML;
 }
 spots.forEach(b=>b.onclick=()=>{look(b);$('#back').focus({preventScroll:true})});
 $('#back').onclick=()=>{const from=spot;look(null);from?.focus({preventScroll:true})};
 $('#more').onclick=()=>look(spots[(spots.indexOf(spot)+1)%spots.length]);
 stage.addEventListener('keydown',e=>{if(e.key==='Escape'&&spot)$('#back').click()});
 new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near){read();wake()}else if(spot)look(null)},{rootMargin:'50%'}).observe(section);
 addEventListener('scroll',()=>near&&read(),{passive:true});addEventListener('resize',()=>{if(spot)look(spot);read()});
 reduced.addEventListener('change',()=>{read();wake()});
})();
