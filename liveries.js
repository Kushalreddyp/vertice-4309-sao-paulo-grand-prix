'use strict'
// Keep the geometry and tyre compounds of the current car pack, including
// its two distinct T-camera colours. These are keys into the packed stream,
// not the paint values used by the new constructors.
const gridPack=[
 [0,1,0x303a3d,0x0fe9c0,0xa5b1b6,0x38e7d4],
 [2,5,0xd50320,0xf3f3f1,0xffd51a,0xff3139],
 [3,4,0xff7811,0x151920,0x65c9ff,0xff8915],
 [21,6,0x0c1e49,0xf81a32,0xffc217,0x377bff],
 [7,13,0x00645c,0xcbef34,0xf2f0f6,0x00bc92],
 [8,15,0x17499a,0xf583b5,0xebe5ee,0xff8aaf],
 [9,10,0x133fc1,0x43c5ff,0xf8f7ff,0x4393ff],
 [11,14,0xb7bec6,0xf52710,0x191b21,0xe04036],
 [16,18,0x1e2025,0xd9d7cd,0xb69c6a,0xc6cdda],
 [12,19,0xe2e6ef,0x2338b9,0xe9203c,0x939aff],
 [17,20,0xe8e9e9,0xe12035,0x20242c,0xeeeeef]
]
// Circuit partners have a separate identity from the entrants' sponsors.
const circuitPartners=[
 [11,'VOLTREAD',0xffe148],[12,'PORTAZUL',0x122754],
 [13,'Fluxora',0x02657b],[14,'MARÉ ALTA',0x154839],
 [15,'KORZA',0xffeda1],[27,'BRAVIQ',0xbf123b],
 [28,'VETRIA AIR',0x50286c],[29,'Novatrax',0x132032],
 [30,'CAIARA',0x006752],[31,'STRATO 7',0x13418a],
 [5,'AELLA 4309',0x232938]
]
const gridLacquers=gridTeams.map(t=>t.colors.map(hex=>parseInt(hex.slice(1),16)))
const gridInk=t=>[3,6].includes(t)?0x101925:0xf7f9ff

// Expand the original indexed pack in place once per WebGL context.
// Only rewrite each shared vertex once. The large track uses a single
// contiguous scan. Reindex the 22 car draws, preserving the original buffer size.
function paintGrid(buffer,ids){
 const floats=new Float32Array(buffer),words=new Uint32Array(buffer),half=new Uint16Array(buffer)
 const mapped=new Uint8Array(assets.vertices)
 const start=assets.meta.car0[0],end=assets.meta.car21[0]+assets.meta.car21[1]
 const cars=ids.slice(start,end),pit=new Map(gridPack.map((p,i)=>[p[5],i]))
 const ads=new Map(circuitPartners.map(([row,,colour])=>[row,colour]))
 // All label coordinates are unsigned half floats in [0,1).
 function readY(h){return (1024+(h&1023))*2**((h>>10)-25)}
 function rowUV(row,offset){
   const y=(row+Math.max(.035,Math.min(.965,offset)))/64
   const exp=Math.floor(Math.log2(y))
   return ((exp+14)<<10)+Math.round(y*2**(10-exp))
 }
 for(let k=0;k<start;k++){
   const i=ids[k]
   if(mapped[i])continue
   mapped[i]=1
   const p=6*i,key=words[p+5],m=key>>>24
   if(m===27){
     const row=Math.floor(readY(half[i*12+9])*64)
     if(ads.has(row))words[p+5]=m<<24|ads.get(row)
   }else if(m===14){
     const off=i*12+9,v=readY(half[off])*64,row=Math.floor(v),t=row-16
     if(t<0||t>=11)continue
     // The pack also reuses the end garages for the rest of pit lane.
     // Reserve the team marks for the three bays centered on each box.
     const z=floats[p+2]
     if((t===0&&z< -215)||(t===10&&z> -25)){
       half[off]=rowUV(5,v-row)
       words[p+5]=m<<24|0xffffff
     }else words[p+5]=m<<24|gridInk(t)
   }else if(m===5||m===19){
     const t=pit.get(key&0xffffff)
     if(t===undefined)continue
     const z=floats[p+2],neutral=(t===0&&z< -215)||(t===10&&z> -25)
     words[p+5]=m<<24|(neutral?0x262d3d:gridLacquers[t][m===19?2:0])
   }
 }
 const setPaint=(name,t,driver)=>{
   const [first,count]=assets.meta[name],[, ,base,trim,hi]=gridPack[t],col=gridLacquers[t]
   for(let k=first;k<first+count;k++){
     const i=ids[k]
     if(mapped[i])continue
     mapped[i]=1
     const p=i*6,key=words[p+5],m=key>>>24,rgb=key&0xffffff
     if(m===14){
       const off=i*12+9,v=readY(half[off])*64,row=Math.floor(v)
       if(row>=32&&driver!==undefined)half[off]=rowUV(32+driver,v-row)
       if(row===11)continue // Shared front-wing decal, keyed by draw in the shader.
       if(row>=16)words[p+5]=m<<24|(name.startsWith('crew')&&floats[p+1]>1.5?0xffffff:gridInk(t))
     }else{
       const gold=t===3&&rgb===0xffc120&&m===5&&floats[p+1]<1.18
       let slot=rgb===base?0:rgb===trim||gold?1:rgb===hi?2:-1
       if(slot<0)continue
       // White seams on the heritage suit and the glacial-blue one.
       let paint=m===10&&slot===1&&t===0?0xf7f8fa:m===10&&slot===2&&t===9?0xf5fcff:col[slot]
       words[p+5]=m<<24|paint
     }
   }
 }
 for(let t=0;t<11;t++){
   for(let n=0;n<2;n++){
     const d=t*2+n,[a,count]=assets.meta['car'+d],[source,len]=assets.meta['car'+gridPack[t][n]]
     if(count!==len)throw Error('Incompatible chassis pack')
     ids.set(cars.subarray(source-start,source-start+len),a)
     setPaint('car'+d,t,d)
   }
   for(let key of ['head','lod','gloves','arm','wheel'])setPaint(key+t,t)
   for(let n=0;n<7;n++)setPaint('crew'+t+'_'+n,t)
   if(typeof teamFinishes!=='undefined')teamFinishes[t].set(gridLacquers[t].flatMap(v=>[v>>16,(v>>8)&255,v&255].map(n=>n/255)))
 }
}

// The left half holds race numbers, constructors and circuit signs. The
// right half holds four distinct brand stickers per team. Spectators keep
// their full-width UVs beneath row 54. No extra texture units or draw calls.
function gridAtlas(image){
 const page=document.createElement('canvas')
 page.width=1024;page.height=4096
 const c=page.getContext('2d')
 c.fillStyle='#000';c.fillRect(0,0,1024,4096)
 c.drawImage(image,0,3456,1024,640,0,3456,1024,640)
 function word(row,txt,italic=false,mark=0,right=false){
    const x=right?512:0,y=row*64
    c.save();c.translate(x,y)
    c.fillStyle='#fff'
    const badge=mark?76:0
    const face=italic?'italic 900 60px Arial Black, Arial, sans-serif':'900 60px Arial Black, Arial, sans-serif'
    c.font=face;c.textAlign='center';c.textBaseline='alphabetic'
    if(mark){
      c.save();c.translate(37,32)
      if(mark===1){
        for(let i=0;i<3;i++){
          c.beginPath();c.moveTo(-28+16*i,20);c.lineTo(-11+16*i,-20)
          c.lineTo(0+16*i,-20);c.lineTo(-17+16*i,20);c.fill()
        }
      }else if(mark===2){
        c.rotate(.7854);c.fillRect(-17,-17,34,34);c.fillStyle='#000';c.fillRect(-8,-8,16,16)
      }else if(mark===3){
        for(let i=-2;i<=2;i++)c.fillRect(i*11-4,Math.abs(i)*6-22,8,44-Math.abs(i)*12)
      }else{
        c.beginPath();c.arc(0,0,22,0,Math.PI*2);c.fill()
        c.fillStyle='#000';c.beginPath();c.arc(7,-5,13,0,Math.PI*2);c.fill()
      }
      c.restore()
    }
    const size=c.measureText(txt),span=Math.max(size.width,size.actualBoundingBoxLeft+size.actualBoundingBoxRight)
    const depth=size.actualBoundingBoxAscent+size.actualBoundingBoxDescent
    c.translate(256+badge*.5,32)
    c.scale((488-badge)/Math.max(1,span),45/Math.max(1,depth))
    c.fillText(txt,0,(size.actualBoundingBoxAscent-size.actualBoundingBoxDescent)*.5)
    c.restore()
 }
 for(let [i,s] of ['SÃO PAULO','INTERLAGOS','BRASIL','GRAND PRIX','VELOCIDADE','AELLA 4309','PIT LANE','43','50','100','150'].entries())if(i!==5)word(i,s,true)
 circuitPartners.forEach(([row,brand],i)=>word(row,brand,i%3!==2,1+i%4))
 gridTeams.forEach((team,t)=>{
   word(16+t,team.name.toUpperCase(),t%3!==1)
   team.sponsors.forEach((brand,k)=>word(t*4+k,brand.toUpperCase(),(k+t)%3!==0,k===0?1+t%4:0,true))
 })
 numbers.forEach((n,i)=>word(32+i,String(n).padStart(2,'0'),true))
 return page
}

// The nose, sidepods and both wing endplates have their own transfer
// coordinates. Rear wings use the same full wordmark as their pit garage.
const gridDecalGLSL=`
 if(M==14||M==27){
   T.x*=.5;
   if(M==14&&detail.w>0.5){
     int gridRow=int(floor(T.y*64.));
     int squad=int(detail.w)-1;
     int sticker=-1;
     if(gridRow==11&&P.z>2.1){
       sticker=2;
       C=(squad==3||squad==6)?vec3(.063,.098,.145):vec3(.97,.98,1.);
     }else if(gridRow>=16&&gridRow<=26&&P.z> -2.25){
       sticker=P.z< -1.8?3:P.z>1.?1:0;
     }
     if(sticker>=0){
       T.x+=.5;
       T.y=(float(squad*4+sticker)+clamp(fract(T.y*64.),.035,.965))/64.;
     }
   }
 }`

// The stripe follows body-local geometry, so it stays continuous on the
// subdivided hero mesh. No animation or screen-aligned projections.
function gridColour(v){
 return 'vec3('+[v>>16,(v>>8)&255,v&255].map(n=>((n/255)**2).toFixed(6)).join(',')+')'
}
const gridPaintGLSL=`
 if(M==11&&detail.w>.5){
   const vec3 bandInk[11]=vec3[11](${gridLacquers.map(t=>gridColour(t[1])).join(',')});
   const vec3 edgeInk[11]=vec3[11](${gridLacquers.map(t=>gridColour(t[2])).join(',')});
   int squad=clamp(int(detail.w)-1,0,10);
   float x=abs(P.x),z=P.z;
   float path=P.y+.12*z-.596;
   float width=.043,trimWidth=.008;
   float nose=x-(.182-.066*(z-.7));
   if(squad==0){
     path=P.y+.183*z-.482;
     width=.028;
   }else if(squad==1){
     path=P.y+.13*z-.61+.127*abs(z+.22);
     nose=x-.08; width=.078;
   }else if(squad==2){
     path=P.y+.128*z-.645; width=.096; trimWidth=.005;
   }else if(squad==3){
     path=P.y+.07*z-.543-.087*abs(z+.41);
     width=.06; trimWidth=.012;
   }else if(squad==4){
     path=P.y+.145*z-.62+.047*sin(z*3.25);
     nose=x-.061; width=.037;
   }else if(squad==5){
     path=abs(P.y+.175*z-.515)-.058;
     width=.046; trimWidth=.006;
   }else if(squad==6){
     path=abs(P.y+.12*z-.505)-.113;
     width=.029; trimWidth=.005;
   }else if(squad==7){
     path=P.y+.09*z-.582+.064*sin(z*6.);
     width=.063; trimWidth=.018;
   }else if(squad==8){
     path=P.y+.182*z-.4; width=.086;
   }else if(squad==9){
     path=P.y+.171*z-.628+.083*abs(z+.64);
     width=.072; trimWidth=.013;
   }else{
     path=abs(P.y+.103*z-.56)-.066;
     width=.037; trimWidth=.007;
   }
   if(z>.64){
     path=nose;
     width*=.44;trimWidth*=.74;
   }
   float gap=abs(path)-width;
   float aa=clamp(fwidth(path)*.56,.001,.026);
   float band=1.-smoothstep(-aa,aa,gap);
   float edge=1.-smoothstep(-aa,aa,abs(gap-trimWidth*.92)-trimWidth*.64);
   c=mix(mix(c,bandInk[squad],band),edgeInk[squad],edge);
   if(squad==2||squad==8)shine*=.78;
 }`
