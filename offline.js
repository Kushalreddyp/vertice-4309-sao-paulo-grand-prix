'use strict'
// Assemble a clean standalone game from the same static assets served to the player.
// Never serialize the running page or a saved driver profile.
document.getElementById('saveGame').onclick=async function(){
 this.disabled=true
 this.textContent='Saving…'
 try{
  const source=async file=>{
   const response=await fetch(file,{cache:'no-cache'})
   if(!response.ok)throw Error('Missing '+file)
   return response
  }
  const textFile=async file=>(await source(file)).text()
  const dataFile=async file=>{
    const blob=await (await source(file)).blob()
    return new Promise((yes,no)=>{
      const reader=new FileReader()
      reader.onload=()=>yes(reader.result);reader.onerror=no;reader.readAsDataURL(blob)
    })
  }
  const [html,css,script,layout,atlas,track,parts,license]=await Promise.all([
   textFile('./'),textFile('style.css'),
   Promise.all(['grid','simulation','models','decoder','garage-models','atmosphere','liveries','render','sound','calls','paddock','broadcast','race'].map(f=>textFile(f+'.js'))),
   textFile('paddock.css'),
   dataFile('atlas.png'),dataFile('circuit.bin'),
   Promise.all([...surfaceScans,'grid1.png','grid2.png','calls.wav','opening.mp4','opening.jpg','power-unit-uhd.jpg','trailer.mp4','overcast.webp','clouds.webp','surface.webp','landscape.png','draco_decoder.wasm','wheel.glb'].map(async n=>[n,await dataFile(n)])),
   textFile('Draco-LICENSE.txt')
  ])
  const clean=html.replace(/<link\b[^>]*href=["']https?:\/\/fonts\.googleapis\.com\/[^"']*["'][^>]*>/gi,'').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,'')
    .replace(/<meta property="og:[^>]+>/gi,'')
    .replace(/<link rel="preload"[^>]*>/gi,'')
    .replace(/<button id="saveGame".*?<\/button>/i,'')
    .replace('<link rel="stylesheet" href="style.css?reel=44">',()=>'<style>'+css+'</style>')
    .replace('<link rel="stylesheet" href="paddock.css?grid=1">',()=>'<style>'+layout+'</style>')
  script[7]=script[7].replace("'atlas.png?track=511'",()=>JSON.stringify(atlas))
    .replace("fetch('circuit.bin?track=511')",()=> "fetch("+JSON.stringify(track)+")")
  script.unshift('const offlineParts='+JSON.stringify(Object.fromEntries(parts))+';')
  script.push('/* '+license.replaceAll('*/','* /')+' */')
  const data=clean.replace('</body>',()=>script.map(s=>'<script>'+s.replace(/<\/script/gi,'<\\/script')+'\n</script>').join('\n')+'</body>')
  if(!data.includes('const offlineParts=')||data.includes("fetch('circuit.bin"))throw Error('Incomplete download')
  const link=document.createElement('a')
  link.download='Vertice-4309-Sao-Paulo-Grand-Prix.html';link.href=URL.createObjectURL(new Blob([data],{type:'text/html;charset=utf-8'}))
  document.body.appendChild(link);link.click();link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  this.textContent='Saved'
 }catch(e){console.error(e);this.textContent='Retry save'}
 finally{setTimeout(()=>{this.textContent='Save offline';this.disabled=false},2200)}
}
