// Metres along and across the main straight. Shared by the mesh, HUD and both driving models.
const pitLayout=Object.freeze({exit:300,lane:11.84,stall:16.2,wider:2.1})
function apronWidth(s){
 const u=Math.max(0,Math.min(1,(s+296)/52,(71-s)/71))
 return pitLayout.wider*u*u*(3-2*u)
}
const sim=// Interlagos26 physics and race logic, adapted from the supplied local browser edition.
(function(){let e=4309,t=.002,n=9.80665,r=(e,t=0,n=1)=>Math.max(t,Math.min(n,e)),i=(e,t,n)=>e+(t-e)*n,a=t=>(t%e+e)%e,o=t=>a(t+e*.5)-e*.5,s=e=>Math.atan2(Math.sin(e),Math.cos(e)),c=[[501,1047],[540,1192],[570,1301],[583,1340],[599,1363],[617,1372],[634,1367],[660,1340],[677,1325],[696,1323],[726,1338],[760,1353],[798,1356],[836,1349],[873,1330],[902,1297],[922,1245],[965,1106],[989,993],[1034,824],[1061,716],[1058,685],[1039,665],[998,656],[935,647],[894,654],[861,675],[817,729],[715,874],[663,943],[627,960],[582,957],[544,940],[527,912],[512,841],[508,797],[519,774],[541,771],[584,797],[607,799],[628,786],[639,763],[632,736],[591,694],[561,655],[546,607],[540,580],[545,563],[561,556],[576,563],[610,600],[650,639],[684,654],[721,655],[754,642],[780,616],[841,516],[863,475],[861,456],[847,442],[809,428],[757,412],[713,418],[658,430],[598,454],[548,486],[516,527],[496,591],[470,702],[453,789],[453,851],[472,937]],l=c.length,u=[],d=0;
for(let e=0;
e<=l*60;
e++){let t=Math.floor(e/60),n=e/60-t,r=[0,1].map(e=>{let r=n=>c[(t+n+l)%l][e],i=r(0),a=r(1),o=(a-r(-1))/2,s=(r(2)-i)/2;
return i+n*(o+n*(3*(a-i)-2*o-s+n*(2*(i-a)+o+s)))});
e&&(d+=Math.hypot(r[0]-u[e-1][0],r[1]-u[e-1][1])),u.push([...r,d])}[5,9,14,22,24,29,32,36,40,48,53,58,61,66,69].map(t=>Math.round(u[t*60][2]*e/d));
let f=[[0,782],[150,783],[280,781],[540,760],[795,750],[1e3,752],[1210,751],[1395,740],[1550,741],[1770,751],[1990,764],[2170,769],[2340,764],[2550,767],[2810,762],[3090,747],[3260,744],[3345,746],[3670,774],[3910,777],[4100,779],[4309,782]];
function p(e){let t=1;
for(;
e>f[t][0];
)t++;
let[n,r]=f[t-1],[a,o]=f[t];
return i(r,o,(e-n)/(a-n))}
let m=Array.from({length:e},(e,t)=>p(t)),h=1,g=m.map((t,n)=>{let r=n*d/e;
for(;
u[h][2]<r;
)h++;
let o=u[h-1],s=u[h],c=(r-o[2])/(s[2]-o[2]),l=0;
for(let e=-18;
e<=18;
e++)l+=m[a(n+e)]/37;
let f=7.25+1.42*Math.cos(n*4*Math.PI/e)+.32*Math.sin(n*10*Math.PI/e);
return{x:(i(o[0],s[0],c)-501)*e/d,y:l-740,z:(i(o[1],s[1],c)-1047)*e/d,w:f,a:0,k:0,g:0,b:0,line:0}}),_=Math.min(...g.map(e=>e.y)),v=Math.max(...g.map(e=>e.y));
for(let e of g)e.y=(e.y-_)*43/(v-_);
let y=t=>g.reduce((n,r,i)=>{let a=g[(i+1)%e];
return n+Math.hypot(t*(a.x-r.x),t*(a.z-r.z),a.y-r.y)},0),b=.98,x=1.02;
for(let e=0;
e<32;
e++){let e=(b+x)/2;
y(e)>4309?x=e:b=e}for(let e of g)e.x*=b,e.z*=b;
let S=[0],C=g.map(e=>Object.assign({},e));
for(let t=0;
t<e;
t++){let n=C[t],r=C[(t+1)%e];
S.push(S[t]+Math.hypot(r.x-n.x,r.z-n.z,r.y-n.y))}
let w=0;
for(let t=0;
t<e;
t++){for(;
S[w+1]<t;
)w++;
let n=C[w],r=C[(w+1)%e],a=(t-S[w])/(S[w+1]-S[w]);
for(let e of[`x`,`y`,`z`])g[t][e]=i(n[e],r[e],a)}
let T=Math.min(...g.map(e=>e.y)),E=Math.max(...g.map(e=>e.y))-T;
for(let e of g)e.y=43*((e.y-T)/E);
let D=e=>g[Math.floor(a(e))];
for(let t=0;
t<e;
t++){let e=D(t-2),n=D(t+2),r=D(t);
r.a=Math.atan2(n.x-e.x,n.z-e.z),r.g=(n.y-e.y)/4}
for(let t=0;
t<e;
t++){let e=D(t);
e.k=s(D(t+6).a-D(t-6).a)/12,e.b=r(-e.k*2.7,-.07,.07),e.line=r(e.k*390-(D(t+65).k+D(t-65).k)*115,-e.w+.95,e.w-.95)}
for(let e=0;
e<4;
e++){let e=g.map((e,t)=>{let n=0;
for(let e=-16;
e<=16;
e+=2)n+=D(t+e).line;
return n/17});
g.forEach((t,n)=>t.line=e[n])}function ee(e){let t=o(e);
return 13.5*r(Math.min((t+500)/200,(530-t)/230))}function O(e,t){let n=o(e);
return t>0&&n>-510&&n<540?Math.max(D(e).w+3,ee(e)+4)+apronWidth(n):D(e).w+(Math.abs(n)<270?3:9+r(-t*D(e).k*1800,0,17))}function k(e,t){return Math.abs(o(e))<290?3:Math.abs(D(e).k)>.009?1:Math.abs(D(e).k)>.003?0:2}
// Crossfall is fixed for the 12 water cells in each 5 m strip.
const rainBias=Float64Array.from({length:862},(_,k)=>r(Math.abs(g[k*5].k)*30)*.25)
let A=[`Soft`,`Medium`,`Hard`,`Intermediate`,`Full wet`];
function j(e){let t=Math.floor(Math.max(e,0)*1e3);
return ("0"+Math.floor(t/6e4)).slice(-2)+`:`+("0"+Math.floor(t/1e3)%60).slice(-2)+`.`+("00"+t%1e3).slice(-3)}
let M=e=>e*e,N=[1.9,1.68,1.56,1.38,1.25],P=[104,101,98,76,60];
function F(e,t,n=P[e]){return N[e]*(e<3?1-.69*t:e===3?1-.24*t:1-.06*t)*r(1-M((n-P[e])/85),.58,1)}function te(e,t,n,r){let i=t*e;
return Math.sin(n*Math.atan(i-r*(i-Math.atan(i))))}
let I=()=>({steer:0,gas:0,brake:0,boost:!1}),L=e=>-6-e*8,R=e=>e%2?3:-3;
function z(e){return{temp:P[e]-7,inner:P[e]-6,outer:P[e]-9,core:P[e]-9,wear:0,dirt:0,pressure:153,leak:0,bend:0,omega:0,slip:0,alpha:0,load:0,stroke:0,brake:210}}
let ne=[1.853,1.853,-1.547,-1.547],re=[.81,-.81,.7625,-.7625],B=[0,123,159,195,231,263,290,318,354],V=[[2.54,0,.2,.93,0],[2.18,0,.36,.19,0],[.04,0,1.32,.74,2],[-2.1,0,.27,.71,1],...[0,1,2,3].map(e=>[ne[e],re[e],.35,e<2?.14:.188,3+e])],H=(e,t)=>({id:e,s:L(t),d:R(t),v:0,vd:0,theta:0,power:.92,finished:0,split:null,fast:0,completed:0,tyre:0,temp:80,wear:0,aero:!1,attack:!1,delay:.14+t*67%17/45,target:R(t),service:0,stops:0,pitState:null,passId:-1,box:false,rolling:false,spin:0,deflect:0,cmdVd:0});
var U=class Race{constructor(e){this.phase=`grid`;
this.timer=0;
this.elapsed=0;
this.raceTime=0;
this.release=0;
this.lights=0;
this.lap=1;
this.sector=0;
this.lapTime=0;
this.best=0;
this.last=0;
this.penalty=0;
this.falseStart=!1;
this.started=!1;
this.times=[];
this.splits=[0,0,0];
this.record=[0,0,0];
this.previous=0;
this.delta=0;
this.keys=I();
this.tick=0;
this.seed=128001;
this.raining=0;
this.wet=0;
this.air=0;
this.road=0;
this.wind=0;
this.water=new Float32Array(862*12);
this.limits=new Float32Array(4309);
this.baseGrip=0;
this.target=0;
this.gear=0;
this.rpm=3600;
this.turbo=0;
this.cut=0;
this.fuel=0;
this.engine=86;
this.battTemp=42;
this.ers=3.68;
this.regen=0;
this.used=0;
this.extra=0;
this.deploy=0;
this.power=0;
this.ready=!1;
this.manualAero=!1;
this.bias=.56;
this.strategy=2;
this.diff=1;
this.steer=0;
this.gas=0;
this.brake=0;
this.lat=0;
this.rate=0;
this.roll=0;
this.pitch=0;
this.z=0;
this.rollV=0;
this.pitchV=0;
this.vz=0;
this.gx=0;
this.gy=0;
this.load=0;
this.tow=0;
this.hydro=0;
this.mass=800;
this.front=0;
this.rear=0;
this.floor=0;
this.pull=0;
this.damage=0;
this.skill=rivalTiers[e.difficulty]||rivalTiers[1];
this.reverseHold=0;this.crowd=0;this.cast="";this.castUntil=0;this.castPriority=0;this.calledLap=1;
this.lastPit=false;this.lastPass=-5;this.netPass=this.pendingSince=0;this.passTime=0;
this.stands=[-239,-136,-32,68,182,261,365,480,951,1050,1148,3142,3245,3313].map(function(at){return {at:at,last:[],energy:0};});
this.struts=[0,0,0,0];
this.zoneTime=[-1,-1,-1,-1,-1,-1,-1];
this.zonePeak=[0,0,0,0,0,0,0];
this.strike=null;this.noseSide=this.tailSide=0;
this.impact=0;
this.event=0;
this.surface=0;
this.sink=0;
this.sparks=0;
this.debris=[];
this.marks=[];
this.yellow=0;
this.hitCooldown=0;this.lastHit=0;this.kick=0;this.stick=0;this.pedal=0;this.pedalB=0;
this.corner=0;
this.pit=!1;
this.pitRequested=!1;
this.stop=0;
this.serviced=!1;
this.pitPenalty=!1;
this.off=0;
this.radio=``;
this.messageTime=0;
this.banner=``;
this.bannerTime=0;
this.reason=``;
this.limit=0;
this.pos=0;
this.gridIndex=0;
this.launch=0;
this.spec=gridTeams[e.team??3];this.cfg=Object.assign({},e),this.gridIndex=e.grid-1,this.pos=e.grid;
let t=Array.from({length:21},(e,t)=>t);
t.splice(this.gridIndex,0,21),this.cars=t.map(H),this.p=this.cars[this.gridIndex],this.next=this.tyre=e.tyre,this.tires=Array.from({length:4},()=>z(this.tyre)),this.fuel=e.laps*1.31+3.2,this.atmosphere(!0),this.cars.forEach(e=>{e.tyre=e.id===21?this.tyre:raceCompound(this,e,true),e.temp=P[e.tyre]-6}),this.speedPlan(),this.say(`Radio check. P`+e.grid+` on the grid. `+A[this.tyre]+` tyres fitted.`,12)}
rand(){return this.seed=1664525*this.seed+1013904223>>>0,this.seed/4294967296}
say(e,t=5){this.radio=e,this.messageTime=t}
flash(e,t=3){this.banner=e,this.bannerTime=t}
setClimate(weather,time){
 this.cfg.weather=weather;this.cfg.time=time;this.refreshWater=1
}
atmosphere(e=!1){let t=this.cfg.weather,n=this.elapsed;
const rain=t===0?.88+.085*Math.sin(n/31):t===4?r(.32+.67*Math.cos(n/54)):t===5?.205:0,base=[.94,0,0,.56,.78,.39][t]
this.raining=e||!this.refreshWater?rain:i(this.raining,rain,.086)
this.air=[18,29,25,24,28-this.raining*10,21][t]+[0,2,-2,-5][this.cfg.time]
this.wind=2+Math.sin(n/11)*1.5;this.road=Math.max(this.air,[20,46,35+4*Math.sin(n/19),32,40-18*this.raining,26][t]+[0,5,-4,-12][this.cfg.time]*(1-.64*this.raining))
this.limit=this.raining>.25||this.wet>.5?60:80
if(e){
 this.water.fill(base)
 this.drySurface=base===0
}else if(!this.drySurface||this.raining!==0||this.refreshWater){
 // Tyres can only remove water. Skip the sweep once all cells are empty.
 const water=this.water,wetting=this.raining*.036,drying=.003*(1-this.raining)*r(this.road/30,.4,1.6)
 let dry=true
 for(let row=0;row<rainBias.length;row++){
  const bias=1+rainBias[row],end=(row+1)*12
  for(let j=end-12;j<end;j++){
   const film=water[j],next=r(film+.1*(wetting*(bias-film)-drying-.001*film))
   water[j]=this.refreshWater?next+.044*(base-next):next
   if(water[j]!==0)dry=false
  }
 }
 this.drySurface=dry
}
if(this.refreshWater&&(this.refreshWater+=1)>105)this.refreshWater=0
this.wet=this.water[this.cell(this.p.s,this.p.d)]}
cell(e,t){return Math.floor(a(e)/5)*12+r(Math.floor(6+t*.68),0,11)}
speedPlan(){
 const grip=F(this.tyre,this.wet)*.89
 if(this.baseGrip===grip&&this.planReady)return
 this.baseGrip=grip
 this.planReady=true
 let speed=87
 // Carry the braking envelope across the finish line before writing lap limits.
 for(let lap=0;lap<2;lap++)for(let i=e-1;i>=0;i--){
  const curve=Math.abs(g[i].k)
  speed=Math.min(91,Math.sqrt(grip*n/Math.max(.001,curve-grip*.00175)),Math.sqrt(speed*speed+2*grip*(8+.00135*speed*speed)))
  if(lap)this.limits[i]=speed
 }
}
setPhase(e){this.phase=e,this.timer=0,this.lights=0}
resetGrid(){this.cars.forEach((e,t)=>Object.assign(e,H(e.id,t),{tyre:e.tyre,temp:e.temp})),this.lat=this.rate=this.gear=this.steer=this.roll=this.pitch=this.vz=this.z=0,this.stick=this.pedal=this.pedalB=this.kick=0,this.ers=3.68,this.tires.forEach(e=>e.omega=0),this.pos=this.cfg.grid,this.setPhase(`lights`),this.release=4.4+this.rand()*2.8,this.say(`Settle in. Wait for lights out.`,3.9)}
command(e){if(this.pit)return;if(this.phase==="dnf"||this.phase==="finish")return;if(e===`go`){this.phase===`grid`&&this.cfg.formation?(this.setPhase(`rollingLights`),this.release=4.5,this.say(`Formation lap. Hold position and warm the tyres.`)):[`grid`,`rollingLights`,`formation`].includes(this.phase)&&this.resetGrid();
return}
if(e===`rescue`&&(this.phase===`formation`||this.phase===`race`)){if(this.pit)return;
for(let e=0;
e<30&&this.cars.some(e=>e!==this.p&&Math.abs(o(e.s-this.p.s))<7);
e++)this.p.s-=6;
this.p.v=this.p.d=this.p.theta=this.lat=this.rate=this.sink=this.z=this.roll=this.pitch=this.vz=0,this.gear=1,this.phase===`race`&&(this.penalty+=5),this.flash(this.phase===`race`?`Recovered   +5s`:`Recovered`),this.yellow=3}this.gear>=0&&(e===`up`||e===`down`)&&(this.gear=r(this.gear+(e===`up`?1:-1),1,8),this.cut=.11),(e===`left`||e===`right`)&&(this.bias=r(this.bias+(e===`left`?-.01:.01),.52,.6),this.flash(`Brake bias   `+Math.round(100*this.bias)+`%`)),e===`diff`&&(this.diff=(this.diff+1)%3,this.flash(`Differential   `+[`Open`,`Balanced`,`Locked`][this.diff])),e===`map`&&(this.strategy=(this.strategy+1)%3,this.flash(`ERS   `+[`Recharge`,`Balanced`,`Attack`][this.strategy])),e===`tyre`&&(this.next=(this.next+1)%5,this.flash(`Next stop   `+A[this.next])),e===`aero`&&(this.manualAero=!this.manualAero,this.flash(this.manualAero?`Aero locked   X`:`Active aero   Auto`)),e===`attack`&&(this.ready&&a(this.p.s)>=3435?(this.p.attack=!this.p.attack,this.flash(this.p.attack?`Overtake mode`:`Overtake off`)):this.flash(`Overtake unavailable`)),e===`pit`&&this.phase===`race`&&!this.pit&&(this.pitRequested=!this.pitRequested,this.say(this.pitRequested?`Box this lap. Automatic entry on the left. `+A[this.next]+` tyres.`:`Stay out. Pit request cancelled.`))}
step(){if(this.phase===`dnf`||this.phase===`finish`)return;
this.elapsed+=t,this.timer+=t,this.tick++,this.messageTime-=t,this.bannerTime-=t,this.yellow=Math.max(0,this.yellow-t),this.tick%50==0&&this.atmosphere();
let e=this.p;
if(this.phase===`grid`||this.phase===`rollingLights`||this.phase===`lights`){if(this.rpm=i(this.rpm,3750+Math.sin(this.elapsed*11)*85+this.keys.gas*8e3,.055),this.phase===`grid`||(this.lights=r(Math.floor(this.timer/.84),0,5),this.phase===`lights`&&this.timer>.55&&this.keys.gas>.2&&this.keys.brake<.3&&!this.falseStart&&(this.falseStart=!0,this.penalty+=5,this.flash(`Jump start   +5s`,5),this.say(`Jump start. Five second penalty.`)),this.timer<this.release))return;
let e=this.phase===`lights`;
this.setPhase(e?`race`:`formation`),this.gear=1,this.launch=this.elapsed,this.say(e?`Lights out. Go, go, go!`:(this.wet>.2?`All cars on inter tyres.`:`Slicks fitted.`)+` Keep formation.`,3)}
let n=this.phase===`formation`;
n||(this.raceTime+=t,this.lapTime+=t),this.tick%10==0&&this.traffic(n),advanceTraffic(this,n),this.tick%250==0&&this.speedPlan();
let s=e.s,c=a(s);
if(n||!this.pitDrive())this.vehicle(n)
if(this.tick%100===0)this.notifyTyres()
if(n&&e.s>4309+L(this.gridIndex)-2){this.resetGrid();
return}n||this.gear<0||this.timing(s),!this.pit&&this.contact(),!this.pit&&this.phase!=="dnf"&&this.tick%5==0&&this.fragments(),this.phase!=="finish"&&this.tick%25==0&&(this.pos=1+this.cars.filter(t=>t!==e&&t.s>e.s).length),Number.isFinite(e.s+e.v+e.d+this.rate+this.roll+this.z)||(this.phase=`dnf`,this.reason=`Vehicle telemetry lost`);raceAtmosphere(this)}
// One crossing for each call. State is tied to circuit distance, not frame count.
pitDrive(){
 const p=this.p, x=o(p.s)
 if(!this.pit){
  if(!this.pitRequested||x< -504||x>=-415||this.gear<0||p.s<0)return false
  this.pit=true; this.pitRequested=false;this.p.attack=this.p.aero=false; this.serviced=false; this.stop=0
  this.boxAt=-210+18*this.cfg.team
  this.pitRun={box:this.boxAt,start:x,offset:p.d,old:this.tyre,fresh:this.next,limit:this.limit,time:0,total:0,lift:0,stage:'ENTRY',fitted:false}
  this.say('Pit assist on. Speed limit '+this.limit+'.',3)
 }
 const b=this.pitRun,d=this.boxAt-x,u=b.limit/3.6
 if(x>=pitLayout.exit)return this.releasePit()
 this.limit=b.limit;this.lat=this.rate=this.gx=this.gy=this.deploy=this.sink=this.roll=this.pitch=this.z=this.vz=this.rollV=this.pitchV=this.kick=this.hydro=this.sparks=0
 this.surface=0;this.gear=1;p.aero=p.attack=false;this.cut=0
 if(!this.serviced&&d<=.004){
  if(!b.total){
   b.repair=Math.max(this.front>0?3.8:0,this.floor*5,this.rear*7,Math.max(...this.struts)*9)
   // Interlagos dry/wet benchmark stops are 1.95 s and 2.52 s.
   // Four corners work in parallel. Release follows the slowest wheel gun.
   const rainDelay=Math.min(1,Math.max(0,this.wet))*57
   const crew=[this.rand(),this.rand(),this.rand(),this.rand()]
   b.change=(195+Math.round(rainDelay+56*Math.max(...crew)**2))/100
   b.total=b.change+b.repair;this.stop=b.total
   this.say(b.repair?'On the jacks. Repairs and four new tyres.':'On the jacks. Four new tyres.',2.3)
  }
  b.time=Math.min(b.total,b.time+t);this.stop=b.total-b.time
  // Use one shared service clock for the handoff, wheel meshes and tool audio.
  serviceClock(b)
  b.stage=b.time<b.change?'TYRE CHANGE':'REPAIRS'
  p.s+=d;p.d=pitLayout.stall;p.v=p.vd=p.theta=this.steer=this.gas=0;this.brake=1;this.rpm=3950+Math.sin(this.elapsed*21)*120
  if(!b.fitted&&b.serviceTime>=1.52){
   this.tyre=p.tyre=b.fresh;this.tires=this.tires.map(()=>z(this.tyre))
   this.tyreWarning=0;b.fitted=true;this.speedPlan()
  }
  if(this.stop<=.00001){
   this.stop=0;
   this.serviced=true;this.front=this.pull=this.floor=this.rear=this.lastHit=this.impact=this.damage=0
   this.struts.fill(0);this.strike=null;this.noseSide=this.tailSide=0
   this.lastStop=b.total;this.stopCount=(this.stopCount||0)+1
   b.released=true;b.stage='RELEASE';this.say('Clear to go. Limiter on.',2.6)
  }
  return true
 }
 b.stage=x< -300?'ENTRY':this.serviced?'EXIT':d<35?'APPROACH':'PIT LANE'
 const path=v=>pitLine(b,v)
 const slope=(path(x+.25)-path(x-.25))*2
 const target=pitSpeed(this,p,b,this.serviced?u:Math.min(Math.sqrt(u*u+34*Math.max(0,-305-x)),Math.sqrt(18*Math.max(0,d))))
 const old=p.v
 p.v=Math.max(0,old+r(target-old,-20*t,7.5*t))
 const dx=Math.min(this.serviced?pitLayout.exit-x:d,p.v*t)
 p.s+=dx;p.d=path(x+dx);p.theta=Math.atan(slope);p.vd=p.v*slope
 this.steer=r((path(x+2)-2*path(x)+path(x-2))*.85+D(a(p.s)).k*3.4,-.36,.36)
 this.brake=r((old-p.v)/(t*20));this.gas=this.brake>.01?0:p.v<target?.63:.14
 this.gear=p.v>55?5:p.v>39?4:p.v>28?3:p.v>20?2:1;this.rpm=4100+Math.min(7500,p.v*303/this.gear)
 for(let wheel of this.tires){wheel.omega=p.v/.354;wheel.slip=wheel.alpha=wheel.stroke=0}
 if(x+dx>=pitLayout.exit-1e-7)this.releasePit()
 return true
}
releasePit(){
 this.pit=false;this.pitRun=null;this.reverseHold=0
 this.pedal=this.pedalB=this.stick=this.gas=this.brake=0
 this.say('Pit exit. You have control.',4);this.flash('MANUAL CONTROL',2.8)
 return false
}
notifyTyres(){
 if(this.pit||this.pitRequested||this.phase!=='race')return
 const life=1-Math.max(...this.tires.map(w=>w.wear)),leak=this.tires.some(w=>w.leak>0)
 const severity=leak||life<=.10?3:life<=.24?2:life<=.38?1:0
 if(severity>(this.tyreWarning||0)){
  this.tyreWarning=severity
  this.say((leak?'Puncture. ':Math.round(life*100)+' percent tyre life left. ')+(severity>=2?'Box this lap.':'Prepare to pit.'),6)
 }
}
timing(e){let t=this.p,n=a(e),r=a(t.s);
if(n<3350&&r>=3350&&(this.ready=this.cars.some(e=>e!==t&&o(e.s-t.s)>0&&o(e.s-t.s)<Math.max(4,e.v)),this.ready&&this.flash(`Overtake ready   •   R after T13`)),n<3435&&r>=3435&&this.ready&&this.cfg.assist===0&&(t.attack=!0),!this.started&&e<0&&t.s>=0){this.started=!0,this.lapTime=0;
return}
if(this.started&&(n>r&&t.s>=4309*this.lap-.01||this.sector===0&&n<1221&&r>=1221||this.sector===1&&n<3208&&r>=3208)){let e=r<n,i=e?2:r<3208?0:1,a=this.lapTime-this.previous;
if(this.previous=this.lapTime,this.delta=this.record[i]?a-this.record[i]:0,this.splits[i]=this.delta<=0?1:-1,this.record[i]=Math.min(this.record[i]||99999,a),this.sector=i+1,!e){this.flash(`S`+(i+1)+`    `+j(a)+`    `+(this.delta>=0?`+`:``)+this.delta.toFixed(3));
return}this.last=this.lapTime,this.best=Math.min(this.last,this.best||1/0),this.times.push(this.last),this.flash(`TIME LAP   `+j(this.last),5),this.earmReset(),this.lapTime=this.previous=this.sector=0,this.lap>=this.cfg.laps?(this.phase=`finish`,t.finished=this.raceTime+this.penalty,this.pos=1+this.cars.filter(e=>e!==t&&(e.finished?e.finished<t.finished:(4309*this.lap-e.s)/Math.max(1,e.v)<this.penalty)).length):(this.lap++,this.say(`Lap `+this.lap+`. Position `+this.pos+`.`))}}
earmReset(){this.regen=this.used=this.extra=0,this.ready=this.p.attack=!1}
traffic(formation){planRivals(this,formation)}
vehicle(c){let l=this.p,u=a(l.s),d=D(u),f=l.v,p=this.keys,m=this.cfg.assist===2,h=this.cfg.assist===0;
this.mass=768+this.fuel;
if(this.reverseDrive(c,d))return;
let g=f*3.6,_=o(u),v=this.limits[Math.floor(a(u+f*.19))],y=d.line*.65;
this.target=v;
let b=h||this.pit;
c&&(v=Math.min(25,v,Math.max(4,(e+L(this.gridIndex)-l.s)*.45)),y=R(this.gridIndex)),this.pit&&(y=ee(u),v=Math.min(v,_<-300?Math.sqrt(M(this.limit/3.6)+24*(-300-_)):this.limit/3.6-.4),this.serviced||(v=Math.min(v,Math.max(1.9,(-69-_)*.85))));
// Guided steering must leave space even when the ideal line crosses
// another car. Manual input still wins, including on the brakes.
if(h&&!c&&!this.pit&&Math.abs(p.steer)<.15){
 let low=-d.w+1.15,high=d.w-1.15;
 for(let other of this.cars){
  if(other===l||other.finished||other.d>9.7)continue;
  let dx=o(other.s-l.s),dy=other.d-l.d;
  if(dx< -28||dx>105)continue;
  let future=dx+(other.v-f)*.8;
  let side=other.d+r(other.vd,-4,4)*.36;
  let clear=2.56+.17*this.wet;
  if(Math.min(dx,future)<8.2&&Math.max(dx,future)>-8.2){
   if(dy>1.28)high=Math.min(high,Math.min(side,other.d)-clear);
   if(dy< -1.28)low=Math.max(low,Math.max(side,other.d)+clear);
  }
  if(dx<=0)continue;
  let gap=dx-6.15-.14*f, lane=l.d+r(l.vd,-4,4)*.48;
  if(Math.abs(dy)<2.27||Math.abs(side-lane)<2.31||dy*(side-lane)<0){
   v=Math.min(v,Math.sqrt(other.v*other.v+22*Math.max(0,gap)),Math.max(0,other.v+gap*.72));
  }
 }
 y=low<=high?r(y,low,high):l.d;
}
let x=r(6+f*.37,7,33),S=s(D(u+x).a-d.a),C=r((r((y-l.d)/x,-.34,.34)+S*.54-l.theta-Math.atan2(this.lat,f+4)*.7)*6.65/Math.max(x,7)+d.k*1.65,-.44,.44),w=r(.476/(1+M(f/18.7))+.026,.042,.505);
let feel=this.cfg.response,rateIn=feel===0?3.85:feel===1?5.9:10.4;
let away=Math.sign(this.stick)!==Math.sign(p.steer)||Math.abs(p.steer)<Math.abs(this.stick);
let ramp=(away?rateIn*1.94:rateIn)*(1-.31*r(f/72));
this.stick+=r(p.steer-this.stick,-ramp*t,ramp*t);
let wheel=this.stick*(.62+.38*Math.abs(this.stick)),blend=Math.abs(wheel);
let slip=Math.atan2(this.lat,Math.max(f,8));
let correction=m||this.pit?0:r(slip*.195-(this.rate-f*Math.tan(this.steer)/3.4)*.018,-.039,.039)*r(f/16);
let T=wheel*w*(1-.12*this.wet)*(feel===2?1.12:feel===0?.94:1);
let E=this.pit?C:b?C*(1-.84*blend)+T+correction*blend:T+correction;
this.steer=i(this.steer,r(E,-.525,.525),t*(this.pit||b&&blend<.01?12:away?24:feel===0?11:feel===1?17:25));
// Rise and release have distinct rates. Analogue triggers hold a partial demand.
let throttleRate=p.gas>this.pedal?(m?11:7):19;
this.pedal+=r(p.gas-this.pedal,-t*throttleRate,t*throttleRate);
this.pedalB+=r(p.brake-this.pedalB,-t*9.8,t*(m?15:12));
let O=this.pedal,k=this.pedalB;
if(this.pit&&f<v-1&&!p.brake&&(O=Math.max(.48,O)),c||b){if(c||b&&O>.01){k=Math.max(k,r((f-v)*.36)),O*=r((v-f)*.55+.16)}this.pit&&(k=Math.max(k,r((f-v)*.48)))}this.gas=O*=1-k,this.brake=k,this.cut=Math.max(0,this.cut-t),!m&&!this.cut&&(g>B[this.gear]*.966&&this.gear<8&&(this.gear++,this.cut=.065),this.gear>1&&g<B[this.gear-1]*.79&&(this.gear--,this.cut=.085));
let A=this.gear||1;
this.rpm=r(Math.max(3700+O*4700,g/B[A]*13350),3500,15e3),this.turbo+=(O*this.rpm/12800-this.turbo)*t*(O>this.turbo?4.5:7),l.aero=(u>795&&u<1350||u>3435||u<270)&&O>.8&&k<.01&&!this.manualAero&&Math.abs(this.steer)<.035;
let j=.5*(101325*Math.pow(1-225577e-10*(740+d.y),5.25588)/(287.05*(273.15+this.air)))*M(f+this.wind*Math.cos(d.a)),N=j*((l.aero?.46:.79)+this.front*.095+this.floor*.13)*(1-.22*this.tow),I=j*this.spec.aero*(l.aero?1.48:3.26)*r(1-3*Math.max(0,this.z),.6,1),z=I*.425*(1-this.tow*.18)*(1-.45*this.front)*(1-.28*this.floor),V=I*.575*(1-.49*this.rear)*(1-.2*this.floor);
this.load=z+V;
let H=l.attack&&this.ready&&u>3435,U=r((355-g)/(H?18:65)),W=4e5*this.spec.speed*O*(.65+.35*r(this.turbo))*(this.cut>.04?.25:1)*r(this.rpm/10300,.46,1)*r((15e3-this.rpm)/850),G=H||p.boost?1:this.strategy===2?.5:this.strategy===1?.25:0;
this.deploy=r(Math.min(35e4*this.spec.boost*O*G*U,this.ers*1e6/t,(8.5+(H?.5:0)-this.used)*1e6/t),0,35e4*this.spec.boost)*r(f/15);
let K=Math.min(35e4,(k*.68+(1-O)*.15+(this.strategy===0?.25:0))*35e4,Math.max(0,8.5-this.regen)*1e6/t,Math.max(0,4-this.ers)*1e6/t)*r(f/9);
this.ers=r(this.ers+(K-this.deploy)*t/1e6,0,4),this.used+=this.deploy*t/1e6,this.regen+=K*t/1e6,this.power=W+this.deploy,this.fuel=Math.max(.2,this.fuel-t*W/(.48*435e5)),this.engine+=t*(W/104e3-(this.engine-this.air)*(.028+f*44e-5)*(1-.6*this.floor)),this.battTemp+=t*(this.deploy/24e4-(this.battTemp-this.air)*.037);
let q=Math.min(this.power/Math.max(8,f),15500*O*123/B[A]),J=this.mass,Y=-N-J*n*d.g,X=-J*n*d.b,ie=0,ae=0,Z=0,oe=0;
this.surface=0,this.sparks=Math.max(0,this.sparks-.013),this.hydro=0;
let se=this.water[this.cell(u,l.d)];
this.wet=se;
for(let e=0;
e<4;
e++){let a=this.tires[e],o=ne[e],s=re[e],c=e<2,p=l.d+s+o*l.theta,_=Math.abs(p)-d.w,v=_>-.14&&_<.08,y=_>.08&&_<1.05&&Math.abs(d.k)>.002,b=this.pit&&Math.abs(p-ee(u))<4||u>=pitLayout.exit-3&&u<530&&p>d.w&&p<ee(u)+4,x=_>.08&&!y&&!b,S=x&&_>3&&Math.abs(d.k)>.004,C=this.cell(u+o,p),w=this.water[C],T=y?.016+.012*Math.sin((u+o)*4.9)+(_>.74?.05:0):x?.005*Math.sin(u*2+s):.0016*Math.sin(u*1.16+o);
this.surface=Math.max(this.surface,S?3:x?2:+!!y),a.dirt=r(a.dirt+t*(x?.9:-f*(1+w)/275)),a.pressure=Math.max(0,a.pressure-a.leak*t);
let E=(c?.3525:.355)*(.68+.32*a.pressure/153),D=T-this.z-this.roll*s+this.pitch*o-(c?.3525:.355)+E,A=c?215e3:165e3,j=D>a.stroke?6200:8600,M=A*D+r((D-a.stroke)*j/t,-6e3,6500)+Math.max(0,D-.04)*2e5-this.roll*s*36e3-this.z*22e3;
a.stroke=D;
let N=J*n*(c?.2275:.2725),I=r(N+M,0,22500);
ae+=I-N,Z+=s*I,oe-=o*I;
let L=r((w*(2.2+2.5*Math.pow(Math.max(0,Math.sin(u*.063+p*1.4)),12))-[.1,.1,.1,2.5,6.5][this.tyre])*.37)*r((g/(6.35*Math.sqrt(Math.max(60,a.pressure)))-1)*.5,0,.82);
this.hydro=Math.max(this.hydro,L),a.load=I*(1-L);
let R=this.spec.handling*F(this.tyre,w,(a.temp+a.core)*.5)*(1-.14*a.wear-.34*Math.pow(a.wear,5))*(1-.25*a.dirt)*(1-.1*r(Math.abs(p-d.line)/6))*(1-.24*(1-a.pressure/153));
x&&(R=S?.57:.46-.24*w),(y||v)&&(R*=.94-.32*w);
let z=a.load*R*r(1-.042*(a.load/3400-1),.74,1.06),B=(c?Math.atan(Math.tan(this.steer)/(1-s*Math.tan(this.steer)/3.4)):0)+a.bend,V=Math.max(0,f-this.rate*s),H=this.lat+o*this.rate,U=a.omega*E-V,W=U/Math.max(4,V);
a.slip+=r(t*Math.max(12,V)/.28)*(r(W,-1,1)-a.slip),a.alpha+=r(t*Math.max(10,V)/.42)*(Math.atan2(H,Math.max(4,V))-B-a.alpha);
let G=c?0:r((this.tires[5-e].omega-a.omega)*[.6,2.9,6][this.diff]*(O>.2?1:k?.26:.5),-200,200),se=c?0:q*.5*E+G;
a.brake=r(a.brake+t*(k*V*2.8-(a.brake-this.air)*(.053+f*.00165)),100,1100);
let Q=k*34500*(c?this.bias:1-this.bias)*.5*E*r((1250-a.brake)/310,.55,1);
c||(Q=Math.max(Q,K*E/(2*Math.max(6,f))));
let ce=te(a.slip,11.4,1.67,-.17),$=z*ce,le=-z*te(a.alpha,17,1.39,-.24)*Math.sqrt(Math.max(.035,1-ce*ce));
f<5&&($=i(r((se-Q)/E,-z,z),$,r((f-1)/4))),a.omega=r(a.omega+t*(se-Q-$*E-.0015*I)/1.62,0,420),m||(a.omega=r(a.omega,V*(1-(h?.069:.095))/E,(V*(1+(h?.078:.105))+.32)/E)),x&&($-=Math.min(f*400,I*(S?.18+this.sink*1.4:.08)+(S?.59:.14)*f*f)),$-=(1-a.pressure/153)*Math.min(1300,f*250);
let ue=$*Math.cos(B)-le*Math.sin(B),de=le*Math.cos(B)+$*Math.sin(B);
Y+=ue,X+=de,ie+=de*(o-.032)-ue*s,Z+=de*.28,oe-=ue*.28;
let fe=(Math.abs($*U)+Math.abs(le*(H-B*V)))*2e-4+f*.026+a.brake*.0015,pe=(a.temp-this.road)*(.006+47e-5*Math.pow(f,.8)+w*.013);
a.temp=r(a.temp+t*(fe-pe+(a.core-a.temp)*.23),this.air,190),a.inner+=t*((a.temp-a.inner)*.45+Math.abs(a.bend)*90+.18),a.outer+=t*((a.temp-a.outer)*.45+Math.abs(de)*8e-5),a.core+=t*((a.temp-a.core)*.115-(a.core-this.air)*.005),a.wear=r(a.wear+t*(f/([.53,.69,.87,.65,.64][this.tyre]*4309*Math.max(4,Math.min(35,this.cfg.laps)))*(this.phase==="race"?1:.045)+fe*27e-6+Math.max(0,a.temp-P[this.tyre]-14)*25e-6)),a.wear>=1&&(a.leak=Math.max(a.leak,8)),this.water[C]=Math.max(0,w-t*f*I*22e-9)}
if(this.sink=r(this.sink+t*(this.surface===3?.034+k*.07:-.14),0,.12),this.off=this.surface>=2?this.off+t:0,(this.z<-.034||this.front>.85||this.tires.some(e=>e.pressure<50))&&(ae+=Math.max(0,-.034-this.z)*54e4,this.sparks=r(f/35),Y-=f*6),this.vz=r(this.vz+t*(ae-this.load)/J,-5,5),this.z=r(this.z+t*this.vz,-.085,.42),this.rollV=r(this.rollV+t*(Z-320*this.rollV)/150,-4,4),this.roll=r(this.roll+t*this.rollV,-.32,.32),this.pitchV=r(this.pitchV+t*(oe+z*1.853-V*1.547-530*this.pitchV)/1150,-2,2),this.pitch=r(this.pitch+t*this.pitchV,-.22,.22),this.gx=i(this.gx,Y/(J*n),.08),this.gy=i(this.gy,X/(J*n),.08),l.v=r(f+t*((Y-103)/J+this.rate*this.lat),0,105),this.rate=r(this.rate+t*((ie+this.pull*j*.11)/1250-this.rate*.58),-3.2,3.2),this.lat=r(this.lat+t*(X/J-this.rate*f),-36,36),!m||this.pit){let e=f*Math.tan(this.steer)/3.4,a=F(this.tyre,this.wet)*(n+this.load/J)/Math.max(f,3),o=(h||this.pit?13:4)*(this.surface>1?.4:1);
if(this.rate=i(this.rate,r(e,-a,a),t*o),this.lat*=1-t*o*.45,b){let e=r((y-l.d)*.11,-.25,.25),n=d.k*f+r(s(e-l.theta)*4.3,-.83,.83);
this.rate=i(this.rate,r(n,-a*1.08,a*1.08),t*44*(this.pit?1:1-blend))}}f<3&&(this.lat*=.91,this.rate=i(this.rate,this.steer*f/3.4,.15));
let Q=Math.max(0,(f*Math.cos(l.theta)-this.lat*Math.sin(l.theta))/Math.max(.45,1-l.d*d.k));
l.s+=Q*t,l.vd=f*Math.sin(l.theta)+this.lat*Math.cos(l.theta),l.d+=t*l.vd,l.theta=s(l.theta+t*(this.rate-Q*d.k)),f<2&&Math.abs(l.theta)>.4&&!m&&(l.theta*=.99)}
reverseDrive(formation,d){
 const p=this.p,k=this.keys;
 if(formation||this.pit){this.reverseHold=0;if(this.gear<0)this.gear=1;return false}
 if(this.gear>=0){
  this.reverseHold=p.v<.22&&k.brake>.55&&k.gas<.05?this.reverseHold+t:0;
  if(this.reverseHold<.65)return false;
  this.gear=-1;this.reverseHold=0;p.v=0;this.pedal=this.pedalB=0;
  this.flash("REVERSE   /   Throttle to drive forward",2.3);
 }
 const grip=1-.32*this.wet;
 this.brake=k.gas;this.gas=k.brake*(1-k.gas);
 let accel=(4.6*this.gas-12*k.gas)*grip-.66-.035*p.v*p.v;
 p.v=r(p.v+t*accel,0,10.8);
 if(p.v===0&&k.gas>.02){this.gear=1;this.lat=this.rate=p.vd=0;this.bannerTime=0;return false}
 this.stick+=r(k.steer-this.stick,-t*4,t*4);
 this.steer=i(this.steer,.45*this.stick*grip,t*9);
 this.rate=i(this.rate,-p.v*Math.tan(this.steer)/3.4,t*12);this.lat*=.96;
 let q=(-p.v*Math.cos(p.theta)-this.lat*Math.sin(p.theta))/Math.max(.5,1-p.d*d.k);
 p.s+=q*t;p.vd=-p.v*Math.sin(p.theta)+this.lat*Math.cos(p.theta);p.d+=p.vd*t;
 p.theta=s(p.theta+t*(this.rate-q*d.k));p.aero=p.attack=false;
 this.gx=i(this.gx,-accel/9.81,t*9);this.gy=i(this.gy,-p.v*this.rate/9.81,t*9);
 this.roll*=.988;this.pitch*=.988;this.z*=.98;this.vz=this.rollV=this.pitchV=0;
 this.deploy=0;this.turbo*=.995;this.rpm=i(this.rpm,3650+this.gas*1550+p.v*460,.018);
 for(let wheel of this.tires){wheel.omega=-p.v/.36;wheel.slip=wheel.alpha=0}
 return true
}
contact(){resolveContacts(this)}
// The contact solver passes |J| / m in m/s. Keep this separate from the
// short-lived kick and audio envelope, which decay at the physics rate.
hit(dv,part,side,source){
 if(this.phase==="dnf"||this.phase==="finish"||!Number.isFinite(dv)||dv<.42)return;
 var wheel=part>=3,limit=wheel?13:19,now=this.elapsed;
 // Suppress repeated solver contacts on a single patch. Always keep a harder
 // secondary hit, charging only the additional damage within a contact burst.
 var peak=now-this.zoneTime[part]<.137?this.zonePeak[part]:0;
 if(peak>=dv)return;
 if(!peak)this.zoneTime[part]=now;
 this.zonePeak[part]=dv;
 var rate=dv>=limit?100:Math.min(99,Math.max(1,Math.round(100*dv/limit)));
 var names=["Front wing","Rear wing","Floor","Front left","Front right","Rear left","Rear right"];
 var component=names[part]+(wheel?" suspension":"");
 var title=component;
 var cost=function(v){return v<1.25?0:Math.min(1,(v-1.25)/(wheel?11.75:12));};
 var add=cost(dv)-cost(peak);
 this.impact=Math.max(this.impact,dv);this.lastHit=dv;this.damage=source;this.hitCooldown=.137;
 this.event++;this.kick=r(-side*dv*.096,-1,1);this.sparks=r(dv*.26);
 if(add>0){
  if(part===0){this.front=r(this.front+add);this.pull=side*this.front;this.noseSide=side;}
  if(part===1){this.rear=r(this.rear+add);this.tailSide=side;}
  if(part===2)this.floor=r(this.floor+add);
  if(wheel){
   var j=part-3,tire=this.tires[j];
   this.struts[j]=r(this.struts[j]+add);
   tire.bend=r(tire.bend+side*(.024+.042*this.struts[j])*add,-.09,.09);
   if(dv>6)tire.leak=Math.max(tire.leak,dv>11?150:5);
  }
  if(dv>=2.6){
   this.yellow=5;
   for(var b=0;b<Math.min(12,Math.floor(dv-peak));b++)this.spawn(+(source===3&&b===0));
  }
 }
 var loss=part===0?this.front:part===1?this.rear:part===2?this.floor:this.struts[part-3];
 var failed=dv>=limit||(wheel||part===2)&&loss>=1;
 var prev=this.strike;
 // Hold the strongest event when a single crash strikes several patches.
 if(failed||!prev||now-prev.time>.55||rate>=prev.rate){
  this.zone=part;
  this.strike={part:part,side:side,dv:dv,rate:rate,time:now,source:source,title:title,
     g:dv/(.100*9.80665),limit:limit};
  if(failed||dv>1.5||now>=this.castUntil){
   var where=wheel?names[part]+" wheel":names[part];
   broadcast(this,(source===1?"Contact! ":"Into the barrier! ")+where+(add>0?" damage.":" takes a knock.")+(wheel&&tire&&tire.leak>0?" A puncture!":""),5,3.8);
  }
  if(add>0)this.say(component+(wheel&&tire.leak>0?". Tyre losing pressure. Box now.":loss>.55?" damaged. Box this lap.":" took a hit. Check handling."),4);
 }
 if(failed){
  this.reason=wheel?names[part]+" suspension failed":part===2?"Floor structure failed":"Terminal impact at the "+names[part].toLowerCase();
  this.setPhase("dnf");raceAtmosphere(this);this.say("Retire the car. "+this.reason+".",8);
  this.pitRequested=false;this.gas=this.deploy=0;
 }
}
spawn(e){this.debris.length>=120&&this.debris.shift(),this.debris.push({s:this.p.s+1,d:this.p.d,v:this.p.v*.5+this.rand()*5,u:this.rand()*12-6,z:1+this.rand()*6,h:.24,life:55,type:e})}
fragments(){for(let e=this.debris.length-1;
e>=0;
e--){let t=this.debris[e];
if(t.life-=.01,t.s+=t.v*.01,t.d+=t.u*.01,t.h+=t.z*.01,t.z-=.098,t.h<0&&(t.h=0,t.z*=-.36,t.v*=.89,t.u*=.9),t.life<54&&Math.abs(o(t.s-this.p.s))<.45&&Math.abs(t.d-this.p.d)<.98&&t.h<.2){let e=this.tires[t.d>this.p.d?0:1];
this.rand()<this.p.v*.002+e.wear*.09&&(e.leak=8,this.say(`Slow puncture. Box this lap.`)),this.floor=r(this.floor+.02),t.z=3,t.u=4,t.v=this.p.v*.65,this.event++}t.life<=0&&this.debris.splice(e,1)}}};

// Local track axes are forward and left. Separate oriented contact patches,
// including front corners, floor and wheels. Units are metres, seconds and N s.
var patches=[[2.57,0,.155,.78,0],[2.53,-.85,.19,.09,0],[2.53,.85,.19,.09,0],
 [1.87,0,.56,.19,0],[.15,0,1.24,.41,2],[-.22,.56,.93,.19,2],[-.22,-.56,.93,.19,2],
 [-1.55,0,.78,.41,1],[-2.08,0,.22,.65,1],[1.853,.81,.3525,.14,3],[1.853,-.81,.3525,.14,4],
 [-1.547,.7625,.355,.1875,5],[-1.547,-.7625,.355,.1875,6]];
function oriented(car){
    var cs=Math.cos(car.theta),sn=Math.sin(car.theta);
    return patches.map(function(p){return [p[0]*cs-p[1]*sn,p[0]*sn+p[1]*cs,p[2],p[3],p[4],cs,sn]});
}
function radius(p,x,y){return Math.abs(p[5]*x+p[6]*y)*p[2]+Math.abs(p[5]*y-p[6]*x)*p[3]}
// The race planner runs at 50 Hz, wheel contacts at 500 Hz. Integrate every
// car on the same clock so an opponent never jumps across a wing in one step.
// Plan against traffic before tracking the ideal line. Distances are metres,
// velocities are metres per second. All drivers see the same lap-wrapped course.
var gridSeats=seats,seatTeams=lineUp;
function raceSeat(u,id){var s=gridSeats[u.cfg.team];return id===21?s:id===s?21:id;}
function raceTeam(u,c){return seatTeams[raceSeat(u,c.id)];}
// Each pit wall has a wear target, a preferred dry opener and a crossover
// tolerance. Split teammates by driver number in the actual roster, including
// when the player swaps seats with the last car on the grid.
const pitWalls=[
 [.65,0,.00],[.69,1,.03],[.76,1,-.01],[.63,0,.04],[.72,1,-.04],
 [.78,2,-.02],[.68,0,.01],[.61,0,.05],[.71,1,.02],[.75,2,-.03],[.67,1,.00]
]
function raceCompound(u,c,opening=false){
 const [target,opener,bias]=pitWalls[raceTeam(u,c)]
 const second=raceSeat(u,c.id)%2
 // Sample the racing line instead of the pit apron or the player's cell.
 let water=0
 for(let m=100;m<4309;m+=430)water+=u.water[u.cell(m,D(m).line)]/10
 const rain=u.raining
 if(u.cfg.weather===5)return 3
 if(water>.62+bias||rain>.68&&water>.34)return 4
 if(water>.15+bias*.5||rain>.12)return 3
 const left=u.cfg.laps-(opening?0:Math.ceil(c.s/4309))
 if(opening)return left===1?0:second?1+(opener===1&&left>5?1:0):opener
 const sprint=left<=3+(target<.69?1:0)
 const choice=sprint?0:left>12||target>.73?2:1
 if(choice!==c.tyre)return choice
 return choice===1?(left>6?2:0):1
}
function boxThisLap(u,c){
 const lap=Math.ceil(c.s/4309),length=u.cfg.laps
 if(lap>=length)return false
 const team=raceTeam(u,c),[target]=pitWalls[team],next=raceCompound(u,c)
 const wrong=(c.tyre>=3||next>=3)&&c.tyre!==next
 const lifePerLap=c.wear/Math.max(.75,(c.s-(c.fittedAt||0))/4309)
 const worn=c.wear+lifePerLap*.6>=target
 // A five-lap GP has one strategic window. Longer distances can require
 // several stints as wear and the weather evolve.
 const offset=((team*7)%5-2)*.085+(raceSeat(u,c.id)%2?.115:-.115)
 const window=Math.max(1,Math.min(length-1,Math.round(length*(.5+offset))))
 const plan=!c.stops&&lap>=window
 if(c.serviceDamage>.10)return true
 if(!wrong&&!worn&&!plan)return false
 if(!wrong&&c.stops&&c.wear+(length-lap)*lifePerLap<.90)return false
 return true
}
function pitLine(b,at){
 const smooth=x=>{x=r(x);return x*x*(3-2*x)}
 const {lane,stall,exit}=pitLayout
 if(at< -301)return b.offset+(lane-b.offset)*smooth((at-b.start)/(-301-b.start))
 if(at>exit)return lane*(1-smooth((at-exit)/(510-exit)))
 return lane+(stall-lane)*smooth((14.7-Math.abs(at-b.box))/10.4)
}
// Both drivers use the same lane. Queue before turning in to a busy box,
// then let cars on the fast lane pass before rejoining it.
function pitSpeed(u,c,b,desired){
 const x=o(c.s)
 // Leave the garage at walking pace until the front wing clears the jacks.
 const gap=Math.abs(b.box-x)
 if(gap<23)desired=Math.min(desired,Math.sqrt(35+Math.max(0,gap-9)*24))
 for(const q of u.cars){
  if(q===c||q.finished)continue
  const state=q===u.p?(u.pit&&u.pitRun):q.pitState
  if(!state)continue
  const ds=o(q.s-c.s),toBox=b.box-x
  // Hold on the marks until the fast lane is clear. Once the car moves
  // off the jacks it owns its merge gap, even during the diagonal move.
  const inLane=q.d>9.5&&q.d<pitLayout.stall-.46
  if(b.released&&x<b.box+.05&&inLane&&ds<11&&ds> -Math.max(5.7,q.v*1.75))desired=0
  if(ds>0&&ds<95){
   const queue=state.box===b.box&&o(q.s)<b.box+6&&toBox>0
   const exiting=state.released&&o(q.s)>state.box+.02&&o(q.s)<state.box+18
   // A clear box can be passed. Traffic still entering the stall
   // has priority until its rear axle clears the through lane.
   const vacated=q.d>=pitLayout.stall-.13&&state.box!==b.box&&!exiting
   if(!vacated||queue){
    if(queue)desired=Math.min(desired,Math.sqrt(24*Math.max(0,toBox-20)))
    const room=ds-6.4
    desired=Math.min(desired,Math.sqrt(q.v*q.v+24*Math.max(0,room)),Math.max(0,q.v+.89*room))
   }
  }
 }
 return desired
}
function serviceClock(b){
 b.serviceTime=b.time*2.12/b.change
 const smooth=t=>{t=r(t);return t*t*(3-2*t)}
 b.lift=.092*smooth(b.time/.26)*smooth((b.total-b.time)/.3)
 b.changing=b.serviceTime>.33&&b.serviceTime<1.52
}
function planRivals(u,formation){
 var p=u.p,cars=u.cars,skill=u.skill;
 u.tow=0;
 for(var i=0;i<cars.length;i++){
  var c=cars[i];if(c===p||c.finished||c.pitState)continue;
  var rel=o(c.s-p.s);
  if(rel>2&&rel<60&&!u.pit&&Math.abs(c.d-p.d)<3.5)u.tow=Math.max(u.tow,(1-rel/60)*(1-Math.abs(c.d-p.d)/3.5));
  if(u.timer<c.delay*(formation?1:skill.delay)+(formation?i*.18:0))continue;
  var x=a(c.s),track=D(x),cell=u.cell(x,c.d),wet=u.water[cell],speed=c.v;
  if(!formation){
   var compound=c.tyre,stint=[63000,87200,113000,87700,99800][compound];
   var wearFactor=(.915+((c.id*17)%23)*.0085)*(1+.17*r(Math.abs(track.k)*speed*speed/32));
   if(compound>=3)wearFactor*=1+1.23*r(.38-wet,0,.38);
   // Scale wear to race distance, while keeping each compound distinct.
   var scale=u.cfg.laps<=5?3.55:u.cfg.laps<=16?1.38:1;
   c.wear=r(c.wear+.02*speed*wearFactor*scale/stint);
   var entry=o(c.s),remaining=u.cfg.laps*4309-c.s;
   if(entry>=-930&&entry< -505&&c.s>0&&remaining>1000&&!c.box){
    // Re-evaluate the strategy every 0.5 s on the approach.
    if(!c.checkAt||u.elapsed>=c.checkAt){c.checkAt=u.elapsed+.5;c.box=boxThisLap(u,c)}
   }
   if(c.box&&entry>=-505&&entry< -429&&remaining>970){
    const team=raceTeam(u,c),stall=-210+18*team
    const blocked=cars.some(other=>{
     if(other===c||other.finished)return false
     const apart=o(other.s-c.s),closingIn=other.v-speed
     return other.d>c.d-1&&apart<6&&apart> -Math.max(6,closingIn*.75+5.6)
    })
    if(!blocked&&c.d>1.8){
     const change=1.98+.57*wet+.045*((c.id*13+c.stops)%12)
     const repair=c.serviceDamage>.10?1.45+2.35*c.serviceDamage:0
     c.pitState={start:entry,offset:c.d,box:stall,limit:u.limit/3.6,time:0,
       old:c.tyre,fresh:raceCompound(u,c),change,repair,total:change+repair,serviceTime:0,
       lift:0,fitted:false,released:false,changing:false}
     c.aero=c.attack=false;c.box=false;c.passId=-1;c.rolling=true;continue
    }
   }
   if(entry>=-429&&entry<0)c.box=false;
  }
  c.temp+=(P[c.tyre]+(speed-43)*.17-c.temp)*.001;
  var spec=gridTeams[raceTeam(u,c)];
  var grip=spec.handling*F(c.tyre,wet,c.temp)*(1-.18*c.wear);
  var desired=u.limits[Math.floor(x)]*Math.sqrt(grip/u.baseGrip)*(.931-i*.003)*skill.pace*(Math.abs(track.k)>.002?Math.sqrt(spec.aero):Math.cbrt(spec.speed));
  var rail=Math.max(1.2,Math.min(track.w,D(a(x+speed*.32)).w)-1.29);
  var goal=track.line*skill.line+skill.error*Math.sin(.028*x+3.19*i);
  var box=c.box&&!formation;
  if(formation){
   desired=r((4309+L(i)-c.s)*.35,0,24);
   goal=R(i)+Math.sin(u.elapsed*1.7+i)*.62*r((4309+L(i)-c.s)/50);
  }else if(u.timer<2.8)goal=R(i);
  if(box){goal=rail-.15;desired=Math.min(desired,Math.sqrt(400+26*Math.max(0,-315-entry)));}
  if(u.yellow>0)desired=Math.min(desired,29);
  var left=rail,right=-rail,lead=null,leadDist=1e4,brake=0;
  var space=2.30+.17*u.wet,near=5.7,wetMargin=.12+.075*u.wet;
  var sideMask=0;
  // Reserve overlap space through the apex, including the other driver's drift.
  for(var j=0;j<cars.length;j++){
   var b=cars[j];if(b===c||b.finished||b.d>9.7)continue;
   var dx=b.s-c.s,dy=b.d-c.d;
   if((dx< -36||dx>156)&&Math.abs(dx)<2154.5&&c.passId!==b.id)continue;
   dx=o(dx);
   if(c.passId===b.id&&dx< -8.2){c.passId=-1;c.passUntil=0;}
   if(dx< -35||dx>155)continue;
   var closing=speed-b.v,eta=dx-closing*.58;
   var width=space+Math.min(.4,Math.abs(b.theta)*1.7);
   var leadD=b.d+r(b.vd||0,-4,4)*.26;
   var inside=dy>=0;
   if((dx>-near-1&&dx<near+1)||(dx<=0&&eta> -near-1)||(dx>0&&eta<near+1)){
    if(inside&&dy>1.42)left=Math.min(left,Math.min(b.d,leadD)-width);
    if(!inside&&dy< -1.42)right=Math.max(right,Math.max(b.d,leadD)+width);
   }
   if(dx>0&&dx<leadDist&&Math.min(Math.abs(dy),Math.abs(leadD-c.d))<width){
    leadDist=dx;lead=b;
   }
   if(dx<16&&eta> -8&&dx> -22&&Math.abs(dy)<5.55&&Math.abs(dy)>1.38)sideMask|=inside?1:2;
  }
  var canPass=!formation&&!box&&u.yellow<=0&&u.timer>1.35;
  if(c.passId>=0&&(!canPass||u.elapsed>c.passUntil))c.passId=-1;
  if(lead&&canPass&&!(c.passId>=0)&&leadDist<Math.max(18,skill.move+speed*.36)&&speed>lead.v-1.8&&desired>lead.v+.35){
   var dir=lead.d>0?-1:1;
   for(var k=0;k<2;k++,dir=-dir){
    var lane=lead.d+dir*(space+.67);
    if(lane>left||lane<right||(sideMask&(dir>0?1:2)))continue;
    var clear=true;
    for(var j=0;j<cars.length;j++){
     var b=cars[j];if(b===c||b===lead||b.finished)continue;
     var ds=o(b.s-c.s),future=ds+(b.v-speed)*1.1;
     if(Math.max(ds,future)< -8||Math.min(ds,future)>leadDist+7)continue;
     if(Math.abs(lane-b.d)<space+.28||Math.abs(lane-b.d-b.vd*.45)<space){clear=false;break;}
    }
    if(clear){c.passId=lead.id;c.passSide=dir;c.passUntil=u.elapsed+4.7;break;}
   }
  }
  if(c.passId>=0){
   for(var j=0;j<cars.length;j++)if(cars[j].id===c.passId){
    var victim=cars[j];if(victim.pitState||victim.finished)c.passId=-1;
    else goal=victim.d+c.passSide*(space+.72);
    break;
   }
  }
  if(right>left){
   // Yield rather than squeezing the car alongside. The centre of a
   // three-wide group must still be able to roll out of a narrowing gap.
   goal=c.d;desired=Math.min(desired,Math.max(6,speed-2.6));
  }
  else goal=r(goal,right,left);
  // Match braking distance even while moving out of the slipstream. Test
  // the intended path too, so a cutback cannot steer into a slower car.
  var acceleration=14*(1-.27*u.wet);
  var drift=r((goal-c.d)*skill.turn,-4.6,4.6)*r(speed*.23);
  var projected=c.d+drift*.41;
  var emergency=0;
  for(var j=0;j<cars.length;j++){
   var b=cars[j];if(b===c||b.finished||b.d>9.7)continue;
   var dx=b.s-c.s;if((dx< -1||dx>176)&&Math.abs(dx)<2154.5)continue;
   dx=o(dx);if(dx<=0||dx>175)continue;
   var gap=Math.abs(b.d-c.d),yd=b.d+r(b.vd||0,-4.2,4.2)*.41-projected;
   var queue=box&&(b.box||b.pitState||b===p&&u.pit)&&entry< -415;
   if(!queue&&gap>space-.11&&Math.abs(yd)>space-.08&&yd*(b.d-c.d)>0)continue;
   var v=b===p&&u.gear<0?0:b.v;
   var room=dx-5.55-Math.min(8,speed*wetMargin);
   var dv=Math.max(0,speed-v),capacity=(14+.0015*speed*speed)*(1-.31*u.wet);
   var safe=Math.sqrt(v*v+2*capacity*Math.max(0,room));
   desired=Math.min(desired,safe,v+Math.max(-5,room*.90));
   if(room<dv*.40+dv*dv/(2*capacity))emergency=Math.max(emergency,dv*dv/(2*Math.max(.35,dx-5.32))+.9);
  }
  c.rolling=true;c.target=goal;
  // Begin unwinding the steering before running out of lateral stopping room.
  if(right<=left){
    drift=r(drift,-Math.sqrt(2*acceleration*Math.max(0,c.d-right)),Math.sqrt(2*acceleration*Math.max(0,left-c.d)));
    if(c.d>left||c.d<right)drift=r((goal-c.d)*4.6,-4.8,4.8)*r(speed*.26);
  }
  c.cmdVd=drift;
  c.aero=!box&&(x>785&&x<1355||x>3440||x<280)&&speed>40;
  c.attack=canPass&&leadDist<42&&c.power>.15&&x>3435;
  c.power=r(c.power+(desired<speed?.0012:c.aero?-.00045:.00004));
  var drive=Math.min(grip*n*.65,(c.attack?705000*spec.boost:585000*spec.speed)/((speed+1)*810)-.00057*speed*speed);
  var decel=Math.max(grip*(10+.0016*speed*speed)*skill.brake,Math.min(36,emergency));
  c.v=Math.max(0,speed+r(desired-speed,-.02*decel,.02*drive*skill.drive));
  u.water[cell]=Math.max(0,wet-c.v*.000008);
 }
}
function pitRival(u,c){
 var b=c.pitState,x=o(c.s),dist=b.box-x,dt=.002;
 const path=at=>pitLine(b,at)
 if(!b.released&&dist<.003){
   c.s+=dist;c.d=pitLayout.stall;c.v=c.vd=c.theta=0;
   if(!b.time)b.fresh=raceCompound(u,c)
   b.time=Math.min(b.total,b.time+dt);serviceClock(b)
   if(!b.fitted&&b.serviceTime>=1.52){
    b.fitted=true;c.wear=0;c.tyre=b.fresh;c.temp=P[c.tyre]-8;c.fittedAt=c.s
   }
   if(b.time>=b.total){
    b.released=true;c.serviceDamage=0;c.stops++;c.lastStop=b.time;c.lastBox=b.box;
    u.pitReport={id:c.id,compound:c.tyre,time:b.time,at:u.elapsed};
   }
   return;
 }
 var target=b.released?b.limit:Math.min(Math.sqrt(b.limit*b.limit+32*Math.max(0,-306-x)),Math.sqrt(18*Math.max(0,dist)));
 if(x>pitLayout.exit)target=Math.min(47,b.limit+(x-pitLayout.exit)*.14);
 for(var j=0;j<u.cars.length;j++){
  var q=u.cars[j];if(q===c||q.finished)continue;
  var ds=o(q.s-c.s);
  if(!q.pitState&&q!==u.p&&x< -290&&ds>0&&ds<92&&Math.abs(q.d-c.d)<2.28)
   target=Math.min(target,Math.sqrt(q.v*q.v+24*Math.max(0,ds-6)),Math.max(0,q.v+(ds-6)*.89))
  // Predict when through traffic will clear the first point of overlap.
  // Give up speed on the apron, while the car still has its own lane.
  if(x>=pitLayout.exit&&x<510&&!q.pitState&&q.d<9.5&&q.d> -4&&ds<9&&ds> -520&&q.v>3){
   var join=pitLayout.exit,high=510,side=q.d+r(q.vd||0,0,3)*.65;
   if(side< -2.8)continue;
   for(var k=0;k<6;k++){
    var mid=(join+high)*.5;
    if(path(mid)>side+2.68)join=mid;else high=mid;
   }
   var toJoin=Math.max(join,335)-x,through=q.v;
   var runTime=Math.log(1+.14*(510-Math.max(x,pitLayout.exit))/Math.max(c.v,b.limit))/.14+Math.max(0,pitLayout.exit-x)/b.limit;
   if(toJoin>0&&ds+through*(runTime+.85)>510-x-8){
    var clearAt=(toJoin+9-ds)/through;
    target=Math.min(target,Math.max(0,toJoin/clearAt-.5));
   }
  }
 }
 target=pitSpeed(u,c,b,target)
 c.v=Math.max(0,c.v+r(target-c.v,-21*dt,7.5*dt));
 var move=Math.min(b.released?1:dist,c.v*dt),last=c.d;
 c.s+=move;c.d=path(x+move);c.vd=(c.d-last)/dt;c.theta=Math.atan2(c.vd,c.v+1);
 if(x+move>=510){c.pitState=null;c.box=false;c.cmdVd=c.vd=0;c.theta=0;c.deflect=c.spin=0;}
}

// A classified car keeps moving but never crosses another timing gate.
// Steer off the racing line, match the speed of the car ahead, and leave
// room for drivers still racing. The spectator field includes the player.
function rollOn(u,c){
 if(c.retired)return
 if(c.pitState){pitRival(u,c);return}
 const dt=.002
 if(c.coolGoal==null||u.tick%10===0){
  const pt=D(a(c.s)),edge=pt.w-1.65
  const look=D(a(c.s+32))
  if(!c.coolSide)c.coolSide=look.line>0?-1:1
  let goal=c.coolSide*edge
  let pace=Math.min(39,Math.max(16,u.limits[Math.floor(a(c.s+12))]*.76))
  for(const q of u.cars){
   if(q===c||q.retired||q.d>9.7)continue
   const gap=o(q.s-c.s)
   if(gap< -25||gap>80)continue
   if(Math.abs(gap)<7)goal=q.d>=c.d?Math.min(goal,q.d-2.7):Math.max(goal,q.d+2.7)
   if(gap>0&&Math.abs(q.d-c.d)<2.65)pace=Math.min(pace,Math.max(0,q.v+.95*(gap-8)))
  }
  c.coolGoal=r(goal,-edge,edge);c.coolPace=pace;c.aero=c.attack=false
 }
 c.v+=r(c.coolPace-c.v,-dt*13,dt*4.8)
 const lateral=r((c.coolGoal-c.d)*1.8,-3.7,3.7)*r(c.v/7)
 c.vd+=r(lateral-c.vd,-dt*9,dt*9)
 c.d+=c.vd*dt;c.s+=c.v*dt
 c.theta=Math.atan2(c.vd,c.v+1)
}
function crossing(u,c){
 if(c.s<c.completed*4309)return
 if(c.split!==null)c.fast=Math.min(c.fast||Infinity,u.raceTime-c.split)
 c.split=u.raceTime
 if(c.completed++===u.cfg.laps)c.finished=u.raceTime
}
function advanceTraffic(u,formation){
    var cars=u.cars;
    for(var i=0;i<cars.length;i++){
        var c=cars[i];
        if(c.finished){rollOn(u,c);continue}
        if(c===u.p||!c.rolling)continue;
        if(c.pitState){pitRival(u,c);if(!formation)crossing(u,c);continue;}
        var grip=1-.27*u.wet;
        c.s+=c.v*.002;
        c.vd+=r(c.cmdVd-c.vd,-.028*grip,.028*grip);
        c.d+=.002*c.vd;
        c.deflect=(c.deflect+.002*c.spin)*.991;
        c.spin*=.989;
        c.theta=r(Math.atan2(c.vd,c.v+2),-.215,.215)+r(c.deflect,-.75,.75);
        var edge=D(a(c.s)).w+1.45;
        if(Math.abs(c.d)>edge){c.d=Math.sign(c.d)*edge;c.vd*=-.16;c.v*=.993}
        if(!formation)crossing(u,c);
    }
    // Broad phase for pairs away from the player. Slower steering corrections
    // above leave a velocity impulse intact across planning ticks.
    if(u.tick%4)return;
    for(var i=0;i<cars.length;i++){
        var c=cars[i];if(c===u.p||!c.rolling||c.finished)continue;
        for(var k=i+1;k<cars.length;k++){
            var b=cars[k];if(b===u.p||!b.rolling||b.finished)continue;
            var x=b.s-c.s;if(Math.abs(x)>2154.5)x=o(x);
            if(Math.abs(x)>=4.96)continue;
            var y=b.d-c.d;if(Math.abs(y)>=1.88)continue;
            var longPen=4.96-Math.abs(x),sidePen=1.88-Math.abs(y);
            var nx=longPen<sidePen?(x>0?1:-1):0,ny=nx?0:y>0?1:-1;
            var vn=(c.v-b.v)*nx+(c.vd-b.vd)*ny;
            var j=Math.max(0,vn)*.54,push=Math.min(.12,Math.min(longPen,sidePen)*.48);
            c.s-=nx*push;b.s+=nx*push;c.d-=ny*push;b.d+=ny*push;
            c.v=Math.max(0,c.v-j*nx);b.v=Math.max(0,b.v+j*nx);
            c.vd-=j*ny;b.vd+=j*ny;
            if(j>2.7&&!c.pitState&&!b.pitState&&!formation){
             const hit=(j-2.7)*.08
             c.serviceDamage=r((c.serviceDamage||0)+hit);b.serviceDamage=r((b.serviceDamage||0)+hit)
            }
            c.spin+=r((y*nx-x*ny)*j*.08,-.9,.9);b.spin-=r((y*nx-x*ny)*j*.08,-.9,.9);
        }
    }
}
// Apply track-space impulses back in the player's rotating chassis coordinates.
function recoil(u,fx,fy){
    var p=u.p,cs=Math.cos(p.theta),sn=Math.sin(p.theta);
    p.v=r(p.v-(u.gear<0?-1:1)*(cs*fx+sn*fy)/u.mass,0,105);
    u.lat=r(u.lat-(-sn*fx+cs*fy)/u.mass,-36,36);
    p.vd=(u.gear<0?-1:1)*p.v*sn+u.lat*cs;
    u.rollV=r(u.rollV+fy*.12/150,-4,4);
    u.pitchV=r(u.pitchV+fx*.17/1150,-2,2);
}
function resolveContacts(u){
    var car=u.p, mass=u.mass, inv=1/mass, v=car.v, side, ii, jj, x, y, other, body;
    if(u.phase==="dnf"||u.phase==="finish")return;
    u.hitCooldown-=.002; u.impact*=.978;u.kick*=.981;
    if(!u.pit)for(side=-1;side<2;side+=2){
        var wall=side>0&&Math.abs(o(car.s))<295?9.4:O(car.s,side);
        if(side*car.d+3<wall)continue;
        body=body||oriented(car);
        var pen=0,zone;
        for(ii=0;ii<body.length;ii++){
            var pp=body[ii];if(u.front>.82&&ii<3)continue;
            var atS=car.s+pp[0],wallLocal=side>0&&Math.abs(o(atS))<295?9.4:O(atS,side);
            var d=(car.d+pp[1])*side+radius(pp,0,1)-wallLocal;
            if(d>pen){pen=d;zone=pp}
        }
        if(pen<=0)continue;
        var material=k(car.s,side),arm=zone[0]*side;
        var approach=Math.max(0,car.vd*side+arm*u.rate);
        var impulse=(1+[.06,.19,.12,.09][material])*approach/(inv+arm*arm/1250);
        var slip=Math.min([.65,.85,.35,.45][material]*impulse,car.v*mass);
        car.d-=side*pen;recoil(u,u.gear<0?-slip:slip,side*impulse);
        u.rate=r(u.rate-(arm*impulse-zone[1]*slip)/1250,-3,3);

        if(material===2&&car.v>4)u.sparks=1;
        u.hit(Math.hypot(slip,impulse)*inv,zone[4],side,material+2);
        if(u.phase==="dnf")return;
    }
    for(var ic=0;ic<22;ic++){
        other=u.cars[ic];if(other===car||other.finished)continue;
        var ds=other.s-car.s,dd=other.d-car.d;
        if(Math.abs(ds)>6&&Math.abs(ds)<2154.5)continue;
        ds=o(ds);
        if(Math.abs(ds)>5.7||Math.abs(dd)>2.08+2.8*(Math.abs(Math.sin(car.theta))+Math.abs(other.theta)))continue;
        body=body||oriented(car);
        var forward=(u.gear<0?-1:1)*car.v*Math.cos(car.theta)-u.lat*Math.sin(car.theta),opp=oriented(other),best=0,score=-1,nx=0,ny=0,A1,B1;
        for(ii=0;ii<body.length;ii++)for(jj=0;jj<opp.length;jj++){
            if(u.front>.82&&ii<3)continue;
            var p=body[ii],q=opp[jj],dx=ds+q[0]-p[0],dy=dd+q[1]-p[1],dep=99,ax,ay;
            if(dx*dx+dy*dy>9)continue;
            for(var n=0;n<4;n++){
                var box=n<2?p:q;
                x=n%2?-box[6]:box[5];y=n%2?box[5]:box[6];
                var proj=x*dx+y*dy,overlap=radius(p,x,y)+radius(q,x,y)-Math.abs(proj);
                if(overlap<dep){dep=overlap;ax=proj>=0?x:-x;ay=proj>=0?y:-y}
                if(dep<=0)break;
            }
            if(dep<=0)continue;
            // Prioritise the closing patch. A tangential overlap can otherwise mask a wheel impact.
            var closing=(forward-other.v)*ax+(car.vd-other.vd)*ay+u.rate*(p[0]*ay-p[1]*ax);
            var merit=dep+Math.max(0,closing)*.033;
            if(merit>score){score=merit;best=dep;nx=ax;ny=ay;A1=p;B1=q}
        }
        if(!best)continue;
        var ra=A1[0]*ny-A1[1]*nx,rb=B1[0]*ny-B1[1]*nx;
        var speed=(forward-other.v)*nx+(car.vd-other.vd)*ny+u.rate*ra-other.spin*rb;
        var jn=1.1*Math.max(0,speed)/(inv+1/805+(ra*ra+rb*rb)/1250);
        var tyres=A1[4]>=3&&B1[4]>=3,fric=tyres?1.52-u.wet*.54:.37;
        var ta=A1[0]*nx+A1[1]*ny,tb=B1[0]*nx+B1[1]*ny;
        var tangent=-(forward-other.v)*ny+(car.vd-other.vd)*nx+u.rate*ta-other.spin*tb;
        var jt=r(tangent/(inv+1/805+(ta*ta+tb*tb)/1250),-fric*jn,fric*jn);
        var fx=nx*jn-ny*jt,fy=ny*jn+nx*jt;
        car.s-=nx*best*.55;other.s+=nx*best*.45;car.d-=ny*best*.55;other.d+=ny*best*.45;
        recoil(u,fx,fy);other.v=r(other.v+fx/805,0,105);
        other.vd=r(other.vd+fy/805,-32,32);
        other.spin=r(other.spin+(B1[0]*fy-B1[1]*fx)/1250,-3.2,3.2);
        u.rate=r(u.rate-(A1[0]*fy-A1[1]*fx)/1250,-3.2,3.2);
        if(tyres){
            var tread=(u.tires[A1[4]-3].omega*.35+other.v)*nx;
            var climb=r(tread*85,-fric*jn,fric*jn);
            u.vz=r(u.vz+climb*inv,-4,5);u.pitchV=r(u.pitchV-climb*A1[0]/1150,-2,2);
        }
        if(!other.pitState&&u.phase==='race')other.serviceDamage=r((other.serviceDamage||0)+Math.max(0,Math.hypot(jn,jt)/805-2.7)*.08)
        u.hit(Math.hypot(jn,jt)*inv,A1[4],Math.sign(Math.abs(ny)>.12?ny:A1[1]||Math.sign(dd)||1),1);
        if(u.phase==="dnf")return;
    }
    if((u.sparks||u.brake>.85||u.surface>=2)&&u.tick%40===0&&v>2){
        if(u.marks.length>=110)u.marks.shift();
        u.marks.push([car.s,car.d]);
    }
}

// Each level changes AI decisions, without changing the player's controls or grip.
// Pace, line fidelity, reaction delay factor, steering response, attack range, braking and throttle.
var rivalTiers=[
 {pace:.817,line:.48,delay:1.42,turn:1.7,move:18,brake:.84,drive:.83,error:.44},
 {pace:.899,line:.64,delay:1,turn:2.18,move:26,brake:.94,drive:.94,error:.24},
 {pace:.962,line:.81,delay:.8,turn:2.6,move:33,brake:1,drive:1,error:.105},
 {pace:1.018,line:.95,delay:.57,turn:3.05,move:42,brake:1.04,drive:1,error:.035}
];
var drivers=roster.map(d=>d.short),constructors=teams;
function onAirName(u,id){return id===21?constructors[u.cfg.team]:drivers[raceSeat(u,id)];}
function trackCall(s){
 var x=a(s);
 return x<260?'on the main straight':x<540?'at the Senna esses':x<790?'through Curva do Sol':x<1310?'on the back straight':x<1650?'at turn four':x<2140?'through the middle sector':x<2660?'in the infield':x<3000?'through Mergulho':x<3450?'at Juncao':'on the climb to the line';
}
function pickCall(u,key,choices){
 var log=u.callIndex||(u.callIndex={});
 var pos=log[key]||0;log[key]=pos+1;
 return choices[(pos+u.gridIndex+u.cfg.team+u.cfg.weather)%choices.length];
}
function critical(u){
 return u.messageTime>0&&/puncture|damage|box now|losing pressure|tyre life|penalty|box this lap/i.test(u.radio);
}
function broadcast(u,line,priority,hold){
 if(priority<9&&critical(u))return false;
 if(u.castUntil>u.elapsed&&priority<9){
  if(priority>=5&&(!u.queued||priority>=u.queued.priority))
   u.queued={line:line,priority:priority,hold:hold,expires:u.elapsed+(priority>=7?5:2.55),place:u.pos,pit:!!u.pit};
  return false;
 }
 if(priority<5&&u.elapsed<(u.airGap||0))return false;
 var heard=u.heardLines||(u.heardLines={});
 if(priority<7&&heard[line]>u.elapsed)return false;
 if(priority>=5)u.queued=null;
 heard[line]=u.elapsed+55;
 u.cast=line;u.castPriority=priority;
 u.castUntil=u.elapsed+Math.max(hold,line.split(' ').length*.345+.5);
 u.airGap=u.castUntil+(priority>=7?1.1:priority>=4?2.4:4.2);
 return true;
}
function commentary(u){
 if(critical(u)&&u.castPriority<9){u.castUntil=0;return u.radio;}
 if(u.castUntil>u.elapsed)return u.cast;
 if(u.messageTime<=0||/^Lap \d+\. Position|^Lights out|^On the jacks|^Pit assist on|^Clear to go/.test(u.radio))return '';
 return u.radio;
}
function raceAtmosphere(u){
 var team=constructors[u.cfg.team];
 if(u.phase==='dnf'||u.phase==='finish'){
  if(u.flagCalled)return;
  u.flagCalled=true;
  var finalCall=u.phase==='dnf'?'That’s the end of the race for the '+team+'. '+(u.reason||'They’re out')+'.':
   u.pos===1?'The flag is out! '+team+' win the São Paulo Grand Prix!':
   u.pos<=3?'Across the line in '+(u.pos===2?'second':'third')+'! A podium here at Interlagos.':
   u.pos<=10?'And that’s the flag. Position '+u.pos+' at the finish, inside the points.':
   'Across the line in position '+u.pos+'. That’s the chequered flag in São Paulo.';
  broadcast(u,finalCall,10,12);
  return;
 }
 if(u.tick%25!==0||u.phase!=="race"&&u.phase!=="formation")return;
 var p=u.p,s=p.s,delta=0,race=u.phase==="race",stands=u.stands;
 var total=0;
 for(var k=0;k<stands.length;k++){
  var h=stands[k],dist=Math.abs(o(s-h.at));
  h.energy*=.954;
  for(var j=0;j<u.cars.length;j++){
   var car=u.cars[j];if(car.retired||car.v<7)continue;
   var ds=o(car.s-h.at);
   if(ds>=0&&ds<car.v*.05+1&&u.elapsed-(h.last[j]||-99)>1){
    h.last[j]=u.elapsed;h.energy=Math.min(1.6,h.energy+.43+.57*r(car.v/70));
   }
  }
  total+=h.energy/(1+dist*dist/8600);
 }
 u.crowd=r(total*.66);
 if(!race){
  if(!u.formationCall&&u.timer>5){
   u.formationCall=true;
   broadcast(u,u.wet>.45?'Plenty of spray already. Visibility could be the story into turn one.':'The field is on its formation lap. One last chance to warm those tyres.',2,4.8);
  }
  return;
 }
 var where=trackCall(s);
 if(u.queued&&u.castUntil<=u.elapsed){
  var msg=u.queued;u.queued=null;
  if(msg.expires>u.elapsed&&msg.place===u.pos&&msg.pit===!!u.pit)broadcast(u,msg.line,msg.priority,msg.hold);
 }
 if(!u.calledStart){
  u.calledStart=true;u.rainCall=u.raining>.20;u.analysisAt=u.elapsed+7;
  broadcast(u,u.raining>.4?'Away they go! Into a wall of spray here at Interlagos!':
   pickCall(u,'launch',['The lights go out, and we’re racing in São Paulo!','They’re away! Who’s going to lead into the Senna esses?','And we’re off! The field streams down to turn one.']),9,3.9);
 }
 var closest=null,behind=null,front=null,first=null,second=null;
 for(var j=0;j<u.cars.length;j++){
  var b=u.cars[j];
  if(!first||b.s>first.s){second=first;first=b;}else if(!second||b.s>second.s)second=b;
  if(b===p||b.finished)continue;
  var ds=p.s-b.s,lead=ds>2.6?1:ds< -2.6?-1:0;
  if(u.pit||b.pitState||Math.abs(ds)>175){b.order=lead;continue;}
  if(Math.abs(ds)<4.6&&Math.abs(b.d-p.d)>1.75&&Math.abs(b.d-p.d)<5.4)closest=b;
  if(ds<0&&(!front||b.s<front.s))front=b;
  if(ds>0&&(!behind||b.s>behind.s))behind=b;
  if(!lead)continue;
  if(b.order&&b.order!==lead&&Math.abs(ds)<12&&u.timer>1.4){delta+=lead;u.lastRival=b.id;}
  b.order=lead;
 }
 if(delta){
  u.netPass+=delta;u.passTime=u.elapsed;
  if(!u.pendingSince)u.pendingSince=u.elapsed;
 }
 if(u.pendingSince&&(u.elapsed-u.passTime>.58||u.elapsed-u.pendingSince>1.85)){
  if(u.netPass!==0&&!u.pit&&u.elapsed>u.lastPass+3){
   var gain=u.netPass>0,place=u.pos,name=onAirName(u,u.lastRival);
   var line=gain?(place===1?team+' take the lead! They’re past '+name+' '+where+'!':
    u.netPass>1?'That’s '+u.netPass+' places gained! '+team+' up to position '+place+'.':
    pickCall(u,'gain',[team+' move ahead of '+name+' '+where+'!','That’s a place gained! '+name+' drops behind the '+team+'.','Past '+name+'! Can the '+team+' make it stick?'])):
    place===2?name+' takes the lead! The '+team+' is down to second.':
    pickCall(u,'loss',[name+' goes through '+where+'. Can the '+team+' respond?',name+' takes the place! That puts the '+team+' in position '+place+'.',name+' gets ahead. Now watch for the switchback.']);
   if(broadcast(u,line,5,3.6))u.lastPass=u.elapsed;
  }
  u.pendingSince=0;u.netPass=0;
 }
 if(!!u.pit!==u.lastPit){
  if(u.pit)broadcast(u,team+' come into the pits. Where will they rejoin?',6,3.3);
  u.lastPit=!!u.pit;u.netPass=u.pendingSince=0;
 }
 if(u.pit&&u.serviced&&u.stopCount!==(u.stopCalled||0)){
  u.stopCalled=u.stopCount;
  broadcast(u,'Away in '+Number(u.lastStop).toFixed(1)+' seconds. '+(u.lastStop>4?'They’ve lost time in the box.':'Now for the race off pit lane.'),7,4.2);
 }
 if(u.lap!==u.calledLap){
  u.calledLap=u.lap;
  var deltaLap=u.times.length>1?u.last-u.times[u.times.length-2]:0;
  if(u.lap===u.cfg.laps&&u.lap>1)broadcast(u,u.pos===1?'One lap left! Can the '+team+' hold on to the lead?':'Final lap at Interlagos. One more run through the Senna esses.',7,4.1);
  else if(!u.pit&&u.elapsed>(u.lapCalled||0)){
   var story=u.last===u.best&&u.times.length>1?'That’s the quickest lap yet for this '+team+'.':
    Math.abs(deltaLap)>.15&&Math.abs(deltaLap)<3?'The '+team+' is '+Math.abs(deltaLap).toFixed(1)+' seconds '+(deltaLap<0?'quicker':'slower')+' than last time around.':
    'Lap '+u.lap+' of '+u.cfg.laps+'. '+onAirName(u,first.id)+' leads this Grand Prix.';
   if(broadcast(u,story,3,3.9))u.lapCalled=u.elapsed+43;
  }
 }
 if(u.raining>.25&&!u.rainCall&&broadcast(u,'The rain’s arriving. How long can they stay on these tyres?',4,4))u.rainCall=true;
 if(u.raining<.03&&u.rainCall&&broadcast(u,'The rain has eased. Watch for a dry line starting to appear.',3,4))u.rainCall=false;
 if(u.timer<5||u.pit||u.elapsed<(u.airGap||0)||u.messageTime>0)return;
 if(closest&&p.v>14&&u.elapsed>(u.duelCall||0)){
  if(broadcast(u,pickCall(u,'duel',['Side by side with '+onAirName(u,closest.id)+' '+where+'!','Look at this! Neither driver giving way '+where+'.']),5,2.8))u.duelCall=u.elapsed+24;
 }else if(u.pitReport&&u.elapsed-u.pitReport.at<5&&u.elapsed>(u.stopReport||0)){
  var report=u.pitReport;
  if(broadcast(u,onAirName(u,report.id)+' is away on '+['softs','mediums','hards','intermediates','full wets'][report.compound]+'. '+report.time.toFixed(1)+' seconds stationary.',3,4.3))u.stopReport=u.elapsed+22;
 }else if(u.elapsed>(u.analysisAt||0)){
  var line='';
  if(front&&p.v>20&&p.v>front.v+2&&front.s-p.s<32&&front.s-p.s>6){
   line=pickCall(u,'closing',['Look at the speed difference! The '+team+' is closing on '+onAirName(u,front.id)+'.','That gap to '+onAirName(u,front.id)+' is coming down. Is there a move here?']);
  }else if(behind&&behind.v>p.v+2&&p.v>22&&p.s-behind.s<25&&p.s-behind.s>7){
   line=onAirName(u,behind.id)+' is closing fast on the '+team+' '+where+'.';
  }else if(u.timer>15&&first&&second&&!first.finished&&!first.pitState&&!second.pitState&&first.v>31&&first.s-second.s<31){
   line=pickCall(u,'battle',['Up front, '+onAirName(u,second.id)+' is right on the tail of '+onAirName(u,first.id)+'.','Very little between the top two. Can '+onAirName(u,second.id)+' find a way through?']);
  }else if(u.timer>15&&u.pos!==u.gridIndex+1&&u.lap===1&&!u.startSummary){
   var net=u.gridIndex+1-u.pos;u.startSummary=true;
   line='The '+team+' started in position '+(u.gridIndex+1)+'. '+(net>0?'Up':'Down')+' to '+u.pos+' on this opening lap.';
  }else if(u.timer>20&&u.elapsed>(u.nextOverview||0)&&first&&second&&!first.finished){
   line=pickCall(u,'lead',[onAirName(u,first.id)+' leads here in Brazil. '+onAirName(u,second.id)+' runs second.','It’s '+onAirName(u,first.id)+' out in front. We’re on lap '+u.lap+' of '+u.cfg.laps+'.']);
   u.nextOverview=u.elapsed+78;
  }
  if(line&&broadcast(u,line,2,4))u.analysisAt=u.elapsed+16;
 }
}

// Native snapshot layout. Keep this order in sync with sim.hpp.
var race;
var data=new Float32Array(1172+862*12);
var phases=['grid','rollingLights','formation','lights','race','finish','dnf'];
var track=new Float32Array(4309*12);
for(var stepIndex=0;stepIndex<4309;stepIndex++){
    var pt=D(stepIndex);
    track.set([-pt.x,pt.y,pt.z,pt.w,-pt.a,pt.k,pt.g,pt.b,pt.line,O(stepIndex,-1),O(stepIndex,1),ee(stepIndex)],12*stepIndex);
}
function reset(weather,time,grid,laps,assist,tyre,formation,response,team,difficulty){
    race=new U({weather:weather,time:time,grid:grid,laps:laps,assist:assist,tyre:tyre,formation:!!formation,response:response===undefined?1:response,team:team===undefined?3:team,difficulty:difficulty===undefined?1:difficulty});
}
function pump(n,gas,brake,steer,boost,cmd) {
    var u=race;
    u.keys.gas=gas;u.keys.brake=brake;u.keys.steer=steer;u.keys.boost=!!boost;
    if(cmd)u.command(cmd);
    while(n-->0)u.step();
    data.set([phases.indexOf(u.phase),u.timer,u.elapsed,u.raceTime,u.lights,u.lap,u.lapTime,u.best,u.last,u.penalty,
       u.pos,u.rpm,u.gear,u.turbo,u.deploy,u.ers,u.fuel,u.wet,u.raining,u.road,u.air,u.gas,u.brake,u.steer,
       u.roll,u.pitch,u.z,u.gx,u.gy,u.load,u.tow,u.hydro,u.impact,u.event,u.sparks,u.surface,u.front,u.rear,
       u.floor,u.yellow,u.pit,u.pitRequested,u.limit,u.ready,u.tyre,u.next,u.bias,u.target,u.engine,u.battTemp,
       u.messageTime,u.bannerTime,u.delta,u.sector,u.splits[0],u.splits[1],u.splits[2],u.stop,u.damage,u.zone||0,
       u.debris.length,u.marks.length,u.tick,u.kick||0]);
    for(var ii=0;ii<22;ii++){
        var h=u.cars[ii];
        data.set([h.s,h.d,h.v,h.theta,h.aero,h.attack,h.tyre,h.finished,h.vd,h.power],64+10*h.id);
    }
    for(var kk=0;kk<4;kk++){
        var t=u.tires[kk];
        data.set([t.temp,t.inner,t.outer,t.core,t.wear,t.pressure,t.slip,t.alpha,t.brake,t.load,t.omega,t.bend],284+12*kk);
    }
    for(var jj=0;jj<u.debris.length;jj++){
        var f=u.debris[jj];data.set([f.s,f.d,f.h,f.life,f.type],332+jj*5);
    }
    for(var mm=0;mm<u.marks.length;mm++)data.set(u.marks[mm],932+2*mm);
    var h=u.strike;
    data.set([h?h.dv:0,h?h.rate:0,h?h.g:0,h?u.elapsed-h.time:0,
        h?h.part:-1,h?h.source:0,u.noseSide,u.tailSide],1152);
    data.set(u.struts,1160);
    for(var i=0;i<4;i++)data[1164+i]=u.tires[i].leak;
    data.set([u.crowd,u.castUntil>u.elapsed?1:0,u.cfg.difficulty,0],1168);
    data[50]=commentary(u)?Math.max(u.messageTime,u.castUntil-u.elapsed):0;
    data.set(u.water,1172);
    return data;
}
// Continue the same AI tyre, pit, contact and climate simulation on a separate
// copy. The player's clock, laps, penalties and finish record stay immutable.
function spectatorSnapshot(race){
 const u=Object.assign(Object.create(U.prototype),structuredClone(race))
 u.p=u.cars.find(c=>c.id===21)
 u.p.retired=race.phase==='dnf'
 u.p.finished=u.p.finished||Infinity
 if(!u.p.retired&&u.pitRun){
  u.p.pitState={...u.pitRun,limit:u.pitRun.limit/3.6,released:u.serviced}
 }
 u.pit=false;u.phase='race';u.yellow=0
 return u
}
function spectate(u,count){
 for(let k=0;k<count;k++){
  u.tick++;u.elapsed+=t;u.timer+=t;u.raceTime+=t
  if(u.tick%50===0)u.atmosphere()
  if(u.tick%10===0)u.traffic(false)
  advanceTraffic(u,false)
  if(u.tick%250===0)u.speedPlan()
 }
}
return {preview:options=>new U(options),spectatorSnapshot,spectate,race:()=>race,reset:reset,pump:pump,track:track,radio:function(){return commentary(race)},banner:function(){return race.phase==='dnf'?race.reason:race.banner}};
})()
;
