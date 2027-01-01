'use strict'
let sequence=null
const easeRace=x=>clamp(x)**2*(3-2*clamp(x))
const dissolve=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t)
function closeFilm(){
 $('filmUI').hidden=$('watchDriver').hidden=true
 $('filmUI').classList.remove('watching')
 $('chiron').replaceChildren();$('subtitle').textContent=''
 if(sequence)sequence=null
}
function routeOutline(){
 let path=''
 for(let m=0;m<4309;m+=9){
  const p=sample(m)
  path+=(m?'L':'M')+Math.round(p.x)+' '+Math.round(p.z)
 }
 return '<svg class="route" viewBox="-645 -740 760 1150" fill="none"><path d="'+path+'Z" stroke="white" stroke-width="19" stroke-linejoin="round"/><circle r="34" fill="#ff2844" stroke="white" stroke-width="9"/></svg>'
}
// Follow the actual circuit extent. High shots lift the draw-distance limit and
// descend along the start straight before switching to the driver’s camera.
function fly(r,u,arriving){
 const p=r.p,m=road(p.s,p.d),at=(...a)=>point(m,...a),k=easeRace(u),rise=k**3,turn=easeRace((k-.09)/.79)
 const height=1.8+rise*1010
 const base=at(-3.2*Math.sin(k*4.1),height,-6.8-23*k)
 const wide=[-260+125*Math.cos(k*2.3),height+35,-159-205]
 const eye=dissolve(base,wide,turn)
 let aim=dissolve(at(0,.74,4),[-277,24,-166],turn)
 if(arriving&&u<.16){
   const j=easeRace(u/.16)
   const eye0=at(0,1.00,.01)
   const near=at(0,1.1+2.9*j,-6*j)
   const aim0=at(0,.84,8)
   return {eye:dissolve(eye0,near,j),aim:aim0,bank:0,fov:1.08-.21*j,film:true,cockpit:u<.08,broadcast:true}
 }
 if(arriving&&u<.30){
  const mix=easeRace((u-.16)/.14)
  return {eye:dissolve(at(0,4,-6),eye,mix),aim:dissolve(at(0,.84,8),aim,mix),bank:0,fov:.87+.08*mix,film:true,broadcast:true}
 }
 return {eye,aim,bank:.023*Math.sin(k*Math.PI),fov:.94+rise*.21,film:true,aerial:k>.26,broadcast:true}
}
function showCard(kicker,headline,caption,map=false){
 $('chiron').innerHTML=(map?routeOutline():'')+'<div><small>'+kicker+'</small><strong>'+headline+'</strong><span>'+caption+'</span></div>'
}
function setSkip(label){$('jump').innerHTML=label+' <kbd>Enter</kbd>'}
function makeFilm(r){
 const shot=new (r.constructor)({...r.cfg,formation:0,grid:1})
 Object.assign(shot,{phase:'race',kick:0,elapsed:r.elapsed,raining:r.raining,wet:r.wet,water:r.water,cars:r.cars,p:r.p,rpm:4300,gear:1,gas:0})
 return {clock:0,shot,options:{...cfg,line:false,native:true},pad:true}
}
function startArrival(){
 sequence=makeFilm(game)
 $('filmUI').hidden=false;setSkip('Skip intro')
 showCard('BRA &nbsp; / &nbsp; SÃO PAULO GRAND PRIX','Interlagos',$('opt-weather').selectedOptions[0].text+' &nbsp; · &nbsp; '+$('opt-time').selectedOptions[0].text+' &nbsp; · &nbsp; '+cfg.laps+(cfg.laps===1?' lap':' laps'),true)
}
function greenRoom(){
 closeFilm();phase='play';game.command('go');previous=performance.now();carry=0
 hud.hidden=$('live').hidden=$('touch').hidden=false
 keys={};held={};document.activeElement?.blur()
}
function remaining(){
 return sequence.field.cars.filter(c=>c.id!==21&&!c.finished).sort((a,b)=>b.s-a.s)
}
function done(){
 keys={};held={};sound.mute();raceVoice.stop()
 hud.hidden=$('live').hidden=$('touch').hidden=$('broadcast').hidden=$('service').hidden=true
 const finish=game.phase==='finish'
 sequence=makeFilm(game)
 sequence.field=sim.spectatorSnapshot(game)
 const call=finish?(game.pos===1&&!game.penalty?'win':'flag'):'retire'
 raceVoice.call(call)
 $('filmUI').hidden=false
 $('subtitle').textContent=raceCalls[call][2]
 phase='spectate';$('filmUI').classList.add('watching')
 setSkip('Skip to finish')
 if(remaining().length){
  $('watchDriver').hidden=false
  $('prevCar').onclick=()=>watchNext(-1);$('nextCar').onclick=()=>watchNext(1)
  watchNext(1)
 }else liftOff()
}
function watchNext(step){
 const list=remaining()
 if(!list.length)return liftOff()
 const n=list.indexOf(sequence.focus)
 const f=sequence.focus=list[(n<0?0:n+step+list.length)%list.length]
 const i=seat(f.id,cfg.team),d=roster[i]
 $('followName').innerHTML=portrait(i)+'<span><strong>#'+d.num+' &nbsp; '+d.name+'</strong><small>'+teams[d.team]+'</small></span>'
 showCard(game.phase==='dnf'?'RETIRED &nbsp; / &nbsp; '+game.reason:'CHEQUERED FLAG &nbsp; / &nbsp; '+timeText(game.raceTime),'Spectating','<span id="toGo"></span>')
}
function advanceBroadcast(z,dt){
 z.carry=(z.carry||0)+dt*500
 const ticks=Math.floor(z.carry);z.carry-=ticks
 sim.spectate(z.field,ticks)
}
function spectateStep(dt){
 const z=sequence,r=z.field,shot=z.shot
 advanceBroadcast(z,dt)
 if(z.focus.finished)watchNext(1)
 if(phase!=='spectate')return
 const f=z.focus
 setText($('toGo'),remaining().length+' still racing   ·   '+Math.max(0,Math.ceil(cfg.laps*4309-f.s)).toLocaleString()+' m to go')
 if(z.clock>3.7)$('subtitle').textContent=''
 const m=road(f.s,f.d),aim=point(road(f.s+5,f.d),0,.87,0)
 Object.assign(shot,{elapsed:r.elapsed,p:f,cars:r.cars,water:r.water,wet:r.wet,raining:r.raining,gear:Math.min(8,Math.ceil(f.v/12)||1),rpm:7200+f.v*58,gas:.75,tyre:f.tyre})
 shot.lens={eye:point(m,1.18*Math.sin(z.clock*.39),2.1,-7.3),aim,bank:0,film:true,fov:.86,broadcast:true}
 const b=f.pitState
 if(b&&Math.abs(local(f.s)-b.box)<2.45){
  const shotAngle=serviceCamera(b,!!keys.KeyB)
  Object.assign(shot.lens,shotAngle)
  setText($('toGo'),teams[teamOf(f.id,cfg.team)]+' · '+(b.repair&&b.time>b.change?'Repairs':tyres[b.fresh])+' · '+b.time.toFixed(2)+' s')
 }
 visual.render(shot,z.options,5)
 if(!muted)sound.update(shot,teamOf(f.id,cfg.team),3)
}
function classify(r,field){
 const finish=r.cfg.laps*4309
 const rows=field.cars.map(c=>{
  const mine=c.id===21,who=seat(c.id,r.cfg.team),d=roster[who]
  if(mine)return {who,d,mine,total:r.phase==='finish'?r.p.finished:null,fast:r.best,laps:r.times.length}
  if(c.finished)return {who,d,total:c.finished,fast:c.fast,laps:r.cfg.laps}
  // Project only unrun distance. Blend measured pace with the current tyre
  // and speed window so a slow hairpin does not set the pace for a full lap.
  const distance=Math.max(0,finish-c.s)
  const pace=c.fast?4309/c.fast:c.s>500?c.s/Math.max(1,field.raceTime):41-9*field.wet
  const speed=clamp(pace*.91+clamp(c.v,12,83)*.09,19,85)
  const service=c.pitState&&!c.pitState.released?Math.max(0,c.pitState.total-c.pitState.time):0
  const total=field.raceTime+distance/speed+service
  return {who,d,total,fast:c.fast||(c.split!=null?total-c.split:4309/speed),laps:r.cfg.laps,estimated:true,projectLap:!c.fast}
 })
 return rows.sort((a,b)=>(a.total??Infinity)-(b.total??Infinity)||a.who-b.who)
}
function liftOff(){
 const z=sequence
 z.table=classify(game,z.field)
 phase='departure';z.clock=0
 $('watchDriver').hidden=true;$('filmUI').classList.remove('watching')
 setSkip('Results')
 $('subtitle').textContent=''
 const p=z.focus||(!z.field.p.retired?z.field.p:z.field.cars.find(c=>!c.retired))
 z.shot.cars=z.field.cars;z.shot.p=p
 sound.mute()
 const first=z.table[0]
 showCard(first.estimated?'PROJECTED WINNER':'RACE WINNER',first.d.name,teams[first.d.team]+' &nbsp; · &nbsp; '+timeText(first.total),true)
}
function sequenceStep(dt){
 const z=sequence,r=z.shot
 const held=navigator.getGamepads?.()[0]?.buttons[0]?.pressed
 if(held&&!z.pad){skipSequence();return}
 z.pad=!!held;z.clock+=dt
 if(phase==='spectate')return spectateStep(dt)
 const inbound=phase==='arrival',duration=inbound?6.8:5.9
 const u=clamp(z.clock/duration)
 if(inbound)r.elapsed+=dt
 else{
  advanceBroadcast(z,dt)
  Object.assign(r,{elapsed:z.field.elapsed,water:z.field.water,wet:z.field.wet,raining:z.field.raining,tyre:r.p.tyre})
 }
 r.lens=fly(r,inbound?1-u:u,inbound)
 if(inbound&&u>.52&&!z.changed){
   z.changed=true;showCard('GRID &nbsp; / &nbsp; P'+game.cfg.grid,'#'+numbers[cfg.seat]+' &nbsp; '+cfg.driver,teams[cfg.team])
 }
 if(u>=1)return inbound?greenRoom():showResults()
 visual.render(r,z.options,5)
 if(!muted&&inbound&&u>.66)sound.update(r,cfg.team,5)
}
function skipSequence(){
 if(phase==='arrival')greenRoom()
 else if(phase==='spectate')liftOff()
 else if(phase==='departure')showResults()
}
const grandPrixPoints=[25,18,15,12,10,8,6,4,2,1]
function pointsFor(row,i){
 return row.total>0&&Number.isFinite(row.total)?grandPrixPoints[i]||0:0
}
function teamTable(list){
 const entries=gridTeams.map((team,id)=>({id,team,points:0,drivers:[],best:Infinity,mine:false}))
 list.forEach((row,i)=>{
  const entry=entries[row.d.team],points=pointsFor(row,i)
  entry.points+=points
  if(row.total)entry.best=Math.min(entry.best,i)
  entry.drivers.push({name:row.d.short,points,num:row.d.num})
  if(row.mine)entry.mine=true
 })
 return entries.sort((a,b)=>b.points-a.points||a.best-b.best||a.id-b.id)
}
function showTeamResults(list){
 const results=teamTable(list),rank=results.findIndex(x=>x.mine),self=results[rank]
 const screen=$('order'),estimated=list.some(a=>a.estimated)
 const rows=results.map(({team,id,points,mine,drivers},i)=>
  '<tr class="'+(mine?'mine':'')+'"><td>'+(i+1)+'</td><td><div><span class="badge">'+crest(id)+'</span><span><b>'+team.name+'</b><small>'+
   drivers.map(d=>d.name+' +'+d.points).join(' &nbsp; · &nbsp; ')+'</small></span></div></td><td><strong>'+points+'</strong></td></tr>').join('')
 screen.innerHTML='<section class="constructors"><div class="micro">SÃO PAULO &nbsp; / &nbsp; '+(estimated?'PROJECTED TEAMS':'TEAM STANDINGS')+'</div><h2>Team results</h2><p>P'+(rank+1)+' &nbsp; · &nbsp; '+self.team.name+' &nbsp; · &nbsp; '+self.points+' pts</p><div class="timings" tabindex="0"><table aria-label="Team standings"><thead><tr><th>Pos</th><th>Team &amp; drivers</th><th>Pts</th></tr></thead><tbody>'+rows+'</tbody></table></div><small>Both drivers score. Ties go to the team with the higher finisher.'+(estimated?' Includes projected finishes.':'')+'</small><footer><button id="replay">Race again ↻</button><button id="continue" class="go">Continue →</button></footer></section>'
 $('replay').onclick=begin;$('continue').onclick=garage;$('continue').focus({preventScroll:true})
}
function showResults(){
 const list=sequence.table
 closeFilm();phase='result';sound.mute();raceVoice.stop()
 const rank=list.findIndex(a=>a.mine),self=list[rank],est=list.some(a=>a.estimated)
 const rows=list.map(({who,d,total,fast,laps,estimated,projectLap,mine},i)=>
  '<tr class="'+(mine?'mine':'')+'"><td>'+(total?i+1:'—')+'</td><td><div>'+portrait(who)+'<span><b>'+d.name+(mine?' · YOU':'')+'</b><small>#'+d.num+' &nbsp; '+teams[d.team]+'</small></span></div></td><td>'+laps+'</td><td>'+(fast?(projectLap?'≈ ':'')+timeText(fast):'—')+'</td><td>'+(total?(estimated?'≈ ':'')+timeText(total):'DNF')+'</td><td class="earned">'+pointsFor(list[i],i)+'</td></tr>').join('')
 const screen=$('order')
 screen.innerHTML='<section><div class="micro">SÃO PAULO &nbsp; / &nbsp; '+(est?'PROJECTED CLASSIFICATION':'FINAL CLASSIFICATION')+'</div><h2>'+(self.total?'P'+(rank+1):'Retired')+' &nbsp; '+cfg.driver+'</h2><p>'+(self.total?'Race time '+timeText(game.raceTime)+' &nbsp; · &nbsp; Penalty +'+game.penalty+'s &nbsp; · &nbsp; Total '+timeText(self.total):game.reason+' &nbsp; · &nbsp; Elapsed '+timeText(game.raceTime))+(self.fast?' &nbsp; · &nbsp; Best lap '+timeText(self.fast):'')+'</p><div class="timings" tabindex="0"><table><thead><tr><th>Pos</th><th>Driver &amp; team</th><th>Laps</th><th>Best lap</th><th>Total time</th><th class="earned">Pts</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+(est?'<small>≈ Projected from remaining distance and pace at skip. Lap counts include projected laps.</small>':'')+'<footer><small>Up next &nbsp; / &nbsp; Team standings</small><button id="nextTeams" class="go">Next →</button></footer></section>'
 screen.hidden=false
 $('nextTeams').onclick=()=>showTeamResults(list)
 $('nextTeams').focus({preventScroll:true})
}
