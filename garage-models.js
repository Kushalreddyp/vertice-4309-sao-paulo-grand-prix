'use strict'
// Only the wheel uses Draco. The cars, driver and mechanics share native geometry.
const raceAsset=name=>typeof offlineParts==='undefined'?name:offlineParts[name]
async function garageModels(view){
 const g=view.g,raw=async name=>{const res=await fetch(raceAsset(name));if(!res.ok)throw Error('Missing '+name);return res.arrayBuffer()}
 const [wasmBinary,wheel]=await Promise.all(['draco_decoder.wasm','wheel.glb'].map(raw))
 const dr=await DracoDecoderModule({wasmBinary}),decoder=new dr.Decoder(),meshes={},maps=[]
 function parse(bytes,type){
  const v=new DataView(bytes),length=v.getUint32(12,true),start=28+length
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(8,true)!==bytes.byteLength)throw Error('Incomplete GLB '+type)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)))
  function blob(id){const a=json.bufferViews[id];return new Uint8Array(bytes,start+(a.byteOffset||0),a.byteLength)}
  if(type==='wheel')for(let a of json.images)maps.push(createImageBitmap(new Blob([blob(a.bufferView)],{type:a.mimeType})))
  const batches={}
  for(let group of json.meshes){
   let key=type
   if(/^(FL|FR|RL|RR)$/.test(group.name)){
    if(type!=='body'||/R$/.test(group.name))continue
    key=group.name==='FL'?'frontTyre':'rearTyre'
   }
   if(/^(glove|sleeve)/.test(group.name))continue
   const batch=batches[key]??={v:[],i:[],n:0}
   for(let prim of group.primitives){
    const ext=prim.extensions.KHR_draco_mesh_compression,buf=blob(ext.bufferView)
    const m=new dr.Mesh(),db=new dr.DecoderBuffer()
    db.Init(new Int8Array(buf.buffer,buf.byteOffset,buf.byteLength),buf.byteLength)
    try{
     const ok=decoder.DecodeBufferToMesh(db,m);if(!ok.ok())throw Error(ok.error_msg())
     const size=m.num_points(),idx=m.num_faces()*3
     function attribute(name){
      const attr=decoder.GetAttributeByUniqueId(m,ext.attributes[name]),len=size*attr.num_components()*4,ptr=dr._malloc(len)
      try{if(!decoder.GetAttributeDataArrayForAllPoints(m,attr,dr.DT_FLOAT32,len,ptr))throw Error('No '+name)
       return dr.HEAPF32.slice(ptr/4,ptr/4+len/4)
      }finally{dr._free(ptr)}
     }
     let p=attribute('POSITION'),n=attribute('NORMAL'),uv=attribute('_ATLAS'),tex=attribute('TEXCOORD_0'),tag=attribute('_RACE'),ink=attribute('_INK')
     for(let i=0;i<size;i++){
      const a=3*i,b=2*i
      batch.v.push(p[a],p[a+1],p[a+2],n[a],n[a+1],n[a+2],tag[b+1],uv[b],uv[b+1],ink[a+2]/255,ink[a+1]/255,ink[a]/255,tag[b]/255,tex[b],tex[b+1])
     }
     const ptr=dr._malloc(idx*4)
     try{decoder.GetTrianglesUInt32Array(m,idx*4,ptr);for(let i=0;i<idx;i++)batch.i.push(batch.n+dr.HEAPU32[ptr/4+i])}finally{dr._free(ptr)}
     batch.n+=size
    }finally{dr.destroy(m);dr.destroy(db)}
   }
  }
  return batches
 }
 const batches=parse(wheel,'wheel')
 dr.destroy(decoder)
 const images=await Promise.all(maps)
 for(let [key,a] of Object.entries(batches)){
  const vao=g.createVertexArray();g.bindVertexArray(vao)
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,Float32Array.from(a.v),g.STATIC_DRAW)
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,Uint32Array.from(a.i),g.STATIC_DRAW)
  for(let [i,c,offset] of [[0,3,0],[1,4,12],[2,2,28],[3,4,36],[4,2,52]]){
   g.enableVertexAttribArray(i);g.vertexAttribPointer(i,c,g.FLOAT,false,60,offset)
  }
  meshes[key]={vao,count:a.i.length}
 }
 g.bindVertexArray(null)
 images.forEach((img,i)=>{
  g.activeTexture(g.TEXTURE0+7+i);g.bindTexture(g.TEXTURE_2D,g.createTexture())
  g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img)
  img.close();g.generateMipmap(g.TEXTURE_2D)
 })
 g.activeTexture(g.TEXTURE1);view.meshes=meshes
}
const teamFinishes=[
 [0x303a3d,0x0fe9c0,0xa5b1b6],[0xd50320,0xf3f3f1,0xffd51a],[0xff7811,0x151920,0x65c9ff],[0x0c1e49,0xf81a32,0xffc217],[0x00645c,0xcbef34,0xf2f0f6],[0x17499a,0xf583b5,0xebe5ee],[0x133fc1,0x43c5ff,0xf8f7ff],[0xb7bec6,0xf52710,0x191b21],[0x1e2025,0xd9d7cd,0xb69c6a],[0xe2e6ef,0x2338b9,0xe9203c],[0xe8e9e9,0xe12035,0x20242c]
].map(a=>Float32Array.from(a.flatMap(x=>[x>>16,(x>>8)&255,x&255].map(k=>k/255))))
function renderModel(view,key,fallback,m,t,seatNo,damage=0,hot=0){
 const a=view.meshes?.[key]
 if(!a)return view.draw(fallback,m,t,damage,hot)
 const {g,u}=view
 g.bindVertexArray(a.vao)
 g.uniform4f(u.detail,hot,damage,view.inCar?1:0,t+1)
 g.uniform3fv(u['teamPaint[0]'],teamFinishes[t]);g.uniform1i(u.entry,seatNo+1)
 g.uniformMatrix4fv(u.model,false,m);g.drawElements(g.TRIANGLES,a.count,g.UNSIGNED_INT,0)
 g.uniform1i(u.entry,0);g.bindVertexArray(null)
}
function dashTexture(view,r){
 const g=view.g
 if(!view.dash){
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=300
  view.dash=canvas.getContext('2d');view.dashMap=g.createTexture()
  g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,view.dashMap)
  g.texStorage2D(g.TEXTURE_2D,1,g.RGBA8,512,300)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
  g.activeTexture(g.TEXTURE1)
 }
 const c=view.dash
 if(view.dashTime===Math.floor(r.elapsed*30)&&view.dashRace===r)return
 view.dashTime=Math.floor(r.elapsed*30);view.dashRace=r
 const type=(label,x,y,size,color='white',align='left')=>{c.font='bold '+size+'px Titillium Web, Arial';c.textAlign=align;c.fillStyle=color;c.fillText(label,x,y)}
 c.fillStyle='#02060b';c.fillRect(0,0,512,300)
 c.fillStyle='#064935';c.fillRect(7,11,117,54)
 type(Math.round(r.ers*25)+'%',65,51,41,'#55f9b8','center')
 type(timeText(r.lapTime),495,51,42,'white','right')
 type(r.gear<0?'R':r.gear||'N',222,201,160,'white','center')
 type(Math.round(r.p.v*(metric?3.6:2.23694)),481,151,69,'white','right')
 type(metric?'KM/H':'MPH',472,197,31,'#b2c8d9','right')
 type('BB',26,119,31,'#b2c8d9');type(Math.round(r.bias*100),21,183,56)
 c.fillStyle='#132629';c.fillRect(6,221,500,61);c.fillStyle='#60efca';c.fillRect(6,284,125*r.ers,9)
 type(r.pit?'PIT   '+r.limit:r.p.attack?'OVERTAKE':'DELTA   '+r.delta.toFixed(3),256,264,38,'#daedff','center')
 g.activeTexture(g.TEXTURE6);g.bindTexture(g.TEXTURE_2D,view.dashMap)
 g.texSubImage2D(g.TEXTURE_2D,0,0,0,g.RGBA,g.UNSIGNED_BYTE,c.canvas)
 g.activeTexture(g.TEXTURE1)
}