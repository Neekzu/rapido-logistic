// Bühne: Der Scrollweg läuft einmal durch 24 Stunden. Er beginnt und endet bei der Uhrzeit der Seite.
// Ein Shader mischt die gerenderten Tageszeiten und neun echte Lichtfelder: Sonne und Zeiger führen dasselbe Licht über den Lack.
(()=>{
 const section=$('#actros'),stage=$('.stage'),lens=$('.lens'),view=$('.view'),layer=name=>$('[data-layer='+name+']');
 const layers={golden:layer('golden'),night:layer('night'),lamps:layer('lamps')},macro=layer('grille'),beam=$('#beam'),slider=$('#stageHour'),stamp=$('#stageTime'),moods=all('#mood button'),spots=all('.spot'),story=$('#story'),detail=$('#detail');
 const soft=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)},mix=(a,b,k)=>a+(b-a)*k,{go,spring}=motion;
 const now={golden:0,night:0,lamps:0,gold:0},goal={...now};
 let near=false,running=false,wish=null,spot=null,phase='',time=720,asked=null,path=null,box=null,gl=null;

 // --- Zeitweg: Wo sich das Licht ändert, bekommt der Tag mehr Strecke. Vorn und hinten steht die Uhr kurz still.
 const hold=.05,sheet=()=>reduced.matches?0:innerHeight*.6;
 const light=alt=>({golden:1-soft((alt-1)/9),night:1-soft((alt+8)/7),lamps:1-soft((alt+2)/8)});
 function lay(){
  const from=Math.floor(sky.at())%1440,sum=[0];
  for(let k=1,old=light(sky.day[from%1440].alt);k<=144;k++){
   const next=light(sky.day[(from+k*10)%1440].alt);
   sum.push(sum[k-1]+.012+Math.abs(next.golden-old.golden)+Math.abs(next.night-old.night)+Math.abs(next.lamps-old.lamps));old=next
  }
  path={from,sum:sum.map(v=>v/sum[144])}
 }
 function timeAt(p){
  p=Math.max(0,Math.min(1,(p-hold)/(1-2*hold)));const s=path.sum;let k=s.findIndex(v=>v>=p);if(k<1)return path.from;
  return (path.from+(k-1+(p-s[k-1])/(s[k]-s[k-1]))*10)%1440
 }
 function placeOf(t){const u=((t-path.from+1440)%1440)/10,k=Math.min(143,Math.floor(u)),s=path.sum;return hold+(1-2*hold)*mix(s[k],s[k+1],u-k)}
 const reach=()=>section.offsetHeight-innerHeight-sheet();
 const travelTo=(t,behavior)=>{if(reduced.matches){asked=t;read()}else scrollTo({top:section.offsetTop+placeOf(t)*reach(),behavior})};
 function read(){
  if(!path)return;
  if(reduced.matches)time=asked??path.from;
  else{const p=-section.getBoundingClientRect().top/reach();time=asked!==null&&Math.abs(placeOf(asked)-p)*reach()<2?asked:(asked=null,timeAt(p))}
  const sun=sky.day[Math.floor(time)%1440],l=light(sun.alt);Object.assign(goal,l,{gold:sun.gold,lamps:wish??l.lamps});
  const m=Math.floor(time)%1440,text=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  if(stamp.textContent!==text){stamp.textContent=text;if(asked!==+slider.value)slider.value=m;slider.setAttribute('aria-valuetext',text+' Uhr')}
  if(sun.p!==phase){if(phase&&asked!==null)navigator.vibrate?.(8);phase=sun.p;moods.forEach(b=>b.setAttribute('aria-pressed',b.value===phase))}
  beam.setAttribute('aria-checked',goal.lamps>.5);
  if(!hand)sunlight(sun);wake()
 }
 slider.oninput=()=>{asked=+slider.value;travelTo(asked,'instant');read()};
 moods.forEach(b=>b.onclick=()=>{wish=null;asked=null;travelTo(sky.times[b.value],'smooth')});
 beam.onclick=()=>{wish=beam.getAttribute('aria-checked')==='true'?0:1;read()};

 // --- Licht: ohne Zeiger steht es bei der Sonne, mit Zeiger folgt es der Hand.
 let hand=false;const eye={x:0,y:0},lit={angle:0,power:0,flare:0};
 const angle=spring(6,.82,v=>{lit.angle=v;wake()},0,.02),power=spring(5,1,v=>{lit.power=v;wake()}),flare=spring(7,.7,v=>{lit.flare=v;wake()});
 const ex=spring(4.5,.85,v=>{eye.x=v;wake()}),ey=spring(4.5,.85,v=>{eye.y=v;wake()});
 function sunlight(sun){angle.to(Math.max(-75,Math.min(105,(sun.bearing-110)*1.15-60)));power.to(mix(.1,.05,goal.night)+sun.gold*.42);flare.to(0)}
 function point(e){
  if(!box||e.target.closest('.desk-bar'))return leave();
  const u=(e.clientX-stage.getBoundingClientRect().left-box.x-cam.x)/(box.w*cam.s),v=(e.clientY-stage.getBoundingClientRect().top-box.y-cam.y)/(box.h*cam.s);
  hand=true;angle.to(Math.max(-80,Math.min(122,-80+(u-.12)*232)));power.to(mix(mix(.42,.95,goal.night),.8,goal.gold)*(1-.5*soft(Math.abs(v-.55)*1.6)));
  const lampAt=Math.min(Math.hypot(u-.37,(v-.655)*.56),Math.hypot(u-.485,(v-.665)*.56));flare.to(1-soft(lampAt/.13));
  ex.to(Math.max(-1,Math.min(1,e.clientX/innerWidth*2-1)));ey.to(Math.max(-1,Math.min(1,e.clientY/innerHeight*2-1)))
 }
 function leave(){if(!hand)return;hand=false;ex.to(0);ey.to(0);read()}
 stage.addEventListener('pointermove',point,{passive:true});stage.addEventListener('pointerdown',point,{passive:true});
 for(const end of ['pointerleave','pointercancel'])stage.addEventListener(end,leave);
 stage.addEventListener('pointerup',e=>e.pointerType!=='mouse'&&leave());

 // --- Kamera: eine Fahrt mit Masse statt einer festen Blende.
 const cam={x:0,y:0,s:1},cx=spring(5.4,.88,v=>{cam.x=v;aim()},0,.05),cy=spring(5.4,.88,v=>{cam.y=v;aim()},0,.05),cs=spring(5.4,.88,v=>{cam.s=v;aim()},1);
 function aim(){lens.style.transform=cam.s===1&&!cam.x&&!cam.y?'':`translate(${cam.x.toFixed(2)}px,${cam.y.toFixed(2)}px) scale(${cam.s.toFixed(4)})`;wake()}
 function measure(){box={x:lens.offsetLeft,y:lens.offsetTop,w:lens.offsetWidth,h:lens.offsetHeight,W:stage.clientWidth,H:stage.clientHeight};if(gl)gl.fit(box)}
 // Die Nahaufnahme gibt es nur bei Tageslicht, sonst zoomt die Bühne selbst.
 const close=()=>macro.style.opacity=spot?.dataset.macro!==undefined&&now.golden<.3?1:0;
 function look(next){
  spot=next;stage.classList.toggle('close',!!next);story.hidden=!!next;detail.hidden=!next;
  spots.forEach(b=>{b.setAttribute('aria-expanded',b===next);b.inert=!!next});close();
  if(!next){cx.to(0);cy.to(0);cs.to(1);return}
  const {x:left,y:top,w,h,W,H}=box,wide=W>800,s=+next.dataset.zoom;
  const x=next.offsetLeft+next.offsetWidth/2,y=parseFloat(getComputedStyle(next).top)+0,bottom=wide?H:Math.min(H,top+h);
  const fit=(v,min,max)=>Math.max(min,Math.min(max,v));
  cx.to(fit(W*(W<H&&next.dataset.tall||.6)-left-x*s,W-left-w*s,-left));cy.to(fit(bottom*(wide?.44:.5)-top-y*s,bottom-top-h*s,-top));cs.to(s);
  detail.querySelector('h3').textContent=next.getAttribute('aria-label');detail.querySelector('p').innerHTML=next.nextElementSibling.innerHTML;
 }
 spots.forEach(b=>b.onclick=()=>{look(b);$('#back').focus({preventScroll:true})});
 $('#back').onclick=()=>{const from=spot;look(null);from?.focus({preventScroll:true})};
 $('#more').onclick=()=>look(spots[(spots.indexOf(spot)+1)%spots.length]);
 stage.addEventListener('keydown',e=>{if(e.key==='Escape'&&spot)$('#back').click()});
 // Tastatur: Liegt der nächste Abschnitt schon über der Bühne, holt der Fokus sie wieder frei.
 const free=()=>{const end=section.offsetTop+reach();if(!reduced.matches&&scrollY>end+4)scrollTo({top:end,behavior:'instant'})};
 stage.addEventListener('focusin',free);stage.addEventListener('keydown',e=>(e.key==='Enter'||e.key===' ')&&free());

 // --- Bild: nur zeichnen, wenn sich etwas ändert.
 function wake(){if(near&&!running){running=true;go(run)}}
 function run(dt){
  const k=reduced.matches?1:1-Math.exp(-dt/.11);let rest=false;
  for(const key in now){now[key]+=(goal[key]-now[key])*k;if(Math.abs(goal[key]-now[key])<.0015)now[key]=goal[key];else rest=true}
  close();
  if(gl)gl.draw();else for(const key in layers)layers[key].style.opacity=now[key];
  return running=rest&&near
 }

 async function shader(){
  const canvas=document.createElement('canvas'),c=canvas.getContext('webgl2',{alpha:true,antialias:false,powerPreference:'high-performance'});if(!c)return;
  // Geht die Grafikkarte verloren, auch mitten im Laden, übernehmen die Bildebenen.
  canvas.addEventListener('webglcontextlost',()=>{gl=null;canvas.remove();stage.classList.remove('lit');wake()});
  const make=(type,src)=>{const s=c.createShader(type);c.shaderSource(s,src);c.compileShader(s);if(!c.getShaderParameter(s,c.COMPILE_STATUS))throw Error(c.getShaderInfoLog(s));return s},prog=c.createProgram();
  c.attachShader(prog,make(c.VERTEX_SHADER,`#version 300 es
void main(){gl_Position=vec4(vec2(gl_VertexID==1?3:-1,gl_VertexID==2?3:-1),0,1);}`));
  c.attachShader(prog,make(c.FRAGMENT_SHADER,`#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2D day,golden,night,lamps,depth;uniform sampler2DArray fields;
uniform vec4 rect;uniform vec2 eye;uniform vec3 mood,tint;uniform float height,field,flare;out vec4 o;
void main(){
 vec2 at=(vec2(gl_FragCoord.x,height-gl_FragCoord.y)-rect.xy)/rect.zw,uv=at;
 if(at.y>1.||at.y<0.){o=vec4(0);return;}
 // Tiefe aus der 3D-Szene: Vordergrund und Wald verschieben sich gegen den Lkw.
 for(int i=0;i<3;i++)uv=at+eye*(texture(depth,uv).r-.5);
 vec3 c=mix(mix(texture(day,uv).rgb,texture(golden,uv).rgb,mood.x),texture(night,uv).rgb,mood.y);
 vec3 l=texture(lamps,uv).rgb,halo=(textureLod(lamps,uv,5.).rgb+textureLod(lamps,uv,6.6).rgb)*flare*.28;
 c=1.-(1.-c)*(1.-min(l*mood.z*(1.+flare*1.1)+halo*mood.z,1.));
 // Das wandernde Licht addiert sich in linearem Licht und läuft weich in Weiß aus.
 float f=floor(field);
 vec3 a=mix(texture(fields,vec3(uv,f)).rgb,texture(fields,vec3(uv,min(f+1.,8.))).rgb,field-f);
 c=1.-(1.-pow(c,vec3(2.2)))*exp(-pow(a,vec3(2.2))*1.6*tint);
 float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
 o=vec4(pow(c,vec3(1./2.2))+n/255.,1);
}`));
  c.linkProgram(prog);if(!c.getProgramParameter(prog,c.LINK_STATUS))throw Error(c.getProgramInfoLog(prog));c.useProgram(prog);
  const u=n=>c.getUniformLocation(prog,n),U=Object.fromEntries(['rect','eye','mood','tint','height','field','flare'].map(n=>[n,u(n)])),small=innerWidth<=800;
  const load=async(url,w)=>{const r=await fetch(url);if(!r.ok)throw Error(url);return createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none',...(w?{resizeWidth:w,resizeHeight:w*9/16,resizeQuality:'high'}:{})})};
  const breath=()=>new Promise(ok=>requestAnimationFrame(()=>setTimeout(ok)));
  const files=['day','golden','night','lamps','depth'].map(n=>load('media/stage-'+n+'.webp')),size=small?1120:1600,lights=Array.from({length:9},(_,i)=>load(`media/licht-${i}.webp`,small?size:0));
  Promise.all([...files,...lights]).catch(()=>{});
  for(const [i,name] of ['day','golden','night','lamps','depth'].entries()){
   const image=await files[i];c.activeTexture(c.TEXTURE0+i);c.bindTexture(c.TEXTURE_2D,c.createTexture());
   c.texImage2D(c.TEXTURE_2D,0,name==='depth'?c.R8:c.RGBA8,name==='depth'?c.RED:c.RGBA,c.UNSIGNED_BYTE,image);image.close();
   for(const side of [c.TEXTURE_WRAP_S,c.TEXTURE_WRAP_T])c.texParameteri(c.TEXTURE_2D,side,c.MIRRORED_REPEAT);
   if(name==='depth')c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR);else{c.generateMipmap(c.TEXTURE_2D);c.texParameteri(c.TEXTURE_2D,c.TEXTURE_MIN_FILTER,c.LINEAR_MIPMAP_LINEAR)}
   c.uniform1i(u(name),i);await breath()
  }
  c.activeTexture(c.TEXTURE5);c.bindTexture(c.TEXTURE_2D_ARRAY,c.createTexture());c.texStorage3D(c.TEXTURE_2D_ARRAY,1,c.RGBA8,size,size*9/16,9);
  for(const side of [c.TEXTURE_WRAP_S,c.TEXTURE_WRAP_T])c.texParameteri(c.TEXTURE_2D_ARRAY,side,c.MIRRORED_REPEAT);c.texParameteri(c.TEXTURE_2D_ARRAY,c.TEXTURE_MIN_FILTER,c.LINEAR);
  for(let i=0;i<9;i++){const image=await lights[i];c.texSubImage3D(c.TEXTURE_2D_ARRAY,0,0,0,i,size,size*9/16,1,c.RGBA,c.UNSIGNED_BYTE,image);image.close();await breath()}
  c.uniform1i(u('fields'),5);c.pixelStorei(c.UNPACK_ALIGNMENT,1);
  if(c.isContextLost())return;
  const at=[-80,-60,-41,-22,-2,24,58,95,130];let scale=1;
  gl={
   fit(b){scale=Math.min(devicePixelRatio,2,2880/b.W);const w=Math.round(b.W*scale),h=Math.round(b.H*scale);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;c.viewport(0,0,w,h)}},
   draw(){
    let k=at.findIndex(v=>v>lit.angle);if(k<1)k=lit.angle<0?1:8;const f=Math.max(0,Math.min(8,k-1+(lit.angle-at[k-1])/(at[k]-at[k-1])));
    const warm=Math.min(1,now.gold*1.2),cold=now.night*(1-warm),p=lit.power*(1-lit.flare*now.lamps*.6);
    c.uniform4f(U.rect,(box.x+cam.x)*scale,(box.y+cam.y)*scale,box.w*cam.s*scale,box.h*cam.s*scale);
    c.uniform2f(U.eye,eye.x*.012,eye.y*.008);c.uniform3f(U.mood,now.golden,now.night,now.lamps);
    c.uniform3f(U.tint,p*mix(1,.8,cold),p*mix(mix(.97,.66,warm),.88,cold),p*mix(mix(.92,.36,warm),1,cold));
    c.uniform1f(U.height,canvas.height);c.uniform1f(U.field,f);c.uniform1f(U.flare,lit.flare);c.drawArrays(c.TRIANGLES,0,3)
   }
  };
  canvas.className='light';canvas.setAttribute('role','img');canvas.setAttribute('aria-label',layer('day').alt);measure();gl.draw();view.prepend(canvas);
  requestAnimationFrame(()=>{if(gl&&!c.isContextLost()){stage.classList.add('lit');wake()}})
 }

 addEventListener('rapido:atmosphere',({detail:d})=>{if(!path||Math.abs(d.at-path.from)>=1||d.day!==path.day){lay();path.day=d.day;if(near)read()}});
 const settle=()=>{measure();read();for(const key in now)now[key]=goal[key]};
 // Geladen wird früh, gezeichnet erst, wenn die Bühne wirklich ins Bild kommt.
 new IntersectionObserver(([e],watch)=>{if(!e.isIntersecting||!path)return;watch.disconnect();settle();macro.loading='eager';macro.decode().catch(()=>{});shader().catch(()=>{gl=null})},{rootMargin:'100%'}).observe(section);
 new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near)settle();else if(spot)look(null);wake()},{rootMargin:'4%'}).observe(section);
 addEventListener('scroll',()=>near&&read(),{passive:true});
 addEventListener('resize',()=>{if(!near)return;measure();if(spot)look(spot);read()});
 reduced.addEventListener('change',()=>{asked=null;measure();read()});
})();
