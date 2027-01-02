'use strict'
class Atmosphere {
 update(r,cfg){
  const reset=this.race!==r
  const dt=reset?0:clamp(r.elapsed-this.clock,0,.1),blend=reset?1:1-Math.exp(-2.35*dt)
  this.clock=r.elapsed;this.race=r
  let cloud=[.99,.07,.88,.6,clamp(r.raining+.14),.83][cfg.weather],sun=cfg.time===2?1:0,night=cfg.time===3?1:0
  if(sun&&cfg.weather===5)cloud=.46
  if(sun&&cfg.weather===3)cloud=.36
  const values={cloud,sun,night,noon:+(cfg.time===1),morning:+(cfg.time===0),wet:r.wet,rain:r.raining,
   heat:clamp((r.road-36)/13)*+(cfg.time===1),exposure:night?1.05:sun?1.057:1.01-.096*cloud,fog:.00106+cloud*.0016+r.raining*.0036+night*.00098+sun*.00069}
  for(const k in values)this[k]=reset?values[k]:this[k]+blend*(values[k]-this[k])
  this.light=norm([.66-.96*this.noon-1.19*this.sun,.33+.625*this.noon-.175*this.sun,-.46+.57*this.noon+1.33*this.sun])
  // Integral of the simulation wind (2 + 1.5 sin(t/11) m/s).
  // Two cloud heights drift together even after a replay seek or a camera cut.
  this.drift=2*r.elapsed+16.5*(1-Math.cos(r.elapsed/11))
  // Damped head motion integrated independently of display rate.
  if(reset)this.head=[0,0,0,0,0,0,0,0]
  const H=this.head,hits=clamp(r.impact*.09),kerb=r.surface===1?clamp(r.p.v/26):0
  const target=[clamp(r.gy,-4,4)*.012+.032*r.kick,clamp(r.gx,-4,4)*.012-.015*r.brake,clamp(r.gy,-4,4)*.016,-clamp(sample(r.p.s+8+r.p.v*.17).k*2.47+r.steer*.22,-.158,.158)+.03*r.kick]
  for(let remaining=dt;remaining>0;remaining-=.008){
   const step=Math.min(.008,remaining)
   for(let i=0;i<4;i++){
    let freq=i===3?21:15
    H[i+4]+=(freq*freq*(target[i]-H[i])-1.66*freq*H[i+4])*step
    H[i]+=H[i+4]*step
   }
  }
  this.vibe=(Math.sin(r.elapsed*91)+.5*Math.sin(r.elapsed*141))*(.0003+r.p.v*.000009+.008*kerb+.016*hits)
  return this
 }
}
function makeProgram(g,v,f){
 const program=g.createProgram()
 for(const [kind,src] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
  const shader=g.createShader(kind);g.shaderSource(shader,src);g.compileShader(shader)
  if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
  g.attachShader(program,shader);g.deleteShader(shader)
 }
 g.linkProgram(program)
 if(!g.getProgramParameter(program,g.LINK_STATUS))throw Error(g.getProgramInfoLog(program))
 return program
}
const quadVS=`#version 300 es
out vec2 st;
void main(){st=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(st*2.-1.,0.,1.);}`
// Map a camera ray and its linear z to the previous frame's clip space.
// Invert just the three direction rows (including any off-axis framing).
function previousProjection(vp,eye,previous){
 const row=i=>[vp[i],vp[i+4],vp[i+8]]
 const x=row(0),y=row(1),z=row(3),a=cross(y,z),b=cross(z,x),c=cross(x,y)
 const det=dot(x,a)
 if(Math.abs(det)<1e-8)return move()
 const scale=q=>q.map(v=>v/det)
 return mul2(previous,matrix(scale(a),scale(b),scale(c),eye))
}
const lensFS=`#version 300 es
precision highp float;
uniform sampler2D colorMap,glare;
uniform highp sampler2D linearDepth;
uniform vec4 state,lens;
uniform mat4 reprojection;
uniform sampler2D history;
uniform vec2 temporal;
vec3 display(vec3 src){
 if(temporal.y<.5)return src;
 vec3 c=max(vec3(0),src*src-.003);
 return pow(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),vec3(.45455));
}
uniform vec2 exposureMotion;
uniform vec2 flow;
uniform vec4 solarDisc;
uniform float openingPass;
float rangeAt(vec2 q){
 return .050001/max(2.2e-5,1.000022-texture(linearDepth,q).r);
}
// Horizon approximation using opposite samples. Symmetric slopes cancel on the track.
float occlusion(vec2 uv,vec2 pixel,float z){
 if(z>49.||state.w<.5)return 1.;
 float occ=0.,count=state.w>1.5?6.:3.;
 float size=clamp(z*.072,.025,.59);
 vec2 rad=pixel*clamp(size/(pixel.y*z),2.,34.);
 for(int j=0;j<6;j++){
   if(float(j)>=count)break;
   float phase=2.4*float(j);
   vec2 o=rad*vec2(cos(phase),sin(phase))*(.22+.77*float(j)/count);
   vec2 h=(z-vec2(rangeAt(uv+o),rangeAt(uv-o)))/size;
   vec2 w=1.-smoothstep(vec2(.9),vec2(3.3),abs(h));
   occ+=max(0.,dot(clamp(h-.036,-1.,1.),w));
 }
 return 1.-clamp(occ*.54/count,0.,.36)*(1.-smoothstep(30.,49.,z));
}

in vec2 st;out vec4 frag;
float rnd(vec2 a){return fract(52.982*fract(dot(a,vec2(.06711056,.00583715))));}
vec3 beads(vec2 uv,float scale,float seed){
 // Transform the visor into streamline coordinates before advecting.
 // GL uses upwards-positive texture coordinates. Gravity drains slow beads.
 float side=sign(uv.x);
 vec2 q=vec2(log(1.+abs(uv.x)*.81)*side*1.23,uv.y)*scale;
 float t=state.x,hurry=smoothstep(3.,69.,flow.y);
 q.y+=t*(.56+.44*seed)-flow.x*(5.4+3.*seed);
 q.x-=side*flow.x*(.62+seed*.41);
 vec2 id=floor(q);float h=rnd(id+seed);
 if(h>state.y*.84)return vec3(0);
 float age=fract(t*(.34+.45*h)+h*21.);
 vec2 f=fract(q)-.5+.48*(vec2(rnd(id+3.7),rnd(id+2.1))-.5);
 f.y-=age*age*.09;
 f.x-=side*hurry*f.y*(.083+.17*abs(uv.x));
 f.y/=1.+hurry*(1.36+age);
 float radius=.03+.108*rnd(id+5.);
 float d=length(f)/radius;float fade=smoothstep(.0,.13,age)*(1.-smoothstep(.62,1.,age));
 return vec3(f*(1.-smoothstep(.2,1.09,d))*fade,fade*(exp(-abs(d-.81)*11.)*.28+exp(-length(f/radius+vec2(.31,-.38))*7.)*.79));
}
void main(){
 vec2 p=st-.5, pixel=1./vec2(textureSize(colorMap,0));
 float rr=dot(p,p);
 float depth=rangeAt(st);
 vec2 uv=.5+p*(.991-.028*rr);
 vec3 drop=vec3(0.);
 if(state.y>.01&&min(depth,rangeAt(uv))>3.4&&uv.y>.31){
  vec2 film=vec2((uv.x-.5)*pixel.y/pixel.x,uv.y);
  drop=beads(film,13.7,.35)+beads(film+vec2(0.,3.),26.5,.71);
   drop*=smoothstep(.29,.51,uv.y)*(.45+.55*smoothstep(.075,.34,length(p)));
  vec2 landing=uv+drop.xy*.17;
  if(rangeAt(landing)>3.4)uv=landing;else drop=vec3(0.);
 }
 // Restrict refraction to the heated layer along the road and keep foreground silhouettes sharp.
 float heat=lens.z*smoothstep(44.,107.,depth)*(1.-smoothstep(370.,820.,depth));
 heat*=1.-smoothstep(.067,.215,abs(p.y));
 if(heat>.001){
   float turbulence=sin(267.*uv.x+state.x*12.+sin(74.*uv.y)*5.)+.52*sin(171.*uv.x-state.x*17.+872.*uv.y);
   vec2 air=uv+vec2(0.,heat*.00159*turbulence);
   if(rangeAt(air)>38.)uv=air;
 }
 vec4 src=texture(colorMap,uv);
 float ao=occlusion(uv,pixel,depth);
 vec3 rgb=src.rgb*ao;
 // A short shutter opens with speed. Reject foreground taps so the
 // cockpit and near wheel silhouettes don't smear into the road.
 float guard=exposureMotion.y;
 float sceneZ=rangeAt(uv);
 if(state.z>5.&&exposureMotion.x>0.&&min(depth,sceneZ)>guard&&sceneZ<1100.){
   float speed=smoothstep(5.,60.,state.z);
   vec4 last=reprojection*vec4((2.*uv-1.)*sceneZ,sceneZ,1.);
   vec2 vel=(last.xy/max(.2,last.w)*.5+.5-uv)*exposureMotion.x;
   float travel=length(vel/pixel);
   vel*=min(1.,(state.w<.5?6.:15.)/max(.01,travel))*step(.2,last.w);
   float count=state.w>1.5?4.:state.w>.5?3.:1.;
   vec3 sum=src.rgb;float weight=1.;
   for(int k=1;k<=4;k++){
    if(float(k)>count)break;
    vec2 delta=vel*float(k)/count;
    float w=.95-.44*float(k)/count;
    for(int signDir=-1;signDir<=1;signDir+=2){
     vec2 pos=uv+delta*float(signDir);
     float tapZ=rangeAt(pos);
     float tap=w*smoothstep(guard-.25,guard+.35,tapZ)*smoothstep(.4,.82,tapZ/sceneZ);
     sum+=texture(colorMap,pos).rgb*tap;weight+=tap;
    }
   }
   rgb=mix(rgb,ao*sum/weight,speed*.94);
 }
 vec2 dd=vec2(1.35)/vec2(textureSize(glare,0));
 vec4 glowSample=texture(glare,uv);
 vec3 b=glowSample.rgb*2.;
 b+=texture(glare,uv+dd).rgb+texture(glare,uv-dd).rgb;
 b+=texture(glare,uv+vec2(dd.x,-dd.y)).rgb+texture(glare,uv-vec2(dd.x,-dd.y)).rgb;
 rgb+=b*(.165+.178*lens.x+.042*lens.y)*(1.-openingPass*.41);
 rgb=mix(rgb,vec3(dot(rgb,vec3(.21,.72,.07))),lens.w*.115);
 // Sample the actual projection of the sun. A five-tap footprint eases the
 // transition behind a bridge, the halo and trackside trees.
 if(solarDisc.z>0.){
   vec2 sunPos=solarDisc.xy;
   vec2 dx=vec2(.004*pixel.x/pixel.y,0.),dy=vec2(0.,.004);
   float vis=step(.999999,texture(linearDepth,sunPos).r)*.36;
   vis+=.16*(step(.999999,texture(linearDepth,sunPos+dx).r)+step(.999999,texture(linearDepth,sunPos-dx).r)
            +step(.999999,texture(linearDepth,sunPos+dy).r)+step(.999999,texture(linearDepth,sunPos-dy).r));
   float energy=solarDisc.z*vis*smoothstep(.77,.98,texture(colorMap,sunPos).r);
   vec2 delta=(uv-sunPos)*vec2(pixel.y/pixel.x,1.);
   float r=length(delta);

   if(lens.y>.02&&dot(delta,delta)<.75){
     float rays=glowSample.a*16.;
     rgb+=vec3(1.,.66,.315)*solarDisc.z*lens.y*rays*.024*exp(-length(delta)*3.6);
   }
   vec3 warm=mix(vec3(1.,.93,.78),vec3(1.,.57,.29),lens.y);
   rgb*=1.-.051*energy;
   rgb+=warm*energy*(.19*exp(-r*9.)+.036*exp(-r*2.3)+.074*exp(-abs(delta.y)*260.-r*6.));
 }
 rgb*=1.-.027*solarDisc.w;
 vec3 linearA=texture(colorMap,uv+pixel*vec2(1.,1.)).rgb;
 vec3 linearB=texture(colorMap,uv-pixel*vec2(1.,1.)).rgb;
 vec3 linearC=texture(colorMap,uv+pixel*vec2(-1.,1.)).rgb;
 vec3 linearD=texture(colorMap,uv+pixel*vec2(1.,-1.)).rgb;
 vec3 avg=(linearA+linearB+linearC+linearD)*.25;
 rgb=display(rgb);
 src.rgb=display(src.rgb);
 avg=display(avg);
 float contrast=length(avg-src.rgb);
 rgb+=(avg-src.rgb)*smoothstep(.11,.55,contrast)*mix(.33,.155,openingPass);
 if(openingPass>.5||temporal.x>.0){
   vec3 detail=clamp(src.rgb-avg,vec3(-.089),vec3(.089));
   rgb+=detail*.27*(1.-smoothstep(.28,.72,contrast));
 }
 rgb+=drop.z*(.30+.35*rgb);
 // Film response with separate toe and highlight rolloff after the optical pass.
 float l=dot(rgb,vec3(.2126,.7152,.0722));
 rgb=mix(vec3(l),rgb,.957);
 rgb=(rgb-.435)*1.077+.435+vec3(.008,.011,.017)*pow(clamp(1.-l,0.,1.),3.);
 rgb+=vec3(.011,.003,-.008)*l*l;
 rgb+=(rnd(st/pixel)-.5)*.006;
 rgb*=1.-(.23+.32*lens.y)*rr;
 // Reproject by camera motion. Clamp history to the 5-tap footprint to
 // reject disocclusions, moving cars, fresh spray and LED flashes.
 if(temporal.x>.0){
   vec4 old=reprojection*vec4((2.*uv-1.)*sceneZ,sceneZ,1.);
   vec2 prev=old.xy/max(.02,old.w)*.5+.5;
   if(old.w>.05&&all(lessThan(abs(prev-.5),vec2(.4999)))){
    vec4 past=texture(history,prev);
    vec3 historyColor=past.rgb;
    vec3 box=min(vec3(.24),.015+.46*abs(src.rgb-avg)+.22*abs(linearA-linearB)+.22*abs(linearC-linearD));
    vec3 delta=historyColor-rgb;
    float trust=(1.-smoothstep(.055,.42,length(delta)))*(1.-.8*smoothstep(.021,.138,length(prev-uv)));
    trust*=1.-smoothstep(.19,.66,abs(log2(1.+old.w)-past.a*12.));
    rgb+=clamp(delta,-box,box)*trust*temporal.x*(1.-clamp(drop.z,0.,1.));
   }
 }
 frag=vec4(rgb,log2(1.+sceneZ)/12.);
}`
const bloomFS=`#version 300 es
precision highp float;
uniform sampler2D colorMap;
uniform highp sampler2D linearDepth;
uniform vec3 sunRays;
in vec2 st;out vec4 frag;
vec3 emission(vec2 at){vec4 c=texture(colorMap,at);return min(c.rgb,vec3(1.5))*c.a;}
void main(){
 vec2 p=1./vec2(textureSize(colorMap,0));
 float rays=0.;
 if(sunRays.z>0.){
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
   for(int i=0;i<14;i++){
     float t=(float(i)+jitter)*.067;
     vec2 q=mix(st,sunRays.xy,t);
     float opening=step(.999999,texture(linearDepth,q).r);
     rays+=opening*texture(colorMap,q).r*(1.-.47*t);
   }
 }
 frag=vec4((emission(st-p)+emission(st+p)+emission(st+vec2(p.x,-p.y))+emission(st+vec2(-p.x,p.y)))*.25,rays/16.);
}`
const mistVS=`#version 300 es
uniform mat4 vp;uniform vec4 plume;uniform mat4 car;
out float density;
float h(float n){return fract(sin(n)*436.332);}
void main(){
 float id=float(gl_VertexID),age=fract(h(id*3.17)+plume.x*(1.13+h(id)*.79));
 float w=h(id*6.67),side=mod(id,2.)*2.-1.;
 vec3 p=vec3(side*(.781+age*age*1.46)+(w-.5)*age*2.22,.145+age*(.55+h(id*.287)*2.6),-1.84-age*min(20.,plume.z*.395));
 if(mod(id,4.)<2.){
   p.y=.052+age*(.15+.51*h(id*.87));
   p.x=side*(.78+age*.54)+(w-.5)*(.27+.69*age);
   p.z=-1.83-age*min(5.4,plume.z*.125);
 };
 gl_Position=vp*car*vec4(p,1.);
 gl_PointSize=clamp(plume.w*(.081+age*.75)/max(1.,gl_Position.w),1.,64.);
 density=plume.y*(1.-age)*(.58+.31*exp(-age*9.));
}`
const mistFS=`#version 300 es
precision highp float;in float density;out vec4 frag;uniform float night;
void main(){vec2 d=gl_PointCoord-.5;float k=max(0.,1.-4.*dot(d,d));frag=vec4(vec3(.58,.629,.681)*(1.-.51*night),density*k*k*.86);}`
const rainVS=`#version 300 es
precision highp float;
precision highp int;
uniform mat4 vp;
uniform vec3 cameraPos,travel;
uniform vec4 storm; // time, precipitation, integrated wind, night
uniform vec2 frame;
uniform float tier;
out vec2 shape;
flat out vec4 water;
vec3 seeds(uint i){
 uvec3 t=(i+uvec3(127,5987,41243))*uvec3(1597334677u,3812015801u,2798796415u);
 t=(t^(t>>16u))*2246822519u;
 return vec3(t^(t>>13u))*(1./4294967296.);
}
void main(){
 // Repeating volumes are anchored to the circuit, never the vehicle.
 // Only the outer edge wraps and both the old and new samples are transparent there.
 uint id=uint(gl_InstanceID);
 vec3 rnd=seeds(id),r=seeds(id+275011u);
 float band=mod(float(id),4.);
 float span=band<2.?20.:band<3.?66.:196.;
 vec3 box=span*vec3(1.,.76,1.);
 float t=storm.x;
 float wind=.78+.32*r.y;
 vec3 delta=vec3(storm.z*.72*wind,-t*(4.25+4.5*r.x),storm.z*.30*wind);
 vec3 localPos=(fract(rnd+(delta-cameraPos)/box+.5)-.5)*box;
 vec3 pos=cameraPos+localPos;
 vec4 center=vp*vec4(pos,1.);
 float z=center.w,rad=length(localPos);
 float nearEdge=band<2.?1.24:band<3.?5.:18.;
 float edge=smoothstep(nearEdge,nearEdge*1.45,rad)*(1.-smoothstep(.34,.49,length(localPos/box)));
 if(z<.5||abs(center.x)>z*1.08||abs(center.y)>z*1.08||edge<.001){
   gl_Position=vec4(2.,2.,2.,1.);shape=vec2(0.);water=vec4(0.);return;
 }
 vec3 vel=vec3(.72*wind*(2.+1.5*sin(t/11.)),-4.25-4.5*r.x,.30*wind*(2.+1.5*sin(t/11.)))-travel;
 vec4 motion=vp*vec4(vel,0.);
 vec2 projected=(motion.xy-center.xy*(motion.w/z))*.5*frame/z;
 float rate=length(projected);
 vec2 axis=rate>.001?projected/rate:vec2(0.,-1.);
 float scale=clamp(frame.y/870.,.78,2.8);
 float streak=min(rate*(.0012+.0021*r.z),scale*(4.+r.y*4.));
 float radius=scale*(.82+.59*r.y+min(2.6,5.1/z));
 float width=radius+.25;
 float halfLen=width+.49*streak;
 vec2 q=vec2((gl_VertexID&1)*2-1,(gl_VertexID>>1)*2-1);
 vec2 shift=axis*q.y*halfLen+vec2(-axis.y,axis.x)*q.x*width;
 center.xy+=2.*shift*z/frame;
 gl_Position=center;shape=q;
 float weight=edge*(.193+.32*r.x)*(.67+.33*storm.y)*tier;
 weight*=mix(1.,.47,smoothstep(6.,65.,z))*(1.-.32*smoothstep(0.,9.,streak/scale));
 water=vec4(weight,width/halfLen,r.z,storm.w);
}`
const rainFS=`#version 300 es
precision highp float;
in vec2 shape;
flat in vec4 water;
out vec4 frag;
void main(){
 // A water drop has a transparent core, a dark refracted edge and a
 // sky highlight. Short exposures preserve the bulb at the leading end.
 float u=shape.y;
 float x=shape.x/(.83+.15*u);
 float y=max(0.,abs(u)-1.+water.y)/water.y;
 float d=x*x+y*y;
 float head=exp(-5.*(x*x+pow(abs(u-.42),2.)));
 float rim=exp(-11.*abs(d-.44));
 float reflection=exp(-12.*abs(x+.31))*smoothstep(-.46,.52,u);
 float fade=(1.-smoothstep(.02,1.,d))*smoothstep(-1.,-.22,u);
 vec3 color=mix(vec3(.24,.33,.41),vec3(.74,.84,.92),.49+.36*head+.15*water.z);
 color+=vec3(.26*reflection+.24*head-.26*rim);
 color*=1.-water.w*(.51-.24*water.z);
 frag=vec4(color,fade*water.x*(.54+.42*head+.36*rim+.43*reflection));
}`
class FinishPass{
 constructor(g){
  this.g=g;this.lens=makeProgram(g,quadVS,lensFS);this.bloom=makeProgram(g,quadVS,bloomFS)
  this.spray=makeProgram(g,mistVS,mistFS)
  this.rain=makeProgram(g,rainVS,rainFS)
  // Uniform locations and sampler assignments live as long as the program.
  const locations=(p,names,bindings={})=>{
   const loc={}
   g.useProgram(p)
   for(const name of names.split(' '))loc[name]=g.getUniformLocation(p,name)
   for(const [name,unit] of Object.entries(bindings))g.uniform1i(g.getUniformLocation(p,name),unit)
   return loc
  }
  this.rainU=locations(this.rain,'vp cameraPos travel storm frame tier')
  this.sprayU=locations(this.spray,'vp night car plume')
  this.bloomU=locations(this.bloom,'sunRays',{colorMap:5,linearDepth:15})
  this.lensU=locations(this.lens,'openingPass temporal reprojection exposureMotion flow solarDisc state lens',{colorMap:5,glare:10,linearDepth:15,history:1})
  this.history=g.createTexture()
  this.resolve=g.createTexture()
  this.temporalFB=g.createFramebuffer()
  this.canHDR=!!g.getExtension('EXT_color_buffer_float')
  this.depth=g.createTexture();this.targets=[5,10].map(unit=>({tex:g.createTexture(),fb:g.createFramebuffer(),unit}))
  this.active=true
 }
 resize(w,h,tier){
  if(this.w===w&&this.h===h&&tier===this.quality&&this.outW===this.g.drawingBufferWidth&&this.outH===this.g.drawingBufferHeight)return
  const allocateOutput=this.outW!==this.g.drawingBufferWidth||this.outH!==this.g.drawingBufferHeight||this.quality!==tier
  this.outW=this.g.drawingBufferWidth;this.outH=this.g.drawingBufferHeight
  this.quality=tier
  this.hdr=tier!==2&&this.canHDR
  this.oldVP=null
  this.w=w;this.h=h;this.active=true;const g=this.g
  g.activeTexture(g.TEXTURE1)
  if(allocateOutput)for(const tex of [this.history,this.resolve]){
    g.bindTexture(g.TEXTURE_2D,tex)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,tier===2?1:this.outW,tier===2?1:this.outH,0,g.RGBA,g.UNSIGNED_BYTE,null)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
    for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
  }
  for(let a of this.targets){
   const down=a.unit===5?1:4
   a.w=Math.max(1,Math.ceil(w/down));a.h=Math.max(1,Math.ceil(h/down))
   g.activeTexture(g.TEXTURE0+a.unit);g.bindTexture(g.TEXTURE_2D,a.tex)
   if(this.hdr&&down===1)g.texImage2D(g.TEXTURE_2D,0,g.RGBA16F,a.w,a.h,0,g.RGBA,g.HALF_FLOAT,null)
   else g.texImage2D(g.TEXTURE_2D,0,g.RGBA,a.w,a.h,0,g.RGBA,g.UNSIGNED_BYTE,null)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
   for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   g.bindFramebuffer(g.FRAMEBUFFER,a.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,a.tex,0)
   if(down===1){
    g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D,this.depth)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST)
    g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST)
    for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
    g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,w,h,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
    g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.depth,0)
   }
   if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){
    if(this.hdr){this.w=0;this.canHDR=false;return this.resize(w,h,tier)}
    this.active=false
   }
  }
  g.activeTexture(g.TEXTURE1);g.bindFramebuffer(g.FRAMEBUFFER,null)
 }
 begin(){
  if(!this.active)return
  const g=this.g;g.bindFramebuffer(g.FRAMEBUFFER,this.targets[0].fb)
  g.clearColor(.13,.17,.21,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
 }
 precipitation(vp,eye,wx,clock,quality,w,h,travel){
  if(wx.rain<=.009)return
  const g=this.g,p=this.rain
  const density=[1,.58,.36][quality],amount=Math.sqrt(clamp(wx.rain))
  g.useProgram(p);g.enable(g.DEPTH_TEST);g.depthMask(false)
  g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE)
  g.uniformMatrix4fv(this.rainU.vp,false,vp)
  g.uniform3fv(this.rainU.cameraPos,eye)
  g.uniform3fv(this.rainU.travel,travel)
  g.uniform4f(this.rainU.storm,clock,wx.rain,wx.drift,wx.night)
  g.uniform2f(this.rainU.frame,w,h)
  g.uniform1f(this.rainU.tier,(.5+.5*amount)/Math.sqrt(density))
  g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,Math.ceil(37500*density*amount))
  g.disable(g.BLEND);g.depthMask(true)
 }
 end(view,cars,r,cfg,mode,eye){
  let g=this.g,wx=view.weather
  if(wx.wet>.075){
   const s=this.spray;g.useProgram(s)
   g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
   g.uniformMatrix4fv(this.sprayU.vp,false,view.vp);g.uniform1f(this.sprayU.night,wx.night)
   for(let a of cars){
    if(a.v<3||a===r.p&&mode<3||Math.abs(local(a.s-r.p.s))>105)continue
    const strength=clamp(a.v/36)*r.water[r.cell(a.s,a.d)]*(a===r.p?.81:1.08)
    g.uniformMatrix4fv(this.sprayU.car,false,a.mat)
    g.uniform4f(this.sprayU.plume,r.elapsed+a.id*12.9,strength,a.v,this.h)
    g.drawArrays(g.POINTS,0,Math.ceil([388,254,145][cfg.quality]*Math.sqrt(strength)))
   }
   g.disable(g.BLEND);g.depthMask(true)
  }
  const elapsed=r.elapsed-this.lastWetTime
  let travel=[0,0,0]
  if(this.race===r&&this.oldMode===mode&&this.oldEye&&elapsed>.0001&&elapsed<.25){
   const velocity=sub(eye,this.oldEye).map(d=>d/elapsed)
   if(Math.hypot(...velocity)<130)travel=velocity
  }
  this.precipitation(view.vp,eye,wx,r.elapsed,cfg.quality,this.w,this.h,travel)
  if(!this.active){g.useProgram(view.program);return}
  g.disable(g.DEPTH_TEST)
  g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.targets[0].tex);g.activeTexture(g.TEXTURE1)
  // Share the bloom pass with the wide, low-frequency light shafts.
  const vp=view.vp,L=wx.light,at=i=>vp[i]*L[0]+vp[i+4]*L[1]+vp[i+8]*L[2]
  const facing=at(3),sx=.5+.5*at(0)/Math.max(.001,facing),sy=.5+.5*at(1)/Math.max(.001,facing)
  const edge=clamp(Math.min(sx,sy,1-sx,1-sy)*24)
  const light=(1-wx.night)*(1-wx.rain)*(1-wx.cloud*.9)*clamp(facing*3)
  let glow=this.targets[1];g.bindFramebuffer(g.FRAMEBUFFER,glow.fb);g.viewport(0,0,glow.w,glow.h)
  g.useProgram(this.bloom)
  g.uniform3f(this.bloomU.sunRays,sx,sy,wx.sun*light*edge)
  g.drawArrays(g.TRIANGLES,0,3)
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,this.outW,this.outH)
  if(cfg.quality!==2){
   g.bindFramebuffer(g.FRAMEBUFFER,this.temporalFB)
   g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.resolve,0)
  }
  let f=this.lens;g.useProgram(f)
  g.uniform1f(this.lensU.openingPass,mode===5?1:0)
  if(this.race!==r){this.oldVP=null;this.race=r;this.waterTime=0;this.lastWetTime=r.elapsed}
  const dt=r.elapsed-this.lastWetTime
  // The pit camera (4) and opening film (5) always use a sharp frame.
  const raceMotion=mode<4&&!r.pit
  const continuous=this.oldVP&&this.oldMode===mode&&dt>0&&dt<.21&&
   Math.hypot(...sub(eye,this.oldEye))<Math.max(2,dt*125)&&dot(this.oldForward,[view.vp[3],view.vp[7],view.vp[11]])>.94
  g.bindTexture(g.TEXTURE_2D,this.history)
  g.uniform2f(this.lensU.temporal,continuous&&cfg.quality!==2?.71:0,+this.hdr)
  const reproj=continuous?previousProjection(view.vp,eye,this.oldVP):move()
  g.uniformMatrix4fv(this.lensU.reprojection,false,reproj)
  g.uniform2f(this.lensU.exposureMotion,continuous&&raceMotion?Math.min(.7,.0065/dt):0,mode===3?10.6:3.4)
  this.oldVP=view.vp.slice();this.oldEye=eye.slice();this.oldMode=mode
  this.oldForward=[view.vp[3],view.vp[7],view.vp[11]]
  const speed=clamp(r.p.v/70,0,1.4)
  this.waterTime+=clamp(r.elapsed-this.lastWetTime,0,.12)*speed*(.81+.19*speed)
  g.uniform2f(this.lensU.flow,this.waterTime,r.p.v)
  this.lastWetTime=r.elapsed
  g.uniform4f(this.lensU.solarDisc,sx,sy,light*edge,light*clamp(facing)**2)
  g.uniform4f(this.lensU.state,r.elapsed,mode===0?wx.rain:0,raceMotion?Math.abs(r.p.v):0,cfg.quality===0?2:cfg.quality===1&&(view.autoScale||1)>.79?1:0)
  g.uniform4f(this.lensU.lens,wx.night,wx.sun,(1-clamp(wx.wet*6))*(1-clamp(wx.cloud*1.9))*wx.heat,wx.cloud)
  g.drawArrays(g.TRIANGLES,0,3)
  if(cfg.quality!==2){
   g.bindFramebuffer(g.DRAW_FRAMEBUFFER,null)
   g.blitFramebuffer(0,0,this.outW,this.outH,0,0,this.outW,this.outH,g.COLOR_BUFFER_BIT,g.NEAREST)
   g.bindFramebuffer(g.READ_FRAMEBUFFER,null)
   const old=this.history;this.history=this.resolve;this.resolve=old
  }
  g.bindTexture(g.TEXTURE_2D,view.rear)
  g.enable(g.DEPTH_TEST);g.useProgram(view.program)
 }
}
// Pit service timing from the 500 Hz simulation. The crew works at a fixed world-space box.
function serviceCrew(view,r,t,shadowsOnly=false){
 const b=r.pitRun
 if(!r.pit||!b||Math.abs(local(r.p.s)-r.boxAt)>46)return
 const anchor=r.anchor||road(r.boxAt,pitLayout.stall),key='crew'+t+'_',dist=r.boxAt-local(r.p.s)
 const progress=x=>{x=clamp(x);return x*x*(3-2*x)}
 const contacts=[]
 const time=b.serviceTime||0,open=progress((3.1-Math.abs(dist))/2.8)
 const clear=b.total?progress((b.time-b.total+.57)/.49):0
 // Mechanics stand outside the wing sweep until the car is straight.
 const wait=1-progress((3.8-Math.abs(dist))/3.65),stepBack=Math.max(wait,clear)
 function crew(x,z,angle,crouch,reach,tool=false){
  const knee=.39+crouch*.82,k=.38*Math.cos(knee)+.446*Math.cos(knee*.91)+.013
  const hips=mul(anchor,move(x,k,z),ry(angle))
  if(!shadowsOnly)contacts.push(mul(anchor,move(x,.013,z)))
  let lean=-.13-.47*crouch-.2*reach
  let chest=mul(hips,rx(lean),move(0,-.839,0))
  view.draw(key+0,chest)
  for(let side of [-1,1]){
    const leg=mul(hips,move(side*.119,0,side*.077),ry(-side*.24),rx(knee))
    view.draw(key+1,leg);view.draw(key+2,mul(leg,move(0,-.38),rx(-1.91*knee)))
    let arm=mul(chest,move(side*.209,1.318,0),rx(-lean+.04+.37*reach),rz(-side*.18))
    view.draw(key+5,arm)
    const flex=.35-.46*reach+.026*Math.sin(r.elapsed*6+x+side)
    view.draw(key+(side<0?3:tool?4:6),mul(arm,move(0,-.28,.051),rx(flex)))
  }
 }
 const swing=progress((time-.33)/.48),seat=progress((time-.9)/.62)
 for(let i=0;i<4;i++){
  const side=i%2?1:-1,front=i<2,z=front?1.853:-1.547,X=front?.81:.7625
  const gun=progress((time-.09)/.18)-progress((time-.32)/.16)+progress((time-1.43)/.14)-progress((time-1.84)/.19)
  const reach=clamp(gun+.32*open)*(1-clear)
  crew(side*(2.08-.42*reach+.22*stepBack),z+.04,side*1.571,.84+.15*reach,reach,true)
  const a=progress((time-.48)/.56),h=progress((time-.86)/.55)
  crew(side*(1.59+.50*a+.31*clear+.62*wait*(1-clear)),z-.77-.27*a,side*2.26,.84-.25*a,open*(1-a))
  crew(side*(2.03-.44*h+.49*clear+.2*wait*(1-clear)),z+.82+.36*(1-h),side*.82,.7+.2*h,.84*h*(1-clear))
  const drawTyre=(compound,offset,along,height,tilt)=>view.draw('tyre'+(+!front)+compound+'0',mul(anchor,move(side*(X+offset),.355+height,z+along),ry(side*tilt),rx(tilt*2)))
  if(time>.33)drawTyre(b.old,.72*swing+.29*a,-1.21*a,b.lift+.095*swing,.69*a)
  if(!b.fitted)drawTyre(b.fresh,.72*(1-seat)+.18*(1-h),1.19*(1-h),b.lift+.105*(1-seat),-.42*(1-h))
 }
 for(let sign of [-1,1]){
  const front=sign>0,enter=front?1:progress((time+.01)/.25),away=front?clear:1-enter
  // Pull both jacks towards the garage, clear of arriving and departing wings.
  let jack=mul(anchor,move(-away*1.96,0,sign*((front?2.84:2.42)+.31*away)),ry(front?.46*away:Math.PI-.5*away))
  view.draw('jack',jack)
  crew(-2.05*away,sign*((front?3.93:3.49)+away*.12),front?0:Math.PI,.28+.38*open,.5+.34*open)
 }
 if(b.repair>0){
  const work=progress((b.time-b.change+.25)/.37)*(1-clear)
  for(const side of [-1,1]){
   crew(side*(2.27-.88*work),3.10,side*1.3,.62+.26*work,work*(.84+.12*Math.sin(time*15)),true)
   if(b.time>b.change-.12)crew(side*(2.22-.87*work),-3.05,side*1.83,.55+.32*work,work*(.78+.17*Math.cos(time*13)),true)
  }
 }
 if(contacts.length){
  const g=view.g
  g.enable(g.BLEND);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);g.depthMask(false)
  for(let m of contacts)view.draw('contact',m)
  g.disable(g.BLEND);g.depthMask(true)
 }
}
