'use strict'
const video=document.querySelector('video'),overlay=document.getElementById('load'),
 bar=document.querySelector('progress'),retry=document.querySelector('button')
const mime='video/mp4; codecs="avc1.640032, mp4a.40.2"'
let fallback=false,url
retry.onclick=()=>location.reload()
function fail(){
 overlay.hidden=false;bar.hidden=false;retry.hidden=false
 bar.hidden=true;document.getElementById('msg').textContent='Could not load the trailer'
}
function attach(blob){
 if(url)URL.revokeObjectURL(url)
 video.src=url=URL.createObjectURL(blob)
}
async function bytes(path,expected){
 for(let i=0;i<3;i++)try{
  const response=await fetch(path,{cache:i?'reload':'default'})
  if(!response.ok)throw Error()
  const buffer=await response.arrayBuffer()
  if(expected&&buffer.byteLength!==expected)throw Error()
  return buffer
 }catch(e){if(i===2)throw e}
}
const segment=i=>bytes('lap'+i+'.m4s',parts[i][0])
function until(target,event){
 return new Promise((yes,no)=>{
  const end=e=>{target.removeEventListener(event,end);target.removeEventListener('error',end);e.type==='error'?no(e):yes()}
  target.addEventListener(event,end);target.addEventListener('error',end)
 })
}
// Browsers without multiplexed MSE support can play the exact original file.
async function original(){
 if(fallback)return
 fallback=true
 overlay.hidden=false;bar.max=parts.length;bar.value=0
 const media=[],audio=[]
 try{
  const header=await bytes('header.bin',14843)
  let next=0
  async function load(){
   while(next<parts.length){
    const i=next++,[,offset,length]=parts[i],body=await segment(i)
    media[i]=new Uint8Array(body,offset,length)
    audio[i]=new Uint8Array(body,offset+length)
    bar.value++
   }
  }
  await Promise.all([load(),load(),load()])
  video.onerror=fail
  attach(new Blob([header,...media,...audio],{type:'video/mp4'}))
 }catch{fail()}
}
async function stream(){
 if(!window.MediaSource?.isTypeSupported(mime))return original()
 const source=new MediaSource(),ready=until(source,'sourceopen')
 video.onerror=original
 attach(source);await ready
 const buf=source.addSourceBuffer(mime)
 const append=async bytes=>{const done=until(buf,'updateend');buf.appendBuffer(bytes);await done}
 await append(await bytes('start.mp4'))
 source.duration=44
 for(let i=0;i<parts.length&&!fallback;i++)await append(await segment(i))
 if(!fallback)source.endOfStream()
}
video.oncanplay=()=>{overlay.hidden=true;if(!video.dataset.started){video.dataset.started='1';video.play().catch(()=>{})}}
stream().catch(original)
