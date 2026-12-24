(()=>{
const el=id=>document.getElementById(id),weather=el('weather'),panel=el('conditions'),trigger=el('forecast'),hour=el('hour'),live=el('live'),phases=[...document.querySelectorAll('#phases button')],modes=[...document.querySelectorAll('#daynight button')];
const names={clear:'Klar',rain:'Regen',mist:'Nebel'};
let restyle,obs,style,map,selected=0,follow=false,pitch=false,seq=0,visible=false,ready=false,markers=[],pins=[],offline=false;
const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
canvas.id='rain';document.querySelector('.scene').append(canvas);
let raining=false,rainFrame=0;
function drizzle(t){
 if(!raining)return;
 if(canvas.width!==canvas.clientWidth)canvas.width=canvas.clientWidth;
 if(canvas.height!==canvas.clientHeight)canvas.height=canvas.clientHeight;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 const w=canvas.width,h=canvas.height;
 ctx.strokeStyle='#ebf5ff38';ctx.lineWidth=.85;ctx.beginPath();
 for(let i=1;i<w*.28;i++){
  const y=(i*372.37+t*(.64+i%7*.09))%(h+36)-18,x=(i*281.863-y*.18+w)%w;
  ctx.moveTo(x,y);ctx.lineTo(x-2-i%3,y+11+i%10);
 }
 ctx.stroke();rainFrame=requestAnimationFrame(drizzle);
}
const position=el('position'),clock=new Intl.DateTimeFormat('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'});
const start=performance.now(),rad=Math.PI/180,smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
let sample=()=>null,sun,weatherSeq=0,choose=null,manual=null,sweep=0,track='',times={},day=[],phase='';
function point(){return sample(+position.value)||[8.0644,51.3967]}
function berlinMinutes(){const d=new Date(),[h,m]=clock.format(d).split(':');return h*60+ +m+d.getSeconds()/60}
// Sonnenstand am gewählten Ort für eine Berliner Uhrzeit in Minuten.
function solar(at){
 const d=new Date(),[lon,lat]=point(),phi=lat*rad;
 const n=(Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate())-Date.UTC(d.getUTCFullYear(),0,0))/86400000;
 const b=2*Math.PI*(n-81)/364,dec=23.45*rad*Math.sin(b);
 const offset=(Math.floor(berlinMinutes())-d.getUTCHours()*60-d.getUTCMinutes()+1440)%1440;
 let turn=(at-offset+4*lon+9.87*Math.sin(2*b)-7.53*Math.cos(b)-1.5*Math.sin(b)-720)/4;turn=((turn+540)%360-180)*rad;
 const alt=Math.asin(Math.sin(phi)*Math.sin(dec)+Math.cos(phi)*Math.cos(dec)*Math.cos(turn))/rad;
 const bearing=(Math.atan2(Math.sin(turn),Math.cos(turn)*Math.sin(phi)-Math.tan(dec)*Math.cos(phi))/rad+540)%360;
 const p=alt<-6?'night':alt>8?'day':turn<0?'morning':'dusk';
 const dark=1-smooth((alt+7)/15),warm=smooth((alt+7)/7)*(1-smooth((alt-5)/9));
 return {p,bearing,alt,dark,gold:warm*(turn<0?.8:1),blue:4*dark*(1-dark)*.3,lamps:1-smooth((alt+2)/8),x:50+44*Math.sin(bearing*rad)}
}
function sky(){
 const stops=[];day=Array.from({length:1440},(_,m)=>solar(m));const near=(from,to,alt)=>day.slice(from,to).reduce((best,v,i)=>Math.abs(v.alt-alt)<Math.abs(day[best].alt-alt)?from+i:best,from);
 for(let m=0;m<=1440;m+=20){const s=day[m%1440],mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);stops.push('rgb('+mix(mix([176,208,232],[24,38,72],s.dark),[255,170,82],Math.min(1,s.gold*.9)).map(Math.round)+')')}
 const next='linear-gradient(90deg,'+stops+')';if(next!==track){track=next;document.querySelectorAll('.hours').forEach(e=>e.style.setProperty('--sky',next))}
 const noon=day.reduce((best,v,i)=>v.alt>day[best].alt?i:best,0);
 times={morning:near(0,noon,2.5),day:noon,dusk:near(noon,1440,1.5),night:1380};
}
function light(){
 if(obs&&Date.now()-obs.at>7200000)obs=null;
 const at=manual??berlinMinutes();sun=solar(at);
 const p=sun.p,w=weather.value==='auto'?obs?.kind||'clear':weather.value,was=root.hasAttribute('data-night'),night=sun.dark>(was?.46:.54);
 const stamp=String(Math.floor(at/60)%24).padStart(2,'0')+':'+String(Math.floor(at%60)).padStart(2,'0');sun.ui=+night;sun.at=at;sun.day=day;
 if(document.activeElement!==hour||manual!==+hour.value)hour.value=at;
 hour.setAttribute('aria-valuetext',stamp+' Uhr');const now=manual===null&&weather.value==='auto';live.setAttribute('aria-pressed',now);live.setAttribute('aria-label',now?'Live-Licht in '+position.selectedOptions[0].text:'Zurück zum Live-Licht');
 el('clock').textContent=stamp;
 trigger.innerHTML='<span>'+position.selectedOptions[0].text+' · </span>'+(weather.value==='auto'?obs?obs.label+', '+obs.degrees:'Wetter':names[w]);
 el('observation').textContent=obs?obs.text:'Wetterdaten gerade nicht erreichbar';
 if(p!==phase){phase=p;phases.forEach(b=>b.setAttribute('aria-pressed',b.value===p))}
 modes.forEach(b=>{const on=String((b.value==='night')===night);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on)});
 if(root.dataset.period!==p)root.dataset.period=p;if(root.dataset.weather!==w)root.dataset.weather=w;root.toggleAttribute('data-night',night);
 const wet=w==='rain'&&!reduced.matches&&!document.hidden&&document.querySelector('.scene').getBoundingClientRect().bottom>0;
 canvas.hidden=!wet;if(wet&&!raining)rainFrame=requestAnimationFrame(drizzle);if(!wet)cancelAnimationFrame(rainFrame);raining=wet;
 const next=night?'fiord':'liberty';
 if(next!==style){style=next;if(map){clearTimeout(restyle);restyle=setTimeout(()=>base(),380)}}else if(map&&map.isStyleLoaded())illuminate();
 dispatchEvent(new CustomEvent('rapido:atmosphere',{detail:sun}));
}
// Lässt die Uhr sichtbar bis zur Zielzeit laufen, die Sonne wandert dabei mit.
let aim=null;
function travel(target,after){
 aim=after;
 cancelAnimationFrame(sweep);
 const from=manual??berlinMinutes(),begin=performance.now(),ahead=(target-from+1440)%1440,way=ahead>840?ahead-1440:ahead,span=reduced.matches?0:Math.min(3600,1000+Math.abs(way)*4);
 const step=t=>{const u=span?Math.max(0,Math.min(1,(t-begin)/span)):1;manual=(from+way*smooth(u)+1440)%1440;if(u<1)sweep=requestAnimationFrame(step);else{manual=after;sweep=0}light()};
 step(begin);
}
hour.oninput=()=>{cancelAnimationFrame(sweep);sweep=0;manual=+hour.value;const before=phase;light();if(before!==phase)navigator.vibrate?.(8)};
live.onclick=()=>{weather.value='auto';if(manual!==null)travel(berlinMinutes(),null);else light()};
phases.forEach(b=>b.onclick=()=>travel(times[b.value],times[b.value]));
// Der Umschalter im Kopf führt immer zu vollem Tag oder tiefer Nacht.
modes.forEach(b=>b.onclick=()=>{if(sun.p!==b.value||sweep)travel(times[b.value],times[b.value])});
function toggle(open){panel.hidden=!open;trigger.setAttribute('aria-expanded',open)}
trigger.onclick=()=>toggle(panel.hidden);
document.addEventListener('click',e=>{if(!e.target.closest('.daylight'))toggle(false)});
panel.parentElement.addEventListener('focusout',e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))toggle(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){toggle(false);trigger.focus()}});
weather.onchange=light;
async function refresh(){
 const id=++weatherSeq,[lon,lat]=point();
 try{
 if(!navigator.onLine)throw Error();
 const r=await fetch('https://api.brightsky.dev/current_weather?lat='+lat.toFixed(4)+'&lon='+lon.toFixed(4),{signal:AbortSignal.timeout(7000),referrerPolicy:'no-referrer'});
 if(!r.ok)throw Error();
 const a=(await r.json()).weather;
 if(id!==weatherSeq)return;
 if(Math.abs(Date.now()-Date.parse(a.timestamp))>7200000)throw Error();
 const label=({snow:'Schnee',sleet:'Schneeregen',hail:'Hagel',rain:'Regen'})[a.condition]||(a.precipitation_10>0?'Niederschlag':a.icon==='fog'||(a.visibility!=null&&a.visibility<1000)?'Nebel':a.cloud_cover==null?'Trocken':a.cloud_cover>20?'Bewölkt':'Klar');
 obs={at:Date.parse(a.timestamp),label,degrees:Math.round(a.temperature)+' °C',text:a.temperature.toLocaleString('de-DE')+' °C · '+new Date(a.timestamp).toLocaleTimeString('de-DE',{timeZone:'Europe/Berlin',hour:'2-digit',minute:'2-digit'})+' Uhr · '+(a.wind_speed_10==null?'–':Math.round(a.wind_speed_10))+' km/h Wind',kind:['Regen','Niederschlag'].includes(label)?'rain':a.icon==='fog'||(a.visibility!=null&&a.visibility<1000)?'mist':'clear'};
 }catch{if(id!==weatherSeq)return;obs=null}light()
}
function changePosition(i){if(+position.value===i)return;position.value=String(i);obs=null;sky();light();refresh()}
position.onchange=()=>{obs=null;sky();if(+position.value>=0)choose?.(+position.value);light();refresh()};
setInterval(()=>{if(!document.hidden)refresh()},240000);setInterval(()=>{if(!document.hidden&&!sweep)light()},5000);
new IntersectionObserver(light).observe(document.querySelector('.hero'));
document.addEventListener('visibilitychange',light);
// Wird Bewegung während der Fahrt durch den Tag abgeschaltet, gilt sofort das Ziel.
reduced.addEventListener('change',()=>{if(sweep&&reduced.matches){cancelAnimationFrame(sweep);sweep=0;manual=aim}light()});
let opened=false;
function loadFile(src){return new Promise((ok,fail)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=fail;document.head.append(s)})}
for(const event of ['offline','online'])addEventListener(event,()=>refresh());
// Die Karte lädt von selbst, kurz bevor sie ins Bild kommt.
new IntersectionObserver(async([e],watch)=>{
 if(!e.isIntersecting)return;watch.disconnect();
 try{await Promise.all([loadFile('media/geography.js'),loadFile('vendor/maplibre-gl.js')]);opened=true}catch{}
 observeMap();
},{rootMargin:'900px'}).observe(el('portal'));
const data=window.corridors,geo=el('geo');
const trains=data.features.map(({geometry,properties:a},i)=>{
 const pts=geometry.coordinates,dist=[0];
 for(let k=1;k<pts.length;k++){let [x,y]=pts[k-1];dist.push(dist[k-1]+Math.hypot((pts[k][0]-x)*Math.cos(y*Math.PI/180),pts[k][1]-y))}
 const pos=d=>{
  const v=Math.max(0,Math.min(1,d/a.km))*dist.at(-1);let l=0,h=pts.length-1;
  while(h-l>1){let m=(h+l)>>1;if(dist[m]<v)l=m;else h=m}
  return pts[l].map((x,j)=>x+(pts[h][j]-x)*(v-dist[l])/(dist[h]-dist[l]||1))
 };
 const bounds=pts.reduce((b,[x,y])=>[[Math.min(b[0][0],x),Math.min(b[0][1],y)],[Math.max(b[1][0],x),Math.max(b[1][1],y)]],[[180,90],[-180,-90]]);
 const btn=document.createElement('button'),title=['Hamburg','Bremen','Hannover'][i];
 btn.innerHTML='<b>'+title+'</b>'+Math.round(a.km)+' km';btn.onclick=()=>select(i);el('list').append(btn);
 return {...a,pts,bounds,pos,btn,title,initial:[158,90,120][i]};
});
sample=i=>{const a=trains[i];return a?.pos(Math.min(a.km,a.initial+(performance.now()-start)*70/3600000))};
choose=select;sky();light();refresh();
addEventListener('rapido:lane',({detail:km})=>{const i=trains.findIndex(t=>Math.abs(t.km-km)<2);if(i>=0&&i!==selected)select(i)});
function setFollow(v){follow=v;el('follow').setAttribute('aria-pressed',v);el('follow').textContent=v?'Folgen beenden':'Lkw folgen';el('mapNotice').textContent=v?'Die Kamera folgt dem Lkw.':''}
function overview(){
 setFollow(false);pitch=false;terrain();el('pitch').setAttribute('aria-pressed',false);
 map?.fitBounds(trains[selected].bounds,{padding:{top:55,right:85,bottom:40,left:52},duration:0,bearing:0,pitch:0});
}
function focus(v){map?.easeTo({center:v,zoom:pitch?15:15.7,bearing:pitch&&follow?trains[selected].angle:0,pitch:pitch?60:0,duration:reduced.matches?0:600})}
el('overview').onclick=overview;
el('pitch').onclick=()=>{pitch=!pitch;el('pitch').setAttribute('aria-pressed',pitch);terrain();focus(trains[selected].point)};
el('follow').onclick=()=>{setFollow(!follow);if(follow)changePosition(selected);if(follow)focus(trains[selected].point)};
function select(i,initial=false){
 selected=i;const a=trains[i];
 if(opened&&ready&&map&&!initial)changePosition(i);
 el('routeTitle').textContent='Arnsberg – '+a.name;
 trains.forEach((v,k)=>v.btn.setAttribute('aria-pressed',i===k));
 el('waypoints').replaceChildren();
 pins.forEach(m=>m.remove());pins=[];
 const stops=[['Arnsberg',0],...(i===2?[]:[['Kamener Kreuz',42.3]]),...(i===0?[['Bremer Kreuz',257.5]]:[]),[a.title,a.km]];
 for(const [name,d] of stops){
  const b=document.createElement('button');b.textContent=name+' · '+Math.round(d)+' km';
  b.onclick=()=>{setFollow(false);focus(a.pos(d))};el('waypoints').append(b);
  if(map){const p=document.createElement('button');p.type='button';p.textContent=name;p.className='pin';p.tabIndex=-1;p.onclick=b.onclick;
   pins.push(new maplibregl.Marker({element:p,anchor:'bottom',offset:[0,-6]}).setLngLat(a.pos(d)).addTo(map))}
 }
 if(map?.getLayer('active'))for(const layer of ['active','rim'])map.setFilter(layer,['==',['id'],i]);
 markers.forEach((m,k)=>m.getElement().setAttribute('aria-pressed',i===k));
 overview();terrain();tick(performance.now(),true);unroll();dispatchEvent(new CustomEvent('rapido:route',{detail:i}));
}
// Die gewählte Strecke läuft einmal von Arnsberg bis zum Ziel.
let drawing=0;
function unroll(){
 cancelAnimationFrame(drawing);if(!map?.getLayer('active')||reduced.matches)return;
 const begin=performance.now(),run=t=>{
  if(!map.getLayer('active'))return;
  const u=smooth((t-begin)/1500);
  map.setPaintProperty('active','line-gradient',u<1?['step',['line-progress'],'#b61930',Math.max(.0001,u),'rgba(182,25,48,0)']:['step',['line-progress'],'#b61930',1,'#b61930']);
  if(u<1)drawing=requestAnimationFrame(run)
 };drawing=requestAnimationFrame(run)
}
let last=0;
function tick(now,force=false){
 const t=(now-start)/1000;
 trains.forEach((v,i)=>{
 const vel=70;

 v.d=Math.min(v.km,v.initial+(vel*t)/3600);
 v.speed=v.d===v.km?0:vel;
 const [x,y]=v.point=v.pos(v.d),[xx,yy]=v.pos(v.d+.035);
 v.angle=Math.atan2((xx-x)*Math.cos(y*Math.PI/180),yy-y)*180/Math.PI;
 if(markers[i]){markers[i].setLngLat(v.point);markers[i].getElement().firstChild.style.transform='rotate('+(v.angle-map.getBearing())+'deg)'}
 });
 const v=trains[selected];
 if(follow&&!map.isMoving()&&!map.isZooming()){
  const bearing=map.getBearing(),turn=((v.angle-bearing+540)%360)-180;
  if(map.getCenter().distanceTo(v.point)>.12)map.jumpTo({center:v.point,bearing:pitch&&!reduced.matches?bearing+turn*.055:bearing})
 }
 if(force||now-last>=1000){last=now;
 const left=Math.round((v.km-v.d)/70*60);
 const rows=[['Restfahrzeit',v.d===v.km?'Am Ziel':left<1?'< 1 min':Math.floor(left/60)+' h '+left%60+' min'],['Abschnitt',v.d===v.km?v.title:v.roads.filter(r=>r[0]<=v.d).at(-1)[1]],['Ab Arnsberg',v.d.toFixed(1).replace('.',',')+' / '+Math.round(v.km)+' km'],['Richtwert','Ø 70 km/h ohne Pausen']];
 const host=el('metrics');
 if(!host.children.length)for(const [k] of rows){const row=document.createElement('div'),label=document.createElement('small');label.textContent=k;row.append(label,document.createElement('b'));host.append(row)}
 rows.forEach(([,val],i)=>{const node=host.children[i].lastChild;if(node.textContent!==val)node.textContent=val});
 if(!map)flat();
 }
}
function flat(){
 const [[x,y],[X,Y]]=trains[selected].bounds,project=([a,b])=>[30+300*(a-x)/(X-x),330-300*(b-y)/(Y-y)];
 geo.innerHTML='<svg viewBox="0 0 360 360"><polyline stroke="#ac2333" stroke-width="3" fill="none" points="'+trains[selected].pts.map(project).join(' ')+'"/><circle fill="#931523" stroke="white" r="7" cx="'+project(trains[selected].point)[0]+'" cy="'+project(trains[selected].point)[1]+'"/></svg>';
 el('source').textContent='Streckenplan';
}
const local=()=>({version:8,sources:{},layers:[{id:'ground',type:'background',paint:{'background-color':root.hasAttribute('data-night')?'#202934':'#e5e5de'}}]});
function illuminate(){
 if(!map?.getStyle()?.sources?.trips)return;
 const intensity=.14+.46*(1-sun.dark),color=sun.dark>.65?'#a1beff':sun.gold>.08?'#ffd19d':'#fff9ee';
 map.setLight({anchor:'map',position:[1.5,sun.bearing,Math.min(88,90-sun.alt)],intensity,color});
 if(map.getLayer('relief'))map.setPaintProperty('relief','hillshade-illumination-direction',sun.bearing)
}
function terrain(){
 if(!map?.getSource('heights'))return;
 if(pitch&&!map.getTerrain())map.setTerrain({source:'heights',exaggeration:1});
 else if(!pitch&&map.getTerrain())map.setTerrain(null)
}
async function base(localOnly=false){
 const id=++seq;let s=local();offline=true;
 try{
 if(localOnly||!navigator.onLine)throw Error();
 const r=await fetch('https://tiles.openfreemap.org/styles/'+style,{signal:AbortSignal.timeout(8500)});
 if(!r.ok)throw Error();s=await r.json();if(id!==seq)return;
 if(!s.layers.some(l=>l.type==='fill-extrusion'))s.layers.push({id:'rl-houses',type:'fill-extrusion',source:'openmaptiles','source-layer':'building',minzoom:14,paint:{'fill-extrusion-height':['coalesce',['get','render_height'],6],'fill-extrusion-color':style==='fiord'?'#505662':'#c3c0b9','fill-extrusion-opacity':.8}});
 s.sources.heights={type:'raster-dem',tiles:['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],encoding:'terrarium',tileSize:256,maxzoom:13};
 const before=s.layers.findIndex(l=>l.type==='symbol');
 s.layers.splice(before<0?s.layers.length:before,0,{id:'relief',source:'heights',type:'hillshade',minzoom:10,paint:{'hillshade-illumination-anchor':'map','hillshade-exaggeration':.32}});
 // Fehlende Zahlen in den Kartendaten: nur vergleichen, was vorhanden ist, sonst meldet der Karten-Worker Fehler.
 const guard=f=>!Array.isArray(f)?f:/^[<>]=?$/.test(f[0])&&f[1]?.[0]==='get'?['all',['has',f[1][1]],f]:f.map(guard);
 for(const l of s.layers){
  if(l.filter)l.filter=guard(l.filter);
  if(l.type==='fill-extrusion')for(const k of ['fill-extrusion-base','fill-extrusion-height'])if(l.paint?.[k]?.[0]==='get')l.paint[k]=['coalesce',l.paint[k],0];
 }
 for(const l of s.layers)if(l.layout?.['text-field']&&/name/.test(JSON.stringify(l.layout['text-field'])))l.layout['text-field']=['coalesce',['get','name:de'],['get','name:latin'],['get','name']];
 offline=false;
 }catch{}
 if(id!==seq)return;
 if(offline){
  s.sources.region={type:'geojson',data:window.regionData};
  for(const [kind,color] of [['river','#729ab5'],['coast','#668ba5'],['border','#a19889']]){
   s.layers.push({id:kind,type:'line',source:'region',filter:['==',['get','kind'],kind],paint:{'line-color':color,'line-opacity':.6,'line-width':kind==='coast'?1.7:1,...(kind==='border'?{'line-dasharray':[4,3]}:{})}});
  }
 }
 el('source').textContent=offline?'Offline · Übersicht':'OpenFreeMap';
 s.sources.trips={type:'geojson',data,generateId:true,lineMetrics:true};
 for(const [id,color,width] of [['network','#788997',3],['rim','#ffffff',7],['active','#b61930',4]])s.layers.push({id,type:'line',source:'trips',...(id==='network'?{}:{filter:['==',['id'],selected]}),paint:{'line-color':color,'line-width':width},layout:{'line-cap':'round','line-join':'round'}});
 if(map.getTerrain())map.setTerrain(null);
 map.once('style.load',()=>{if(id===seq){illuminate();terrain()}});
 if(map.getLayer('active')&&visible&&!reduced.matches){
  const copy=document.createElement('canvas'),orig=map.getCanvas();
  copy.width=orig.width;copy.height=orig.height;copy.className='mapFade';
  map.once('render',()=>{
   if(id!==seq)return;
   copy.getContext('2d').drawImage(orig,0,0);geo.append(copy);
   const clear=()=>{copy.style.opacity='0';setTimeout(()=>copy.remove(),460)};
   map.once('idle',clear);setTimeout(clear,1000);
   map.setStyle(s,{diff:false})
  });map.triggerRepaint();return
 }
 map.setStyle(s,{diff:false});
}
function expand(on){
 const container=document.querySelector('.map');container.classList.toggle('expanded',on);
 document.body.classList.toggle('exploring',on);
 el('explore').setAttribute('aria-pressed',on);el('explore').textContent=on?'Zurück':'Vollbild';
 requestAnimationFrame(()=>{map?.resize();if(!pitch&&!follow)overview()})
}
el('explore').onclick=()=>expand(!document.body.classList.contains('exploring'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('exploring'))expand(false)});
function init(){
 try{map=new maplibregl.Map({container:geo,cooperativeGestures:true,locale:{'CooperativeGesturesHandler.MobileHelpText':'Karte mit zwei Fingern bewegen','CooperativeGesturesHandler.WindowsHelpText':'Strg + Mausrad zum Zoomen'},style:local(),attributionControl:false,center:[8.4,52.3],zoom:6,renderWorldCopies:false});map.on('styleimagemissing',e=>map.hasImage(e.id)||map.addImage(e.id,{width:1,height:1,data:new Uint8Array(4)}));
 }catch{flat();document.querySelectorAll('.camera button,#waypoints button').forEach(b=>b.disabled=true);return}
 map.on('error',e=>{if(e.sourceId==='heights'){if(map.getTerrain())map.setTerrain(null);el('mapNotice').textContent='Höhendaten nicht verfügbar.';return}if(!offline&&e.sourceId==='openmaptiles'&&!map.isSourceLoaded('openmaptiles'))base(true)});
 map.addControl(new maplibregl.NavigationControl({visualizePitch:true}));
 for(const event of ['dragstart','zoomstart','rotatestart','pitchstart'])map.on(event,e=>{if(e.originalEvent)setFollow(false)});
 markers=trains.map((v,i)=>{let b=document.createElement('button');b.className='unit';b.title=v.title;b.tabIndex=-1;b.setAttribute('aria-label',v.title);b.innerHTML='<i></i>';b.onclick=()=>select(i);return new maplibregl.Marker({element:b}).setLngLat(v.point).addTo(map)});
 select(+position.value>=0?+position.value:selected,true);base();
}
for(const event of ['offline','online'])addEventListener(event,()=>{if(map)base()});
function observeMap(){select(+position.value>=0?+position.value:selected);
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake();if(visible&&!ready){ready=true;geo.replaceChildren();init()}},{rootMargin:'200px'}).observe(geo);}
let ticking=false;
function run(now){
 if(!visible||document.hidden){ticking=false;return}
 if((!reduced.matches&&(follow||map?.getZoom()>11))||now-last>=1000)tick(now);
 requestAnimationFrame(run)
}
function wake(){if(visible&&!document.hidden&&!ticking){ticking=true;requestAnimationFrame(run)}}
document.addEventListener('visibilitychange',wake);
})();
