const C=(f)=>`<path d="M14 38a8 8 0 010-16 11 11 0 0121-2 9 9 0 011 18z" fill="${f}"/>`;
const IC={
sun:`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="9" fill="#ffc83d"/><g stroke="#ffc83d" stroke-width="3" stroke-linecap="round"><path d="M24 5v6M24 37v6M5 24h6M37 24h6M10.6 10.6l4.2 4.2M33.2 33.2l4.2 4.2M10.6 37.4l4.2-4.2M33.2 14.8l4.2-4.2"/></g></svg>`,
part:`<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="17" cy="16" r="8" fill="#ffc83d"/>${C("#b4c3d0")}</svg>`,
cloud:`<svg viewBox="0 0 48 48" aria-hidden="true">${C("#a9b9c7")}</svg>`,
rain:`<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(0,-4)">${C("#8fa3b5")}</g><g stroke="#4fa3e8" stroke-width="3" stroke-linecap="round"><path d="M16 38l-2 6M25 38l-2 6M34 38l-2 6"/></g></svg>`,
storm:`<svg viewBox="0 0 48 48" aria-hidden="true"><g transform="translate(0,-5)">${C("#7a8aa0")}</g><path d="M26 28l-7 10h5l-3 8 9-12h-5z" fill="#ffc83d"/></svg>`
};

// ===== Helpers =====
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const store={get(k,d){try{const v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const WMO={0:"Clear sky",1:"Mostly clear",2:"Partly cloudy",3:"Overcast",45:"Fog",48:"Fog",51:"Light drizzle",53:"Drizzle",55:"Heavy drizzle",56:"Freezing drizzle",57:"Freezing drizzle",61:"Light rain",63:"Rain",65:"Heavy rain",66:"Freezing rain",67:"Freezing rain",71:"Light snow",73:"Snow",75:"Heavy snow",77:"Snow grains",80:"Rain showers",81:"Rain showers",82:"Heavy showers",85:"Snow showers",86:"Snow showers",95:"Thunderstorm",96:"Thunderstorm with hail",99:"Thunderstorm with hail"};
const wt=c=>WMO[c]||"Cloudy";
const K=c=>c===0?"sun":c<=2?"part":c<=48?"cloud":(c<=67||(c>=80&&c<=82))?"rain":c>=95?"storm":"cloud";
const compass=d=>["N","NE","E","SE","S","SW","W","NW"][Math.round(d/45)%8];
const clock=s=>{const [H,M]=s.slice(11,16).split(":").map(Number);return (H%12||12)+":"+String(M).padStart(2,"0")+(H<12?" AM":" PM")};
const mins=s=>{const [H,M]=s.slice(11,16).split(":").map(Number);return H*60+M};
const getJSON=async u=>{const r=await fetch(u);if(!r.ok)throw new Error(r.status);return r.json()};
const FU=c=>"https://api.open-meteo.com/v1/forecast?latitude="+c.lat+"&longitude="+c.lon+"&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,wind_gusts_10m,surface_pressure,dew_point_2m&hourly=temperature_2m,weather_code,precipitation_probability,visibility&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,sunrise,sunset,uv_index_max&timezone=auto&forecast_days=7";
const AU=c=>"https://air-quality-api.open-meteo.com/v1/air-quality?latitude="+c.lat+"&longitude="+c.lon+"&current=us_aqi,pm2_5,pm10,ozone,nitrogen_dioxide,sulphur_dioxide,carbon_monoxide";
const AQC=a=>a<=50?["Good","#3f9d4a","Air is clean. Enjoy time outdoors."]:a<=100?["Moderate","#c9a400","Very sensitive people should take it easy outdoors."]:a<=150?["Unhealthy for sensitive groups","#e07b2d","Children and people with asthma should limit outdoor activity."]:a<=200?["Unhealthy","#d6453d","Everyone should reduce time outdoors."]:["Very unhealthy","#8f3f97","Avoid outdoor activity."];

// ===== State =====
const DEF=[{n:"Kochi",lat:9.93,lon:76.27},{n:"Mumbai",lat:19.08,lon:72.88},{n:"London",lat:51.51,lon:-0.13},{n:"New York",lat:40.71,lon:-74.01}];
let cities=store.get("cities",DEF),cur=store.get("cur",cities[0]),fahr=store.get("fahr",false),metric="t",DATA=null,sg=[];
let map,marker,layer,frames=[],fi=0,ptimer;
const T=c=>Math.round(fahr?c*9/5+32:c);
const sp=k=>fahr?Math.round(k*.621)+" mph":Math.round(k)+" km/h";
const rain=mm=>fahr?(mm/25.4).toFixed(2)+" in":mm.toFixed(1)+" mm";

// ===== Moon phase (calculated on your device) =====
function moon(){const L=29.530588,p=(((Date.now()/864e5-10962.76)%L)+L)%L;
  return{n:["New moon","Waxing crescent","First quarter","Waxing gibbous","Full moon","Waning gibbous","Last quarter","Waning crescent"][Math.round(p/L*8)%8],i:Math.round((1-Math.cos(2*Math.PI*p/L))/2*100)}}

// ===== Load data =====
async function show(silent){
  const c=cur;chips();
  if(!silent)$("now").innerHTML=`<p class="city">${esc(c.n)}</p><div class="date">Loading weather...</div>`;
  try{
    const [w,a]=await Promise.all([getJSON(FU(c)),getJSON(AU(c)).catch(()=>null)]);
    if(c!==cur)return;
    DATA={w,a};
  }catch(e){
    if(c!==cur)return;
    if(!silent||!DATA){$("now").innerHTML=`<p class="city">${esc(c.n)}</p><div class="date">Could not load weather. Check your internet connection.</div><button class="retry" id="retry">Try again</button>`;$("retry").onclick=()=>show()}
    return;
  }
  render();radar(silent);
  $("upd").textContent="Updated "+new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"});
}

// ===== Draw the page =====
function chips(){
  $("chips").innerHTML=cities.map((c,i)=>`<button class="chip" aria-pressed="${c.n===cur.n&&c.lat===cur.lat}" data-i="${i}">${esc(c.n)}${cities.length>1?`<span class="x" data-x="${i}" role="button" aria-label="Remove ${esc(c.n)}">×</span>`:""}</button>`).join("");
}
function chart(vals,labs,unit,col){
  const W=600,H=150,p=24,mn=unit==="%"?0:Math.min(...vals),mx=unit==="%"?100:Math.max(...vals),s=mx-mn||1;
  const x=i=>p+i*(W-2*p)/(vals.length-1),y=v=>H-26-(v-mn)/s*(H-62);
  const pts=vals.map((v,i)=>x(i).toFixed(1)+","+y(v).toFixed(1)).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hourly chart"><polygon points="${x(0)},${H-26} ${pts} ${x(vals.length-1)},${H-26}" fill="${col}" opacity=".15"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`+
  vals.map((v,i)=>i%3?"":`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="${col}"/><text x="${x(i)}" y="${y(v)-10}" text-anchor="middle" font-size="13" font-weight="600" fill="currentColor">${Math.round(v)}${unit}</text><text x="${x(i)}" y="${H-6}" text-anchor="middle" font-size="12" fill="var(--mute)">${labs[i]}</text>`).join("")+`</svg>`;
}
function drawChart(){
  if(!DATA)return;
  const h=DATA.w.hourly,c=DATA.w.current;let i=Math.max(h.time.indexOf(c.time.slice(0,13)+":00"),0);
  const r=[...Array(24).keys()].map(k=>i+k),labs=r.map((k,j)=>j?clock(h.time[k]).replace(":00",""):"Now");
  $("chart").innerHTML=metric==="t"?chart(r.map(k=>T(h.temperature_2m[k])),labs,"°","#f4a23d"):chart(r.map(k=>h.precipitation_probability[k]||0),labs,"%","#3b8ee0");
  document.querySelectorAll(".tab").forEach(b=>b.setAttribute("aria-pressed",b.dataset.m===metric));
}
function render(){
  const {w,a}=DATA,c=w.current,h=w.hourly,d=w.daily;
  let i=h.time.indexOf(c.time.slice(0,13)+":00");if(i<0)i=0;
  const k=K(c.weather_code),pop=h.precipitation_probability[i]||0,uv=Math.round(d.uv_index_max[0]);
  const ca=a&&a.current?a.current:null,aqi=ca&&ca.us_aqi!=null?Math.round(ca.us_aqi):null;
  $("hero").dataset.c=k;$("unit").textContent="°"+(fahr?"F":"C");
  $("now").innerHTML=`<p class="city">${esc(cur.n)}</p><div class="date">${new Date(c.time.slice(0,10)+"T12:00").toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long"})}</div>
   <div class="temp" aria-label="${T(c.temperature_2m)} degrees">${T(c.temperature_2m)}<small>°${fahr?"F":"C"}</small></div>
   <div class="cond">${IC[k]}${wt(c.weather_code)}</div>
   <div class="hl">High ${T(d.temperature_2m_max[0])}° · Low ${T(d.temperature_2m_min[0])}° · Feels like ${T(c.apparent_temperature)}°</div>`;
  // Advisories (made from the forecast, not official warnings)
  const adv=[];
  if(c.weather_code>=95||h.weather_code.slice(i,i+12).some(x=>x>=95))adv.push("Thunderstorms are possible. Stay indoors if you hear thunder.");
  if(pop>=70)adv.push("High chance of rain. Carry an umbrella.");
  if(c.wind_gusts_10m>=50)adv.push("Strong wind gusts up to "+sp(c.wind_gusts_10m)+".");
  if(uv>=8)adv.push("Very high UV. Use sunscreen and avoid the midday sun.");
  if(c.apparent_temperature>=40)adv.push("Extreme heat. Drink plenty of water.");
  if(c.apparent_temperature<=0)adv.push("Freezing weather. Dress warmly.");
  if(aqi!=null&&aqi>150)adv.push("Poor air quality. Limit outdoor activity.");
  $("alert").hidden=!adv.length;
  $("alert").innerHTML=adv.map(x=>"<div>⚠️ "+x+"</div>").join("")+(adv.length?'<small>Tips made from the forecast, not official warnings.</small>':"");
  // Hourly
  const r=[...Array(24).keys()].map(x=>i+x);
  $("hours").innerHTML=r.map((x,j)=>`<div class="h"><span>${j?clock(h.time[x]).replace(":00",""):"Now"}</span>${IC[K(h.weather_code[x])]}<b>${T(h.temperature_2m[x])}°</b><span class="pop">${(h.precipitation_probability[x]||0)>=20?h.precipitation_probability[x]+"%":""}</span></div>`).join("");
  drawChart();
  // Daily
  const mn=Math.min(...d.temperature_2m_min),mx=Math.max(...d.temperature_2m_max),span=mx-mn||1;
  $("days").innerHTML=d.time.map((t,j)=>`<div class="d"><span>${j?new Date(t+"T12:00").toLocaleDateString("en-GB",{weekday:"short"}):"Today"}</span>${IC[K(d.weather_code[j])]}<span class="pop">${d.precipitation_probability_max[j]>=20?d.precipitation_probability_max[j]+"%":""}</span>
   <div class="track" title="${T(d.temperature_2m_min[j])}° to ${T(d.temperature_2m_max[j])}°"><div class="fill" style="left:${(d.temperature_2m_min[j]-mn)/span*100}%;right:${100-(d.temperature_2m_max[j]-mn)/span*100}%"></div></div>
   <span class="hi">${T(d.temperature_2m_max[j])}°</span></div>`).join("");
  // Detail tiles
  const vis=Math.round((h.visibility[i]||0)/1000),tile=(k2,v,n,x="")=>`<div class="tile"><div class="k">${k2}</div><div class="v">${v}</div><div class="n">${n}</div>${x}</div>`;
  const ut=uv<3?"Low":uv<6?"Moderate":uv<8?"High":"Very high",p=Math.round(c.surface_pressure);
  $("grid").innerHTML=
   tile("Feels like",T(c.apparent_temperature)+"°",c.apparent_temperature>c.temperature_2m?"Feels warmer than the air":"Feels cooler than the air")+
   tile("Humidity",Math.round(c.relative_humidity_2m)+"%",c.relative_humidity_2m>75?"Muggy":c.relative_humidity_2m>45?"Comfortable":"Dry")+
   tile("Wind",`<span class="arr" style="transform:rotate(${c.wind_direction_10m+180}deg)" aria-hidden="true">↑</span> ${sp(c.wind_speed_10m)}`,"From the "+compass(c.wind_direction_10m)+", gusts "+sp(c.wind_gusts_10m))+
   tile("Rain chance",pop+"%",pop>50?"Carry an umbrella":"Low chance")+
   tile("Rain today",rain(d.precipitation_sum[0]||0),"Expected total")+
   tile("UV index",uv,ut,`<div class="meter"><i style="width:${Math.min(uv/11,1)*100}%"></i></div>`)+
   tile("Cloud cover",Math.round(c.cloud_cover)+"%",c.cloud_cover>70?"Mostly cloudy":c.cloud_cover>30?"Partly cloudy":"Mostly clear")+
   tile("Dew point",T(c.dew_point_2m)+"°","Higher means stickier air")+
   tile("Pressure",p+" hPa",p<1005?"Low":p>1020?"High":"Normal")+
   tile("Visibility",(fahr?Math.round(vis*.621):vis)+(fahr?" mi":" km"),vis>=10?"Clear view":"Reduced");
  // Air quality
  if(aqi==null)$("aqi").innerHTML='<p class="small">Air quality data is not available for this place.</p>';
  else{const [nm,col,tip]=AQC(aqi),P=[["PM2.5",ca.pm2_5],["PM10",ca.pm10],["Ozone",ca.ozone],["NO₂",ca.nitrogen_dioxide],["SO₂",ca.sulphur_dioxide],["CO",ca.carbon_monoxide]];
   $("aqi").innerHTML=`<div class="aqi-top"><div class="badge" style="background:${col}">${aqi}</div><div><b>${nm}</b><div class="small">${tip}</div></div></div><div class="meter"><i style="width:${Math.min(aqi/300,1)*100}%"></i></div>
    <div class="pol">${P.map(x=>`<div>${x[0]}<b>${x[1]==null?"-":Math.round(x[1])}</b>µg/m³</div>`).join("")}</div>`}
  // Sun and moon
  const sr=mins(d.sunrise[0]),ss=mins(d.sunset[0]),t=Math.min(Math.max((mins(c.time)-sr)/(ss-sr),0),1),x=150-130*Math.cos(Math.PI*t),y=90-75*Math.sin(Math.PI*t),mo=moon();
  $("sun").innerHTML=`<svg viewBox="0 0 300 110" role="img" aria-label="Sunrise ${clock(d.sunrise[0])}, sunset ${clock(d.sunset[0])}"><path d="M20 90A130 75 0 0 1 280 90" fill="none" stroke="var(--line)" stroke-width="3" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M20 90A130 75 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}" fill="none" stroke="#f4b23d" stroke-width="3" stroke-linecap="round"/><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="8" fill="#ffc83d"/><path d="M10 90H290" stroke="var(--line)"/></svg>
   <div class="sunrow"><span>Sunrise <b>${clock(d.sunrise[0])}</b></span><span>Sunset <b>${clock(d.sunset[0])}</b></span></div>
   <div class="sunrow s2"><span>Daylight <b>${Math.floor((ss-sr)/60)}h ${(ss-sr)%60}m</b></span><span>Moon <b>${mo.n}, ${mo.i}% lit</b></span></div>`;
}

// ===== Weather radar (RainViewer + Leaflet) =====
async function radar(keepView){
  if(!window.L){$("rtime").textContent="Map library did not load.";return}
  if(!map){
    map=L.map("map",{maxZoom:10}).setView([cur.lat,cur.lon],6);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:10,attribution:"© OpenStreetMap"}).addTo(map);
    marker=L.circleMarker([cur.lat,cur.lon],{radius:7,color:"#fff",weight:2,fillColor:"#1d6fd1",fillOpacity:1}).addTo(map);
  }else if(!keepView){map.setView([cur.lat,cur.lon],6);marker.setLatLng([cur.lat,cur.lon])}
  setTimeout(()=>map.invalidateSize(),0);
  try{
    const j=await getJSON("https://api.rainviewer.com/public/weather-maps.json");
    frames=((j.radar&&j.radar.past)||[]).map(f=>({t:f.time,u:j.host+f.path+"/256/{z}/{x}/{y}/2/1_1.png"}));
    if(!frames.length)throw 0;
    if(!layer)layer=L.tileLayer(frames[0].u,{opacity:.7,maxNativeZoom:7,maxZoom:10}).addTo(map);
    $("slider").max=frames.length-1;fi=frames.length-1;frame();
    play(!matchMedia("(prefers-reduced-motion:reduce)").matches);
  }catch(e){$("rtime").textContent="Radar is not available right now."}
}
function frame(){const f=frames[fi];layer.setUrl(f.u);$("slider").value=fi;$("rtime").textContent=new Date(f.t*1000).toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})+(fi===frames.length-1?" (latest)":"")}
function play(on){clearInterval(ptimer);$("play").textContent=on?"Pause":"Play";$("play").dataset.on=on;if(on)ptimer=setInterval(()=>{fi=(fi+1)%frames.length;frame()},800)}
$("play").onclick=()=>play($("play").dataset.on!=="true");
$("slider").oninput=e=>{play(false);fi=+e.target.value;frame()};

// ===== Cities, search, location =====
function setCur(c){cur=c;store.set("cur",c);show()}
$("chips").addEventListener("click",e=>{
  const x=e.target.closest("[data-x]");
  if(x){e.stopPropagation();const gone=cities.splice(+x.dataset.x,1)[0];store.set("cities",cities);if(gone.n===cur.n&&gone.lat===cur.lat)setCur(cities[0]);else chips();return}
  const b=e.target.closest("[data-i]");if(b)setCur(cities[+b.dataset.i]);
});
let st;
$("q").addEventListener("input",e=>{clearTimeout(st);const v=e.target.value.trim();if(v.length<2){$("sugg").hidden=true;return}st=setTimeout(()=>suggest(v),300)});
async function suggest(v){
  try{
    sg=(await getJSON("https://geocoding-api.open-meteo.com/v1/search?count=5&name="+encodeURIComponent(v))).results||[];
    $("sugg").innerHTML=sg.length?sg.map((x,i)=>`<button data-i="${i}">${esc(x.name)}<small>${esc([x.admin1,x.country].filter(Boolean).join(", "))}</small></button>`).join(""):'<p class="none">No city found. Check the spelling.</p>';
  }catch(e){$("sugg").innerHTML='<p class="none">Search failed. Check your internet connection.</p>'}
  $("sugg").hidden=false;
}
function pick(i){
  const x=sg[i];if(!x)return;
  const c={n:x.name,lat:+x.latitude.toFixed(2),lon:+x.longitude.toFixed(2)};
  if(!cities.some(k=>k.n===c.n&&k.lat===c.lat))cities.push(c);
  store.set("cities",cities);$("q").value="";$("sugg").hidden=true;setCur(c);
}
$("sugg").addEventListener("click",e=>{const b=e.target.closest("[data-i]");if(b)pick(+b.dataset.i)});
$("q").addEventListener("keydown",e=>{if(e.key==="Enter"&&!$("sugg").hidden)pick(0);if(e.key==="Escape")$("sugg").hidden=true});
document.addEventListener("click",e=>{if(!e.target.closest(".sbox"))$("sugg").hidden=true});
$("loc").onclick=()=>{
  const say=t=>{$("sugg").innerHTML='<p class="none">'+t+'</p>';$("sugg").hidden=false};
  if(!navigator.geolocation)return say("Your browser cannot share location.");
  say("Finding your location...");
  navigator.geolocation.getCurrentPosition(p=>{
    const c={n:"My location",lat:+p.coords.latitude.toFixed(2),lon:+p.coords.longitude.toFixed(2)};
    cities=cities.filter(k=>k.n!==c.n);cities.unshift(c);store.set("cities",cities);$("sugg").hidden=true;setCur(c);
  },()=>say("Could not get your location. Allow location access and try again."),{timeout:10000});
};

// ===== Buttons =====
$("unit").onclick=()=>{fahr=!fahr;store.set("fahr",fahr);$("unit").textContent="°"+(fahr?"F":"C");if(DATA)render()};
$("theme").onclick=()=>{const r=document.documentElement,dark=(r.dataset.theme||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light"))==="dark",n=dark?"light":"dark";r.dataset.theme=n;store.set("theme",n)};
$("refresh").onclick=()=>show(true);
document.querySelectorAll(".tab").forEach(b=>b.onclick=()=>{metric=b.dataset.m;drawChart()});
const th=store.get("theme",null);if(th)document.documentElement.dataset.theme=th;
$("unit").textContent="°"+(fahr?"F":"C");

// Start, then refresh every 10 minutes
show();
setInterval(()=>show(true),600000);