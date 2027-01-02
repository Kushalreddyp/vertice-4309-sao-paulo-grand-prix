'use strict';
const TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)), local=s=>s-Math.floor((s+2154.5)/4309)*4309;
// Championship identities and driver assignments live in grid.js.
const xyz=(x,y,z)=>[x,y,z], add=(a,b)=>a.map((n,i)=>n+b[i]), sub=(a,b)=>a.map((n,i)=>n-b[i]), norm=a=>{let n=Math.hypot(...a)||1;return a.map(x=>x/n)}, cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const matrix=(x,y,z,t)=>[...x,0,...y,0,...z,0,...t,1],move=(x=0,y=0,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1];
function rx(t){let c=Math.cos(t),s=Math.sin(t);return [1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]}
function ry(t){let c=Math.cos(t),s=Math.sin(t);return [c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]}
function rz(t){let c=Math.cos(t),s=Math.sin(t);return [c,s,0,0,-s,c,0,0,0,0,1,0,0,0,0,1]}
function mul2(a,b){let c=new Float32Array(16);for(let i=0;i<16;i++){let x=i%4,y=i-x;c[i]=a[x]*b[y]+a[4+x]*b[y+1]+a[8+x]*b[y+2]+a[12+x]*b[y+3]}return c}
const mul=(...a)=>a.reduce(mul2),point=(m,x=0,y=0,z=0)=>[0,1,2].map(i=>m[i]*x+m[4+i]*y+m[8+i]*z+m[12+i]);
function sample(s){
 s=(s%4309+4309)%4309;let a=12*Math.floor(s),b=(a+12)%sim.track.length,t=s%1,d=sim.track;
 let f=k=>d[a+k]+(d[b+k]-d[a+k])*t;
 let da=d[b+4]-d[a+4];return {x:f(0),y:f(1),z:f(2),w:f(3),a:d[a+4]+(da-Math.round(da/TAU)*TAU)*t,k:f(5),g:f(6),b:f(7),line:f(8)}
}
function road(s,d,h=0,theta=0,pitch=0,roll=0){
 const q=sample(s);return mul(move(q.x-d*Math.cos(q.a),q.y+h+d*q.b,q.z+d*Math.sin(q.a)),ry(q.a),rx(-Math.atan(q.g)),rz(-Math.atan(q.b)),ry(-theta),rx(pitch),rz(roll))
}
function camera(eye,target,up,aspect,fov){
 let z=norm(sub(target,eye)),x=norm(cross(up,z)),y=cross(z,x),f=1/Math.tan(fov/2);
 let view=[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1];
 return mul2([f/aspect,0,0,0,0,f,0,0,0,0,1.000044,1,0,0,-.100002,0],view)
}
const vs=`#version 300 es
precision highp float;
layout(location=0)in vec3 p;
layout(location=1)in vec4 n;
layout(location=2)in vec2 uv;
layout(location=3)in vec4 ink;
layout(location=4)in vec2 atlasUV;
layout(location=5)in vec3 sideAxis;
layout(location=6)in vec3 riseAxis;
layout(location=7)in vec3 forwardAxis;
layout(location=8)in vec3 anchor;
layout(location=9)in float variant;
uniform int instances;
uniform vec4 contact;
flat out float seed;
uniform vec3 teamPaint[3];uniform int entry;
out vec2 baked;
uniform mat4 vp,model;
uniform int passMode;
uniform vec4 env,detail,plane;
out vec3 W,N,P;
out vec2 T;
flat out vec3 C;
flat out int M;
void main(){
 if(passMode==1||passMode==4||passMode==6){
   vec2 q=vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.;
   vec3 f=vec3(vp[0][3],vp[1][3],vp[2][3]);
   vec3 x=vec3(vp[0][0],vp[1][0],vp[2][0]),y=vec3(vp[0][1],vp[1][1],vp[2][1]);
   // Remove off-axis projection before reconstructing the sky ray.
   vec2 shift=vec2(dot(f,x),dot(f,y));x-=f*shift.x;y-=f*shift.y;
   W=f+x*(q.x-shift.x)/dot(x,x)+y*(q.y-shift.y)/dot(y,y);
   if(passMode==4)W=reflect(W,plane.xyz);
   N=vec3(0,1,0);M=0;C=P=vec3(0.);T=vec2(0.);
   gl_Position=vec4(q,1.,1.);return;
 }
 M=int(ink.a*255.+.5);C=ink.bgr;P=p;seed=variant;
 if(M==39){gl_Position=vec4(2,2,2,1);return;}
 if(M==34||M==35){
   float amount=M==34?.19:.049;
   P.x+=amount*(1.-uv.y)*(sin(.81*env.z+anchor.x*.19)+.52*sin(1.75*env.z+anchor.z*.62))*(.77+env.y)/max(.1,length(sideAxis));
 }
 baked=atlasUV;
 if(entry>0){
   int slot=int(n.w+.5);
   if(slot>0&&slot<=3)C=teamPaint[slot-1];
 }
 if(M==15){float lift=1.-fract((uv.y*4096.-3456.)/80.);
   P.y+=lift*(.056+.06*sin(env.z*6.+floor(uv.x*16.)*12.+p.z*.3));}
 if(M==12||M==32){
   float gust=sin(.72*env.z+.31*p.x+.17*p.z)+.52*sin(2.06*env.z+p.y*.8+.67*p.z);
   float sway=M==12?.082*(1.-uv.y):.015*(1.-uv.y);
   P.xz+=vec2(.86,-.48)*sway*gust*(.69+.65*env.y);
 }
 if(M==26)P.z+=.09*sin(env.z*4.+p.z*2.)*uv.x;
 if(M==24)P.y-=detail.y*.12*abs(P.x);
 if(M==25&&abs(P.x)<.085&&P.z>.619)P.x*=.81+.30*smoothstep(.97,1.145,P.y);
 if((M==5||M==11||M==4)&&P.z< -1.8&&P.y>.62)P.y-=detail.x*(.12+.21*P.x);
 T=uv;
 ${gridDecalGLSL}
 if(instances==1){
   mat3 basis=mat3(sideAxis,riseAxis,forwardAxis);
   W=anchor+basis*P;
   N=normalize(basis*(n.xyz/vec3(dot(sideAxis,sideAxis),dot(riseAxis,riseAxis),dot(forwardAxis,forwardAxis))));
 }else{
   W=(model*vec4(P,1.)).xyz;N=mat3(model)*n.xyz;
 }

 if(entry>0&&M==14){
  int row=int(floor(uv.y*64.));
  if(row==16)T.y+=float(int(detail.w)-1)/64.;
  else if(row==32)T.y+=float(entry-1)/64.;
 }
 if(contact.w>0.){
   // Rotate the casing first, then flatten the patch in the road frame.
   float lift=dot(W-model[3].xyz,contact.xyz)+contact.w;
   float load=1.-smoothstep(0.,.084,lift);
   W+=contact.xyz*max(-lift,0.)+model[0].xyz*P.x*load*.071;
   N=mix(N,-contact.xyz,.62*(1.-smoothstep(.0,.019,lift)));
 }
 vec3 pos=W;
 if(passMode==5&&(M==37||M==38||M==43||M==44||M==1||M==19||M==13||M==14||M==15||M==2||M==32||M==8)){gl_Position=vec4(2,2,2,1);return;}
 if(passMode==2){
   if(M==1||M==19||M==13||M==2||M==44||M==8||M==37||M==38||M==43){gl_Position=vec4(2,2,2,1);return;}
   pos-=2.*plane.xyz*(dot(plane.xyz,W)+plane.w);
 }
 gl_Position=vp*vec4(pos,1.);
 if(M==14)gl_Position.z-=min(.00014,.000003*gl_Position.w);
}
`;
const fs=`#version 300 es
precision highp float;precision highp int;
uniform highp sampler2DArray scanMap;
uniform bool mapped,volumeReady,sceneHDR;
uniform sampler2D botany;
flat in float seed;
uniform vec4 towers[8];
uniform int tier;
uniform sampler2D atlas,mirror;
uniform vec3 eye;
uniform vec4 env,detail;
uniform vec4 footprint[6];
uniform float carHeight[6];
// Closest positive intersection in car-local metres. Ray test even when a wheel
// falls outside the planar reflection tile, but limit this to nearby wet pavement.
float shell(vec3 o,vec3 d,vec3 radius){
 o/=radius;d/=radius;
 float a=dot(d,d),b=dot(d,o),c=dot(o,o)-1.,disc=b*b-a*c;
 if(disc<=0.)return 1000.;
 float h=(-b-sqrt(disc))/a;
 return h>.027?h:1000.;
}
float carHit(vec3 p,vec3 ray){
 float nearest=1000.;
 for(int i=0;i<6;i++){
   vec4 fp=footprint[i];if(dot(fp.zw,fp.zw)<.4)break;
   vec2 k=p.xz-fp.xy;
   if(dot(k,k)>484.||dot(k,ray.xz)>2.7)continue;
   // All five ellipsoids fit inside a sphere with radius 2.8 m.
   vec3 delta=vec3(k.x,p.y-carHeight[i],k.y);
   float along=dot(delta,ray);
   if(dot(delta,delta)-along*along>7.84)continue;
   vec2 f=normalize(fp.zw),r=vec2(f.y,-f.x);
   vec3 q=vec3(dot(k,r),p.y-carHeight[i],dot(k,f));
   vec3 d=vec3(dot(ray.xz,r),ray.y,dot(ray.xz,f));
   nearest=min(nearest,shell(q-vec3(0,.38,0),d,vec3(.73,.32,2.24)));
   for(int j=0;j<4;j++){
    vec3 hub=vec3(j%2==0?.79:-.79,.35,j<2?1.85:-1.55);
    nearest=min(nearest,shell(q-hub,d,vec3(.207,.35,.35)));
   }
 }
 return nearest;
}
in vec3 W,N,P;
in vec2 T;
flat in vec3 C;
flat in int M;
out vec4 frag;
in vec2 baked;
uniform int entry;
uniform sampler2D weave,roughMap,normals,dash,probe,cloudHDR,tar,stormHDR;
uniform vec4 daylight,weather,lightDir;
float hash(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 v=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(v),hash(v+vec2(1,0)),f.x),mix(hash(v+vec2(0,1)),hash(v+1.),f.x),f.y);}
// Intersect sky rays and shadow rays with the same moving layer, in metres.
// Near the horizon a minimum slope caps the projection length.
vec2 cloudUV(vec3 from,vec3 dir){
 float h=max(75.,655.-from.y);
 return (from.xz+dir.xz*(h/max(.062,dir.y+.05))-vec2(.36,-1.)*lightDir.w*2.8)*.0041;
}
float cloudMass(vec2 q){return .67*noise(q)+.33*noise(q*2.16+vec2(-.63,.17));}
float cloudMask(float mass,float cover){return smoothstep(.667-.396*cover,.803-.38*cover,mass);}
vec3 environment(vec3 ray,float mip){
 vec2 uv=vec2(atan(ray.z,ray.x)/6.2831853+.5,asin(clamp(ray.y,-1.,1.))/3.1415926+.5);
 vec4 hdr=textureLod(probe,uv,mip);
 return hdr.rgb*hdr.a*16.;
}
uniform int passMode;
uniform vec4 climate,screen;
uniform int cameraMode;
uniform sampler2D sunDepth,landscape;
uniform mat4 sunFrame;
float visibility(vec3 pos,vec3 norm,float ndl){
 if(screen.w<.5||passMode!=0)return 1.;
 vec3 st=(sunFrame*vec4(pos+norm*.036,1.)).xyz*.5+.5;
 vec2 edge=min(st.xy,1.-st.xy);
 float weight=smoothstep(.005,.11,min(edge.x,edge.y));
 if(weight<.002||st.z>1.||st.z<0.)return 1.;
 float res=tier==0?2048.:tier==1?1280.:1024.;float bias=(.000092+.00023*(1.-ndl))*2048./res;
 float softness=1.+.83*climate.x+.37*daylight.y;
 vec2 p=st.xy*res-.5,f=fract(p);p=(floor(p)+.5)/2048.;
 float a=step(st.z-bias,texture(sunDepth,p).r);
 float b=step(st.z-bias,texture(sunDepth,p+vec2(1./2048.,0.)).r);
 float c=step(st.z-bias,texture(sunDepth,p+vec2(0.,1./2048.)).r);
 float d=step(st.z-bias,texture(sunDepth,p+1./2048.).r);
 float result=mix(mix(a,b,f.x),mix(c,d,f.x),f.y);
 if(screen.w>1.5){
  float extra=0.;
  for(int ix=0;ix<8;ix++){
   float angle=float(ix)*2.39996;
   vec2 off=vec2(cos(angle),sin(angle))*(.87+.147*float(ix))*softness/2048.;
   extra+=step(st.z-bias,texture(sunDepth,st.xy*res/2048.+off).r);
  }
  result=(result*4.+extra)/12.;
 }
 return mix(1.,result,weight);
}
uniform sampler2D surfaceMap,reflection;
uniform vec4 wakes[6],lamps[8];
vec3 skyLight(vec3 ray,vec3 L,float cloud,float dusk,float night,float rain){
 float hz=pow(clamp(1.-ray.y,0.,1.),4.);
 vec3 zenith=mix(mix(vec3(.043,.175,.44),vec3(.101,.269,.561),daylight.x),vec3(.145,.076,.197),dusk);
 vec3 horizon=mix(vec3(.72,.885,1.11),vec3(1.47,.484,.18),dusk);
 vec2 q=cloudUV(eye,ray);
 float mass=cloudMass(q);
 float f=.81*mass+noise(q*4.61)*.125+noise(q*10.76)*.065;
 // Fine erosion softens the edges without breaking up the moving shadow underneath.
 float wisps=noise(q*19.1+f*.87)*.63+noise(q*39.6)*.37;
 float density=smoothstep(.538-.353*cloud,.843-.37*cloud,.4*mass+.6*f+.126*(wisps-.5));
 float sunDot=clamp(dot(ray,L),0.,1.);
 vec3 vapor=mix(vec3(.47,.55,.67),vec3(1.58,1.56,1.46),1.-smoothstep(.34,.83,f));
 vapor*=mix(vec3(1),vec3(1.16,.562,.39),dusk)*(1.-.6*cloud);
 float toward=dot(ray,L);
 float lightSide=smoothstep(-.55,.91,toward);
 float clear=(1.-rain)*(1.-cloud*.88);
 vec3 air=mix(zenith,horizon,hz);
 air*=mix(vec3(.69,.81,1.05),vec3(1.13,1.03,.96),lightSide);
 vapor*=.85+.29*smoothstep(-.14,.12,mass-cloudMass(q+L.xz*.29));
 vec3 col=mix(air,vapor,density);
 col+=vec3(1.68,1.13,.67)*(pow(sunDot,22.)*.17+pow(sunDot,546.)*.48+smoothstep(.99977,.99994,sunDot)*9.)*(1.-density*.88)*clear;
 col=mix(col,vec3(.231,.285,.361)*(.33+f*.83+hz*.29),rain);
 col*=mix(vec3(1.),mix(vec3(.897,.925,.975),vec3(.715,.807,.949),rain),daylight.w);
 col+=dusk*vec3(.127,.048,.012)*rain*hz;
 vec3 dark=mix(vec3(.001,.004,.017),vec3(.052,.064,.098),hz)*(.62+f*.47);
 dark=mix(dark,vec3(.053,.067,.101)*(.56+.71*f),.81*density);
 dark=mix(dark,vec3(.041,.054,.078)*(.59+f*.71+hz*.31),rain);
 float moon=clamp(dot(ray,normalize(vec3(-.39,.267,1.))),0.,1.);
 dark+=vec3(.69,.795,1.)*(1.-density)*(1.-rain)*(.052*pow(moon,120.)+.6*smoothstep(.99994,.99998,moon));
 col=mix(col,vec3(.335,.385,.457)*(.51+f*.72+hz*.29),smoothstep(.56,.91,cloud)*.72);
 // The HDR panorama is stored with sqrt encoding over [0,8] in linear light.
 // High cloud deck moves at a different angular rate. Keep the sun out of its texture transform.
 vec3 dome=normalize(ray+vec3(.042*sin(lightDir.w*.004),0.,.029*sin(lightDir.w*.006))*max(ray.y,0.));
 vec2 at=vec2(atan(dome.z,dome.x)/6.2831853+.5+lightDir.w*.00029,.5-asin(clamp(dome.y,-1.,1.))/3.1415926);
 vec3 sky=textureLod(cloudHDR,at,.18).rgb;sky=sky*sky*8.;
 float blend=smoothstep(.015,.145,ray.y)*(.81+.11*cloud);
 vec3 storm=textureLod(stormHDR,at,.13).rgb;
 storm=storm*storm*8.*vec3(.563,.579,.611);
 sky=mix(sky,storm,smoothstep(.27,.85,cloud));
 blend=mix(blend,.88,smoothstep(.55,.96,cloud)*smoothstep(.004,.071,ray.y));
 sky*=mix(vec3(1.04),vec3(1.32,.61,.36),dusk)*(1.-rain*.33);
 sky*=mix(vec3(.76,.86,1.03),vec3(1.08,1.04,.964),lightSide);
 col=mix(col,sky,blend*(1.-pow(sunDot,154.))*(1.-.26*density));
 col+=mix(vec3(.48,.409,.295),vec3(.86,.328,.091),dusk)*clear*pow(sunDot,8.)*(1.-.74*density)*.63;
 col*=1.-.12*clear*smoothstep(.18,.9,-toward);
 float rim=4.*density*(1.-density)*(.42+.58*wisps);
 col+=vec3(1.,.875,.681)*rim*pow(sunDot,12.)*clear*.175;
 col=mix(col,vec3(.695,.789,.893),.13*hz*(1.-dusk)*(1.-rain));
 dark+=min(sky,vec3(.91))*.021;
 vec3 skyBase=mix(col,dark,night);
 if(volumeReady&&ray.y>.006){
   vec2 coord=vec2(atan(ray.z,ray.x)/6.2831853+.5,asin(clamp(ray.y,-1.,1.))/3.1415926+.5);
   vec4 layer=textureLod(scanMap,vec3((.5+coord*vec2(383.,191.))/1024.,9.),0.);
   vec3 energy=layer.rgb*layer.rgb*4.;
   skyBase=mix(skyBase,skyBase*layer.a+energy,.64*smoothstep(.006,.14,ray.y));
 }
 return skyBase;
}
vec3 film(vec3 c){
 if(sceneHDR&&(passMode==0||passMode==1))return sqrt(max(vec3(0.),c*weather.x));
 c=max(vec3(0),c*weather.x-.003);return pow(clamp(c*(2.51*c+.03)/(c*(2.43*c+.59)+.14),0.,1.),vec3(.45455));
}
// Integrate two wind-advected storm layers along each sightline, including
// the horizon. World anchors keep distant curtains fixed through camera cuts.
float stormCover(vec3 origin,vec3 dir,float range,float t,float drift){
 float reach=min(range,460.);
 vec3 nearPoint=origin+dir*min(reach*.68,76.);
 vec3 farPoint=origin+dir*reach*.83;
 vec2 wind=vec2(.72,.30)*drift;
 vec2 a=nearPoint.xz-wind+nearPoint.y*vec2(.19,.06);
 vec2 b=farPoint.xz-wind+farPoint.y*vec2(.19,.06);
 float front=noise(b*.014)+.54*noise(a*.043);
 float veil=noise((a+b)*.084+vec2(.02,.048)*t);
 float mist=mix(.45,1.,smoothstep(.27,1.36,front))+.21*veil;
 float opacity=1.-exp(-reach*.0043);
 return mist*opacity*(1.-.78*smoothstep(.04,.55,dir.y));
}
vec3 atmosphereScatter(vec3 col,float dist,float night,vec3 dir){
 vec2 uv=gl_FragCoord.xy/screen.xy;
 if(passMode!=0&&passMode!=1)return col;
 if(night>.5){
   for(int j=0;j<8;j++){
    vec4 l=lamps[j];if(l.z<=0.)break;
    if(dist<l.z-2.)continue;
    vec2 delta=(uv-l.xy)*vec2(screen.x/screen.y,1.);
    float power=1./(1.+dot(delta,delta)*l.w);
     vec2 beam=delta*l.z;
     if(abs(beam.x)>6.||beam.y>3.3||beam.y< -15.)continue;
     float cone=exp(-abs(beam.x)*1.7/(.58+abs(beam.y)*.42))*
                smoothstep(-12.,-1.,beam.y)*(1.-smoothstep(-.9,.4,beam.y));
     col+=vec3(.136,.146,.15)*cone*(.25+env.y*.68);
    col+=vec3(.49,.576,.693)*power*power*(.62+env.y*1.1);
   }
 }
 if(env.x>.08&&dist>1.2&&passMode==0){
  for(int j=0;j<6;j++){
   vec4 wake=wakes[j];if(wake.z<.1)break;
   vec2 offset=(uv-wake.xy)*vec2(screen.x/screen.y,1.)*wake.z;
   if(abs(offset.x)>4.65||abs(offset.y)>3.4)continue;
   float fog=smoothstep(.72,1.08,dist/max(wake.z,1.));
   vec2 plume=vec2(abs(offset.x)-.735,offset.y-.6);
   float mist=(.47*exp(-dot(plume,plume)*.89)+.26*exp(-dot(offset,offset)*.15))*wake.w;
   float roll=noise(offset*1.95-env.z*vec2(.32,2.9))+.48*noise(offset*5.87-env.z*3.18);
   col=mix(col,vec3(.41,.488,.562)*(1.-.72*night),clamp(mist*fog*(.39+roll*.89)*mix(.24,.9,smoothstep(5.8,10.,wake.z)),0.,.55));
  }
 }
 if(env.y>.009&&dist>3.){
   float veil=stormCover(eye,dir,dist,env.z,lightDir.w)*env.y;
   if(tier==0&&dist>10.&&abs(dir.y)<.26){
     // Four strata along the ray, denser in hollows and backlit in spray.
     float mass=0.;
     for(int stepID=0;stepID<4;stepID++){
       vec3 p=eye+dir*(float(stepID)+.5)*min(dist,170.)*.25;
       float fall=exp(-max(0.,p.y-eye.y+.73)*.41);
       mass+=fall*noise(p.xz*.063+vec2(-.03,.07)*lightDir.w);
     }
     veil+=env.y*mass*.14*(1.-exp(-dist*.015));
   }
   vec3 scatter=mix(vec3(.36,.408,.45),vec3(.047,.065,.097),night);
   col=mix(col,scatter,veil*.36);
 }

 if((env.y>.03||night>.5)&&dist>8.){
   vec2 field=eye.xz+dir.xz*min(dist*.51,54.)+env.z*vec2(-1.35,.53);
   float ribbon=.54*noise(field*.041)+.46*noise(field*.114);
   float low=exp(-pow(abs(dir.y+.014)*10.,2.))*smoothstep(9.,97.,dist);
   float foggy=low*smoothstep(.2,.76,ribbon)*(.09*night*climate.x+.094*env.y);
   col=mix(col,mix(vec3(.44,.46,.49),vec3(.097,.106,.119),night),foggy);
 }
 return col;
}
vec2 foliageUV(){
 float index=floor(seed);
 return .5*(vec2(mod(index,2.),floor(index*.5))+.006+.988*T);
}
void main(){
 if(passMode==5){if(M==34&&texture(botany,foliageUV(),-.3).a<.44)discard;if(M==12&&texture(landscape,T*.5+.5,-.65).b<.298)discard;frag=vec4(0.);return;}
 float wet=env.x,rain=env.y,time=env.z,night=daylight.z,sunset=daylight.y;
 vec3 light=lightDir.xyz;
 if(passMode==2||passMode==3){
   // Reduced shading for mirrors, including leaf cutouts and night emitters.
   vec3 base=C*C;
   if(M==34){
    vec4 leaf=texture(botany,foliageUV(),-.4);
    if(leaf.a<.34)discard;base=leaf.rgb*leaf.rgb*vec3(.35,.42,.28);
   }
   if(M==12&&texture(landscape,T*.5+.5).b<.25)discard;
   if(M==27||M==14||M==15){vec3 signColour=texture(atlas,T).rgb;base*=signColour*signColour;}
   float lum=.26+.48*abs(dot(normalize(N),light))+.17*abs(N.y);
   vec3 shaded=base*lum*(1.-night*.79);
   if(M==7)shaded+=vec3(3.,.021,.004)*max(wet,night);
   if(M==41||M==21||M==29)shaded+=vec3(1.,.98,.925)*night*4.;
   if(M==1)shaded=vec3(.091-.045*wet)*(1.-.56*night);
   float fog=1.-exp(-length(eye-W)*weather.y);
   frag=vec4(film(mix(shaded,mix(vec3(.41,.5,.56),vec3(.028,.039,.066),night),fog)),0.);
   return;
 }
 if(passMode==6){
   vec2 t=(gl_FragCoord.xy/vec2(384.,192.)-.5)*vec2(6.2831853,3.1415926);
   vec3 ray=vec3(cos(t.x)*cos(t.y),sin(t.y),sin(t.x)*cos(t.y));
   vec3 hdr=skyLight(ray,light,climate.x,sunset,night,rain);
   hdr=mix(vec3(.047,.052,.062)*(.98-.81*night),hdr,smoothstep(-.09,.035,ray.y));
   float k=clamp(ceil(max(max(hdr.r,hdr.g),hdr.b)*15.9375)/255.,.003922,1.);
   frag=vec4(hdr/(16.*k),k);return;
 }
 if(passMode==1||passMode==4){
   vec3 ray=normalize(W);
   vec3 sky;
   if(passMode==4||tier>0){
      sky=environment(ray,.0);
      float disk=smoothstep(.99979,.99995,dot(ray,light));
      sky+=vec3(3.1,2.31,1.35)*disk*(1.-climate.x)*(1.-night);
   }else sky=skyLight(ray,light,climate.x,sunset,night,rain);
   frag=vec4(film(passMode==1?atmosphereScatter(sky,500.,night,normalize(W)):sky),(.13+sunset*.28)*(1.-night)*(1.-rain)*(1.-climate.x)*smoothstep(.964,1.,dot(normalize(W),light)));return;
 }

 vec4 guide=vec4(0.);
 vec3 v=eye-W;float dist=length(v);v=normalize(v);vec3 n=normalize(N);if(dot(n,v)<0.)n=-n;
 vec3 c=C*C;
 if(M==10&&entry>0){
   float stitch=smoothstep(.81,.97,sin(226.*P.y))*smoothstep(.034,.046,abs(P.z));
   c=mix(c*.38,vec3(.006,.009,.016),.64)+.012*stitch;
   if(C.g>.74&&C.b>.74)c+=.19;
 }
 if(M==10&&entry==0){
    c=mix(c,vec3(.004,.007,.016),.22+.58*(1.-smoothstep(.61,1.07,P.y)));
    float crease=sin(P.y*96.+P.x*21.+3.*sin(48.*P.z))*sin(18.*P.y+P.z*10.);
    c*=.841+.082*noise(P.xy*79.)+.19*crease;
    n=normalize(n+vec3(.064*crease,.048*sin(P.y*32.),-.09*crease));
 }
 float transmission=0.,shine=.018,glow=0.,oc=1.;vec3 addLight=vec3(0.);

 if(M==34){
   vec4 leaf=texture(botany,foliageUV(),-.35);
   if(leaf.a<.36)discard;
   if(tier>0&&dist>61.){
     float high=smoothstep(.05,.89,1.-T.y),f=fract(seed);
     vec3 canopy=leaf.rgb*leaf.rgb*mix(vec3(.144,.207,.139),vec3(.36,.42,.281),f);
     canopy*=mix(.31,1.27,high)*(1.-.24*rain);
     canopy*=mix(vec3(.9,.97,1.),vec3(1.35,.85,.44),sunset)*(1.-.89*night);
     float range=dist*(weather.y+.00051+.00139*rain);
     vec3 skyFog=mix(mix(vec3(.378,.46,.56),vec3(.185,.224,.254),rain),vec3(.024,.034,.052),night);
     skyFog=mix(skyFog,vec3(.745,.394,.189),sunset*(1.-rain));
     frag=vec4(film(mix(canopy,skyFog,1.-exp(-range*range))),0.);
     return;
   }
   float depth=textureLod(botany,foliageUV(),4.).a;
   float warmth=fract(seed);
   float pine=1.-step(2.,seed);
   c=leaf.rgb*leaf.rgb*mix(vec3(.45,.50,.465),vec3(.225,.33,.315),pine);
   c*=mix(vec3(.61,.78,.68),vec3(1.28,1.04,.82),warmth);
   c*=mix(.17,1.,smoothstep(-.1,.87,1.-T.y))*(1.-wet*.28);
   n=normalize(vec3(n.x,.25+leaf.g*.61,n.z)+vec3(.35,.4,-.42)*(leaf.g-.41));
   float facing=max(dot(light,-v),0.);
   transmission=(.31+.89*(1.-depth))*(.26+.74*leaf.g)*
     (.19+.83*pow(facing,5.)+2.44*pow(facing,24.))*(1.-.58*pine);
   shine=.001+.002*wet;
 
   // Lightweight two-sided scattering for the forest. Higher LODs use
   // the same depth map as the road to retain individual canopy gaps.
   float masked=dist<61.&&tier<2?visibility(W,n,max(dot(n,light),0.)):1.;
   float back=(1.-.91*climate.x)*(.2+.8*masked);
   float tint=.55+.45*max(dot(light,n),0.);
   vec3 colour=c*(vec3(.46,.52,.57)+back*(vec3(.53,.52,.47)*tint+vec3(1.3,1.16,.69)*transmission)*mix(vec3(1.),vec3(1.39,.67,.225),sunset));
   if(night>.001){
     float localLight=0.;
     for(int i=0;i<8;i++){
       vec3 d=towers[i].xyz-W;
       float spot=max(0.,1.-dot(d,d)*.0028);
       localLight+=spot*spot*smoothstep(-.4,4.7,d.y);
     }
     colour=mix(colour,c*(vec3( .09,.118,.133)+min(localLight,.87)),night);
   }
   float L=dot(colour,vec3(.26,.65,.09));
   colour=mix(colour,vec3(L*.97,L,L*.877),.43);
   vec3 haze=mix(mix(vec3(.46,.53,.635),vec3(.209,.251,.266),rain),vec3(.021,.028,.04),night);
   haze=mix(haze,vec3(.91,.464,.219),sunset*(1.-rain));
   float D=dist*(weather.y+.00047+.0016*rain);
   colour=mix(colour,haze,1.-exp(-D*D));
   if(night>.5&&passMode==0){
     vec2 uv=gl_FragCoord.xy/screen.xy;
     for(int i=0;i<8;i++){
       vec4 l=lamps[i];if(l.z<=0.)break;
       if(dist<l.z-2.)continue;
       vec2 d=(uv-l.xy)*vec2(screen.x/screen.y,1.);
       float spot=1./(1.+dot(d,d)*l.w);
       float shaft=exp(-abs(d.x)*l.z*1.3/(.63+abs(d.y)*l.z*.4))*smoothstep(-10.,-1.3,d.y*l.z)*(1.-smoothstep(-.74,.4,d.y*l.z));
       colour+=(vec3(.56,.61,.66)*spot*spot+vec3(.132,.145,.15)*shaft)*(.28+.8*rain);
     }
   }
   frag=vec4(film(colour),0.);return;
 }

 // Direct rays soften under passing clouds. Diffuse skylight remains.
 float coverHere=night>.99?0.:cloudMask(cloudMass(cloudUV(W,light)),climate.x);
 float sunVis=visibility(W,n,max(0.,dot(n,light)));
 float direct=sunVis*(1.-.69*coverHere);
 vec3 sun=mix(mix(vec3(1.14,1.105,1.035),vec3(1.33,1.021,.72),daylight.w),vec3(1.67,.602,.197),sunset);
 if(M==1||M==19||M==37||M==43){
   vec2 q=W.xz;float a=noise(q*1.7),b=hash(floor(q*114.));
   float along=T.y+(M==1?floor(C.b*255.+.5)*256.:0.);
   vec4 roadState=texture(surfaceMap,vec2((T.x*.68+6.)/12.,(along/5.+.5)/862.));
   float lineDist=T.x-(roadState.g*16.-8.),path=abs(lineDist);
   float rubberWave=.077*noise(vec2(along*.12,3.))+.082*sin(along*.062);
   float groove=exp(-8.*abs(path-.807-rubberWave));
   float trail=exp(-28.*abs(path-1.03+.16*sin(along*.052)))+.57*exp(-18.*abs(path-.64-rubberWave));
   float rubber=(1.-smoothstep(1.64,4.58,path))*.34+.26*groove+.16*trail;
   float patches=noise(q*.45)*.39+noise(q*.124)*.26;
   float streak=noise(vec2(T.x*3.7,along*.143));
   if(M==1){
      wet=roadState.r;c=vec3(.121,.121,.118);
      float brakes=smoothstep(.014,.142,roadState.b-roadState.a);
      float chatter=sin(along*21.+noise(q*2.4)*2.)+.44*sin(along*53.);
      n=normalize(n+vec3(.004,.0,.012)*brakes*chatter*exp(-path*path*.16));
      c*=1.-.16*brakes*groove;
   }else{
     rubber=.02;
     if(M==37||M==43){
       float y=mod(floor(T.y),2.);
       float stone=texture(tar,q*.6).r;
       float erosion=.41*noise(q*8.)+.31*noise(q*32.)+.22*stone+.13*noise(q*1.2);
       float chip=smoothstep(.635,.746,erosion+.09*abs(T.x-.5));
       float gap=smoothstep(.487,.5,abs(fract(T.y)-.5));
       c=mix(vec3(.289,.037,.027),vec3(.553,.552,.51),y);
       c=mix(c,vec3(.138,.122,.102),chip)*(.81+.29*stone-.37*gap);
       c*=1.-.23*smoothstep(.57,.79,noise(vec2(T.x*21.,T.y*.57)))-.26*wet;
       n=normalize(n+vec3(.045*chip,0.,.051*gap));
     }else c*=.7-.27*wet;
   }
   float depression=wet>0.?(.54*noise(q*.86)+.3*noise(q*.26)+.16*noise(q*4.1)):0.;
   float laneWater=wet;
   if(M==1){
     // Rain drains from the higher side of a bank. Follow the evolving wheel
     // tracks in the simulation with a slower reservoir in the surface voids.
     float downhill=clamp(-n.x*.5-n.z*.5,-.1,.1);
     laneWater=mix(wet,clamp(wet+.61*(depression-.45)+downhill-.17*rubber,0.,1.),wet*(1.-.53*wet));
   }
   float waterTable=laneWater*.66+depression*.79+.083*streak-.31*rubber-.416;
   float pool=smoothstep(.038,.32,wet)*smoothstep(.225,.36,waterTable);
   wet*=mix(1.,.74,.8*rubber*(1.-pool));
   float nearRoad=1.-smoothstep(3.,31.,dist);
   float stone=noise(q*33.);
   c*=(.64+.22*a+.16*patches+.24*streak+(.48*(b-.5)+.334*(stone-.5))*nearRoad);
   if(M==1){
     c*=(1.-rubber)*(1.-.49*wet-.21*pool);
     c*=1.-.44*nearRoad*smoothstep(3.,6.5,path)*step(.86,stone);
     c*=1.-.15*smoothstep(.84,.97,noise(vec2(lineDist*12.,along*.19)));
     if(climate.z>.5&&dist<112.&&passMode==0){
       float press=clamp((climate.y-roadState.b*100.+2.7)/6.2,0.,1.);
       float slow=clamp((roadState.b-roadState.a)*32.,0.,1.);
       float aa=max(.025,fwidth(lineDist)*.67);
       float pulse=1.-smoothstep(.247,.366,abs(fract(along/4.+path*.51)-.5));
       guide.rgb=mix(mix(vec3(.015,.65,.282),vec3(1.,.52,.018),slow),vec3(1.,.026,.004),press);
       guide.a=(1.-smoothstep(.265-aa,.265+aa,path))*(.127+.493*pulse)*(1.-smoothstep(72.,112.,dist));
     }
   }
   float ring=0.;vec2 ripple=vec2(0);
   if(dist<(tier==0?28.:17.)&&rain>.01){
    // Skew and displace impact centers. The radius stays inside each cell.
    vec2 tile=mat2(.82,.572,-.572,.82)*q*4.51;
    tile+=.49*vec2(noise(q*2.36),noise(q*1.73+7.51));
    vec2 id=floor(tile);
    float phase=time*(1.43+1.57*hash(id+6.4))+hash(id);
    vec2 event=id+floor(phase)*vec2(3.4,8.5);
    float size=.113+.176*hash(event+16.71);
    vec2 delta=fract(tile)-.5+(.89-2.*size)*(vec2(hash(event),hash(event+9.7))-.5);
    float age=fract(phase),radius=length(delta);
    float pulse=radius-size*sqrt(age);
    float impact=step(hash(event+5.4),rain*.71)*(1.-smoothstep(6.,21.,dist));
    float crown=exp(-radius*22.-age*16.)*impact;
    float arc=.31+.69*smoothstep(-.16,.09,delta.x+.7*delta.y);
    ring=exp(-abs(pulse)*47.)*(1.-age)*(1.-age)*impact*arc;
    ripple=delta/max(.02,radius)*ring*sin(pulse*93.)*.125;
    addLight+=vec3(.092,.116,.132)*(ring*pool+2.2*crown)*(1.-.7*night);
   }
   ripple+=vec2(stone-.5,b-.5)*nearRoad*mix(.132,.026,pool);
   n=normalize(n+vec3(ripple.x,0,ripple.y));
   float graze=pow(1.-clamp(dot(n,v),0.,1.),3.);
   vec4 grit=texture(tar,q*.234);
   // Break the repeating macadam tile and vary roughness with binder and chip size.
   vec2 twist=mat2(.8,.6,-.6,.8)*q;
   vec4 chip=texture(tar,twist*.557);
   grit.r=mix(grit.r,chip.r,.25+.24*a);
   grit.gb+=mat2(.8,-.6,.6,.8)*(chip.gb-.5)*.43;
   if(M==1){
     float joint=abs(fract((T.x+.012*noise(q*.73))/3.63+.5)-.5)*3.63;
     float seam=1.-smoothstep(.006,.019+min(.045,fwidth(T.x)),joint);
     float mineral=smoothstep(.54,.74,chip.r);
     c*=1.+nearRoad*(.19*mineral-.14*seam*(.42+.58*a));
     c*=1.-.12*exp(-11.*abs(path-.835))*(.53+.47*streak);
     c*=1.-.36*nearRoad*smoothstep(2.6,5.7,path)*smoothstep(.78,.93,noise(vec2(T.x*46.,along*19.)));
   }
   float roughness=mix(.79-.31*wet-.2*rubber,.053,pool);
   roughness=clamp(roughness+(grit.a-.77)*.29*(1.-pool),.05,.85);
   c*=clamp(.38+1.74*grit.r,.56,1.59);
   n=normalize(n+vec3(grit.g-.5,0.,grit.b-.5)*(.36-.28*pool));
   float dielectric=.023+.977*pow(1.-max(0.,dot(v,n)),5.);
   shine=.002+.008*pool;
   vec3 H=normalize(v+light);
   float nh=max(dot(H,n),0.),rough4=pow(roughness,4.);
   float den=(nh*nh*(rough4-1.)+1.);
   float spec=rough4/max(.000006,3.14159*den*den);
   addLight+=direct*sun*min(2.,spec*dielectric*.34)*max(0.,dot(n,light))*(1.-night)*(1.-climate.x);
   if(wet>.035){
     vec3 reflectionColor=environment(reflect(-v,n),roughness*5.);
     if(screen.z>.5&&passMode==0){
       vec2 warp=(vec2((a-.5)*.007,(patches-.32)*.016)+ripple*.26+.044*(grit.gb-.5))*(1.37-.82*pool);
       vec2 at=clamp(gl_FragCoord.xy/screen.xy+warp,.003,.997);
       reflectionColor=mix(reflectionColor,pow(texture(reflection,(tier==0?1.:tier==1?.5:.3333333)*at).rgb,vec3(2.2))*.79,.98-.26*roughness);
     }
     if(passMode==0&&screen.z>.5&&pool>.32&&dist<(tier==0?37.:18.)){
       float hit=carHit(W+n*.025,reflect(-v,n));
       reflectionColor=mix(reflectionColor,reflectionColor*.43+vec3(.012,.016,.019),
         (1.-smoothstep(4.,18.,hit))*pool*(1.-smoothstep(24.,37.,dist)));
     }
     float filmDepth=mix(laneWater*.29,sqrt(laneWater),pool);
      addLight+=reflectionColor*filmDepth*(.097+.206*graze+.27*dielectric)*(.65+.36*a+.43*(stone-.5)+.22*(b-.5));
      if(sunset>.01)addLight+=sun*filmDepth*.69*pow(max(0.,dot(reflect(-v,n),light)),135.)*(.29+.71*direct)*(1.-rain);
   }
   if(M==1){
     // Inferior mirage only on distant, grazing road fragments. The lens pass
     // adds small turbulent displacement over this reflected horizon.
     float heat=weather.w*(1.-smoothstep(.1,.53,climate.x))*(1.-smoothstep(.02,.19,wet));
     if(heat>.01&&dist>52.&&passMode==0){
       float shimmer=noise(vec2(q.x*.33+time*.52,q.y*.83-time*1.16));
       float air=heat*smoothstep(52.,128.,dist)*(1.-smoothstep(.018,.072,abs(dot(n,v))))*shimmer;
       addLight+=air*vec3(.176,.228,.285);
     }
     float beam=.5+.5*cos(along*.17453);
     addLight+=night*c*.085*pow(beam,5.);
     if(T.x>9.65&&T.x<16.78&&abs(along-${pitLayout.exit.toFixed(1)})<.22)c=mix(c,vec3(.95,.95,.93),.93);
     float pitShade=1.-smoothstep(215.,287.,min(along,4309.-along));
     oc*=1.-.23*pitShade*smoothstep(1.,7.,abs(T.x))*(1.-night);
   }
   for(int i=0;i<6;i++){
    vec4 foot=footprint[i];if(dot(foot.zw,foot.zw)<.4)break;
    vec2 k=q-foot.xy;if(dot(k,k)>165.)continue;
     if(wet>.09||night>.5){
       vec3 emitter=vec3(foot.x-2.28*foot.z,carHeight[i]+.31,foot.y-2.28*foot.w);
       vec3 fromGround=emitter-W;
       float height=max(.11,dot(fromGround,n));
       vec3 expected=W-v*(height/max(.024,dot(v,n)));
       vec2 raymiss=expected.xz-emitter.xz;
       vec2 side=normalize(vec2(v.z,-v.x));
       float jitter=.35*(grit.r-.36)+.26*(stone-.5);
       float sideMiss=dot(raymiss,side)+jitter;
       float lane=dot(raymiss,v.xz);
       float echo=exp(-sideMiss*sideMiss*41.-abs(lane)*.46);
       float halo=exp(-sideMiss*sideMiss*6.-abs(lane)*.38);
       float flash=.54+.46*smoothstep(-.21,.17,sin(time*9.2+emitter.z*.05));
       addLight+=vec3(1.,.005,.0002)*flash*(echo*.53+halo*.104)*(.044*night+wet*(.36+.64*pool))*(.3+.75*stone);
     }
     if(dot(k,k)>28.)continue;
    vec2 r=vec2(abs(dot(k,foot.wz*vec2(1,-1))),dot(k,foot.zw));
    vec2 u=max(abs(r-vec2(0,.13))-vec2(.56,1.79),vec2(0))*vec2(2.25,1.42);
    vec2 h=vec2(r.x-.8,min(abs(r.y-1.85),abs(r.y+1.55)))*vec2(4.,3.);
    oc*=(1.-.84*exp(-dot(u,u)))*(1.-.92*exp(-dot(h,h)));
    addLight+=vec3(.096,.0008,.0002)*pool*exp(-r.x*r.x*24.-abs(r.y+2.7)*2.19)*(.56+.44*sin(time*10.+foot.x));
   }
   addLight+=vec3(.015,.018,.022)*pool*pow(1.-abs(dot(n,v)),3.)*(.6+.4*a)*(1.-night*.8);
 }else if(M==2||M==8){
   vec2 q=W.xz;
   float nearT=1.-smoothstep(6.,44.,dist);
   if(M==2){
     // Change scale and bearing between the blade bed and the erosion field.
     vec2 bed=q*.33;
     vec2 earth=vec2(q.x*.8-q.y*.6,q.y*.8+q.x*.6)*.59;
     float blade=texture(landscape,bed).r,height=texture(landscape,earth).g;
     float tufts=noise(q*3.15),wear=noise(q*.32+tufts*.16);
     float cut=.5+.5*sin(q.x*1.07+q.y*.394);
     float shoulder=1.-smoothstep(0.,.18,T.x);
     float eroded=.51*wear+.22*noise(q*1.4)+.15*noise(q*.095)+.12*height;
     float mud=smoothstep(.582,.713,eroded+.124*shoulder+.048*wet+.102*(.5-blade));
     float vein=abs(fract(noise(earth*1.55+.057*height)*4.35)-.5);
     float root=(1.-smoothstep(.023,.078,vein))*(1.-smoothstep(.17,.48,wear))+.48*(1.-smoothstep(.014,.038,vein));
     float pebble=smoothstep(.69,.87,texture(landscape,q*1.81).g);
     mud=clamp(mud+.27*pebble,0.,1.);
     float water=wet*mud*(1.-smoothstep(.29,.58,height));
     vec3 sod=mix(c,vec3(.183,.163,.064),smoothstep(.54,.85,noise(q*.213))*.58);
     sod*=vec3(.96,.91,.84)*(.64+.28*tufts+.16*cut+.16*noise(q*.092))*(.46+1.22*blade)*(1.-.26*wet);
     vec3 loam=mix(vec3(.082,.04,.018),vec3(.256,.147,.076),height);
     loam*=.61+.76*height+.24*(tufts-.5);
     loam+=vec3(.13,.108,.084)*smoothstep(.72,.9,height);
     sod*=vec3(.78,.73,.64);
     loam=mix(loam,vec3(.12,.086,.05),clamp(root,0.,1.));
     loam+=.12*pebble;
     c=mix(sod,loam*(1.-.57*wet),mud);
     vec2 fineSlope=vec2(0.);
     if(mapped&&nearT>.001){
       vec2 sodUV=q/2.51,clayUV=earth*1.304;
       vec3 s=texture(scanMap,vec3(sodUV,0.)).rgb;
       vec3 m=texture(scanMap,vec3(clayUV,3.)).rgb;
       vec3 arm=mix(texture(scanMap,vec3(sodUV,2.)).rgb,texture(scanMap,vec3(clayUV,5.)).rgb,mud);
       fineSlope=mix(texture(scanMap,vec3(sodUV,1.)).xy,texture(scanMap,vec3(clayUV,4.)).xy,mud)-.5;
       vec3 bedColor=mix(s*s*vec3(.87,.94,.71)*(1.-wet*.29),m*m*(1.-wet*.5),mud);
       c=mix(c,bedColor*(.44+.56*arm.r),.76*nearT);
       water=clamp(water+wet*mud*(1.-arm.r)*.35,0.,1.);
       shine+=nearT*(1.-arm.g)*.019;
     }
     if(screen.z>.5&&passMode==0&&water>.035){
       vec2 st=gl_FragCoord.xy/screen.xy+vec2(.0013*tufts,.006*(height-.43));
       addLight+=water*pow(texture(reflection,(tier==0?1.:tier==1?.5:.3333333)*st).rgb,vec3(2.2))*.34;
     }
     // Finite differences of the actual height samples preserve consistent
     // illumination across banks and bends, including the edge of a puddle.
     vec2 slope=height-vec2(textureOffset(landscape,earth,ivec2(2,0)).g,textureOffset(landscape,earth,ivec2(0,2)).g);
     slope=vec2(.8*slope.x+.6*slope.y,.8*slope.y-.6*slope.x);
     vec2 bump=mix(vec2(blade-.46,tufts-.5)*.7,slope*1.36,mud)*(1.-water);
     bump+=fineSlope*(1.-water)*.91;n=normalize(n+nearT*vec3(bump.x,0.,bump.y));
     shine=.003+.55*shine+.011*mud*wet+.094*water;
   }else{
     vec2 tile=mat2(.8,.6,-.6,.8)*q*23.,id=floor(tile),f=fract(tile)-.5;
     f+=.22*(vec2(hash(id+2.3),hash(id+5.7))-.5);
     f.x*=.76+hash(id+9.4)*.55;
     float size=.3+.23*hash(id);
     float pebble=1.-smoothstep(.15,size+.13,length(f));
     float groove=sin((T.x+.12*noise(q*.061))*66.);
     c*=(.81+.31*noise(q*.74)+nearT*(.29*(pebble-.5)+.19*groove+.27*(hash(id)-.5)))*(1.-wet*.38);
     n=normalize(n+vec3(f.x,0.,f.y)*pebble*nearT);
   }
   if(M==8)shine=.003;}
 else if(M==12){
   vec2 leafUV=T*.5+.5;
   float leaf=texture(landscape,leafUV,-.94).b;
   if(leaf<.215)discard;
   float density=textureLod(landscape,leafUV,5.).b;
   float fringe=1.-smoothstep(.21,.74,density);
   float veins=smoothstep(.28,.65,leaf);
   float crown=clamp(.58-.48*T.y+.28*fringe,0.,1.);
   vec3 tangent=normalize(vec3(n.z,0.,-n.x));
   n=normalize(n*.34+tangent*(T.x+.68*(leaf-.6))+vec3(0.,.54-.71*T.y,0.));
   c*=mix(vec3(.52,.59,.47),vec3(1.62,1.48,1.01),crown)*(.43+.86*leaf);
   c*=.68+.62*noise(W.xz*3.4+W.y*2.4);
   // A leaf transmits most strongly opposite the incident light. Opaque
   // midribs and dense, overlapping foliage extinguish the forward lobe.
   float back=max(0.,dot(-v,light));
   float through=.14+.86*max(0.,dot(-n,light));
   transmission=veins*(.23+.77*fringe)*(.25+.75*crown)*
      (.46*through+1.76*pow(back,4.)+2.46*pow(back,17.))*(1.-.32*wet);
   shine=.0018+.006*wet;
 }
 else if(M==32){
   float tip=1.-T.y;
   float st=T.x*21.+tip*tip*(1.76+.91*sin(T.x*9.+W.x*3.6));
   float h=.28+.72*hash(vec2(floor(st),floor(W.x*1.4)));
   if(tip>h||abs(fract(st)-.5)>(.38-.359*tip/h))discard;
   c*=(.34+.68*tip+.31*h)*(1.-wet*.36);
   n=normalize(vec3(n.x*.54,.67,n.z*.54));
   transmission=.38*tip*max(0.,dot(-v,light));
   shine=.003;
 }
 else if(M==33){
   vec2 bark=vec2(T.x*.23,T.y*.84);
   bark.x+=noise(bark*8.)*.037;
   float grainB=texture(landscape,bark*vec2(3.3,.57)).g;
   float furrow=noise(bark*vec2(95.,8.));
   float moss=smoothstep(.49,.73,.58*noise(W.xz*2.7+W.y*.42)+.62*grainB);
   c=mix(c,vec3(.047,.072,.016),moss)*(.26+.43*grainB+.39*furrow)*(1.-wet*.44);
   if(mapped&&dist<87.){
    vec2 uv=vec2(W.x*.72+W.z*.81,W.y);
    vec3 wood=texture(scanMap,vec3(uv,6.)).rgb;
    vec2 bumps=texture(scanMap,vec3(uv,7.)).rg-.5;
    vec2 pores=texture(scanMap,vec3(uv,8.)).rg;
    c=mix(c,wood*wood*(.32+.68*pores.r)*(1.-wet*.56),.77*(1.-smoothstep(60.,87.,dist)));
    n=normalize(n+.69*vec3(bumps.x*n.z,bumps.y,-bumps.x*n.x));
   }
   n=normalize(n+vec3(n.z,0.,-n.x)*(.54*furrow+.35*grainB-.45));
   shine=.005;
 }
 else if(M==35){
   float u=abs(T.x-.5)*2.,j=fract(T.y*7.5+u*.52+seed);
   if(u>.09&&abs(j-.5)>.34-.22*u)discard;
   c*=(.41+.77*T.y+.21*seed)*(1.-.33*wet);
   n=normalize(n+vec3(.31*j,.34,.38*(T.x-.5)));
   transmission=.23+.53*max(0.,dot(-v,light));shine=.009+wet*.031;
 }
 else if(M==36){
   float seam=abs(fract(T.x+.5)-.5);
   float bolt=1.-smoothstep(.012,.025,length(vec2(seam,T.y-.5)));
   float zinc=noise(W.xz*8.+W.y*181.)*.18+texture(landscape,W.xz*.13+W.y*.38).g;
   c=vec3(.33,.344,.35)*(.35+.46*zinc)*(1.-.47*bolt);
   c*=.77+.26*n.y;shine=.087+.07*wet;
   addLight+=min(environment(reflect(-v,n),3.),vec3(1.1))*.064*(1.-night);
 }
 else if(M==38){
   // Interlocking drainage bricks, moss in recessed joints and wet aggregate.
   vec2 t=T*vec2(3.,6.);
   t.x+=.5*mod(floor(t.y),2.);
   vec2 f=fract(t)-.5;
   float notch=.12*smoothstep(.2,.24,abs(f.y));
   vec2 edge=abs(f)+vec2(notch,0.);
   float seam=1.-smoothstep(.38,.49,max(edge.x,edge.y));
   float patina=noise(W.xz*5.)*.52+texture(landscape,W.xz*.73).g*.55;
   c=mix(vec3(.048,.041,.022),vec3(.178,.164,.133),seam)*(.45+.82*patina)*(1.-.46*wet);
   n=normalize(n+vec3(f.x,0,f.y)*(.49-.44*seam));shine=.014+.064*wet*wet;
   if(screen.z>.5&&passMode==0)addLight+=pow(texture(reflection,(tier==0?1.:tier==1?.5:.3333333)*gl_FragCoord.xy/screen.xy).rgb,vec3(2.2))*wet*wet*(1.-seam)*.31;
 }
 else if(M==44){
   // The paved escape road retains a different response to roll and wear.
   float v=texture(tar,W.xz*.34).r;
   float chips=smoothstep(.41,.75,noise(W.xz*7.)+.14*v);
   vec3 dark=vec3(.082,.079,.068);
   c=mix(C.g>.48?vec3(.024,.091,.057):vec3(.118,.112,.10),dark,.34*chips)*(.54+v)*(1.-.48*wet);
   shine=.003+.047*wet*wet;
 }
 else if(M==45){
   // Project across the face of the exposed bank, including world height.
   // A horizontal projection here stretched each texel into a vertical streak.
   vec2 ax=vec2(W.z,-W.y),az=vec2(W.x,-W.y);
   float k=smoothstep(.2,.8,abs(n.x));
   float vein=mix(texture(landscape,az*.19).g,texture(landscape,ax*.19).g,k);
   float coat=noise(W.xz*.37+W.y*vec2(.22,.31))+.29*vein;
   float moss=smoothstep(.37,.89,coat);
   c=mix(vec3(.095,.065,.034),vec3(.057,.094,.029),moss)*(.46+.8*vein);
   if(mapped&&dist<125.){
    vec3 rock=mix(texture(scanMap,vec3(az*.48,3.)).rgb,texture(scanMap,vec3(ax*.48,3.)).rgb,k);
    vec3 leaf=mix(texture(scanMap,vec3(az*.41,0.)).rgb,texture(scanMap,vec3(ax*.41,0.)).rgb,k);
    vec3 face=mix(rock,leaf,moss);
    c=mix(c,face*face,.7*(1.-smoothstep(78.,125.,dist)));
   }
   c*=1.-wet*.4;shine=.004+.012*wet;
 }
 else if(M==40){
   float tur=noise(W.xz*.32+W.y*.4),height=texture(landscape,W.xz*.46+W.y*vec2(.26,.19)).g;
   float roots=abs(fract(noise(W.xz*.63+height*.024)*5.)-.5);
   float bed=smoothstep(.48,.7,tur+height*.25);
   c=mix(vec3(.097,.071,.044),vec3(.051,.075,.023),bed)*(.41+height+.18*noise(W.xz*23.));
   c*=.93+.07*smoothstep(.01,.08,roots);
   if(mapped&&dist<74.){
    vec2 q=W.xz+W.y*vec2(.49,.36);
    vec3 face=mix(texture(scanMap,vec3(q/1.3,3.)).rgb,texture(scanMap,vec3(q/2.51,0.)).rgb,bed);
    c=mix(c,face*face,.55*(1.-smoothstep(42.,74.,dist)));
   }
   c*=1.-wet*.39;shine=.003+.015*wet;
 }
 else if(M==41){
   vec2 grid=fract(T*vec2(5.,3.));
   float bulb=1.-smoothstep(.336,.456,length(grid-.5));
   c=mix(vec3(.044,.048,.053),vec3(.82,.865,.912),bulb);
   glow=bulb*(.13+night*15.);
 }
 else if(M==42){c*=.51+.35*seed;shine=.003+.011*wet;}

 else if(M==3||M==17){float h=abs(T.y-.5);float tread=smoothstep(.046,.087,abs(fract(T.x*7.64+h*3.8)-.5));if(M==17)c*=.42+.58*tread;c*=.77+.24*hash(floor(T*256.));shine=.008+.032*wet;
   if(h<.39){
    float ribs=sin(T.y*91.+.74*sin(T.y*33.));
    c*=.85+.108*ribs;
    float gloss=.36+.64*smoothstep(.07,.31,h);
    shine*=gloss*(.85+.15*ribs);
    if(dist<5.)n=normalize(n+.015*vec3(hash(floor(P.xy*870.))-.5,0.,ribs));
   }}
 else if(M==4||M==25||M==10){
   vec2 xy=vec2(P.x+.73*P.y,P.z+.67*P.y);
   vec2 strand=mat2(.78,-.626,.626,.78)*xy*432.;
   float parity=step(2.,mod(floor(strand.x)-floor(strand.y),4.));
   float fiber=mix(fract(strand.x),fract(strand.y),parity);
   float aa=1.-smoothstep(.36,1.62,length(fwidth(strand)));
   float rib=sin(3.14159*fiber),sheen=dot(normalize(v+light),mix(vec3(.78,.1,.62),vec3(.62,.1,-.78),parity));
   c*=mix(.88,.49+rib*.57+.36*sheen*sheen,aa);
   n=normalize(n+vec3(1.-parity,.0,parity)*(.5-fiber)*aa*.19);
   shine=M==10?.006:.033+.014*wet+aa*sheen*sheen*.032;
 }
 else if(M==11||M==5||M==24){if(M==24&&detail.y>.82)discard;shine=.052+.019*wet;
   ${gridPaintGLSL}}
 else if(M==6){shine=.26;c*=.24;if(detail.z>0.&&dist<1.4&&abs(P.x)>.36){frag=vec4(texture(mirror,vec2((P.x<0.?.57:.03)+(1.-T.x)*.39,1.-T.y*.78-.1)).rgb*.88,0.);return;}}
 else if(M==7){
   float signal=max(night*.69,max(rain,wet));
   bool skid=C.g>.42;
   glow=.077+signal*(3.4+6.2*smoothstep(-.16,.11,sin(time*9.2+W.z*.05)));
   float lamp=smoothstep(.025,.55,cos(P.x*246.)*cos(P.y*219.));
   c=vec3(.086,.001,.0004)+signal*(vec3(.83,.00045,.0001)+vec3(.44,.021,.004)*lamp);
   if(skid){c=vec3(1.,.427,.118);glow=4.55;}
 }
 else if(M==28){float lit=step((P.x/.0123+7.)*470.+5900.,weather.z);glow=5.72*lit;c*=.034+.966*lit;}
 else if(M==23){vec3 display=texture(dash,T).rgb;frag=vec4(display,dot(display,vec3(.18,.59,.23))*.68);return;}
 else if(M==9)shine=.18;
 else if(M==13){
   vec2 grid=T*6.1;vec2 d=abs(fract(vec2(grid.x+grid.y,grid.x-grid.y))-.5);
   float aa=length(fwidth(grid));
   float cable=abs(fract(T.y*1.21)-.5);
   if((aa>.53||min(d.x,d.y)>.019+min(.029,.11*aa))&&cable>.006)discard;
   c=mix(vec3(.073,.081,.083),vec3(.31),.44+.29*sin(T.y*31.))*(1.-.44*smoothstep(.2,.51,aa));shine=.045;
 }
 else if(M==14||M==15||M==27){vec3 a=texture(atlas,T).rgb;
   if(M==27){
     float row=floor(T.y*64.);
     vec3 ink=(row==11.||row==15.)?vec3(.64,.004,.012):vec3(.91,.92,.88);
     c=mix(c,ink,smoothstep(.09,.87,a.x));
     c*=.97+.046*noise(W.xz*4.);glow=.062;shine=.013;}
   else if(M==14){if(a.x<.28)discard;c*=.59+.41*smoothstep(.28,.77,a.x);glow=.145;}else{if(max(a.r,max(a.g,a.b))<.05)discard;float group=noise(W.xz*.56);
     float fold=sin(T.x*4791.+T.y*813.);
     c=a*a*(.63+.29*group+.061*fold)*(1.-.24*rain);
     shine=.002+rain*.012*step(.41,group);}}
 else if(M==16)addLight=vec3(1,.065,.005)*clamp((detail.x-480.)/430.,0.,1.)*4.;
 else if(M==18||M==31){
   bool ribbon=M==31;
   vec2 across=vec2(n.z,-n.x);
   // Use a signed wall tangent even on diagonally aligned buildings.
   float block=hash(vec2(floor(dot(W.xz,n.xz)*.25+.5),floor(abs(n.x)*7.)));
   vec2 span=ribbon?vec2(1.61,2.78):vec2(2.45+.82*block,2.91+.26*block);
   vec2 cells=vec2(dot(W.xz,across),W.y)/span;
   vec2 f=fract(cells),id=floor(cells);float unit=hash(id);
   float fade=1.-smoothstep(.21,.92,length(fwidth(cells)));
   vec2 inset=ribbon?vec2(.019,.036):vec2(.16,.186);
   vec2 border=min(f,1.-f)-inset;
   float edge=min(border.x,border.y);
   float pane=step(0.,edge);
   float frame=step(-.032,edge)-pane;
   float transom=1.-smoothstep(.007,.019,abs(f.y-.716));
   float mullion=1.-smoothstep(.006,.019,abs(f.x-.5));
   float shadow=1.-.45*smoothstep(.79,1.,f.y)-.14*smoothstep(.83,1.,f.x);
   // Parallax in the window return, interior partitions and recessed blinds.
   vec2 sight=vec2(dot(v.xz,across),v.y)/max(.21,dot(n,v));
   vec2 inside=f-.24*sight/span;
   float jamb=step(min(min(inside.x,1.-inside.x),min(inside.y,1.-inside.y)),.082);
   float blind=step(1.08-unit*.69,inside.y)*step(.42,hash(id+8.));
   float screenShade=smoothstep(.12,.18,inside.x)*(1.-smoothstep(.73,.81,inside.x));
   float slab=1.-smoothstep(.015,.065,f.y);
   float grime=texture(landscape,vec2(cells.x*.86,cells.y*.147)).g;
   vec3 ray=reflect(-v,n);
   float skyMix=smoothstep(-.25,.12,ray.y+.06*sin(ray.x*39.+ray.z*27.));
   vec3 glassColor=mix(vec3(.031,.043,.059),vec3(.23,.39,.52),skyMix)*(.52+.53*unit);
   float reflectance=.19+.63*pow(clamp(1.-dot(v,n),0.,1.),3.);
   vec3 room=mix(vec3(.022,.038,.044),vec3(.083,.134,.167),screenShade*(.3+.7*unit))*(1.-.53*jamb);
   glassColor=mix(room,glassColor,reflectance+.15*skyMix);
   glassColor=mix(glassColor,vec3(.42,.39,.32)*(.82+.18*sin(inside.y*88.)),blind*.78);
   glassColor*=1.-.28*jamb-.12*wet*grime;
   glassColor*=.58+.42*smoothstep(0.,.052,edge);
   glassColor=mix(glassColor,vec3(.042,.052,.063),max(transom,mullion)*fade*.83);
   vec3 wall=c*shadow*(.9+.09*hash(vec2(id.y,4.)));
   wall*=(.84+.24*grime+.09*unit)*(1.-.36*slab)*(1.-.26*wet*grime);
   wall=mix(wall,vec3(.26,.28,.28),frame);
   wall+=vec3(.19,.18,.15)*step(.024,f.y)*slab;
   c=mix(mix(c,glassColor,ribbon?.82:.38),mix(wall,glassColor,pane),fade);
   float lit=step(ribbon?.56:.78,unit)*pane*(1.-.83*blind)*(1.-.8*max(transom,mullion));
   addLight=mix(vec3(1.,.59,.235),vec3(.87,.89,1.),step(.69,hash(id+33.)))*night*lit*.88*fade;
   shine=.043*pane;}
 else if(M==20){
   vec2 wall=vec2(dot(W.xz,vec2(n.z,-n.x)),W.y);
   wall=mix(wall,W.xz,abs(n.y));
   float grime=texture(landscape,wall*vec2(.27,.048)).g;
   vec2 seam=abs(fract(wall/vec2(3.4,1.22)+.5)-.5);
   float joint=(1.-smoothstep(.002,.009,min(seam.x,seam.y)))*(1.-smoothstep(.011,.12,length(fwidth(wall))));
   c*=(.71+.23*noise(wall*2.)+.36*grime)*(1.-.34*joint)*(1.-wet*(.13+.25*grime));
 }
 else if(M==21)glow=.2+night*9.;
 else if(M==29)glow=1.76+.42*night;
 else if(M==30){float weight=max(0.,1.-dot(T-.5,T-.5)*4.);frag=vec4(.014,.023,.039,weight*weight*.68);return;}
 else if(M==26){vec2 d=T-.5;c=abs(d.x)*.85+abs(d.y)<.364?vec3(.92,.64,.01):vec3(.008,.22,.065);if(length(d*vec2(1.6,1.))<.17)c=vec3(.005,.026,.16);}
 if(entry>0&&M!=14&&M!=7&&M!=28&&dist<18.){
   vec3 bump=texture(normals,baked).rgb*2.-1.;
   vec3 tx=normalize(cross(abs(n.y)<.91?vec3(0,1,0):vec3(1,0,0),n));
   n=normalize(n+(tx*bump.x+cross(n,tx)*bump.y)*.27);
   c*=texture(weave,baked).rgb*1.086;shine*=1.26-.59*texture(roughMap,baked).g;
 }
 vec3 r=reflect(-v,n);
 float fres=pow(1.-clamp(dot(n,v),0.,1.),5.);
 vec3 refl=mix(vec3(.038,.044,.06),vec3(.64,.78,1.),smoothstep(-.22,.38,r.y));
 if(dist<25.&&shine>.023&&M!=1&&M!=19){
   float elevation=r.y/max(.24,abs(r.x));
   float frame=abs(fract(r.z*12.)-.5);
   float shadow=smoothstep(.18,.21,elevation)*(1.-smoothstep(.57,.605,elevation))*smoothstep(.26,.53,abs(r.x));
   refl=mix(refl,vec3(.069,.083,.119)+.46*(1.-smoothstep(.005,.03,frame)),shadow*.88);
   refl+=vec3(.7,.81,1.)*pow(clamp(1.-abs(elevation-.62),0.,1.),42.);
   if(M==5||M==11||M==24)shine+=.11*fres;
 }
 // Long specular highlights change with view and normal on the lacquer and rims.
 if(dist<30.&&(M==5||M==11||M==24||M==25||M==9||M==6||M==4)){
   float strip=1.-smoothstep(.021,.083,abs(r.y+.21*r.z-.47));
   float fill=smoothstep(.81,.98,dot(r,normalize(vec3(.27,.34,-.82))));
   float intensity=(M==9?.14:M==6?.19:M==4||M==25?.034:.085)*(1.-.58*night);
   addLight+=intensity*(vec3(.83,.92,1.)*strip+vec3(1.,.89,.76)*fill);
   if(M==11&&detail.w>0.&&P.z>.83&&P.z<2.4&&P.y>.35){
    float seam=abs(P.x)-.115-.078*(1.83-P.z);
    c*=.65+.35*smoothstep(.002,.006,abs(seam));
   }
 }
 float phong=pow(max(dot(r,light),0.),M==1?48.:96.);
 vec3 ambient=mix(vec3(.718,.78,.876),vec3(1.02,.867,.741),sunset)*(.4+.48*max(n.y,0.))*(1.-climate.x*.32);
 vec3 col=(ambient*c+refl*(shine+fres*shine*2.))*(1.-.77*night);
 float lit=direct;
 float shade=(1.-sunVis)*(1.-climate.x*.68)*(1.-.59*coverHere)*(1.-night);
 col*=1.-.245*shade;
 if(M==12||M==32||M==34||M==35)col+=sun*c*vec3(1.43,1.3,.56)*transmission*(.14+.86*sunVis)*(1.-night)*(1.-.97*climate.x)*(1.-.83*coverHere);
 col+=lit*sun*(1.-night)*(1.-.9*climate.x)*(max(dot(n,light),0.)*c*.83+phong*shine*3.2);
 if(night>.001){
   float wash=0.;
   for(int j=0;j<8;j++){
     vec4 t=towers[j];if(t.w<.5)break;
     vec3 offset=t.xyz-W;
     float dd=dot(offset,offset);
     if(dd>1580.)continue;
     vec3 L=normalize(offset);
     float beam=smoothstep(.208,.65,L.y);
     wash+=beam*(.14+.86*max(0.,dot(n,L)))*214./(87.+dd);
     float hotspot=pow(max(dot(L,r),0.),mix(34.,110.,wet));
     addLight+=night*vec3(.965,.977,1.)*hotspot*beam*(.089+shine+wet*.78)*(.55+.45*noise(W.xz*22.));
   }
   col*=1.-.47*night;
   col+=night*c*(.063+min(wash,1.25)*.72);
   if(M==1){
     float light=pow(.5+.5*cos(T.y*.174533),2.);
     col+=night*c*(.23+.48*light);
     addLight+=vec3(.036,.037,.04)*light*wet*(.64+.69*noise(W.xz*35.));
   }
 }
 if(M==3||M==17||M==5||M==11||M==24||M==4||M==25||M==9){
   float bounce=(M==3||M==17)?.66+.34*smoothstep(-.34,.22,n.y):.61+.39*smoothstep(.06,.82,P.y);
   col*=bounce;
 }
 if((M==11||M==5||M==24||M==6||M==25)&&dist<48.){
   vec3 halfDir=normalize(light+v);
   float nl=max(dot(n,light),0.),nv=max(dot(n,v),.001),nh=max(dot(n,halfDir),0.);
   float alpha=mix(.089,.041,wet),a2=alpha*alpha,den=nh*nh*(a2-1.)+1.;
   float microfacet=a2/(3.14159*den*den+.00001);
   float f0=.042+.958*pow(1.-max(0.,dot(v,halfDir)),5.);
   float coat=microfacet*f0*nl/max(.035,4.*nv*nl+.045);
   col+=sun*lit*(1.-night)*(1.-.89*climate.x)*min(coat,4.)*.58;
   if(r.y>.025){
    vec3 skySpec=environment(r,wet*.5+.8);
    col+=skySpec*(.032+.155*fres)*smoothstep(.025,.32,r.y)*(1.-night*.3);
   }
   if(detail.z>.5&&dist<1.2&&M!=6){
     float trim=smoothstep(.61,.86,abs(P.x));
     col*=mix(.69,1.,trim);
     col+=vec3(.053,.066,.095)*pow(clamp(dot(r,normalize(vec3(.47,.14,.89))),0.,1.),45.);
    }
    float edgeLight=pow(clamp(1.-abs(r.y-.48),0.,1.),60.);
   col+=vec3(.37,.49,.69)*edgeLight*(.057+night*.23);
 }
 if(M==1){
  float fade=1.-smoothstep(4.,32.,dist);
  float longitudinal=noise(vec2(T.x*4.7,T.y*.33));
  float dust=noise(W.xz*14.56);
  col*=1.-fade*(1.-wet*.65)*(.08*smoothstep(.69,.86,dust)+.084*longitudinal);
 }
 if(M==20){
   float pores=noise((W.xy+W.zy*.13)*43.);
   col*=.956+.103*pores;
 }
 if(M==10){
   float facing=clamp(dot(v,n),0.,1.);
   col*=.62+.32*smoothstep(-.72,.79,n.y);
   col+=vec3(.023,.031,.045)*pow(1.-facing,3.);
 }
 if((M==11||M==5||M==24||M==6||M==25)&&dist<24.){
   vec3 reflectionL=environment(r,1.22);
   float band=exp(-abs(r.y-.255)*49.);
   col+=reflectionL*(.03+.19*fres+band*.18)*(1.-night*.4);
 }
 col=(col+addLight)*oc+c*glow;
 if(M==34||M==12||M==35){
   float luma=dot(col,vec3(.26,.65,.09));
   col=mix(col,vec3(luma*.97,luma,luma*.877),.39);
 }
 if(M==32)col*=.61;
 if(M==36)col*=.83;
 if(M==1)col*=vec3(.972,.978,.967);
 if(M==1||M==2||M==37||M==38||M==43){
   float glint=pow(max(dot(r,light),0.),56.);
   col+=sunset*(1.-climate.x)*vec3(.87,.47,.17)*glint*(.049+wet*.21)*(.29+.71*direct);
 }col=mix(col,guide.rgb,guide.a*oc);
 vec3 fog=mix(mix(vec3(.57,.71,.92),vec3(.259,.316,.364),rain),vec3(.034,.046,.078),night);
 fog=mix(fog,vec3(.947,.416,.198),sunset*(1.-rain));
 fog*=mix(vec3(.79,.884,1.),vec3(1.17,1.055,.97),smoothstep(-.68,.92,dot(-v,light))*(1.-rain)*(1.-night));float fogD=dist*weather.y;
 if(M==18||M==20)fogD+=.25*smoothstep(123.,390.,dist)*(1.-rain);
 col=mix(col,fog,1.-exp(-fogD*fogD));
 if(M==3||M==17){
   float rim=smoothstep(.24,.65,n.y);
   col+=vec3(.064,.083,.104)*rim*wet*(.64+.36*noise(T*51.));
   col*=.73+.36*smoothstep(-.2,.45,n.y);
 }
 if(detail.z>.5&&M==4&&dist<.8)col*=.63;
 float bloom=(M==41||M==29||M==7||M==28||M==21||M==16)?clamp(glow+addLight.r-.45,0.,1.):0.;
 if(M==11||M==5||M==24||M==25||M==1)bloom+=smoothstep(1.2,3.,max(max(col.r,col.g),col.b))*.62;
 frag=vec4(film(atmosphereScatter(col,dist,night,-v)),bloom);
}
`;


// Material legend for the meter-wide ribbons in circuit.bin.
// Classify only scenery in the packed world. Vehicle and road positions stay intact.
// Extend the service apron on the garage side only. Reproject the packed
// vertices onto this straight, keeping the divider and racing line fixed.
function widenPits(vertices,ids){
 const track=sim.track,seen=new Uint8Array(assets.vertices)
 for(let j=0;j<assets.meta.world[1];j++){
  const i=ids[j],k=i*6
  if(seen[i])continue
  seen[i]=1
  const x=vertices[k],y=vertices[k+1],z=vertices[k+2]
  if(z< -315||z>80||x< -61||x>48||y<23||y>75)continue
  let s=Math.round(z*1.03)
  for(let n=0;n<4;n++){
   const p=12*((4309+s)%4309),a=track[p+4]
   s+=Math.round((x-track[p])*Math.sin(a)+(z-track[p+2])*Math.cos(a))
  }
  if(s<=-297||s>=72)continue
  const p=12*((4309+s)%4309),sin=Math.sin(track[p+4]),cos=Math.cos(track[p+4])
  const dx=x-track[p],dz=z-track[p+2],d=-dx*cos+dz*sin
  if(d<=12.96||d>=59)continue
  // Stretch the concrete below the separating paint. Never stretch the cars.
  const lateral=clamp((d-12.96)/.028)*clamp((59-d)/15)
  const width=apronWidth(s+dx*sin+dz*cos)*lateral
  vertices[k]-=cos*width;vertices[k+1]+=track[p+7]*width;vertices[k+2]+=sin*width
 }
}
function serviceCamera(b,rear=false){
 const m=road(b.box,pitLayout.stall),fraction=b.time/Math.max(2,b.total)
 const back=rear||b.serviceTime>1.08
 return {eye:point(m,back?3.35:3.12,back?2.22:1.8+fraction*.54,back?-5.95+fraction*.58:6.05-fraction*.66),
         aim:point(m,0,.52,back?-.66:.38),fov:1.025}
}
function surfaceTags(buffer,ids){
 const b=new Uint8Array(buffer),f=new Float32Array(buffer)
 const initial=new Uint8Array(assets.vertices)
 for(let j=0;j<initial.length;j++)initial[j]=b[j*24+23]
 for(const [first,count,s] of assets.ranges){
   if(s<0)continue
   for(let j=first;j<first+count;j+=3){
    const a=ids[j]*24,mat=initial[ids[j]],color=(b[a+22]<<16)+(b[a+21]<<8)+b[a+20]
    let kind=0
    if((mat===2&&color===0x394837)||(mat===20&&color===0x59645e))kind=45
    if(mat===19&&(color===0x147053||color===0xf3efe0||color===0xf2cb20))kind=37
    if(mat===19&&color===0x12836a)kind=43
    if(mat===20&&color===0x596267)kind=38
    if(s>=1600&&s<=3680){
     if((mat===19&&color===0x088567)||(mat===20&&color===0x52575a))kind=44
    }
    if(mat===27&&s>=1600&&s<=3680){
      let y=0,x=0,z=0
      for(let n=0;n<3;n++){
       let ix=ids[j+n]*6
       x+=f[ix];z+=f[ix+2];y+=f[ix+1]
      }
      // Only the 3 m wall panel, never gantries or the pit complex.
      for(let l=s-36;l<=s+35;l+=3){
        const at=Math.round(l/3)*3
        if(at<1572||at>=3690)continue
        const k=at*12,t=sim.track
        if(Math.abs(t[k+1]-y/3)>3.1)continue
        const dx=x/3-t[k],dz=z/3-t[k+2],d=-dx*Math.cos(t[k+4])+dz*Math.sin(t[k+4])
        if(Math.abs(Math.abs(d)-t[k+(d<0?9:10)])<1.8&&Math.abs(dx*Math.sin(t[k+4])+dz*Math.cos(t[k+4]))<3.2){kind=39;break}
      }
    }
    if(kind)for(let k=0;k<3;k++)b[ids[j+k]*24+23]=kind
   }
 }
}

// Rebuildable foliage atlas. Distant and near instances share the same
// silhouettes, fine branch network and crown occlusion in every pass.
function crownAtlas(g){
 if(typeof document==='undefined')return null
 const tex=g.createTexture(), sheet=document.createElement('canvas')
 sheet.width=sheet.height=2048
 const pen=sheet.getContext('2d',{willReadFrequently:true})
 let seed=81273
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function stem(x,y,u,v,r,c){
   pen.strokeStyle=c;pen.lineWidth=r;pen.beginPath();pen.moveTo(x,y);pen.lineTo(u,v);pen.stroke()
 }
 const shades=Array.from({length:42},(_,j)=>'rgb('+[.79,1,.575].map(f=>Math.floor((41+j*4.6)*f)).join(',')+')')
 
 // Reuse small branch clusters across the canopy so setup takes thousands
 // of image stamps instead of hundreds of thousands of individual paths.
 const cache=[]
 function spray(x,y,r,tone,pine){
  const id=clamp(Math.round(tone/3),0,13)*6+(pine?3:0)+Math.floor(rnd()*3)
  let stamp=cache[id]
  if(!stamp){
   stamp=cache[id]=document.createElement('canvas')
   stamp.width=stamp.height=84
   makeStamp(stamp.getContext('2d',{willReadFrequently:true}),42,42,29,tone,pine)
  }
  const a=r*(pine?3.43:3.22)
  pen.drawImage(stamp,x-a*.5,y-a*.5,a,a)
 }
 function makeStamp(pen,x,y,r,tone,pine){
  for(let i=0;i<66;i++){
   const th=rnd()*TAU,rad=r*Math.sqrt(rnd()),h=rad*Math.sin(th),px=x+Math.cos(th)*rad,py=y+h*(pine?.62:.85)
   pen.fillStyle=shades[clamp(Math.floor(tone+(rnd()-.5)*13-h/r*6),0,41)]
   pen.beginPath();pen.ellipse(px,py,pine?1+1.5*rnd():2+3*rnd(),pine?3+9*rnd():2+6*rnd(),(rnd()-.5)*2.55,0,TAU);pen.fill()
  }
 }
 for(let tile=0;tile<4;tile++){
   pen.setTransform(1,0,0,1,(tile%2)*1024,(tile>>1)*1024)
   pen.save();pen.beginPath();pen.rect(4,4,1016,1016);pen.clip()
   if(tile<2){
    for(let i=0;i<70;i++)stem(512,991-i*13,512,975-i*13,27-i*.34,'#382e22')
    for(let i=0;i<74;i++){
     const h=1-(i+rnd())/77,x=512+13*Math.sin(h*5.2),y=45+803*h
     const side=i%2?1:-1,spread=(39+405*h**.76)*(.52+.45*rnd()),fall=(.6+rnd()*.7)*h
     let px=x,py=y
     for(let j=1;j<=12;j++){
       const u=j/12,dx=side*spread*u,dy=(Math.sin(u*2)*87+u*10)*fall+rnd()*6,bright=7+u*13+rnd()*9+(1-h)*7
       stem(px,py,x+dx,y+dy,6.4-5.9*u,'#443b27')
       for(let k=-1;k<=1;k+=2){
         const ex=x+dx+side*rnd()*34*h,ey=y+dy+k*rnd()*(12+h*27)
         stem(x+dx,y+dy,ex,ey,2,'#30361f')
         spray(ex,ey,7+rnd()*11+h*5,bright-5*k,true)
       }
       px=x+dx;py=y+dy
     }
    }
    spray(511,42,19,31,true)
   }else{
    function bough(x,y,len,angle,width,level){
      let xx=x+Math.cos(angle)*len,yy=y-Math.sin(angle)*len
      if(xx<70||xx>948||yy<63||yy>1007)return
      const mx=(x+xx)*.5+(rnd()-.5)*len*.24,my=(y+yy)*.5+(rnd()-.5)*len*.24
      stem(x,y,mx,my,width,'#3e3426');stem(mx,my,xx,yy,width*.79,'#483a2c')
      if(level>0){
        for(let d=-1;d<=1;d++)bough(xx,yy,len*(.53+rnd()*.24),angle*.77+.37+d*(.51+.46*rnd())+(rnd()-.5)*.54,width*.56,level-1)
      }else for(let j=0;j<5;j++){
        let bright=11+15*(1-yy/900)+rnd()*11
        spray(xx+(rnd()-.5)*68,yy+(rnd()-.5)*63,19+22*rnd(),bright,false)
      }
    }
    for(let k=0;k<6;k++)bough(512,968,216+rnd()*132,1.57+(k-2.5)*.27,31,5)
   }
   pen.restore()
 }
 g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,tex)
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,sheet)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,7);g.generateMipmap(g.TEXTURE_2D)
 sheet.width=sheet.height=1;g.activeTexture(g.TEXTURE1)
 return tex
}
// Ground contact is always sampled from the same metre table as the tyres.
// Each column instance encodes right / up / forward / position and a seed.
class Verge {
 constructor(g){
  this.g=g;this.atlas=crownAtlas(g);this.batches=[]
  if(!this.atlas)return
  let seed=41057
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const rows={}, meshes={}
  function build(name,emit){
    let data=[]
    function quad(a,b,c,d,color,type,u=1,v=1){
     let n=norm(cross(sub(b,a),sub(d,a)))
     for(let [p,x,y] of [[a,0,0],[b,u,0],[c,u,v],[a,0,0],[c,u,v],[d,0,v]])
       data.push(...p,...n,0,x,y,(color&255)/255,((color>>8)&255)/255,(color>>16)/255,type/255)
    }
    function trunk(x,y,z,rad,h,top,c,mat,sides=6){
     const at=(j,r,t)=>[x+Math.cos(j*TAU/sides)*r,y+t,z+Math.sin(j*TAU/sides)*r]
     for(let i=0;i<sides;i++)quad(at(i,top,h),at(i+1,top,h),at(i+1,rad,0),at(i,rad,0),c,mat,1,h)
    }
    emit(quad,trunk)
    const buf=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,new Float32Array(data),g.STATIC_DRAW)
    meshes[name]={buf,count:data.length/13};rows[name]=Array.from({length:34},()=>[])
  }
  function addAt(name,s,m,value=rnd()){
   const k=Math.min(33,Math.floor(s/128))
   // Test the outer reach, including wind sway, against *every* stretch
   // of nearby road. A hairpin can put the next lane behind the barrier.
   if(name==='grove'||name==='fern'||name==='turf'){
    const spread=Math.max(Math.hypot(m[0],m[2]),Math.hypot(m[8],m[10]))
    const radius=name==='grove'?.5*spread+.49:name==='fern'?spread+.16:.34*spread
    if(!clearOfTrack(m[12],m[14],radius))return
   }
   if(name==='bank'){
    for(let i=0;i<=12;i++)for(let j=0;j<=3;j++){
     const x=-11.2*i/12,z=j/3
     if(!clearOfTrack(m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10],1.9))return
    }
   }
   rows[name][k].push(...m.slice(0,3),...m.slice(4,7),...m.slice(8,11),...m.slice(12,15),value)
  }
  function axes(o,ang,w,h,z=w){
   const a=Math.cos(ang),b=Math.sin(ang)
   return matrix([w*a,0,w*b],[0,h,0],[-b*z,0,a*z],o)
  }
  build('grove',(quad,trunk)=>{
    trunk(0,-.06,0,.021,.73,.006,0x514535,33)
    for(let j=0;j<3;j++){
     const a=1.0472*j,x=Math.cos(a)*.5,z=Math.sin(a)*.5,top=1-j*.031
     quad([-x,top,-z],[x,top,z],[x,.09,z],[-x,.09,-z],0x677142,34)
    }
  })
  build('turf',quad=>{
   for(let j=0;j<3;j++){
    const x=.19*Math.cos(j*1.047),z=.19*Math.sin(j*1.047)
    quad([-x+.045,.21,-z],[x+.045,.21,z],[x,0,z],[-x,0,-z],[0x717a46,0x6d783e,0x8d8c52][j],32)
   }
  })
  build('fern',quad=>{
   for(let j=0;j<10;j++){
    const a=j*2.4,reach=.4+.36*rnd(),height=.26+rnd()*.45
    function p(t,d){const r=reach*t**1.4;return [Math.cos(a)*r-d*Math.sin(a),height*(2.45*t-1.92*t*t),Math.sin(a)*r+d*Math.cos(a)]}
    for(let k=0;k<4;k++)quad(p((k+1)/4,-.115),p((k+1)/4,.115),p(k/4,.115),p(k/4,-.115),0x667532,35,1,1)
   }
  })
  build('rail',quad=>{
    for(let k=0;k<3;k++){
     const y=k*.292+.118
     const profile=[[0,0],[.069,.045],[.069,.097],[.008,.145],[.069,.213],[.069,.267],[0,.295]]
     for(let j=1;j<profile.length;j++){
      let [a,b]=profile[j-1],[c,d]=profile[j]
      quad([a,y+b,0],[a,y+b,1],[c,y+d,1],[c,y+d,0],0xa3a6a8,36,3,1)
     }
    }
    quad([.05,0,-.07],[.05,0,.07],[.05,1,.07],[.05,1,-.07],0x4e5354,36)
    quad([0,4.34,0],[0,4.34,1],[.42,4.98,1],[.42,4.98,0],0x778083,13,3,.76)
    quad([-.015,4.29,-.021],[-.015,4.29,.021],[.42,5,.021],[.42,5,-.021],0x64696d,9)
  })
  build('bank',quad=>{
   for(let k=0;k<4;k++){
    const f=t=>-t*2.8,h=t=>Math.min(t*.68,1.91)
    quad([f(k),h(k),0],[f(k),h(k),1],[f(k+1),h(k+1),1],[f(k+1),h(k+1),0],0x565f32,40,3,2.8)
   }
  })
  build('rubber',quad=>{
   for(let i=0;i<4;i++){
    let at=(j,h,r)=>[r*Math.sin(j*1.57),h,r*.73*Math.cos(j*1.57)]
    quad(at(i,.003,1),at(i+1,.003,1),at(i+1,.64,.38),at(i,.57,.39),0x201e1f,42)
   }
   quad([0,.56,.29],[.38,.64,0],[0,.56,-.29],[-.38,.64,0],0x272424,42)
  })
  build('mast',(quad,trunk)=>{
   for(let k=-1;k<=1;k+=2){
    trunk(k*.174,0,0,.033,10,.033,0x889296,9,4)
    for(let n=0;n<10;n++)quad([k*.17,n,0],[k*.17,n+.056,0],[-k*.17,n+1.04,0],[-k*.17,n+.984,0],0x828e99,9)
   }
   quad([2.03,11.06,-.78],[2.03,11.06,.78],[1.43,10.08,.78],[1.43,10.08,-.78],0xeceff8,41)
  })
  const sites=[],lanes=new Map()
  for(let s=0;s<4309;s++){
    const q=sample(s)
    if(!(s%4))sites.push(q)
    const key=Math.floor(q.x/24)*4096+Math.floor(q.z/24)
    if(!lanes.has(key))lanes.set(key,[])
    lanes.get(key).push(q)
  }
  function clearOfTrack(x,z,radius){
    const reach=radius+14
    for(let i=Math.floor((x-reach)/24);i<=Math.floor((x+reach)/24);i++)
     for(let j=Math.floor((z-reach)/24);j<=Math.floor((z+reach)/24);j++){
      const near=lanes.get(i*4096+j)
      if(near)for(const q of near)if((x-q.x)**2+(z-q.z)**2<(q.w+1.75+radius)**2)return false
     }
    return true
  }
  function free(p,margin,s){
   for(let k=0;k<sites.length;k++){
    const t=sites[k],x=t.x-p[0],z=t.z-p[2]
    if(x*x+z*z<(margin+t.w)**2&&Math.abs(local(k*4-s))>29)return false
   }
   return true
  }
  for(let s=0;s<4309;s++){
   let q=sample(s),k=12*s,curve=Math.abs(q.k),green=s>=1572&&s<3690
   for(let side of [-1,1]){
    const width=sim.track[k+(side<0?9:10)],d=width*side
    let origin=point(road(s,d)),inward=[side*Math.cos(q.a),0,-side*Math.sin(q.a)]
    if(s%36===0)addAt('mast',s,matrix(inward,[0,1,0],[Math.sin(q.a),0,Math.cos(q.a)],origin))
    if(!green)continue
    if(s%3===0){
      const end=s+3,edge=sim.track[end*12+(side<0?9:10)]*side
      const B=point(road(end,edge)),fwd=sub(B,origin),inset=norm([side*fwd[2],0,-side*fwd[0]])
      addAt('rail',s,matrix(inset,[0,1,0],fwd,origin))
      const far=add(origin,inset.map(x=>-x*11.2))
      if(free(far,4,s)&&free(add(B,inset.map(x=>-x*11.2)),4,end)){
        addAt('bank',s,matrix(inset,[0,1,0],fwd,add(origin,[0,-.17,0])))
        for(let i=0;i<4;i++){
         const x=1.3+rnd()*6.9,o=add(origin,inset.map(n=>-n*x)),size=.64+rnd()*.96
         o[1]+=Math.min(x*.243,1.91)-.22
         addAt('fern',s,axes(o,rnd()*TAU,size,size))
        }
      }
    }
    if(s%5===0){
     for(let j=0;j<2;j++){
      let off=2.1+j*7.2+rnd()*4.3,pos=add(origin,inward.map(x=>-x*off))
      if(!free(pos,6,s))continue
      pos[1]-=1.4
      let pine=rnd()<.52,h=((pine?16:12)+rnd()*10)*(.64+.36*clamp(Math.abs(s-2954)/51))
      addAt('grove',s,axes(pos,rnd()*TAU,h*(pine?.45+rnd()*.19:.77+rnd()*.36),h), (pine?0:2)+Math.floor(rnd()*2)+.04+.91*rnd())
     }
    }
    if(curve<=.005&&!(side<0&&(s>1760&&s<1900||s>3070&&s<3220))){
      for(let j=0;j<7;j++){
        let x=1.82+Math.pow(rnd(),1.84)*Math.min(6,width-q.w-2.2),m=road(s+rnd(),(q.w+x)*side,-.039),z=.46+rnd()*.71
        addAt('turf',s,axes(point(m),rnd()*TAU,z,z*(.56+rnd()*.68)))
      }
    }
    if(curve>.001||Math.abs(sample(s+30).k)>.004){
     for(let j=0;j<4;j++){
       const at=s+rnd(),w=sample(at).w,dist=side*(w-.18-rnd()**2*2.25)
       if(Math.abs(dist-q.line)<1.39)continue
       const size=.009+.037*rnd()**2
       addAt('rubber',s,axes(point(road(at,dist,.0005)),rnd()*TAU,size,size))
     }
    }
   }
  }
  for(let [kind,blocks] of Object.entries(rows)){
    const {buf,count}=meshes[kind],buffer=g.createBuffer()
    g.bindBuffer(g.ARRAY_BUFFER,buffer)
    g.bufferData(g.ARRAY_BUFFER,new Float32Array(blocks.flat()),g.STATIC_DRAW)
    let offset=0
    
    const ranges=blocks.map((b,i)=>{
     let from=offset;offset+=b.length*4
     let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity,y0=Infinity,y1=-Infinity
     for(let k=9;k<b.length;k+=13){
       x0=Math.min(x0,b[k]);x1=Math.max(x1,b[k]);z0=Math.min(z0,b[k+2]);z1=Math.max(z1,b[k+2])
       y0=Math.min(y0,b[k+1]);y1=Math.max(y1,b[k+1])
     }
     const pad=kind==='grove'?18:kind==='bank'?13:4
     // Per-sector instance pointers never move. Record once instead of
     // revalidating all five attributes for each mirror, shadow and main pass.
     const vao=b.length?g.createVertexArray():null
     if(vao){
       g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,buf)
       for(const [k,n,o] of [[0,3,0],[1,4,3],[2,2,7],[3,4,9]]){
         g.enableVertexAttribArray(k);g.vertexAttribPointer(k,n,g.FLOAT,false,52,4*o)
       }
       g.bindBuffer(g.ARRAY_BUFFER,buffer)
       for(let j=0;j<5;j++){
         g.enableVertexAttribArray(5+j);g.vertexAttribDivisor(5+j,1)
         g.vertexAttribPointer(5+j,j===4?1:3,g.FLOAT,false,52,from+j*12)
       }
     }
     return {vao,n:b.length/13,s:Math.min(4308,i*128+64),x:(x1+x0)*.5,z:(z1+z0)*.5,y:(y1+y0)*.5+10,
       dx:(x1-x0)*.5+pad,dy:(y1-y0)*.5+22,dz:(z1-z0)*.5+pad}
    })
    this.batches.push({kind,count,ranges:ranges.filter(r=>r.n)})
  }
  g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null)
 }
 draw(view,s,pass,frustum=view.vp){
  if(!this.atlas)return
  const g=this.g,tier=view.tier,reach=[.93,.71,.56][tier]
  g.uniform1i(view.u.instances,1);g.uniform4f(view.u.detail,0,0,0,0)
  for(let {kind,count,ranges} of this.batches){
   const trees=kind==='grove',fine=['fern','turf','rubber'].includes(kind)
   if(pass===5&&!(trees||kind==='rail')||pass!==0&&fine)continue
   let limit=pass===5?78:pass===2?101:pass===3?93:({grove:460,rail:330,bank:322,mast:370,fern:94,turf:83,rubber:57})[kind]*reach
   for(let r of ranges){
     if(!r.n||Math.abs(local(r.s-s))>limit+67)continue
     if(!view.inView(r,frustum))continue
     const far=trees&&(pass!==0||Math.abs(local(r.s-s))>[126,74,49][tier])
     g.bindVertexArray(r.vao)
     g.drawArraysInstanced(g.TRIANGLES,far?36:0,far?12:trees&&tier>0?48:count,r.n)
   }
  }
  g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null);g.uniform1i(view.u.instances,0)
 }
}


// A low-rate, independent WebGPU radiance pass. The rasterizer never waits for a
// mapped buffer. Square-root encoding stores scene-linear inscattering, A stores transmittance.
class SkyVolume {
 constructor(){
  this.enabled=false
  if(navigator.gpu)this.start().catch(e=>this.fallback(e))
 }
 fallback(e){this.enabled=false;this.data=null;this.offline=true;console.warn('Using local sky model',e?.message||'adapter unavailable')}
 async start(){
  const adapter=await navigator.gpu.requestAdapter()
  if(!adapter)return
  const d=this.device=await adapter.requestDevice()
  d.lost.then(e=>this.fallback(e))
  d.addEventListener('uncapturederror',e=>this.fallback(e.error))
  const module=d.createShaderModule({label:'Aella / cloud integration',code:`
   struct View { sun: vec4f, conditions: vec4f }
   @group(0) @binding(0) var<uniform> v: View;
   @vertex fn vs(@builtin(vertex_index) i:u32)->@builtin(position) vec4f {
    return vec4f(f32((i<<1u)&2u)*2.-1.,f32(i&2u)*2.-1.,0.,1.);
   }
   fn random3(a:vec3f)->f32 {
    var p=fract(a*vec3f(.1031,.11369,.13787));
    p+=vec3f(dot(p,p.yzx+vec3f(19.19)));
    return fract((p.x+p.y)*p.z);
   }
   fn volume(p:vec3f)->f32 {
    let i=floor(p);let t=fract(p);let u=t*t*(3.-2.*t);
    let x=vec3f(1.,0.,0.);let y=x.yxz;let z=x.yzx;
    let lower=mix(mix(random3(i),random3(i+x),u.x),mix(random3(i+y),random3(i+y+x),u.x),u.y);
    let upper=mix(mix(random3(i+z),random3(i+z+x),u.x),mix(random3(i+z+y),random3(i+z+y+x),u.x),u.y);
    return mix(lower,upper,u.z);
   }
   fn cloud(p:vec3f,cover:f32)->f32 {
    let shape=.68*volume(p)+.23*volume(p*2.17)+.09*volume(p*5.11);
    return smoothstep(.53-.29*cover,.77-.25*cover,shape);
   }
   @fragment fn fs(@builtin(position) pos:vec4f)->@location(0) vec4f {
    let a=(pos.xy/vec2f(384.,192.)-.5)*vec2f(6.283185,3.141593);
    let ray=vec3f(cos(a.x)*cos(a.y),sin(a.y),sin(a.x)*cos(a.y));
    if(ray.y<.006){return vec4f(0.,0.,0.,1.);}
    let L=v.sun.xyz;let night=v.conditions.z;let cover=v.conditions.x;
    let rain=v.conditions.w;let dusk=v.conditions.y;
    let phase=pow(max(0.,dot(ray,L)),14.);
    let light=mix(vec3f(1.,.98,.925),vec3f(1.64,.68,.26),dusk);
    let wind=vec3f(-.004,0.,.006)*v.sun.w;
    var energy=vec3f(0.);var trans=1.;
    for(var i=0;i<12;i++){
     let u=(f32(i)+.5)/12.;
     let p=ray*((1.52+.69*u)/max(.072,ray.y))+wind;
     let density=cloud(p,cover)*smoothstep(0.,.24,u)*(1.-smoothstep(.62,1.,u));
     let shadow=exp(-2.6*cloud(p+.24*L,cover));
     let opacity=1.-exp(-density*.32/max(.28,ray.y));
     let sky=vec3f(.24,.31,.39)*(.65+u)*(1.-.67*rain);
     let beam=light*shadow*(1.+1.65*phase)*(1.-.75*cover);
     let scatter=mix(sky+beam,vec3f(.018,.027,.049)*(.61+u+.61*shadow),night);
     energy+=trans*opacity*scatter;trans*=1.-opacity;
     if(trans<.018){break;}
    }
    return vec4f(sqrt(energy*.25),trans);
   }`})
  this.pipe=await d.createRenderPipelineAsync({label:'Cloud light probe',layout:'auto',vertex:{module,entryPoint:'vs'},fragment:{module,entryPoint:'fs',targets:[{format:'rgba8unorm'}]}})
  this.tex=d.createTexture({size:[384,192],format:'rgba8unorm',usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC})
  this.staging=d.createBuffer({size:384*192*4,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ})
  this.params=d.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})
  this.group=d.createBindGroup({layout:this.pipe.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.params}}]})
  this.enabled=!this.offline
 }
 integrate(wx,stamp){
  if(!this.enabled||this.pending)return
  this.pending=true
  const d=this.device
  d.queue.writeBuffer(this.params,0,new Float32Array([...wx.light,wx.drift,wx.cloud,wx.sun,wx.night,wx.rain]))
  const e=d.createCommandEncoder()
  const pass=e.beginRenderPass({colorAttachments:[{view:this.tex.createView(),clearValue:[0,0,0,1],loadOp:'clear',storeOp:'store'}]})
  pass.setPipeline(this.pipe);pass.setBindGroup(0,this.group);pass.draw(3);pass.end()
  e.copyTextureToBuffer({texture:this.tex},{buffer:this.staging,bytesPerRow:1536},[384,192])
  d.queue.submit([e.finish()])
  this.staging.mapAsync(GPUMapMode.READ).then(()=>{
   this.data=new Uint8Array(this.staging.getMappedRange().slice(0));this.staging.unmap()
   this.stamp=stamp;this.pending=false
  }).catch(e=>this.fallback(e))
 }
}
// Pack nine calibrated material layers in one sampler. Preserve the mesh and
// grass blade maps on older devices even if the download is interrupted.
const surfaceScans=['grass_ground','brown_mud_02','bark_brown_02'].flatMap(n=>['diff','nor_gl','arm'].map(k=>n+'_'+k+'_1k.jpg'))
async function loadSurfaces(view){
 const g=view.g
 const images=await Promise.all(surfaceScans.map(async file=>{
   let resp=await fetch(raceAsset(file))
   if(!resp.ok)throw Error(file)
   return createImageBitmap(await resp.blob(),{colorSpaceConversion:'none'})
 }))
 g.activeTexture(g.TEXTURE15)
 g.bindTexture(g.TEXTURE_2D_ARRAY,view.scans)

 images.forEach((img,i)=>{
  g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,i,1024,1024,1,g.RGBA,g.UNSIGNED_BYTE,img);img.close()
 })
 g.generateMipmap(g.TEXTURE_2D_ARRAY)
 g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.activeTexture(g.TEXTURE1)
 view.mapped=true
}
// Compact lists for the colour, distance and light passes. None of these
// indices are used by the integrator or by the lap/road collision queries.
function buildDrawLists(sections,ids,buffer){
 const b=new Uint8Array(buffer),v=new Float32Array(buffer)
 const out=new Uint32Array(ids.length+assets.meta.world[1]*2)
 out.set(ids)
 let cursor=ids.length
 for(let box of sections){
  const end=box.start+box.count
  for(let level of ['far','light']){
   let start=cursor
   for(let i=box.start;i<end;i+=3){
    let a=ids[i],m=b[a*24+23]
    if(m===39||m===32)continue // instanced turf replaces hand-placed distant grass
    if(level==='light'&&[1,2,8,13,14,15,19,32,37,38,43,44].includes(m))continue
    if(level==='far'&&m!==1&&m!==2&&m!==8&&m!==12&&m!==19&&m!==37&&m!==43&&m!==44){
     const j=ids[i+1]*6,k=ids[i+2]*6,x=a*6
     const size=Math.abs(v[x]-v[j])+Math.abs(v[x]-v[k])+Math.abs(v[x+1]-v[j+1])+Math.abs(v[x+1]-v[k+1])+Math.abs(v[x+2]-v[j+2])+Math.abs(v[x+2]-v[k+2])
     if(size<(box.k<0?9:2.7))continue
    }
    out[cursor++]=a;out[cursor++]=ids[i+1];out[cursor++]=ids[i+2]
   }
   box[level]=[start,cursor-start]
  }
 }
 return out.subarray(0,cursor)
}
// Phong subdivision on the display mesh. Interpolate packed UVs at edge
// midpoints. Keep hard body seams and flat sponsor panels precisely in place.
function detailModel(g,buffer,ids,name){
 const [base,count]=assets.meta[name],v=new Float32Array(buffer),normal=new Int8Array(buffer)
 const src=new DataView(buffer),bytes=new Uint8Array(buffer)
 const pos=new Float32Array(count*4*13)
 function half(i){
  let h=src.getUint16(i,true),e=h>>10&31
  return (h&32768?-1:1)*(e?1+(h&1023)/1024:(h&1023)/1024)*2**(e?e-15:-14)
 }
 let used=0
 const stride=13,tri=new Float32Array(6*stride)
 const order=[0,3,5,3,1,4,5,4,2,3,4,5]
 for(let i=base;i<base+count;i+=3){
  let mat=bytes[ids[i]*24+23]
  for(let j=0;j<3;j++){
   let slot=j*stride,id=ids[i+j],q=id*24
   for(let k=0;k<3;k++){
    tri[slot+k]=v[id*6+k]
    tri[slot+3+k]=normal[q+12+k]/127
   }
   tri[slot+7]=half(q+16);tri[slot+8]=half(q+18)
   for(let k=0;k<4;k++)tri[slot+9+k]=bytes[q+20+k]/255
  }
  let curved=[4,5,6,9,11,24,25,3,17].includes(mat)
  if(!curved){pos.set(tri.subarray(0,39),used);used+=39;continue}
  for(let j=0;j<3;j++){
   let a=j*stride,b=(j+1)%3*stride,h=a+39
   for(let k=0;k<stride;k++)tri[h+k]=(tri[a+k]+tri[b+k])*.5
   let da=0,db=0,cos=0
   for(let k=0;k<3;k++){
    da+=(tri[h+k]-tri[a+k])*tri[a+3+k]
    db+=(tri[h+k]-tri[b+k])*tri[b+3+k]
    cos+=tri[a+3+k]*tri[b+3+k]
   }
   if(cos>.64&&cos<.999998&&Math.abs(da)+Math.abs(db)<.058){
    for(let k=0;k<3;k++)tri[h+k]-=.31*(da*tri[a+3+k]+db*tri[b+3+k])
   }
  }
  for(let index of order)for(let k=0;k<stride;k++)pos[used++]=tri[index*stride+k]
 }
 const vao=g.createVertexArray()
 g.bindVertexArray(vao)
 const buf=g.createBuffer()
 g.bindBuffer(g.ARRAY_BUFFER,buf);g.bufferData(g.ARRAY_BUFFER,pos.subarray(0,used),g.STATIC_DRAW)
 for(let [id,n,o] of [[0,3,0],[1,4,3],[2,2,7],[3,4,9]]){
  g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,g.FLOAT,false,52,o*4)
 }
 g.bindVertexArray(null)
 return {vao,buf,count:used/13}
}
// Infill beyond the runoff follows adjacent track elevations. The original
// road, kerbs, pit lane, trees, fences and driving surface stay in place.
function infieldMesh(){
 const nx=211,nz=302,dx=5,left=-805,top=-905
 const h=new Float32Array(nx*nz).fill(80),sums=new Float32Array(h.length),weights=new Float32Array(h.length)
 for(let s=0;s<4309;s+=2){
  const q=sample(s),cx=Math.round((q.x-left)/dx),cz=Math.round((q.z-top)/dx)
  for(let z=Math.max(cz-26,0);z<=Math.min(cz+26,nz-1);z++)
   for(let x=Math.max(cx-26,0);x<=Math.min(cx+26,nx-1);x++){
    const a=left+dx*x-q.x,b=top+dx*z-q.z,r=Math.sqrt(a*a+b*b)
    if(r>=130)continue
    const k=z*nx+x,w=(1-r/130)**2/(24+r*r)
    const d=-a*Math.cos(q.a)+b*Math.sin(q.a)
    const edge=sim.track[12*s+(d<0?9:10)]
    const y=q.y+q.b*clamp(d,-edge,edge)
    const offset=r-edge
    h[k]=Math.min(h[k],y-1.9+.47*Math.max(0,offset-5))
    sums[k]+=w*(y-2.9-.085*Math.max(0,offset))
    weights[k]+=w
   }
 }
 const v=new Float32Array(nx*nz*13),ids=[]
 for(let i=0;i<h.length;i++){
  const a=weights[i],y=(sums[i]-7.6*.00038)/(a+.00038)
  h[i]=Math.min(h[i],y+.65*Math.sin(i%nx*.29)*Math.cos(Math.floor(i/nx)*.45))
 }
 for(let z=0;z<nz;z++)for(let x=0;x<nx;x++){
  const i=z*nx+x
  const normal=norm([h[i-1]-h[i+1]||0,dx*2,h[i-nx]-h[i+nx]||0])
  v.set([left+x*dx,h[i],top+z*dx,...normal,0,.8,0,.20,.372,.28,2/255],i*13)
  if(x&&z&&Math.max(h[i],h[i-1],h[i-nx],h[i-nx-1])> -7.49)ids.push(i,i-nx,i-1,i-1,i-nx,i-nx-1)
 }
 return {v,ids:new Uint32Array(ids)}
}
function buildInfield(g){
 const {v,ids}=infieldMesh(),vao=g.createVertexArray()
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,v,g.STATIC_DRAW)
 for(const [index,size,offset] of [[0,3,0],[1,4,3],[2,2,7],[3,4,9]]){
   g.enableVertexAttribArray(index);g.vertexAttribPointer(index,size,g.FLOAT,false,52,offset*4)
 }
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ELEMENT_ARRAY_BUFFER,ids,g.STATIC_DRAW)
 g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null)
 return ()=>{g.bindVertexArray(vao);g.drawElements(g.TRIANGLES,ids.length,g.UNSIGNED_INT,0);g.bindVertexArray(null)}
}
// Measure complete frame intervals. Keep the HUD and output history full size.
class RaceResolution {
 constructor(){this.reset()}
 reset(){
  this.scale=1;this.elapsed=0;this.frames=0;this.fast=0;this.ceiling=1
 }
 sample(ms,tier){
  if(ms<2||ms>100||!Number.isFinite(ms))return
  this.elapsed+=Math.min(ms,65);this.frames++
  if(this.elapsed<850||this.frames<12)return
  const mean=this.elapsed/this.frames
  this.elapsed=this.frames=0
  const floor=tier===0?.75:.6875
  if(mean>19.5){
   // Respond to sustained load, never to one missed frame.
   if(this.scale>floor)this.ceiling=this.scale
   this.scale=Math.max(floor,this.scale-(mean>26?.125:.0625))
   this.fast=0
  }else if(mean<17.25&&this.scale<1){
   this.fast++
   const wait=this.scale+.0625>=this.ceiling&&mean>14?12:4
   if(this.fast>=wait){
    this.scale=Math.min(1,this.scale+.0625);this.fast=0
    // Once a higher step is stable, do not penalize the entire climb.
    this.ceiling=1
   }
  }else this.fast=0
 }
}
class Circuit {
 constructor(canvas){this.canvas=canvas;this.g=canvas.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});this.spray=[];this.budget=new RaceResolution()}
 async prepare(){
  const g=this.g;
  if(!g)throw Error("WebGL 2 is unavailable")
  this.volume=new SkyVolume()
  this.scans=g.createTexture()
  g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D_ARRAY,this.scans)
  g.texStorage3D(g.TEXTURE_2D_ARRAY,11,g.RGBA8,1024,1024,10)
  g.texParameteri(g.TEXTURE_2D_ARRAY,g.TEXTURE_MIN_FILTER,g.LINEAR)
  g.activeTexture(g.TEXTURE0)
  this.limit=Math.min(g.getParameter(g.MAX_TEXTURE_SIZE),g.getParameter(g.MAX_RENDERBUFFER_SIZE),...g.getParameter(g.MAX_VIEWPORT_DIMS))
  const p=this.program=g.createProgram()
  for(let [type,source] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   let shader=g.createShader(type);g.shaderSource(shader,source);g.compileShader(shader)
   if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader))
   g.attachShader(p,shader)
  }
  g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));g.useProgram(p)
  const img=new Image();img.src='atlas.png?track=511'
  const req=await fetch('circuit.bin?track=511')
  if(!req.ok)throw Error("Circuit download failed")
  const buffer=await new Response(req.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  if(buffer.byteLength!==assets.bytes)throw Error("Incomplete circuit download")
  let offset=assets.vertices*24;
  // Each section includes scenery and run-off on both sides of the asphalt.
  // Bounds in world space keep neighbouring legs of the circuit in view.
  const vertices=new Float32Array(buffer,0,offset/4),ids=new Uint32Array(buffer,offset)
  widenPits(vertices,ids)
  paintGrid(buffer,ids)
  surfaceTags(buffer,ids)
  let end=0

  // Split the city-wide backdrop into independent cells for the view frustum.
  const ranges=[]
  for(const [start,count,k] of assets.ranges){
    if(k>=0){ranges.push([start,count,k]);continue}
    let bins=new Map(),cursor=start
    for(let i=start;i<start+count;i+=3){
      let a=6*ids[i],b=6*ids[i+1],c=6*ids[i+2]
      let key=Math.floor((vertices[a]+vertices[b]+vertices[c])/360)*4096+Math.floor((vertices[a+2]+vertices[b+2]+vertices[c+2])/360)
      if(!bins.has(key))bins.set(key,[])
      bins.get(key).push(ids[i],ids[i+1],ids[i+2])
    }
    for(let cell of bins.values()){
      ids.set(cell,cursor);ranges.push([cursor,cell.length,k]);cursor+=cell.length
    }
  }
  this.sections=ranges.map(([start,count,k])=>{
    if(start!==end||count%3||start+count>ids.length)throw Error('Incomplete track geometry')
    end=start+count
    let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let j=start;j<end;j++){
      let i=6*ids[j],x=vertices[i],y=vertices[i+1],z=vertices[i+2]
      x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z)
      x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z)
    }
    if(!Number.isFinite(x0+y0+z0+x1+y1+z1))throw Error('Invalid track vertex')
    return {start,count,k,x:(x0+x1)*.5,y:(y0+y1)*.5,z:(z0+z1)*.5,
      dx:1+(x1-x0)*.5,dy:1+(y1-y0)*.5,dz:1+(z1-z0)*.5}
  })
  if(end!==assets.meta.world[1])throw Error('Circuit section missing')
  for(let [target,view] of [[g.ARRAY_BUFFER,new Uint8Array(buffer,0,offset)],[g.ELEMENT_ARRAY_BUFFER,buildDrawLists(this.sections,ids,buffer)]]){
   g.bindBuffer(target,g.createBuffer());g.bufferData(target,view,g.STATIC_DRAW)
  }
  for(const [id,n,type,normal,start] of [[0,3,g.FLOAT,false,0],[1,4,g.BYTE,true,12],[2,2,g.HALF_FLOAT,false,16],[3,4,g.UNSIGNED_BYTE,true,20]]){
   g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,type,normal,24,start)
  }
  this.high=new Map()
  this.refine=name=>{
   if(!this.high.has(name)){
    // Bounded cache for detailed chassis and shared tyre compounds.
    if(this.high.size===10){
     const [key,val]=this.high.entries().next().value
     g.deleteVertexArray(val.vao);g.deleteBuffer(val.buf);this.high.delete(key)
    }
    this.high.set(name,detailModel(g,buffer,ids,name))
   }
   const mesh=this.high.get(name)
   if(this.high.size>=10){this.high.delete(name);this.high.set(name,mesh)}
   return mesh
  }
  await img.decode()
  let u=this.u={}
  for(let n of ['scanMap','mapped','volumeReady','contact','sceneHDR','botany','instances','tier','towers[0]','eye','vp','model','env','detail','footprint[0]','carHeight[0]','atlas','mirror','surfaceMap','reflection','wakes[0]','lamps[0]','plane','passMode','cameraMode','screen','climate','sunFrame','sunDepth','landscape','weather','lightDir','daylight','entry','teamPaint[0]','dash','weave','roughMap','normals','probe','cloudHDR','tar','stormHDR'])u[n]=g.getUniformLocation(p,n)
  this.atlas=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.atlas);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,gridAtlas(img))
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAX_LEVEL,4);g.generateMipmap(g.TEXTURE_2D)
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  const ext=g.getExtension('EXT_texture_filter_anisotropic')
  if(ext)g.texParameterf(g.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(16,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  g.uniform1i(u.atlas,0);g.uniform1i(u.mirror,1);g.uniform1i(u.surfaceMap,2);g.uniform1i(u.reflection,3)
  let allocate=(slot,width,height)=>{
   g.activeTexture(slot);let tex=g.createTexture();g.bindTexture(g.TEXTURE_2D,tex)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,width,height,0,g.RGBA,g.UNSIGNED_BYTE,null)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR)
   for(let k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
   return tex
  }
  g.uniform1i(u.sunDepth,4)
  g.activeTexture(g.TEXTURE4)
  this.depthTexture=g.createTexture();g.bindTexture(g.TEXTURE_2D,this.depthTexture)
  g.texImage2D(g.TEXTURE_2D,0,g.DEPTH_COMPONENT24,2048,2048,0,g.DEPTH_COMPONENT,g.UNSIGNED_INT,null)
  for(let key of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,key,g.NEAREST)
  this.depthFB=g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER,this.depthFB)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.TEXTURE_2D,this.depthTexture,0)
  g.drawBuffers([g.NONE]);g.readBuffer(g.NONE)
  this.shadows=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
  this.pools=new Float32Array(12*862)
  this.depthField=new Uint8Array(12*862*4)
  this.surfaceMap=allocate(g.TEXTURE2,12,862)
  this.reflectMap=allocate(g.TEXTURE3,960,540)
  this.reflectFB=g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER,this.reflectFB)
  g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.reflectMap,0)
  let depth=g.createRenderbuffer()
  g.bindRenderbuffer(g.RENDERBUFFER,depth);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,960,540)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,depth)
  this.hasReflect=g.checkFramebufferStatus(g.FRAMEBUFFER)===g.FRAMEBUFFER_COMPLETE
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  g.activeTexture(g.TEXTURE1)
  const texture=()=>{let t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,384,108,0,g.RGBA,g.UNSIGNED_BYTE,null);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);return t}
  this.blank=texture();this.rear=texture();this.fb=g.createFramebuffer()
  g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.rear,0)
  g.bindRenderbuffer(g.RENDERBUFFER,g.createRenderbuffer());g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,384,108)
  g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,g.getParameter(g.RENDERBUFFER_BINDING))
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.enable(g.DEPTH_TEST);this.frame=0
  this.probe=allocate(g.TEXTURE11,384,192);this.probeFB=g.createFramebuffer()
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.REPEAT);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
  g.bindFramebuffer(g.FRAMEBUFFER,this.probeFB);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,this.probe,0)
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.activeTexture(g.TEXTURE1)
  await Promise.all([['landscape.png',5],['clouds.webp',12],['surface.webp',13],['overcast.webp',14]].map(async ([file,unit])=>{
   const img=await createImageBitmap(await(await fetch(raceAsset(file))).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'})
   g.activeTexture(g.TEXTURE0+unit);const texture=g.createTexture();g.bindTexture(g.TEXTURE_2D,texture)
   if(unit===5)this.landscape=texture
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);img.close()
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
   if(ext&&(unit===13||unit===5))g.texParameterf(g.TEXTURE_2D,ext.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(8,g.getParameter(ext.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  }))
  for(let [key,unit] of [['landscape',5],['cloudHDR',12],['tar',13],['stormHDR',14],['dash',6],['weave',7],['roughMap',8],['normals',9],['probe',11]])g.uniform1i(u[key],unit)
  this.infield=buildInfield(g)
  this.verge=new Verge(g);g.uniform1i(u.botany,10)
  g.uniform1i(u.scanMap,15)
  this.scanJob=loadSurfaces(this).catch(e=>console.warn('Roadside maps offline',e))
  this.weather=new Atmosphere();this.fx=new FinishPass(g)
  try{await garageModels(this)}catch(error){console.warn('Using circuit mesh fallback',error.message)}
  g.useProgram(p);g.activeTexture(g.TEXTURE1)
 }
 // A live, range-encoded HDR environment map, shared by road, clear coat and visor lighting.
 updateProbe(wx,elapsed){
  const g=this.g,u=this.u
  const stamp=[wx.night,wx.sun,wx.noon,wx.cloud*6|0].join('/')
  const v=this.volume
  if(v.enabled&&v.data&&v.stamp===stamp){
   g.activeTexture(g.TEXTURE15);g.bindTexture(g.TEXTURE_2D_ARRAY,this.scans)
   g.texSubImage3D(g.TEXTURE_2D_ARRAY,0,0,0,9,384,192,1,g.RGBA,g.UNSIGNED_BYTE,v.data)
   g.activeTexture(g.TEXTURE1)
   v.data=null;this.volStamp=stamp;this.volumeFrames=(this.volumeFrames||0)+1
   this.probeTime=undefined
  }
  g.uniform1i(u.volumeReady,+(v.enabled&&stamp===this.volStamp))
  if(v.enabled&&(v.stamp!==stamp||Math.abs(elapsed-this.lastSkyTime)>.65||this.lastSkyTime===undefined)&&!v.pending){
   this.lastSkyTime=elapsed;v.integrate(wx,stamp)
  }
  if(this.probeTime!==undefined&&elapsed-this.probeTime>=0&&elapsed-this.probeTime<.5&&Math.abs(wx.night-this.lastNight)<.035&&Math.abs(wx.cloud-this.lastCover)<.035&&Math.abs(wx.sun-this.lastDusk)<.035&&Math.abs(wx.noon-this.lastNoon)<.035)return
  this.probeTime=elapsed;this.lastNight=wx.night;this.lastCover=wx.cloud;this.lastDusk=wx.sun;this.lastNoon=wx.noon
  g.activeTexture(g.TEXTURE11);g.bindTexture(g.TEXTURE_2D,this.blank)
  g.bindFramebuffer(g.FRAMEBUFFER,this.probeFB);g.viewport(0,0,384,192)
  this.sky(6)
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,this.probe)
  g.generateMipmap(g.TEXTURE_2D);g.activeTexture(g.TEXTURE1)
 }
 draw(name,mat,team=-1,damage=0,brakes=0){
  const g=this.g;g.uniformMatrix4fv(this.u.model,false,mat);g.uniform4f(this.u.detail,brakes,damage,this.inCar?1:0,team+1)
  if(this.hero&&(name.startsWith('car')||name.startsWith('tyre'))){
    const mesh=this.refine(name)
    g.bindVertexArray(mesh.vao);g.drawArrays(g.TRIANGLES,0,mesh.count);g.bindVertexArray(null);return
  }
  const [i,n]=assets.meta[name];g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,i*4)
 }
 carInView(m,vp){
  const b=this.carBounds??={dx:3.7,dy:3.7,dz:3.7}
  b.x=m[12];b.y=m[13];b.z=m[14]
  return this.inView(b,vp)
 }
 inView(box,m){
  // Reject only if the entire padded box lies beyond a clip plane.
  for(let row=0;row<3;row++)for(let sign=-1;sign<=1;sign+=2){
    let a=m[3]+sign*m[row],b=m[7]+sign*m[4+row],c=m[11]+sign*m[8+row]
    let d=m[15]+sign*m[12+row]
    if(a*box.x+b*box.y+c*box.z+d+Math.abs(a)*box.dx+Math.abs(b)*box.dy+Math.abs(c)*box.dz<0)return false
  }
  return true
 }
 track(s,reverse=false,m=this.vp){
  const g=this.g;g.uniformMatrix4fv(this.u.model,false,move());g.uniform4f(this.u.detail,0,0,0,0)
  const centre=this.cullPoint
  for(let box of this.sections){
    // Always include ground, skyline, gantries and the immediate road.
    
    if(!this.inView(box,m))continue
    const origin=centre
    if(origin&&!this.currentRace?.lens?.aerial){
      let x=Math.max(0,Math.abs(origin.x-box.x)-box.dx),z=Math.max(0,Math.abs(origin.z-box.z)-box.dz)
      let far=reverse?201:box.k<0?[1480,940,760][this.tier]:[810,476,348][this.tier]
      if(x*x+z*z>far*far||this.weather.rain>.55&&x*x+z*z>125000)continue
    }
    const d=box.distance||0
    const reach=reverse?42:box.k<0?110:[214,104,76][this.tier]
    const far=d>reach*reach
    const count=far?box.far[1]:box.count
    if(count)g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,(far?box.far[0]:box.start)*4)
  }
  if(!reverse)this.infield()
  this.verge.draw(this,s,reverse?3:0,m)
 }
 project(m,x=0,y=0,z=0){let a=mul2(this.vp,m),p=point(a,x,y,z),d=a[3]*x+a[7]*y+a[11]*z+a[15];return [(1+p[0]/d)/2,(1-p[1]/d)/2,d]}
 sunPass(p,cars,cfg){
  const g=this.g,u=this.u
  let light=this.weather.light
  let x=norm(cross([0,1,0],light)),y=norm(cross(light,x)),origin=point(road(p.s+17,p.d))
  const size=[2048,1280,1024][cfg.quality];let snap=v=>Math.round(v*size/92)*92/size
  let frame=[x[0]/46,y[0]/46,-light[0]/128,0,x[1]/46,y[1]/46,-light[1]/128,0,x[2]/46,y[2]/46,-light[2]/128,0,-snap(dot(x,origin))/46,-snap(dot(y,origin))/46,dot(light,origin)/128,1]
  g.uniformMatrix4fv(u.sunFrame,false,frame);g.uniformMatrix4fv(u.vp,false,frame)
  g.uniform1i(u.passMode,5);g.activeTexture(g.TEXTURE4);g.bindTexture(g.TEXTURE_2D,this.blank)
  g.bindFramebuffer(g.FRAMEBUFFER,this.depthFB);const pixels=[2048,1280,1024][cfg.quality];g.viewport(0,0,pixels,pixels);g.clear(g.DEPTH_BUFFER_BIT)
  g.uniformMatrix4fv(u.model,false,move());g.uniform4f(u.detail,0,0,0,0)
  for(const section of this.sections){
   const {k,light:[i,n]}=section
   let d=local(k-p.s);if(k<0||!n||d< -102||d>124||!this.inView(section,frame))continue
   g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,i*4)
  }
  this.verge.draw(this,p.s,5,frame)
  for(const stop of this.activeCrews)if(stop.pitRun.time>0&&this.inView(stop.bounds,frame))serviceCrew(this,stop,stop.team,true)
  for(let a of cars)if(local(a.s-p.s)<71&&this.carInView(a.mat,frame))a===p?this.draw('car'+seat(p.id,cfg.team),a.mat):this.draw('lod'+teamOf(a.id,cfg.team),a.mat)
  g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,this.depthTexture);g.activeTexture(g.TEXTURE1)
 }
 roadSurface(r){
  if(this.lastRace===r&&this.updateTick===Math.floor(r.tick/50))return
  if(this.lastRace===r&&r.drySurface&&this.dryField&&this.lastGrip===r.baseGrip&&this.lastAssist===r.cfg.assist)return
  this.lastAssist=r.cfg.assist
  const dt=this.lastRace===r?(r.tick-this.hydroTick)/500:-1
  this.dryField=r.drySurface&&this.lastRace!==r
  this.lastGrip=r.baseGrip
  const rise=1-Math.exp(-dt*.7),fall=1-Math.exp(-dt*.18)
  this.hydroTick=r.tick
  this.lastRace=r;this.updateTick=Math.floor(r.tick/50)
  let state=this.depthField,g=this.g
  for(let k=0;k<862;k++){
   let offset=Math.round((.5+(r.cfg.assist===0?.040625:.05)*sim.track[k*60+8])*255)
   let limit=Math.round(2.55*r.limits[k*5]),next=Math.round(2.55*r.limits[(k*5+20)%4309])
   for(let j=0;j<12;j++){
    let ix=12*k+j,i=4*ix
      let film=r.water[ix],low=j<6?Math.max(0,j-1):Math.min(11,j+1)
      let slope=sim.track[k*60+7],runoff=r.water[12*k+low]
      let fill=clamp(film*.77+runoff*.23+slope*(5.5-j)*.34*film+r.raining*.036)
      let level=this.pools[ix]
      level=dt<0?fill:level+(fill-level)*(fill>level?rise:fall)
      this.pools[ix]=level
      state[i]=Math.round((film*.64+.36*level)*255);state[i+1]=offset;state[i+2]=limit;state[i+3]=next
   }
  }
  g.activeTexture(g.TEXTURE2);g.texSubImage2D(g.TEXTURE_2D,0,0,0,12,862,g.RGBA,g.UNSIGNED_BYTE,state)
  g.activeTexture(g.TEXTURE1)
 }
 sky(id){
  let g=this.g
  // Draw the opaque sky even on 16-bit depth targets where 0.99999 rounds to 1.
  g.uniform1i(this.u.passMode,id);if(id===6)g.disable(g.DEPTH_TEST);else g.depthFunc(g.LEQUAL);g.depthMask(false)
  g.drawArrays(g.TRIANGLES,0,3);g.depthMask(true);g.depthFunc(g.LESS);g.enable(g.DEPTH_TEST)
 }
 render(r,cfg,mode){
  const g=this.g,u=this.u,p=r.p,s=p.s,t=cfg.team,q=sample(s),team=cfg.team
  const wx=this.weather.update(r,cfg),rain=wx.rain,headState=wx.head
  const focusStop=p.pitState||r.pitRun
  const pitCam=focusStop&&Math.abs(local(s)-focusStop.box)<2.45
  if(pitCam&&!r.lens?.film)mode=4
  this.serviceView=!!pitCam;this.currentRace=r
  // Use the same resolution budget for the drive and the two broadcast cameras.
  // Preserve the canvas aspect ratio on HiDPI and portrait displays.
  const tier=cfg.quality,dpr=window.devicePixelRatio||1
  const cap=[3840*2160,2560*1440,1920*1080][tier]
  const targetScale=[Math.max(1.6,dpr),Math.max(1,dpr),Math.max(.85,dpr*.8)][tier]
  const density=Math.min(targetScale,[2.5,1.6,1][tier],Math.sqrt(cap/(innerWidth*innerHeight)),this.limit/Math.max(innerWidth,innerHeight))
  let w=Math.max(1,Math.round(innerWidth*density)),h=Math.max(1,Math.round(innerHeight*density))
  if(mode===5&&r.lens.showcase){
    const a=r.lens.aspect
    h=Math.min(this.limit,Math.floor(h*.99),Math.floor(this.limit/a))
    w=Math.max(1,Math.round(h*a))
  }
  if(cfg.record){w=cfg.record[0];h=cfg.record[1]}
  if(g.canvas.width!==w)g.canvas.width=w
  if(g.canvas.height!==h)g.canvas.height=h
  w=g.drawingBufferWidth;h=g.drawingBufferHeight
  if(!w||!h||g.isContextLost())return
  // Native broadcast shots, recordings and showroom cards bypass adaptation.
  const adaptive=mode!==5&&!cfg.native&&!cfg.record&&!r.lens?.showcase
  const factor=adaptive?this.budget.scale:1
  this.autoScale=factor
  w=Math.max(1,Math.round(w*factor));h=Math.max(1,Math.round(h*factor))
  this.fx.resize(w,h,cfg.quality)
  if(!this.fx.active){w=g.drawingBufferWidth;h=g.drawingBufferHeight;this.autoScale=1}
  if(mode===0)dashTexture(this,r)
  // The scene and post passes share slot 5 within WebGL2’s 16-unit budget.
  g.activeTexture(g.TEXTURE5);g.bindTexture(g.TEXTURE_2D,this.landscape);g.activeTexture(g.TEXTURE1)

  this.cullPoint=q;this.tier=cfg.quality;g.uniform1i(u.tier,this.tier)
  g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,this.verge.atlas);g.activeTexture(g.TEXTURE1)
  if(wx.night>.001){
    const towers=this.towerBuffer??=new Float32Array(32)
    for(let j=0;j<4;j++){
      let at=((Math.floor(((s%4309+4309)%4309)/36)+j-1+120)%120)*36
      for(let side of [-1,1]){
        let d=sim.track[at*12+(side<0?9:10)]*side
        towers.set([...point(road(at,d),side*1.76,10.55),1],8*j+(side<0?0:4))
      }
    }
    g.uniform4fv(u['towers[0]'],towers)
  }
  const vehicle=road(p.s,p.d,r.z+(focusStop?.lift||0),p.theta,r.pitch,r.roll)
  this.roadSurface(r)
  g.uniform4f(u.env,wx.wet,rain,r.elapsed,cfg.time)
  g.uniform4f(u.daylight,wx.noon,wx.sun,wx.night,wx.morning)
  g.uniform4f(u.lightDir,...wx.light,wx.drift)
  g.uniform3fv(u.eye,point(vehicle,0,1.14,0))

  g.uniform4f(u.weather,wx.exposure,r.lens?.aerial?Math.min(wx.fog,0.00021+wx.rain*.00012):wx.fog,r.rpm,wx.heat)
  const cover=wx.cloud
  if(this.sortedAt===undefined||Math.abs(local(this.sortedAt-s))>35){
    this.sortedAt=s
    for(let b of this.sections)b.distance=(q.x-b.x)**2+(q.z-b.z)**2
    this.sections.sort((a,b)=>a.distance-b.distance)
    for(let batch of this.verge.batches)batch.ranges.sort((a,b)=>Math.abs(local(a.s-s))-Math.abs(local(b.s-s)))
  }

  let mirrorWet=!r.lens?.aerial&&this.hasReflect&&wx.wet>.085
  let shadows=this.shadows&&wx.night<.88&&cover<.8
  g.uniform1i(u.cameraMode,mode)
  g.uniform4f(u.screen,w,h,mirrorWet?1:0,shadows?(cfg.quality===0?2:1):0)
  g.uniform4f(u.climate,cover,p.v,cfg.line!==false&&!r.pit&&r.gear>=0?1:0,r.crowd)
  g.uniform1i(u.mapped,+!!this.mapped)
  g.uniform1i(u.sceneHDR,+(this.fx.hdr&&this.fx.active))
  this.updateProbe(wx,r.elapsed)
  g.uniform1i(u.passMode,3)
  const lookBack=!!r.lookBack&&mode!==5&&!pitCam
  let cars=r.cars.filter(a=>a===p||(!r.lens?.showcase&&!a.retired&&(r.lens?.aerial||local(a.s-s)>(mode===5?-200:lookBack||r.gear<0&&mode===3?-167:pitCam?-75:-14)&&local(a.s-s)<300))).sort((a,b)=>Math.abs(local(a.s-s))-Math.abs(local(b.s-s)))
  // At the fixed lens the tail of the field becomes the foreground.
  // Give the nearest cars full bodywork, tyres and contact shadows.
  // Bind the same wheel guns, jacks and tyre handoff to every visible stall.
  // A stacked teammate never spawns another crew in the same garage.
  const focus=s
  this.activeCrews=[]
  for(const car of r.cars){
   const b=car===p?focusStop:car.pitState
   if(!b||car.retired||Math.abs(local(car.s-b.box))>46||Math.abs(local(b.box-focus))>[82,65,49][cfg.quality])continue
   const anchor=road(b.box,pitLayout.stall)
   // Keep the whole crew, tools, jacks and walking space together in each view.
   const bounds={x:anchor[12],y:anchor[13],z:anchor[14],dx:8,dy:5,dz:8}
   const stop={p:car,pit:true,pitRun:b,boxAt:b.box,team:teamOf(car.id,t),elapsed:r.elapsed,anchor,bounds}
   const n=this.activeCrews.findIndex(o=>o.boxAt===b.box)
   if(n<0)this.activeCrews.push(stop)
   else if(Math.abs(local(car.s-b.box))<Math.abs(local(this.activeCrews[n].p.s-b.box)))this.activeCrews[n]=stop
  }
  const fp=this.footprints??=new Float32Array(24)
  fp.fill(0)
  const heights=this.heights??=new Float32Array(6)
  for(let i=0;i<cars.length;i++){
   const a=cars[i],m=a.mat=a===p?vehicle:road(a.s,a.d,a.pitState?.lift||0,a.theta)
   if(i<6){
    const j=i*4
    fp[j]=m[12];fp[j+1]=m[14];fp[j+2]=m[8];fp[j+3]=m[10];heights[i]=m[13]
   }
  }
  g.uniform4fv(u['footprint[0]'],fp)
  g.uniform1fv(u['carHeight[0]'],heights)
  if((this.frame++%3===0||r.gear<0||this.lastCamera!==0||this.activeCrews.length)&&mode===0&&!lookBack){
    g.bindTexture(g.TEXTURE_2D,this.blank);g.bindFramebuffer(g.FRAMEBUFFER,this.fb);g.viewport(0,0,384,108)
    g.clearColor(.42,.53,.69,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
    let pos=point(road(s-2.38,p.d,1.12))
    let rearVP=camera(pos,point(road(s-30,p.d,1.07)),[0,1,0],384/108,.65)
    g.uniform3fv(u.eye,pos);g.uniformMatrix4fv(u.vp,false,rearVP)
    this.inCar=false;g.uniform1i(u.sceneHDR,0);this.sky(1);g.uniform1i(u.passMode,3);this.track(s,true,rearVP)
    for(const a of r.cars){
     const d=local(a.s-s)
     if(a===p||a.retired||d>=-2||d<=-118)continue
     const b=a.pitState,m=road(a.s,a.d,b?.lift||0,a.theta)
     if(!this.carInView(m,rearVP))continue
     if(b?.changing)this.draw('car'+seat(a.id,t),m,teamOf(a.id,t))
     else this.draw('lod'+teamOf(a.id,t),m)
    }
    for(const stop of this.activeCrews)if(local(stop.boxAt-s)<1&&this.inView(stop.bounds,rearVP))serviceCrew(this,stop,stop.team,true)
    this.fx.precipitation(rearVP,pos,wx,r.elapsed,2,384,108,[p.v*Math.sin(q.a),0,p.v*Math.cos(q.a)])
    g.useProgram(this.program);g.bindFramebuffer(g.FRAMEBUFFER,null)
  }
  g.uniform1i(u.sceneHDR,+(this.fx.hdr&&this.fx.active));this.lastCamera=mode
  if(shadows)this.sunPass(p,cars,cfg)
  g.bindTexture(g.TEXTURE_2D,this.rear);g.viewport(0,0,w,h)
  g.bindFramebuffer(g.FRAMEBUFFER,null)
  if(!this.fx.active){g.clearColor(.13,.17,.21,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)}
  let eye,target,fov=(61+4*clamp(p.v/92))*Math.PI/180
  if(mode===5){
   eye=r.lens.eye;target=r.lens.aim;fov=r.lens.fov
  }else if(pitCam){
   const shot=serviceCamera(focusStop,r.lookBack)
   eye=shot.eye;target=shot.aim;fov=shot.fov
  }else if(lookBack){
   eye=point(vehicle,0,2.22,5.8);target=point(vehicle,0,.92,-3);fov=1.13
  }else if(mode===3){
   const reversing=r.gear<0
   eye=point(road(s+(reversing?7.1:-7.1),p.d,2.77))
   target=point(road(s+(reversing?-6:6),p.d,1.02));fov=.94
  }
  else {
   const head=mode===0?[headState[0],.997+wx.vibe*.78,.006-headState[1]*.5]:mode===1?[0,1.49,-.78]:[0,.43,2.76]
   let shake=Math.sin(r.elapsed*93)*(.00028+p.v*.000012+clamp(r.impact*.1)*.017+(r.surface===1?.008:0))
   let yaw=-clamp(sample(s+9+p.v*.17).k*2.7+r.steer*.28,-.16,.16)+.029*r.kick
   eye=point(vehicle,...head);target=point(vehicle,...add(head,[mode===0?headState[3]:yaw,mode===0?-.249+headState[1]+wx.vibe:[0,-.163,-.03][mode]+r.gx*.009+shake,1]))
  }
  if(mode===5){
   let aspect=w/h,portrait=aspect<1
   this.vp=camera(eye,target,[r.lens.bank,1,0],aspect,2*Math.atan(Math.tan(fov*.5)*Math.max(1,(r.lens.showcase?1.14:1.39)/aspect)))
   // Shift the optical centre to keep the two lead cars clear of the title.
   for(let j=0;j<16;j+=4){
    this.vp[j]+=(r.lens.film?r.lens.shift||0:r.lens.showcase?.084:portrait?0:.30)*this.vp[j+3]
    this.vp[j+1]-=(!r.lens.showcase&&!r.lens.film&&portrait?.26:0)*this.vp[j+3]
   }
  }else this.vp=camera(eye,target,[mode>=3?0:q.b+r.roll+headState[2],1,0],w/h,Math.max(fov,w/h<1.3?1.44:0))
  if(cfg.quality!==2&&this.fx.active&&!r.lens?.showcase){
    const j=this.frame%8
    let x=[0,-.25,.25,-.375,.125,-.125,.375,-.4375][j],y=[-.167,.167,-.389,-.056,.278,-.278,.056,.389][j]
    for(let i=0;i<16;i+=4){
      this.vp[i]+=1.5*x/w*this.vp[i+3]
      this.vp[i+1]+=1.5*y/h*this.vp[i+3]
    }
  }
  g.uniform3fv(u.eye,eye);g.uniformMatrix4fv(u.vp,false,this.vp)
  if(wx.night>.05){
   const lights=this.lightBuffer??=new Float32Array(32)
   lights.fill(0)
   let used=0,reverse=r.gear<0&&mode===3
   let origin=(s%4309+4309)%4309
   let base=reverse?Math.floor(origin/36)*36:Math.ceil(origin/36)*36
   for(let i=0;i<6&&used<8;i++){
    let at=base+(reverse?-36:36)*i
    if(at>4308)at-=4320
    if(at<0)at+=4320
    for(let side of [-1,1]){
     let d=sim.track[at*12+(side<0?9:10)]*side
     let [x,y,z]=this.project(road(at,d),side*2,10.54,0)
     if(used<8&&z>3&&x>-.12&&x<1.12&&y>-.13&&y<1.13)
      lights.set([x,1-y,z,Math.min(36000,950+z*z*1.87)],4*used++)
    }
   }
   g.uniform4fv(u['lamps[0]'],lights)
  }
  const wakes=this.wakeBuffer??=new Float32Array(24)
  wakes.fill(0)
  let wake=0
  for(let a of cars){
   if(wake>=6||a===p&&mode!==3&&mode!==5||a.v<2||local(a.s-s)>79)continue
   let [x,y,z]=this.project(a.mat,0,.13,-1.91)
   if(z>1)wakes.set([x,1-y,z,clamp(a.v/31)*(a===p?.59:1)*r.water[r.cell(a.s,a.d)]**1.48],4*wake++)
  }
  g.uniform4fv(u['wakes[0]'],wakes)
  this.inCar=false
  if(mirrorWet){
   let base=road(s,p.d),normal=norm(base.slice(4,7)),height=-dot(normal,point(base))
   g.uniform4f(u.plane,...normal,height)
   // Cull against the same road-plane reflection used in the vertex shader.
   const reflect=move(),plane=[...normal,height]
   for(let j=0;j<4;j++)for(let i=0;i<3;i++)reflect[4*j+i]-=2*normal[i]*plane[j]
   const reflectedVP=mul2(this.vp,reflect)
   g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,this.blank)
   g.bindFramebuffer(g.FRAMEBUFFER,this.reflectFB);g.viewport(0,0,[960,480,320][cfg.quality],[540,270,180][cfg.quality])
   g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
   g.uniform1i(u.passMode,2)
   g.uniformMatrix4fv(u.model,false,move());g.uniform4f(u.detail,0,0,0,0)
   for(const section of this.sections){
     const {light:[i,n],k}=section
     let d=local(k-s)*(mode===3&&r.gear<0?-1:1);if(k<0||d< -72||d>[210,155,107][cfg.quality]||!n||!this.inView(section,reflectedVP))continue
     g.drawElements(g.TRIANGLES,n,g.UNSIGNED_INT,i*4)
   }
   this.verge.draw(this,s,2,reflectedVP)
   for(let a of cars)if((a!==p||mode===3||mode===5)&&Math.abs(local(a.s-s))<80&&this.carInView(a.mat,reflectedVP))this.draw('lod'+teamOf(a.id,t),a.mat)
   for(const stop of this.activeCrews)if(Math.abs(local(stop.boxAt-s))<35&&this.inView(stop.bounds,reflectedVP))serviceCrew(this,stop,stop.team,true)
   this.sky(4);g.bindFramebuffer(g.FRAMEBUFFER,null);g.bindTexture(g.TEXTURE_2D,this.reflectMap)
   g.activeTexture(g.TEXTURE1);g.viewport(0,0,w,h)
  }
  this.fx.begin();g.uniform1i(u.passMode,0)
  this.spray=[];this.inCar=mode===0&&!lookBack
  for(let a of cars){
   let player=a===p,d=local(a.s-s),m=a.mat,j=seat(a.id,t),c=lineUp[j]

   if(!player&&!this.carInView(m,this.vp))continue
   if(!player&&!a.pitState?.time&&Math.abs(local(a.s-focus))>(mode===5?[59,37,26][cfg.quality]:[65,32,21][cfg.quality])){this.draw('lod'+c,m);continue}
   if(mode===2&&player&&!lookBack)continue
   this.hero=player&&cfg.quality!==2||cfg.quality===0&&Math.abs(d)<12
   const repair=a.pitState,remaining=repair?.repair?clamp((repair.total-repair.time)/repair.repair):1
   this.draw('car'+j,m,c,a===r.p&&a.id===21?r.front:(a.serviceDamage||0)*remaining,player?r.rear:0)
   if(!player||lookBack||mode!==0&&!r.lens?.cockpit)this.draw('head'+c,m)
   for(let i=0;i<4;i++){
    let f=i<2,side=i%2?1:-1,tyre=r.tires[i],rad=f?.3525:.355
    if((player?focusStop:a.pitState)?.changing)continue
    let angle=player?(f?-Math.atan(Math.tan(r.steer)/(1+side*.81*Math.tan(r.steer)/3.4)):0)-tyre.bend:f?-Math.atan(3.4*sample(a.s+3).k)-a.theta*.25:0
    let pressure=player?.68+.32*tyre.pressure/153:1,R=move();R[5]=R[10]=pressure
    let wheel=mul(m,move(side*(f?.81:.7625),rad*pressure-(player?r.z:0),f?1.853:-1.547),ry(angle),rz(side*(f?.048:.026)),rx(a.s/rad%TAU),R)
    const load=clamp(a.v*a.v/9650+(player?Math.abs(r.gy)*.095+.13*Math.abs(r.gx):0))
    g.uniform4f(u.contact,m[4],m[5],m[6],rad*pressure-.008-load*.009)
    wheel[13]-=.008+load*.009
    this.draw('tyre'+(+!f)+a.tyre+(+(!player&&Math.abs(local(a.s-focus))>19)),wheel,-1,0,player?tyre.brake:230)
    g.uniform4f(u.contact,0,0,0,0)
   }
   this.hero=false
  }
  this.wheel=mul(vehicle,move(0,.781,.456),rx(.205),rz(clamp(r.steer*5.7,-2.52,2.52)))
  if(!lookBack&&mode!==2&&!r.lens?.aerial&&!r.lens?.broadcast){
   renderModel(this,'wheel','wheel'+t,this.wheel,t,seat(p.id,t))
   if(this.meshes?.wheel)this.draw('gloves'+t,this.wheel)
   for(let side of [-1,1]){
    let wrist=point(this.wheel,side*.183,-.081,-.065),elbow=point(vehicle,side*.233,.491,.137),z=sub(wrist,elbow),x=norm(cross([0,1,0],z)),y=norm(cross(z,x))
    this.draw('arm'+t,matrix(x,y,z,elbow))
   }
  }
  // Opaque cars and cockpit populate depth before shading the road behind them.
  this.track(focus,false)
  if(r.phase==='rollingLights')for(let j=0;j<3;j++){
    let sign=j===0?-1:1,time=r.stop>0?0:Math.max(0,r.timer-j*.18-.23),run=clamp(time*2.8),stride=time*12.2+1.92*j,step=Math.sin(stride)*run
    let hips=road(s+(j===2?5.55:3.5),p.d+sign*(1.26+Math.min(6,1.97*time*run)+(j===2?1.04:0)),.839+step*step*.031,-sign*(.14+1.405*run))
    let chest=mul(hips,rx(-.093*run),move(0,-.839,0)),key='crew'+t+'_'
    this.draw(key+0,chest)
    for(let i=0;i<2;i++){
     let k=i?1:-1,swing=k*step*.53,thigh=mul(hips,move(.107*k),rx(.108+swing))
     this.draw(key+1,thigh);this.draw(key+2,mul(thigh,move(0,-.38),rx(-.216-run*(.31+.294*k*Math.cos(stride)))))
     let arm=mul(chest,move(.208*k,1.317,0),rz(k*.1),rx(-swing*.76))
     this.draw(key+5,arm)
     this.draw(key+(3+i),mul(arm,move(0,-.28,.051),rx(.08+run*(.19-.23*k*step))))
    }
  }
  if(Math.abs(local(s))<320)for(let i=0;i<5;i++)for(let j=0;j<2;j++)this.draw(i<r.lights?'red':'black',road(23.67,1.66-.83*i,4.91+j*.56))
  for(let a of r.debris)if(Math.abs(local(a.s-s))<84)this.draw('shard',mul(road(a.s,a.d,a.h+.08,a.life*9),rx(a.life*12)))
  for(let a of r.marks)if(Math.abs(local(a[0]-s))<74)for(let dx of [-.75,.75])this.draw('mark',road(a[0],a[1]+dx,.019))
  if(r.sparks>.04){
    const count=Math.ceil((cfg.quality===2?25:47)*Math.sqrt(r.sparks))
    for(let i=0;i<count;i++){
      let k=(r.elapsed*(3.5+.96*Math.sin(i*14))+i*.618)%1,dx=Math.sin(31.4*i+1.81*i),m=road(s-1.85-k*(3.68+1.46*Math.sin(i)),p.d+1.5*k*dx,.038+k*(1-k)*(.36+.72*Math.cos(i)**2),dx*.41)
      let l=.21+.46*Math.cos(i*6.1)**2
      for(let j=0;j<12;j++)m[j]*=j<8?.52:l
      this.draw('spark',m)
    }
  }
  for(const stop of this.activeCrews)if(this.inView(stop.bounds,this.vp))serviceCrew(this,stop,stop.team)
  this.sky(1)
  g.activeTexture(g.TEXTURE10);g.bindTexture(g.TEXTURE_2D,this.fx.targets[1].tex);g.activeTexture(g.TEXTURE1)
  this.fx.end(this,cars,r,cfg,mode,eye)
 }
}
