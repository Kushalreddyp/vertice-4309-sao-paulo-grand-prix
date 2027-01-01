'use strict';
class Motors{
 init(){
  if(this.ctx){this.ctx.resume().catch(()=>{});return}
  if(!window.AudioContext)return
  let c=this.ctx=new AudioContext(),bus=this.bus=c.createGain(),lim=c.createDynamicsCompressor()
  bus.gain.value=.0001;bus.connect(lim);lim.connect(c.destination)
  lim.threshold.value=-16;lim.ratio.value=7;lim.attack.value=.004
  let tone=(type,hz=180)=>{let o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.value=hz;v.gain.value=0;o.connect(v);o.start();return {o,v}}
  this.voices=Array.from({length:22},(_,i)=>{
   let filter=c.createBiquadFilter(),pan=c.createStereoPanner(),eng=tone('sawtooth'),sub=tone('triangle')
   filter.type='lowpass';filter.Q.value=1.2
   eng.v.connect(filter);sub.v.connect(filter);filter.connect(pan);pan.connect(bus)
   return {filter,pan,eng,sub,speed:0,gear:0,load:0,cut:0}
  })
  this.whine=tone('sine');this.whine.v.connect(bus)
  // The high-pressure exhaust note sits above the firing order, under the limiter.
  this.harmonics=[1.5,2,2.5,3.02].map((ratio,i)=>{
   let v=tone(i%2?'sine':'triangle');v.v.connect(bus);return {...v,ratio}
  })
  let buf=c.createBuffer(1,c.sampleRate*2,c.sampleRate),data=buf.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const noise=(hz,type)=>{let src=c.createBufferSource(),v=c.createGain(),f=c.createBiquadFilter()
    src.buffer=buf;src.loop=true;src.connect(f);src.start(0,Math.random());f.type=type;f.frequency.value=hz;f.connect(v);v.gain.value=0;v.connect(bus);return {f,v}}
  this.terrace=[490,710,1070,1510,2220,3090].map((hz,i)=>{
   let n=noise(hz,'bandpass'),pan=c.createStereoPanner()
   n.v.disconnect();n.v.connect(pan);pan.connect(bus);pan.pan.value=i%2?.86:-.56;n.f.Q.value=i<4?4.5:1.7
   return {...n,hz}
  })
  this.shouts=Array.from({length:8},(_,j)=>{let n=tone(j<6?'triangle':'sine'),pan=c.createStereoPanner()
   n.v.connect(pan);pan.connect(bus);pan.pan.value=.14+.77*Math.sin(j*9);return n})
  this.gun=noise(1850,'bandpass');this.gun.f.Q.value=3.4;this.ratchet=tone('square',119)
  this.ratchet.v.connect(bus)
  this.clap=noise(2820,'bandpass');this.rain=noise(3400,'highpass')
  this.air=noise(930,'lowpass');this.tyre=noise(1810,'bandpass');this.bump=noise(190,'lowpass');this.pop=noise(425,'bandpass');this.event=0;this.gas=0
  c.resume().catch(()=>{})
 }
 mute(){if(this.ctx)this.bus.gain.setTargetAtTime(0,this.ctx.currentTime,.022)}
 update(r,t,mode){
  if(!this.ctx)return
  let now=this.ctx.currentTime,p=r.p,dt=clamp(now-(this.last||now),.002,.12)
  this.last=now
  const set=(param,x,s=.031)=>{if(Number.isFinite(x))param.setTargetAtTime(x,now,s)}
  const hit=(node,amp,s)=>{let g=node.v.gain;g.cancelScheduledValues(now);g.setValueAtTime(amp,now);g.exponentialRampToValueAtTime(.0001,now+s)}
  const intro=mode===5,trackside=intro&&Math.floor(r.elapsed/4)%4===2
  const fly=local(p.s+40),ear=trackside?5.8:p.d
  const leadPitch=trackside?343/(343+p.v*fly/Math.hypot(fly,5)):1
  const leadGain=trackside?1/(1+.068*Math.abs(fly)):1
  for(const {o,v,ratio} of this.harmonics){
   set(o.frequency,r.rpm*.05*ratio*leadPitch,.026)
   set(v.gain,intro?.037*leadGain*r.gas/ratio:0,.022)
  }
  set(this.bus.gain,(intro?.99:mode===0?.68:.78)*(window.speechSynthesis?.speaking ? .58:1),.09)
  const st=(r.p.pitState||r.pitRun)?.serviceTime||0
  let gun=Math.max(0,1-Math.abs(st-.254)/.171,1-Math.abs(st-1.676)/.225)
  set(this.gun.v.gain,gun*.32,.012);set(this.gun.f.frequency,1410+gun*1880+Math.sin(now*66)*178,.011)
  set(this.ratchet.v.gain,gun*(.043+.031*Math.sin(now*151)),.009);set(this.ratchet.o.frequency,115+gun*138,.012)
  if((this.prevPitTime||0)<.10&&st>=.1||this.wasStopped&&!r.stop&&r.serviced)hit(this.bump,.38,.16)
  this.prevPitTime=st;this.wasStopped=r.stop>0
  let cheer=r.crowd*(mode===0?.83:1)
  this.terrace.forEach(({v,f,hz},i)=>{
   set(f.frequency,hz*(1+.081*Math.sin(now*2.9+i*5)+.07*cheer),.09)
   set(v.gain,cheer*(.137+.037*Math.sin(now*7+i))*(i>3?.34:1),.13)})
  this.shouts.forEach(({o,v},i)=>{
   let swell=.5+.5*Math.sin(now*(2+i*.31)+i*3.61)
   set(o.frequency,(i<6?282+i*36:1340+i*85)*(1+swell*.29+.035*Math.sin(now*26+i)),.029)
   set(v.gain,cheer*(i<6?.009*swell**2:.005*swell**8),.09)})
  if(Math.random()<cheer*dt*14)hit(this.clap,.06,.086)
  set(this.rain.v.gain,.032*r.raining+.052*r.wet*clamp(p.v/70))
  for(let a of r.cars){
   let v=this.voices[a.id],mine=p===a,ds=local(a.s-(trackside?-40:p.s)),dx=ear-a.d,dist=Math.hypot(ds,dx)
   if(!mine&&(dist>85||a.retired)){if(v.on){set(v.eng.v.gain,0);set(v.sub.v.gain,0);v.on=false}continue}
   v.on=true
   let car=teamOf(a.id,t),velocity=a.v*3.6,bands=[0,123,159,195,231,263,290,318,355],gear=mine?r.gear:1
   if(!mine)while(gear<8&&velocity>bands[gear]*.96)gear++
   let rpm=mine?r.rpm:Math.max(3760,velocity/bands[gear]*13350)
   let accel=(a.v-v.speed)/dt;v.speed=a.v
   v.load+=(clamp(mine?r.gas:intro?.88:.34+accel*.11)-v.load)*clamp(dt*10)
   if(gear!==v.gear&&v.gear){v.cut=now+.059;if(mine)hit(this.pop,.16,.11)}
   v.gear=gear
   let radial=(((trackside?0:r.gear<0?-p.v:p.v)-a.v)*ds+((trackside?0:p.vd)-a.vd)*(a.d-p.d))/Math.max(dist,1)
   let pitch=mine&&!trackside?1:clamp(343/(343-radial),.72,1.49)
   let hz=rpm*.05*(.976+.0045*car)*pitch,load=v.load
   let gain=(mine?(intro?.21*leadGain:.174):((intro?.194:.141)/(1+dist*.152+dist*dist*.0016)))*(.52+load*.68)*(v.cut>now?.28:1)
   set(v.eng.o.frequency,hz,.017);set(v.sub.o.frequency,hz*.5,.014)
   set(v.eng.v.gain,gain,.014);set(v.sub.v.gain,gain*(1.36-load*.72))
   set(v.filter.frequency,(650+load*2670+hz*.92)/(1+.012*dist))
   set(v.pan.pan,trackside?clamp(ds/Math.max(dist,1),-.88,.88):mine?0:clamp(dx/Math.max(dist*.39,2),-.98,.98))
  }
  if(this.event!==r.event){hit(this.bump,clamp(r.impact*.18,.17,.97),.43);this.event=r.event}
  if(this.gas>.6&&r.gas<.38&&p.v>10)hit(this.pop,.22,.29)
  this.gas=r.gas
  let slip=Math.max(...r.tires.map(x=>Math.max(Math.abs(x.alpha),Math.abs(x.slip))))
  set(this.air.v.gain,trackside?.07+.23*leadGain:.012+.22*(p.v/91)**2+.037*r.raining);set(this.air.f.frequency,460+11*p.v)
  set(this.whine.o.frequency,(750+r.rpm*.167+3*p.v)*leadPitch);set(this.whine.v.gain,.013*r.turbo+.011*(r.deploy/350000))
  set(this.tyre.v.gain,clamp(p.v/15)*(.034*r.wet+.06*r.brake+.12*(r.surface>0)+.14*clamp((slip-.078)*4)))
  set(this.tyre.f.frequency,1020+7*p.v+Math.sin(now*23)*66)
 }
}
