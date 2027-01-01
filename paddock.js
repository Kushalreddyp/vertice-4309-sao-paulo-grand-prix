'use strict'
let screenTab='home',browsing=0,angleSide=false,inspectEngine=false,previewTicket=0
const driverInfo=i=>roster[seats[i]]
function portrait(i,style=''){
 const d=roster[i]
 return '<img class="photo '+style+'" src="'+portraits[i]+'" alt="'+d.name+'">'
}
function persistSetup(){
 try{localStorage.setItem('aella4309.web',JSON.stringify({...cfg,speech,muted,setupVersion:3}))}catch{}
}
const marked=(n,active)=>n.setAttribute('aria-pressed',String(!!active))
function rememberDriver(i){
 const d=roster[i]
 cfg.team=d.team;seats[d.team]=i;cfg.seat=i;cfg.driver=d.name
 document.documentElement.style.setProperty('--team',palette[d.team])
 $('who').innerHTML=portrait(i)+'<span>'+d.short+'</span><b>#'+d.num+'</b>'
 $('homeCrew').innerHTML=crest(d.team)+'<div><strong>'+d.name+'</strong><span>'+teams[d.team]+'</span></div>'
 $('pickDriver').innerHTML='<button type="button" id="choosePilot" aria-haspopup="dialog" aria-label="Change driver, current driver '+d.name+'"><span class="pilotPhoto">'+portrait(i)+'</span><span class="pilotData"><span class="driverTag">Driver</span><strong><i>#'+d.num+'</i> '+d.name+'</strong><small>'+teams[d.team]+'</small></span><span class="pilotEdit">'+crest(d.team)+'<b>Change <span>›</span></b></span></button>'
 $('choosePilot').onclick=()=>openDriverGrid()
 syncChoices()
 persistSetup()
}
function previewTrack(){
 cancelAnimationFrame(previewTicket)
 const home=screenTab==='home',detail=screenTab==='team',i=detail?browsing:cfg.team
 const box=$(home?'heroCar':detail?'teamViz':'playViz')
 if(!['team','home','play'].includes(screenTab)||!loaded||phase!=='setup'||lost)return
 if(detail&&inspectEngine){box.innerHTML='<img src="'+raceAsset('power-unit-uhd.jpg')+'" alt="Hybrid power unit">';return}
 previewTicket=requestAnimationFrame(()=>{
  const rect=box.getBoundingClientRect()
  if(phase!=='setup'||!rect.height||lost)return
  const sunny=detail||home
  const pixels=Math.min(Math.max(window.devicePixelRatio||1,2),3200/rect.width,1800/rect.height)
  const options={...cfg,...(sunny?{weather:1,time:home?2:1,tyre:1}:{}),team:i,grid:1,line:false,formation:0,quality:cfg.quality===2?1:0,record:[Math.round(rect.width*pixels),Math.round(rect.height*pixels)]}
  const aspect=options.record[0]/options.record[1],wide=home&&aspect>1.64,side=detail&&angleSide
  const demo=sim.preview(options)
  demo.command('go');demo.phase='race';demo.kick=0;demo.elapsed=32;demo.tick=16000
  const s=home?3085:detail?50:2928
  for(const a of demo.cars){a.finished=a!==demo.p;a.s=s;a.d=0;a.v=0;a.theta=0;a.tyre=options.tyre}
  const base=road(s,0),at=(...q)=>point(base,...q)
  const distance=Math.max(1,(wide?2.49:1.82)/aspect)
  const eye=side?[-6.3,1.03,.12]:home?[-4.65,1.14,4.95]:[-5.0,1.24,4.15]
  demo.lens={eye:at(...eye.map((v,j)=>j===1?v:v*distance)),aim:at(0,.57,.14),fov:side?.58:wide?.57:.62,bank:0,film:true,shift:wide?.42:0,showcase:true,aspect}
  try{
   visual.render(demo,options,5)
   const cv=document.createElement('canvas');cv.width=world.width;cv.height=world.height
   cv.getContext('2d',{alpha:false}).drawImage(world,0,0)
   cv.setAttribute('role','img');cv.setAttribute('aria-label',teams[i]+' '+chassis[i]+' on track at Interlagos')
   box.replaceChildren(cv)
  }catch(e){console.error('Race preview',e);box.innerHTML=crest(i)}
 })
}
function showTeam(i){
 browsing=(i+11)%11
 const team=gridTeams[browsing]
 $('teamPage').style.setProperty('--ink',team.tint)
 $('profileHead').innerHTML='<div>'+crest(browsing)+'<h2>'+team.name+'</h2></div><button data-browse="'+(browsing-1)+'" aria-label="Previous team">‹</button><button data-browse="'+(browsing+1)+'" aria-label="Next team">›</button>'
 $('carInfo').innerHTML='<h3>'+team.chassis+'<span class="paints">'+team.colors.map(c=>'<i style="background:'+c+'"></i>').join('')+'</span></h3><p>'+team.bio+'</p><div class="stats">'+team.stats.map((v,j)=>'<div>'+['Speed','Handling','Aero','Boost / DRS'][j]+'<b>'+v+'</b><div><i style="width:'+v+'%"></i></div></div>').join('')+'</div><h4>Team partners</h4><div class="partners">'+team.sponsors.map(x=>'<b>'+x+'</b>').join('')+'</div>'
 $('drivers').innerHTML=roster.slice(2*browsing,2*browsing+2).map(d=>'<article><button class="enlarge" data-face="'+d.index+'" aria-label="Enlarge portrait of '+d.name+'">'+portrait(d.index)+'<span aria-hidden="true">⤢</span></button><div><h3><b>#'+d.num+'</b> '+d.name+'</h3><strong>'+d.traits+'</strong><p>'+d.bio+'</p><button class="go" data-pilot="'+d.index+'">Race as '+d.short+' →</button></div></article>').join('')
 $('angle').textContent='Side view';$('inspect').textContent='View power unit'
 angleSide=inspectEngine=false
 navigate('team',true)
}
function navigate(tab,ready=false){
 if(phase!=='setup')return
 if(tab==='team'&&!ready)return showTeam(cfg.team)
 screenTab=tab
 for(const sec of document.querySelectorAll('.deck'))sec.hidden=sec.id!==tab+'Page'
 for(const button of document.querySelectorAll('#toprail [data-route]'))button.setAttribute('aria-current',button.dataset.route===(tab==='team'?'teams':tab)?'page':'false')
 const active=$(tab+'Page')
 active.getAnimations().forEach(a=>a.cancel())
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)active.animate([{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'})
 $('garage').scrollTop=0
 if(tab==='teams')for(const el of $('teamList').children)marked(el,+el.dataset.browse===cfg.team)
 if(tab==='play')syncChoices()
 if(tab==='settings'){
   document.querySelector('.sound').textContent=muted?'Sound off':'Sound on'
   $('talk').textContent=speech?'Commentary on':'Commentary off'
   $('guideLine').textContent=cfg.line===false?'Racing line off':'Racing line on'
   $('tierPicker').value=cfg.quality
 }
 previewTrack()
}
function viewPortrait(i){
 const d=roster[i],dialog=$('headshot')
 dialog.style.setProperty('--ink',palette[d.team])
 $('portraitFrame').innerHTML=portrait(i)+'<div>'+crest(d.team)+'<div><b>#'+d.num+' &nbsp; '+d.name+'</b><small>'+teams[d.team]+'</small></div></div>'
 dialog.showModal()
}
function paddockInit(){
 const lightbox=document.createElement('dialog')
 lightbox.id='headshot';lightbox.setAttribute('aria-label','Driver portrait')
 lightbox.innerHTML='<div id="portraitFrame"></div><button type="button" aria-label="Close portrait">×</button>'
 lightbox.onclick=e=>{if(e.target===lightbox||e.target.closest('button'))lightbox.close()}
 document.body.append(lightbox)
 $('teamList').innerHTML=gridTeams.map((t,i)=>'<button data-browse="'+i+'" style="--ink:'+t.tint+'">'+crest(i)+'<span><strong>'+t.name+'</strong><small>'+roster[i*2].short+' &nbsp; / &nbsp; '+roster[i*2+1].short+'</small></span><b>›</b></button>').join('')
 setupDriverGrid()
 for(const crumb of document.querySelectorAll('.crumb'))crumb.innerHTML='<button data-route="home">← &nbsp; Dashboard</button>'+(crumb.closest('#teamPage')?'<button data-route="teams"> / &nbsp; Teams</button>':'')
 $('garage').addEventListener('click',e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  const {route,browse,pilot,face}=btn.dataset
  if(face!=null)viewPortrait(+face)
  if(route)navigate(route)
  if(browse!=null)showTeam(+browse)
  if(pilot!=null){rememberDriver(+pilot);navigate('play')}
 })
 $('angle').onclick=()=>{angleSide=!angleSide;inspectEngine=false;$('inspect').textContent='View power unit';$('angle').textContent=angleSide?'Front view':'Side view';previewTrack()}
 $('inspect').onclick=()=>{inspectEngine=!inspectEngine;$('inspect').textContent=inspectEngine?'Return to car':'View power unit';previewTrack()}
 $('talk').onclick=()=>{speech=!speech;raceVoice.stop();persistSetup();navigate('settings')}
 $('guideLine').onclick=()=>{cfg.line=cfg.line===false;persistSetup();navigate('settings')}
 const quality=$('opt-quality').cloneNode(true)
 quality.id='tierPicker';quality.value=cfg.quality;quality.onchange=()=>setChoice('quality',quality.value)
 $('prefQuality').textContent='Graphics';$('prefQuality').append(quality)
 $('credits').textContent='Circuit textures and skies by Poly Haven · Titillium Web · Draco geometry decoder'
 initChoices()
 rememberDriver(cfg.seat)
 guidePage()
 window.addEventListener('resize',()=>{if(phase==='setup')previewTrack()})
}

function guidePage(){
 const groups=[
 ['Driving',[
 ['W ↑','Accelerate','Hold in Guided mode for steering and braking help.'],
 ['S ↓','Brake / reverse','Hold at rest to reverse. Accelerate to drive forward again.'],
 ['A ←','Steer left'],['D →','Steer right'],['Q Ctrl','Shift down','Expert mode'],['E Shift','Shift up','Expert mode'],
 ['Space','Battery boost','Hold to deploy stored energy.'],['R','Overtake','Use when ready after turn 13.'],['X','Active aero'],['[ ]','Brake bias','Adjust the front and rear balance.']]],
 ['Pit lane & strategy',[
 ['P','Request / cancel a stop','Request before pit entry. Control returns at the white pit-exit line. On multi-lap races, rivals and your teammate plan stops around tyre life and weather.'],['3','Next tyres','Cycle the compound before your stop.'],['1','Differential'],['2','Energy strategy'],['Backspace','Recover car','Adds five seconds.']]],
 ['View & session',[
 ['F','Toggle fullscreen','Press F again to leave fullscreen.'],['C','Cycle four cameras'],['B','Rear view','Hold to look behind or see the rear pit crew during service.'],['L','Racing line','Green means go, amber means lift and red means brake.'],['H','Show / hide HUD'],['T','Telemetry'],['U','Speed units'],['M','Sound on / off'],['Esc','Pause / resume','Also skips a cinematic.'],['Enter','Skip the flyover, formation lap or spectating'],['← →','Cycle drivers when spectating'],['Tab','End session','Returns to the dashboard.'],['F1','Show controls']]],
 ['Gamepad',[
 ['LS','Steer'],['RT LT','Throttle / brake'],['LB RB','Shift down / up'],['A','Skip formation / overtake'],['B','Battery boost'],['X','Pit stop'],['Y','Active aero'],['View','Camera'],['Start','Pause']]],
 ['Touch',[
 ['◀ ▶','Steer left / right'],['Gas Brake','Pedals','Hold Gas in Guided mode. Hold Brake at rest to reverse.'],['− +','Shift down / up'],['Pit','Request service','Select the tyre button to change compound.'],['Camera Pause','View and session'],['Skip','Skip formation or cutscene']]]
 ]
 const glyphs=['M18 3A15 15 0 1 1 17.9 3ZM3 16H33M18 16V33M8 9H28','M8 32V5H22V32M5 32H25M11 9H19V16H11ZM22 14Q29 14 28 23T33 23V11L29 6','M3 9H10L13 5H23L26 9H33V30H3ZM25 19A7 7 0 1 1 11 19 7 7 0 0 1 25 19Z','M9 8H27Q33 10 34 26Q32 34 23 24H13Q4 34 2 26Q3 10 9 8ZM8 16H16M12 12V20M23 17H25M27 14H29','M11 31L4 19Q3 15 9 17L13 20V5Q15 1 18 5V15L23 13L31 17V26L27 33Z']
 $('guides').innerHTML='<article class="paper briefing"><h3>Race objective</h3><p>Complete the selected laps around Interlagos. Beat 21 opponents on total time after penalties. After the aerial view, select Next for the team standings, then Race again or Continue.</p><h3>Device requirements</h3><p>Use a modern browser with JavaScript, hardware acceleration and WebGL 2. WebGPU is optional. Drive with a keyboard, a standard gamepad or a touchscreen in landscape. Load the game online first or save an offline copy in Settings.</p><button class="go" data-route="play">Race setup →</button></article>'+
 groups.map(([title,list],j)=>'<article class="paper"><h3><svg width="28" height="28" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><path d="'+glyphs[j]+'"/></svg>'+title+'</h3>'+list.map(([key,label,tip])=>'<div class="command"><div>'+key.split(' ').map(x=>'<kbd>'+x+'</kbd>').join('')+'</div><span>'+label+(tip?'<small>'+tip+'</small>':'')+'</span></div>').join('')+'</article>').join('')
}

function setChoice(key,value){
 const control=$('opt-'+key)
 if(control.value===String(value))return
 control.value=value;control.dispatchEvent(new Event('change'))
}
function syncChoices(){
 for(const btn of document.querySelectorAll('#environment [data-choice]')){
  const [key,value]=btn.dataset.choice.split('/')
  marked(btn,cfg[key]===+value)
 }
 const selected=k=>$('opt-'+k).selectedOptions[0].text
 $('raceHint').textContent=selected('laps')+' · '+selected('weather')
 $('raceKM').innerHTML=(4.309*cfg.laps).toFixed(3)+' <i>km</i>'
 $('assistLine').textContent=selected('assist')+' · '+selected('tyre')
 $('tierPicker').value=cfg.quality
}
function circuitGuide(){
 const path=(from,to)=>{let d=''
  for(let s=from;s<=to;s++){
   const v=sample(s)
   d+=(d?'L':'M')+v.z.toFixed(1)+' '+(-v.x).toFixed(1)
  }
  return d
 }
 const sections=[0,1221,3208,4309],inks=['#ff3453','#48cafb','#ffd251']
 const svg='<svg viewBox="-746 -132 1160 820" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
 const routes=inks.map((ink,n)=>'<path stroke="'+ink+'" d="'+path(sections[n],sections[n+1])+'"/>').join('')
 $('trackMini').innerHTML=svg+'<g stroke-width="27" stroke="white"><path d="'+path(0,4309)+'"/></g><circle cx="0" cy="0" r="37" fill="#ff2649" stroke="white" stroke-width="12"/></svg>'
 $('layoutMap').innerHTML=svg+'<g stroke-width="15">'+routes+'</g><circle r="19" fill="white" stroke="#0a0f18" stroke-width="6"/><path d="M0 -21V-68H72" stroke="white" stroke-width="3"/><text x="86" y="-57" fill="white" font-size="34" font-weight="700">START / FINISH</text></svg>'
 const guide=$('trackDetail')
 $('interlagos').onclick=()=>guide.showModal()
 guide.onclick=e=>{if(e.target===guide||e.target.closest('button'))guide.close()}
}
function initChoices(){
 const cloud='<path d="M8 21h17a5 5 0 1 0-.8-9.9A8.3 8.3 0 0 0 8.4 13 4 4 0 0 0 8 21Z"/>'
 const sun='<circle cx="16" cy="16" r="6"/><path d="M16 3v4m0 18v4M3 16h4m18 0h4M7 7l3 3m12 12 3 3M7 25l3-3m12-12 3-3"/>'
 const dawn='<path d="M3 22h26M8 27h16M9 22a7 7 0 1 1 14 0M16 11V3M5 11l3 3m16 0 3-3"/>'
 const icons={
 weather:[cloud+'<path d="M10 24l-2 5m9-5-2 5m9-5-2 5"/>',sun,cloud+'<path d="M11 26h11"/>','<path d="M16 4C14 9 7 15 7 20a9 9 0 0 0 18 0c0-5-7-11-9-16Z M12 21q0 3 4 4M16 10v6"/>',cloud+'<path d="M17 16l-4 8h6l-4 6"/>',cloud+'<path d="M12 25l-1 3m10-3-1 3"/>'],
 time:[dawn+'<path d="M13 6l3-3 3 3"/>',sun,dawn+'<path d="M13 8l3 3 3-3"/>','<path d="M25 23A12 12 0 0 1 11 5a12 12 0 1 0 14 18Z M21 4v10m-5-5h10m1 5v5m-2.5-2.5h5"/>']
 }
 function group(key,caption){
  const el=$('opt-'+key);el.parentElement.hidden=true
  const buttons=Array.from(el.options,(o,j)=>{
    const art=icons[key]?'<svg viewBox="0 0 32 32" aria-hidden="true">'+icons[key][j]+'</svg>':''
    const txt=key==='laps'?(o.value==1?'1 lap':o.value+' laps'):o.text
    return '<button type="button" data-choice="'+key+'/'+o.value+'" aria-pressed="false">'+art+txt+'</button>'
  })
  return '<fieldset class="optionGroup '+key+'"><legend>'+caption+'</legend><div>'+buttons.join('')+'</div></fieldset>'
 }
 $('environment').innerHTML=group('weather','Weather')+group('time','Time of day')+group('laps','Race distance')+group('difficulty','AI difficulty')+group('quality','Graphics')
 $('environment').onclick=e=>{
  const btn=e.target.closest('[data-choice]')
  if(btn)setChoice(...btn.dataset.choice.split('/'))
 }
 $('resetGrid').onclick=()=>{
  for(const [key] of rows)$('opt-'+key).value=cfg[key]=raceDefaults[key]
  compound();syncChoices();previewTrack();persistSetup()
 }
 circuitGuide()
}

let focusTeam=0
function setupDriverGrid(){
 const panel=document.createElement('dialog')
 panel.id='driverGrid';panel.setAttribute('aria-labelledby','gridTitle')
 panel.innerHTML='<div class="pilotWrap"><div class="pilotHeader"><div><span class="micro"><i></i> 11 teams &nbsp; / &nbsp; 22 drivers</span><h2 id="gridTitle">Choose your driver</h2></div><button type="button" aria-label="Close driver selection" data-exit>×</button></div>'+
  '<div class="factories" role="group" aria-label="Teams">'+gridTeams.map((t,i)=>'<button type="button" data-crew="'+i+'" aria-label="'+t.name+'" title="'+t.name+'" style="--paint:'+t.tint+'">'+crest(i)+'<small>'+t.code+'</small></button>').join('')+'</div>'+
  '<div class="pilotSquad"><button aria-label="Previous team" data-step="-1">‹</button><h3 id="factoryTitle" aria-live="polite"></h3><button aria-label="Next team" data-step="1">›</button></div>'+
  '<div class="pair"></div><footer><button id="mySeat" type="button"></button><button id="fullTeam" type="button">Team profile ↗</button></footer></div>'
 document.body.append(panel)
 panel.onclick=e=>{
  const b=e.target.closest('button')
  if(e.target===panel||b?.hasAttribute('data-exit'))return panel.close()
  if(!b)return
  if(b.dataset.crew!=null)chooseSquad(+b.dataset.crew)
  if(b.dataset.step)chooseSquad(focusTeam+Number(b.dataset.step))
  if(b.id==='mySeat')chooseSquad(cfg.team)
  if(b.id==='fullTeam'){panel.close();showTeam(focusTeam)}
  if(b.dataset.entry!=null){
    panel.close();rememberDriver(+b.dataset.entry);previewTrack()
    $('choosePilot').focus({preventScroll:true})
  }
 }
 panel.onkeydown=e=>{
  if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return
  e.preventDefault()
  const index=e.target.closest('[data-entry]')?.dataset.entry
  chooseSquad(focusTeam+(e.key==='ArrowRight'?1:-1))
  panel.querySelector(index!=null?'[data-entry="'+(focusTeam*2+(+index%2))+'"]':'[data-crew="'+focusTeam+'"]').focus({preventScroll:true})
 }
}
function openDriverGrid(){
 const p=$('driverGrid')
 $('mySeat').textContent='Current seat  ·  #'+roster[cfg.seat].num+' '+roster[cfg.seat].short
 p.showModal();chooseSquad(cfg.team)
 p.querySelector('[data-entry="'+cfg.seat+'"]').focus({preventScroll:true})
}
function chooseSquad(i){
 const p=$('driverGrid')
 focusTeam=(i+11)%11
 const t=gridTeams[focusTeam]
 p.style.setProperty('--paint',t.tint)
 p.style.setProperty('--paint2',t.colors[1])
 p.querySelectorAll('[data-crew]').forEach((b,j)=>marked(b,j===focusTeam))
 $('factoryTitle').textContent=t.name
 p.querySelector('.pair').innerHTML=roster.slice(focusTeam*2,focusTeam*2+2).map(d=>{
  const active=d.index===cfg.seat,parts=d.name.split(' ')
  return '<button type="button" data-entry="'+d.index+'" aria-pressed="'+active+'" aria-label="Select '+d.name+'"><span class="portraitStage"><i>'+d.num+'</i>'+portrait(d.index)+'</span>'+
   '<span class="seatInfo"><small>'+parts[0]+'</small><strong>'+d.short+'</strong><span>'+d.traits+'</span></span><b>'+(active?'Selected &nbsp; ✓':'Select driver &nbsp; →')+'</b></button>'
 }).join('')
}
