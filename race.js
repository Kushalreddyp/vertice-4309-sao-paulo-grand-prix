'use strict'
const $=id=>document.getElementById(id),world=$('world'),hud=$('hud'),ctx=hud.getContext('2d'),panel=$('panel'),sound=new Motors()
const cfg={weather:1,time:2,difficulty:1,laps:1,assist:0,tyre:1,formation:0,team:0,seat:0,response:1,dead:8,quality:1,driver:'Driver'}
let game=null,phase='intro',mode=0,keys={},held={},loaded=false,muted=false,overlay=true,metric=true,telemetry=false,previous=0,carry=0,fps=60,padBefore=[],visual=null,requestStart=false
let compact=matchMedia('(pointer:coarse)').matches,radio='',speech=true
// Keep the caption verbatim, but read timing and positions as a commentator would.
const raceVoice=(()=>{
 const synth=window.speechSynthesis
 let voices=[]
 function refresh(){
  voices=(synth?.getVoices()||[]).filter(v=>/^en\b/i.test(v.lang))
  const rank=v=>(v.localService?2:0)+(/natural|enhanced|premium|neural/i.test(v.name)?12:0)+(/^en-GB/i.test(v.lang)?3:0)
  voices.sort((a,b)=>rank(b)-rank(a))
 }
 refresh()
 synth?.addEventListener?.('voiceschanged',refresh)
 let bank=null,source=null,loading=false,said='',lastText=''
 function warm(){
   if(loading||bank||!sound.ctx)return
   loading=true
   fetch(raceAsset('calls.wav')).then(r=>r.arrayBuffer()).then(bytes=>sound.ctx.decodeAudioData(bytes)).then(b=>bank=b).catch(()=>{}).finally(()=>loading=false)
 }
 function stop(){
  if(source){source.stop();source=null}
  synth?.cancel();radio=said=lastText=''
 }
 function clip(key,line){
  if(!bank||!raceCalls[key]||!sound.ctx)return false
  stop()
  const [at,len,copy]=raceCalls[key]
  said=copy;lastText=radio=line||copy
  const c=sound.ctx,g=c.createGain(),s=source=c.createBufferSource()
  s.buffer=bank;g.gain.value=.96;s.connect(g);g.connect(c.destination)
  s.onended=()=>{g.disconnect();if(source===s)source=null}
  s.start(0,at,len)
  return true
 }
 const patterns=[
  [/field is on its formation|Keep formation|spray already/i,'formation'],[/Away they go! Into/i,'wetStart'],[/lights go out|they’re away|and we’re off|Lights out/i,'start'],
  [/goes through|takes the place|gets ahead|down to second/i,'loss'],[/places gained|move ahead|a place gained|they’re past|^Past /i,'through'],
  [/side by side|neither driver/i,'duel'],[/closing in|gap is coming down/i,'pressure'],[/^Contact!/i,'bump'],[/^Into the barrier/i,'wall'],
  [/come into the pits/i,'pit'],[/^Away in /,'exit'],[/rain’s arriving/i,'rain'],[/rain has eased/i,'dry'],[/one lap left|final lap at/i,'last']
 ]
 const match=line=>patterns.find(([re])=>re.test(line))?.[1]
 function update(line,on,cast){
  if(!line){radio='';return}
  if(!on||line===radio)return
  warm();if(clip(match(line),line))return
  if(!synth||!window.SpeechSynthesisUtterance)return
  stop()
  radio=line
  const phrase=line.replace(/\bP(\d+)\b/g,'position $1').replace(/(\d) km\/h/g,'$1 kilometres per hour').replace(/(\d)s\b/g,'$1 seconds').replace(/\bDRS\b/g,'D R S')
  const u=new SpeechSynthesisUtterance(phrase)
  const voice=cast?voices[0]:voices.find(v=>v.name!==voices[0].name&&v.localService)||voices[0]
  if(voice)u.voice=voice
  u.lang=voice?.lang||'en-GB'
  const urgent=/!|contact|yellow flag|lights out|through!|box, box/i.test(line)
  u.rate=cast?(urgent?1.13:phrase.length>81?1.06:1.01):1.08
  u.pitch=cast?(urgent?1.09:1.01):.94
  u.volume=cast ? .93 : .85
  synth.cancel();synth.speak(u)
 }
 return {stop,update,warm,caption:line=>line===lastText&&said?said:line,call(key){if(speech&&!muted&&!clip(key))update(raceCalls[key][2],true,true)}}
})()
const tyres=['Soft','Medium','Hard','Intermediate','Full wet']
const rows=[
 ['weather','Weather',['Heavy rain','Clear skies','Overcast','Damp to dry','Dynamic','Light rain']],
 ['time','Time of day',['Morning','Noon','Golden hour','Floodlit night']],['difficulty','AI difficulty',['Easy','Medium','Hard','Extreme']],
 ['laps','Race distance',['1 lap · Sprint','5 laps','16 laps','71 laps'],[1,5,16,71]],['assist','Driving assists',['Guided','Sport','Expert']],['tyre','Starting tyres',tyres],
 ['formation','Formation lap',['Off','On']],['response','Steering',['Smooth','Balanced','Direct']],['dead','Stick dead zone',Array.from({length:11},(_,i)=>i*2+'%'),Array.from({length:11},(_,i)=>i*2)],['quality','Graphics',['Ultra','Balanced','Performance']]
]
const raceDefaults={...cfg}
try{
 let f=JSON.parse(localStorage.getItem('aella4309.web')||localStorage.getItem('vertice4309.web')||'{}')
 // Migrate the old setup once. Keep the chosen seat, race distance and input preferences.
 if(f.setupVersion!==3)for(const key of ['weather','time','tyre','quality'])delete f[key]
 if(f.line===false)cfg.line=false
  if(Number.isInteger(f.seat)&&roster[f.seat])cfg.seat=f.seat
  muted=f.muted===true;speech=f.speech!==false
 for(let [k,,labels,values] of rows)if((values||labels.map((_,i)=>i)).includes(f[k]))cfg[k]=f[k]
}catch{}
cfg.team=cfg.seat>>1;seats[cfg.team]=cfg.seat;cfg.driver=roster[cfg.seat].name
for(let [k,title,labels,values] of rows){
 let label=document.createElement('label'),control=document.createElement('select')
 label.textContent=title;control.id='opt-'+k;control.setAttribute('aria-label',title)
 labels.forEach((v,i)=>control.add(new Option(v,values?values[i]:i)))
 control.value=cfg[k]
 control.onchange=()=>{cfg[k]=Number(control.value);if(k==='weather'){cfg.tyre=[4,1,1,3,3,3][cfg.weather];compound()}syncChoices();persistSetup();if(['weather','time','quality','tyre'].includes(k))previewTrack()}
 label.append(control);$('raceOptions').append(label)
}
function compound(){
 const e=$('opt-tyre')
 if(cfg.weather===0&&cfg.tyre<3)cfg.tyre=3
 for(let i=0;i<3;i++)e.options[i].disabled=cfg.weather===0
 e.value=cfg.tyre
}
compound()
const help='Impact monitor    Green, yellow, orange and red show increasing severity. The outlined area took the hit. Δv is the impact change in velocity. The g estimate assumes 100 ms. Pause to see every part.\n\nW / S or up / down     Accelerate and brake\nHold brake at rest for reverse. Throttle stops reverse and selects first.\nL    Toggle racing line (green route, amber lift, red brake)\nA / D or left / right     Steer\nQ / E    Shift down and up in Expert\nSpace    ERS boost     ·     R    Overtake\nX    Active aero     ·     [ ]    Brake bias\n1 / 2 / 3    Differential, energy mode, pit tyre\nP    Request or cancel a pit stop. Tyre life counts down to zero. Choose the next compound with 3. Pit assist ends at the white pit-exit line. Repairs take extra time.\n     ·     Backspace    Recover (+5s)\nF    Enter / exit fullscreen\nC    Camera     ·     B    Hold for rear view     ·     H    HUD     ·     U    Speed units\nM    Sound     ·     T    Telemetry     ·     Esc    Pause\nEnter    Skip formation     ·     Tab    Dashboard\n\nGamepad    Steer with the left stick and drive with the triggers. Bumpers shift, B boosts, Y changes aero, X requests a stop and Start pauses.\n\nTouch    Rotate to landscape and use the on-screen pedals. Hold Gas in Guided mode to follow the racing line.'
function dialog(title,msg,actions){
 $('heading').textContent=title;$('detail').textContent=msg;$('actions').replaceChildren()
 actions.forEach(([title,act])=>{let b=document.createElement('button');b.textContent=title;b.onclick=()=>{panel.close();act()};$('actions').append(b)})
 if(!panel.open)panel.showModal()
}
function closePanel(){if(phase==='paused')resume();else if(phase==='result')garage()}
panel.oncancel=e=>{e.preventDefault();panel.close();closePanel()}
function showHelp(){if(phase==='play')pause();dialog('Driver controls',help,[['Back',()=>{if(phase==='paused')pause()}]])}
function toggleSound(){
 muted=!muted;document.querySelector('.sound').textContent=muted?'Sound off':'Sound on'
 if(muted){sound.mute();raceVoice.stop()}else if(game)sound.init()
 persistSetup()
}
let fullscreenBusy=false
async function full(){
 if(fullscreenBusy)return
 fullscreenBusy=true
 try{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }catch{$('status').textContent='Fullscreen unavailable in this browser.'}
 finally{fullscreenBusy=false}
}
document.addEventListener('fullscreenchange',async()=>{
 try{
  if(document.fullscreenElement)await navigator.keyboard?.lock?.(['Escape'])
  else navigator.keyboard?.unlock?.()
 }catch{} // Some browsers reserve Escape even in fullscreen.
})
window.addEventListener('keydown',e=>{
 if(e.code!=='KeyF'||e.ctrlKey||e.metaKey||e.altKey||e.target.isContentEditable||e.target.matches?.('input,textarea'))return
 e.preventDefault();e.stopImmediatePropagation()
 if(!e.repeat)full()
},true)
document.querySelector('.full').onclick=full;document.querySelector('.sound').onclick=toggleSound
$('setup').onsubmit=e=>{e.preventDefault();if(!muted)sound.init();begin()}
$('jump').onclick=skipSequence
$('pause').onclick=()=>pause();$('cam').onclick=()=>mode=(mode+1)%4;$('skip').onclick=()=>game?.command('go')
function garage(){
 phase='setup';game=null;keys={};held={};sound.mute();raceVoice.stop();document.body.classList.remove('playing')
 $('broadcast').hidden=$('service').hidden=true
 $('garage').hidden=false;world.hidden=hud.hidden=$('live').hidden=$('touch').hidden=true;closeFilm();$('order').hidden=true;rememberDriver(cfg.seat);navigate('home')
}
function begin(){
 if(!loaded){requestStart=true;$('ready').textContent='Loading…';return}
 $('order').hidden=true;closeFilm();raceVoice.stop();sound.mute()
 if(!muted)sound.init()
 cfg.driver=roster[cfg.seat].name;persistSetup();raceVoice.warm()
 visual.budget.reset();fps=60
 const grid=1+Math.floor(Math.random()*22)
 sim.reset(cfg.weather,cfg.time,grid,cfg.laps,cfg.assist,cfg.tyre,cfg.formation,cfg.response,cfg.team,cfg.difficulty)
 game=sim.race();game.kick=0;mode=0;overlay=true;radio='';phase='arrival';keys={};held={}
 $('garage').hidden=true;world.hidden=false;hud.hidden=$('live').hidden=$('touch').hidden=true
 document.body.classList.add('playing');document.activeElement?.blur()
 world.style.background=cfg.time===3?'linear-gradient(#070e1b,#27334a 47%,#343d48)':cfg.time===2?'radial-gradient(circle at 34% 24%,#fff5da 0%,#ffc095 2%,transparent 19%),linear-gradient(#775c76,#efb192 33%,#464759)':cfg.weather===0?'linear-gradient(#344358,#99afc8 33%,#44576e)':'linear-gradient(#2968ad,#c3e3fa 34%,#697c8f)'
 startArrival()
 $('skip').hidden=!cfg.formation;previous=performance.now();carry=0
}
function pause(){
 if(!game||phase==='result')return
 phase='paused';sound.mute();raceVoice.stop();keys={};held={}
 const actions=[['Resume',resume],['Controls',showHelp],[cfg.line===false?'Racing line on':'Racing line off',()=>{cfg.line=cfg.line===false;pause()}],['Restart session',begin],['Race setup',garage],[muted?'Sound on':'Sound off',()=>{toggleSound();pause()}],[speech?'Commentary voice off':'Commentary voice on',()=>{speech=!speech;pause()}],['Fullscreen',()=>{full();resume()}]]
 if(game.phase==='race'&&!game.pit)actions.push([game.pitRequested?'Cancel pit stop':'Pit stop',()=>{game.command('pit');resume()}],['Recover car (+5s)',()=>{game.command('rescue');resume()}])
 dialog('Session paused',cfg.driver+'  /  '+teams[cfg.team]+'  ·  P'+game.pos+'  ·  Lap '+game.lap+' of '+cfg.laps+report(game),actions)
}
function resume(){phase='play';previous=performance.now();if(!muted)sound.init()}
const cmd={KeyQ:'down',KeyE:'up',ShiftLeft:'up',ControlLeft:'down',KeyX:'aero',KeyR:'attack',KeyP:'pit',Digit1:'diff',Digit2:'map',Digit3:'tyre',Backspace:'rescue',BracketLeft:'left',BracketRight:'right',Enter:'go'}
window.addEventListener('keydown',e=>{
 if(panel.open||$('headshot')?.open||$('trackDetail')?.open||$('driverGrid')?.open)return
 const c=e.code
 if(['arrival','spectate','departure'].includes(phase)){
  if(c==='KeyB'&&phase==='spectate')keys.KeyB=true
  if(c==='KeyM'&&!e.repeat)toggleSound()
  if(['Escape','Enter','Space'].includes(c)&&!e.repeat){e.preventDefault();skipSequence()}
  if(phase==='spectate'&&['ArrowLeft','ArrowRight'].includes(c)&&!e.repeat)watchNext(c==='ArrowLeft'?-1:1)
  return
 }
 if(phase==='result')return
 if(c==='KeyL'&&phase==='play'&&!e.repeat){cfg.line=cfg.line===false;return}
 if(c==='F1'){e.preventDefault();if(phase==='setup')navigate('controls');else if(phase==='play')showHelp();return}
 if(phase==='setup'){
  if(c==='Escape')navigate(screenTab==='team'?'teams':'home')
  if(e.target.closest('input,select,button'))return
  if(c==='Enter'&&!e.repeat){if(screenTab==='play')$('setup').requestSubmit();else if(screenTab==='home')navigate('play')}
  if(screenTab==='team'&&['ArrowLeft','ArrowRight'].includes(c))showTeam(browsing+(c==='ArrowLeft'?-1:1))
  return
 }
 if(phase!=='play')return
 if(/^Arrow|^Space|^Backspace|^Enter|^Tab/.test(c))e.preventDefault()
 keys[c]=true;if(e.repeat)return
 if(c==='Escape'){e.preventDefault();pause()}else if(c==='Tab')garage()
 else if(c==='KeyC')mode=(mode+1)%4
 else if(c==='KeyM')toggleSound()
 else if(c==='KeyU')metric=!metric
 else if(c==='KeyH')overlay=!overlay
 else if(c==='KeyT')telemetry=!telemetry
 else if(cmd[c])game.command(cmd[c])
})
window.addEventListener('keyup',e=>keys[e.code]=false)
window.addEventListener('blur',()=>{if(phase==='play')pause()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='play')pause()})
for(let b of document.querySelectorAll('[data-drive]')){
 let k=b.dataset.drive
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('pressed');held[k]=true;if(k==='up'||k==='down')game.command(k)}
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>{b.classList.remove('pressed');held[k]=false}
}
function controls(r){
 let a=+(keys.KeyA||keys.ArrowLeft||held.left||0)-+(keys.KeyD||keys.ArrowRight||held.right||0),gas=+(keys.KeyW||keys.ArrowUp||held.gas||0),brake=+(keys.KeyS||keys.ArrowDown||held.brake||0),boost=!!keys.Space
 let pad=navigator.getGamepads?.()[0]
 if(pad){
  let x=pad.axes[0],dead=cfg.dead*.01;if(Math.abs(x)>dead)a=-Math.sign(x)*Math.pow((Math.abs(x)-dead)/(1-dead),[1.39,1.17,.96][cfg.response])
  gas=Math.max(gas,pad.buttons[7]?.value||0);brake=Math.max(brake,pad.buttons[6]?.value||0);boost||=!!pad.buttons[1]?.pressed
  let pressed=pad.buttons.map(b=>b.pressed),hit=i=>pressed[i]&&!padBefore[i]
  for(let [i,k] of [[0,r.phase==='race'?'attack':'go'],[2,'pit'],[3,'aero'],[4,'down'],[5,'up']])if(hit(i))r.command(k)
  if(hit(8))mode=(mode+1)%4;if(hit(9))pause();padBefore=pressed
 }
 r.lookBack=!!keys.KeyB
 Object.assign(r.keys,{steer:a,gas,brake,boost})
}
function timeText(seconds){let ms=Math.floor(seconds*1000);return [Math.floor(ms/60000),Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+'.'+String(ms%1000).padStart(3,'0')}


const white='#f7faff',silver='#c2cedb',black='#080e18dd',red='#ff2945',green='#54faba',blue='#58d5ff',yellow='#ffcf36'
function box(x,y,w,h,c=black){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function text(a,x,y,size=15,col=white,align='left',italic=false,width=500){
 ctx.fillStyle=col;ctx.textAlign=align;ctx.font=(italic?'italic 900 ':'bold ')+size+'px '+(italic?'Arial, sans-serif':'"Segoe UI",Arial,sans-serif');ctx.textBaseline='middle';ctx.fillText(String(a),x,y,width)
}
function dot2(x,y,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()}
const partNames=['Front wing','Rear wing','Floor','Front left','Front right','Rear left','Rear right']
const impactColors=['#52e9ad','#ffdc4e','#ff9139','#ff3a4e']
const level=v=>v>=75?3:v>=45?2:v>=20?1:0
const impactName=v=>['LIGHT','MODERATE','HEAVY','CRITICAL'][level(v)]
const partDamage=r=>[r.front,r.rear,r.floor,...r.struts]
function report(r){
 const hit=r.strike
 if(!hit)return ''
 const rows=partDamage(r).map((v,i)=>{
  let leak=i>=3&&r.tires[i-3].leak>0
  if(!v&&!leak)return ''
  return partNames[i]+(i>=3?' suspension':'')+'   '+Math.round(v*100)+'%'+(leak?'   /   Puncture':'')
 }).filter(Boolean)
 return '\n\n'+impactName(hit.rate)+' IMPACT   '+hit.rate+'%   /   '+(hit.source===1?'Car':'Barrier')+
   '\n'+hit.title+'   ·   Δv '+(hit.dv*3.6).toFixed(1)+' km/h'+
   '\n'+hit.g.toFixed(1)+' g estimated over 100 ms\n'+(rows.join('\n')||'No lasting damage')
}
// Seven zones in driver coordinates. The left tyres are always on the left.
function carMonitor(r,x,y,space){
 const hit=r.strike,loss=partDamage(r),active=hit?hit.part:-1,rate=hit?hit.rate:0
 const grade=level(rate),accent=impactColors[grade],pulse=hit&&r.elapsed-hit.time<3
 const clean='#677d93',stroke='#9fb5c9'
 const leak=i=>i>=3&&r.tires[i-3].leak>0
 const paint=i=>leak(i)?impactColors[3]:i===active?accent:loss[i]?impactColors[level(loss[i]*100)]:clean
 ctx.save();ctx.translate(x,y);ctx.scale(space,space)
 box(0,0,363,181,'rgba(4,10,19,.94)');box(0,0,4,181,hit?accent:palette[cfg.team])
 box(10,8,94,165,'#111e2c');box(107,13,1,154,'#324254')
 const bar=(x1,y1,x2,y2,width,color)=>{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
 const pad=(cx,cy,a,b,c,radius=2)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(cx-a/2,cy-b/2,a,b,radius);ctx.fill()}
 const halo=(i,cx,cy,a,b)=>{
  if(i!==active)return
  ctx.save();ctx.globalAlpha=pulse?.72+.23*Math.sin(r.elapsed*13):.78
  ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(cx-a/2,cy-b/2,a,b,4);ctx.stroke();ctx.restore()
 }
 for(let j=0;j<4;j++){
  const side=j%2?1:-1,cy=j<2?48:132,cx=57+side*29,col=paint(j+3)
  for(const offset of [-1,1])bar(57,cy+offset*12,cx,cy+offset*3,2.8,col)
  pad(cx,cy,16,29,col,4);pad(cx,cy,3,22,'#0003')
  if(leak(j+3))text('!',cx,cy,17,white,'center')
  halo(j+3,cx,cy,21,35)
 }
 pad(57,93,43,52,paint(2),9);pad(57,92,25,84,paint(2),9)
 halo(2,57,93,49,58)
 bar(57,24,57,76,8,stroke);bar(57,97,57,155,13,stroke)
 pad(57,88,18,31,'#0e1722',9);dot2(57,89,6,palette[cfg.team])
 for(let j=0;j<2;j++){
  const cy=j?159:22,len=j?52:68
  pad(57,cy,len,11,paint(j));box(57-len/2,cy-1,len,2,'#060c16aa')
  for(let side of [-1,1])pad(57+side*len/2,cy,4,15,paint(j),1)
  halo(j,57,cy,len+10,20)
 }
 text('P'+r.pos+'   '+cfg.driver,122,21,17,white,'left',true,173)
 text('L'+r.lap,346,21,15,silver,'right')
 if(hit){
  text((hit.source===1?'CAR':'WALL')+'  /  '+impactName(rate),122,47,15,accent)
  text(rate+'%',347,47,21,accent,'right',true)
  box(122,64,224,5,'#364352');box(122,64,224*rate/100,5,accent)
  text(partNames[active]+(active>=3?' susp.':''),122,89,18,white,'left',false,169)
  text(Math.round(loss[active]*100)+'%',347,89,17,paint(active),'right')
  text('Δv '+(3.6*hit.dv).toFixed(1)+' km/h   ·   ~'+hit.g.toFixed(1)+' g',122,114,16,silver,'left',false,224)
  let advice=r.phase==='dnf'?'RETIRED':r.tires.some(t=>t.leak>0)?'PUNCTURE  /  BOX NOW':Math.max(...loss)>.55?'BOX FOR REPAIRS':loss.some(v=>v>0)?'DAMAGE DETECTED':'NO DAMAGE'
  text(advice,122,140,14,advice==='NO DAMAGE'?green:advice.includes('DAMAGE')?yellow:red)
 }else{
  text(teams[cfg.team],122,48,17,palette[cfg.team]);text('CAR STATUS',122,81,14,silver)
  text(r.tires.some(t=>t.leak>0)?'Tyre pressure loss':r.floor>0?'Underfloor damage':'All clear',122,104,20,r.floor||r.tires.some(t=>t.leak>0)?yellow:green)
  text(r.tires.map(t=>Math.ceil((1-t.wear)*100)+'%').join('   '),122,140,15,silver)
 }
 box(122,158,224,5,'#364352');box(122,158,224*clamp(r.ers/4),5,green)
 ctx.restore()
}

const tower=Array.from({length:22},()=>{
 const row=document.createElement('div');row.className='driverRow'
 for(const tag of ['b','i','span','em'])row.append(document.createElement(tag))
 $('standings').append(row);return row
})
const setText=(el,value)=>{value=String(value);if(el.textContent!==value)el.textContent=value}

$('boxNow').onclick=()=>{if(phase==='play')game.command('pit');$('boxNow').blur()}
$('compound').onclick=()=>{if(phase==='play')game.command('tyre');$('compound').blur()}
let lastTower=-1
const showWhen=(el,visible)=>{if(el.hidden===!!visible)el.hidden=!visible}
function updateGauge(id,length){
 const node=$(id),dashes=length+' 500'
 if(node.getAttribute('stroke-dasharray')!==dashes)node.setAttribute('stroke-dasharray',dashes)
}
function raceOverlay(r,W,H){
 let p=r.p
 showWhen($('broadcast'),overlay)
 let b=r.pitRun,life=Math.ceil(100*(1-Math.max(...r.tires.map(t=>t.wear)))),warning=life<=38||r.tires.some(t=>t.leak)
 const service=$('service'),team=palette[cfg.team]
 showWhen(service,r.phase==='race'&&(overlay||r.pit||warning||r.pitRequested))
 if(!service.hidden){
  const state=r.pit?'auto':r.pitRequested?'committed':warning?'caution':''
  if(service.className!==state)service.className=state
  service.style.setProperty('--team',team);service.style.setProperty('--compound',['#ff425a','#ffe652','#fff','#16d884','#328bfe'][r.next])
  showWhen($('compound'),!r.pit);showWhen($('boxNow'),!r.pit)
  setText($('compound'),'NEXT  ·  '+tyres[r.next].toUpperCase())
  setText($('boxNow'),r.pitRequested?'CANCEL PIT':'PIT STOP')
  const distance=Math.round((3805-p.s%4309+4309)%4309)
  let line=r.pitRequested?'BOX THIS LAP':r.tires.some(t=>t.leak)?'PUNCTURE':warning?'BOX SOON':'TYRE LIFE'
  let sub=r.pitRequested?'Auto entry in '+distance+' m':tyres[r.tyre]+'   ·   '+life+'%'
  if(b){
   line=b.stage+'   /   '+(r.stop?b.time.toFixed(2)+' s':r.serviced?r.lastStop.toFixed(2)+' s':b.limit+' km/h')
   sub=r.stop?teams[cfg.team]+'   ·   '+tyres[b.fresh]:r.serviced?'Control in '+Math.max(0,Math.ceil(pitLayout.exit-local(p.s)))+' m':teams[cfg.team]+'   ·   Box in '+Math.max(0,Math.round(r.boxAt-local(p.s)))+' m'
  }
  setText($('pitTitle'),line);setText($('pitInfo'),sub)
 }
 if(!overlay)return
 if(lastTower>r.elapsed||r.elapsed-lastTower>.116||r.elapsed<.11){
  lastTower=r.elapsed
  let entries=[...r.cars].sort((a,b)=>a.finished&&b.finished?a.finished-b.finished:a.finished?-1:b.finished?1:b.s-a.s),here=entries.indexOf(p)
  let limit=H<370?3:H<500||W<670?5:H>=660&&W>980?22:9
  let start=clamp(here-Math.floor(limit/2),0,entries.length-limit)
  $('timing').classList.toggle('all',limit===22)
  for(let i=0;i<tower.length;i++){
   const el=tower[i],j=start&&i===0?0:start+i
   el.style.display=i>=limit?'none':'grid'
   if(i>=limit)continue
   let a=entries[j],mine=a===p,tm=teamOf(a.id,cfg.team)
   el.classList.toggle('me',mine)
   const [num,bar,name,gap]=el.children
   setText(num,j+1);bar.style.background=palette[tm]
   setText(name,driverCodes[seat(a.id,cfg.team)])
   const leader=entries[0], distance=(leader.finished?cfg.laps*4309:leader.s)-a.s
   const delta=distance/Math.max(26,leader.finished?a.v:leader.v)
   setText(gap,a.finished?'FIN':(mine?r.pit:a.pitState)?'PIT':!j?'LEADER':distance>=4309?'+'+Math.floor(distance/4309)+' LAP':'+'+delta.toFixed(1))
  }
 }
 setText($('lapNo'),r.lap+' / '+cfg.laps)
 showWhen($('flag'),r.yellow>0||r.phase==='formation');setText($('flag'),r.phase==='formation'?'FORMATION':'YELLOW FLAG')
 const msg=sim.radio()
 showWhen($('engineer'),msg&&r.phase!=='lights'&&r.phase!=='rollingLights')
 if(msg){
  $('engineer').style.setProperty('--team',team)
  setText($('radioLabel'),r.castUntil>r.elapsed?'COMMENTARY':'TEAM RADIO')
  setText($('callSign'),codes[cfg.team]+'  '+numbers[seats[cfg.team]])
  setText($('message'),raceVoice.caption(msg))
 }
 setText($('kph'),Math.round(p.v*(metric?3.6:2.23694)));setText($('units'),metric?'KM/H':'MPH')
 setText($('gear'),r.gear<0?'R':r.gear||'N');setText($('revNo'),Math.round(r.rpm)+' RPM')
 updateGauge('tach',Math.round(371*clamp(r.rpm/13500)))
 updateGauge('braking',Math.round(162*clamp(r.brake)))
 updateGauge('throttle',Math.round(162*clamp(r.gas)))
}
let lastPaintRace,lastPaintTime=-1,lastPaintKey=''
function hudPass(r){
 // Speed, revs, input gauges and warnings still follow each displayed frame.
 // The large transparent overlay only contains the slower status elements.
 const key=[innerWidth,innerHeight,devicePixelRatio,overlay,telemetry,metric,r.phase,r.lights,r.event,r.bannerTime>0].join('/')
 raceOverlay(r,innerWidth,innerHeight)
 if(lastPaintRace===r&&key===lastPaintKey&&r.elapsed>=lastPaintTime&&r.elapsed-lastPaintTime<.032)return
 lastPaintRace=r;lastPaintKey=key;lastPaintTime=r.elapsed
 let ratio=Math.min(2.5,Math.max(devicePixelRatio||1,1.5),4096/Math.max(innerWidth,innerHeight)),W=innerWidth,H=innerHeight
 if(hud.width!==Math.round(W*ratio)||hud.height!==Math.round(H*ratio)){hud.width=Math.round(W*ratio);hud.height=Math.round(H*ratio)}
 ctx.setTransform(hud.width/W,0,0,hud.height/H,0,0);ctx.clearRect(0,0,W,H)
 let p=r.p,small=W<800||H<540,s=Math.max(.54,Math.min(H/830,W/1530,1.5)),w=W/s,h=H/s
 if(!overlay&&!r.strike)return
 if(!overlay){ctx.save();ctx.scale(s,s);carMonitor(r,18,h-(compact?190:22)-181,Math.min(1,w*.49/363));ctx.restore();return}
 ctx.save();ctx.scale(s,s)
 const x=18
 const baseY=h-(compact?Math.min(212,(clamp(H*.17,59,108)+20)/s):22)
 const factor=Math.min(1,w*.49/363,h*.34/181)
 carMonitor(r,x,baseY-181*factor,factor)
 if(r.phase==='rollingLights'||r.phase==='lights'){
  let center=w*.5,top=small?101:25
  box(center-174,top,348,92);for(let i=0;i<5;i++)dot2(center-118+i*59,top+33,20,i<r.lights?'#ff1e27':'#43222c')
  text('GRID DRAW    P'+r.cfg.grid+'   /   '+(r.phase==='rollingLights'?'FORMATION START':'WAIT FOR LIGHTS OUT'),center,top+71,16,white,'center',false,316)
 }
 if(r.bannerTime>0&&!r.pit&&!r.pitRequested&&!small){box(w*.5-198,25,396,42);text(r.banner,w*.5,46,18,white,'center',false,376)}
 if(telemetry){box(w-405,181,383,126);text((visual.volume.enabled?'WEBGPU + GL   ':'WEBGL 2      ')+Math.round(fps)+' FPS   '+(visual.fx.active?visual.fx.w:world.width)+' × '+(visual.fx.active?visual.fx.h:world.height)+'   '+Math.round(visual.autoScale*100)+'%',w-385,201,16,blue,'left',false,346)
  text('Water '+Math.round(r.wet*100)+'%    Track '+Math.round(r.road)+'°    '+r.gy.toFixed(2)+' G',w-385,232)
  text('Fuel '+r.fuel.toFixed(1)+' kg    ERS '+r.ers.toFixed(2)+' MJ',w-385,259)
  text('Tyres   '+r.tires.map(t=>Math.round(t.temp)+'°').join('    '),w-385,285)}
 for(let a of r.cars){
  let dx=a.d-p.d,dist=local(a.s-p.s)
  if(a===p||a.retired||dist< -6||dist>2.5||Math.abs(dx)>4.5||Math.abs(dx)<.55)continue
  text(dx>0?'‹':'›',w*(dx>0?.21:.79),h*.52,64,Math.abs(dx)<2.65?red:yellow,'center')
 }
 ctx.restore()
}
// Suspend time if the browser discards GPU resources, then rebuild the scene in place.
let lost=false
world.addEventListener('webglcontextlost',event=>{
 event.preventDefault();lost=true;loaded=false
 if(phase==='play')pause()
 if(phase==='intro'){sound.mute();openingMovie.pause()}
 $('recovering').hidden=false
})
world.addEventListener('webglcontextrestored',async()=>{
 try{
  const next=new Circuit(world);await next.prepare();visual=next
  if(phase==='paused'){visual.render(game,cfg,mode);hudPass(game)}
  lost=false;loaded=true;if(phase==='intro')playOpening();if(phase==='setup')previewTrack();previous=performance.now();$('recovering').hidden=true
  if(requestStart&&!game){requestStart=false;begin()}
 }catch(error){
  console.error(error);$('recovering').hidden=true;if(phase==='intro'){openingError(error);return}garage()
  $('status').textContent='Graphics recovery failed. Reload to retry.'
  $('ready').textContent='Reload';$('setup').onsubmit=e=>{e.preventDefault();location.reload()}
 }
})
// Opening sequence. All motion is sampled from the circuit. It has no connection to the player's race or profile.
const opening=$('opening'),promptStart=$('op-start')
let introRace=null,startedAt=null,heldStart='',introPad=false,changing=false
const flags=[...opening.querySelectorAll('.op-flag i')]
opening.querySelectorAll('.op-pulse i').forEach((e,i)=>e.style.setProperty('--lag',(1.12+i*.19)+'s'))
// Start the engine bed as soon as the browser permits sound. A user gesture
// can unlock a suspended context without a separate permission screen.
function engines(){
 if(muted||document.hidden||phase!=='intro')return
 try{if(sound.ctx?.state!=='running')sound.init()}catch(e){console.warn('Engine sound unavailable',e)}
}
function unlockIntro(event){
 if(phase!=='intro'||changing)return
 if(event?.type==='keydown'&&event.repeat)return
 engines()
}
for(const name of ['pointerdown','touchend','keydown','click'])window.addEventListener(name,unlockIntro,{capture:true,passive:true})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)engines()})
// Loop the racing shots before the trailer credits. The start action
// only depends on game readiness. Video playback can fail independently.
const openingMovie=$('openingMovie')
const introShots=[[2,48],[3,52],[4,58],[6,6],[8,60],[10.5,47],[12,39],[14.5,43],[16,71],[18,49],[20,43],[22,54],[24,52],[26.25,28],[27,0],[28,0],[29.5,0],[31,22],[33,53],[34,43],[36.5,58],[38,39],[40,59]]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function playOpening(){
 if(phase!=='intro'||changing||document.hidden||reduced.matches){openingMovie.pause();return}
 openingMovie.play().catch(()=>{})
}
openingMovie.muted=true
openingMovie.poster=raceAsset('opening.jpg')+(typeof offlineParts==='undefined'?'?aella=1':'')
opening.style.backgroundImage='url("'+openingMovie.poster+'")'
openingMovie.src=raceAsset('trailer.mp4')+(typeof offlineParts==='undefined'?'?aella=2':'')
reduced.addEventListener?.('change',playOpening)
openingMovie.addEventListener('error',()=>openingMovie.hidden=true)
document.addEventListener('visibilitychange',playOpening)
function openingFrame(now){
 if(!loaded||lost||document.hidden||changing)return
 if(!introRace){
  sim.reset(cfg.weather,cfg.time,5,5,0,cfg.tyre,0,1,cfg.team,2)
  introRace=sim.race();introRace.command('go');introRace.phase='race'
  startedAt=now;opening.classList.add('running')
  $('op-status').textContent='Presents'
  world.hidden=true;playOpening();engines()
 }
 const elapsed=Math.max(0,(now-startedAt)/1000)
 if(openingMovie.currentTime>=39.98&&!openingMovie.seeking)openingMovie.currentTime=0
 const sec=openingMovie.currentTime||0,shot=introShots.findIndex(([end])=>sec<end)
 const r=introRace,speed=introShots[Math.max(0,shot)][1]
 r.elapsed=elapsed;r.p.v=speed;r.gas=speed?.95:0;r.crowd=.25;r.turbo=.85;r.gear=speed<48?4:speed<57?5:speed<68?6:7
 r.rpm=speed===0?3900:speed*3.6/[0,123,159,195,231,263,290,318,355][r.gear]*13450
 if(!muted&&sound.ctx?.state==='running')sound.update(r,cfg.team,5)
 const vel=String(Math.round(speed*3.6))
 if($('op-velocity').textContent!==vel)$('op-velocity').textContent=vel
 for(let i=0;i<4;i++)flags[i].classList.toggle('on',i===Math.floor(sec*4/40))
 if(elapsed>=.85&&!opening.classList.contains('ready')){
  promptStart.disabled=false;opening.classList.add('ready')
 }
 const pressed=navigator.getGamepads?.()[0]?.buttons.some(a=>a.pressed)||false
 if(pressed&&!introPad&&!promptStart.disabled)enterGarage()
 introPad=pressed
}
function enterGarage(){
 if(changing||phase!=='intro')return
 engines()
 if(promptStart.disabled)return
 changing=true;opening.classList.add('leaving')
 for(const name of ['pointerdown','touchend','keydown','click'])window.removeEventListener(name,unlockIntro,true)
 setTimeout(()=>{
  opening.hidden=true;world.hidden=true;document.body.classList.remove('opening')
  introRace=null;openingMovie.pause();sound.mute();garage()
  document.activeElement?.blur()
 },360)
}
opening.addEventListener('click',enterGarage)
window.addEventListener('keydown',e=>{
 if(phase==='intro'){
  if(e.ctrlKey||e.metaKey||e.altKey||e.code==='Tab')return
  e.preventDefault();e.stopImmediatePropagation()
  if(e.code==='KeyM'){if(!e.repeat){toggleSound();engines()}return}
  if(!e.repeat){heldStart=e.code;enterGarage()}
 }else if(heldStart&&e.code===heldStart&&e.repeat){e.preventDefault();e.stopImmediatePropagation()}
},true)
window.addEventListener('keyup',e=>{if(e.code===heldStart)heldStart=''},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='intro')sound.mute()})
function openingError(e){
 console.error(e);$('op-status').textContent='Circuit unavailable · Tap to retry'
 opening.classList.remove('running');opening.onclick=()=>location.reload()
}

function frame(now){
 if(lost){requestAnimationFrame(frame);return}
 if(phase==='intro'){
  try{openingFrame(now)}catch(e){openingError(e);return}
  requestAnimationFrame(frame);return
 }
 let dt=Math.max(0,Math.min(100,now-previous));previous=now
 if(['arrival','spectate','departure'].includes(phase)){
  if(!document.hidden)try{sequenceStep(dt/1000)}catch(e){console.error(e);skipSequence()}
 }else if(phase==='play'){
  try{
   if(dt>=2){
    fps=1000/(1000/fps*.94+dt*.06)
    if(!cfg.record&&!cfg.native&&['lights','race','formation'].includes(game.phase))visual.budget.sample(dt,cfg.quality)
   }
   controls(game)
   if(phase==='play'){
    carry+=dt
    while(carry>=2){game.step();carry-=2}
    showWhen($('skip'),game.phase==='rollingLights'||game.phase==='formation')
    visual.render(game,cfg,mode);hudPass(game)
    if(!muted)sound.update(game,cfg.team,mode)
    const line=sim.radio()
    if(['finish','dnf'].includes(game.phase))done()
    else raceVoice.update(line,!muted&&speech,game.castUntil>game.elapsed)
   }
  }catch(e){console.error(e);garage();dialog('Race interrupted',e.message,[['Race setup',()=>{}]])}
 }
 requestAnimationFrame(frame)
}
async function load(){
 try{
  visual=new Circuit(world);await Promise.all([visual.prepare(),loadPortraits()]);paddockInit()
  loaded=true;$('ready').textContent='Enter';$('status').textContent=(visual.volume.enabled?'WebGPU sky + WebGL 2':'WebGL 2')+'   /   22 cars   /   500 Hz physics'
  if(requestStart){requestStart=false;begin()}
 }catch(e){
  openingError(e);$('ready').textContent='Retry';$('status').textContent=e.message.slice(0,160)
  $('setup').onsubmit=e=>{e.preventDefault();location.reload()}
 }
}
load();requestAnimationFrame(frame)
