/* Path tracer of the places of Oasis. Every place is modelled here, from
   scratch, and baked into a 360 degree picture with its depth.
   Units are meters; the eyes are at the origin, 1.6 m above the floor. */
export const EYE = 1.6
const quat = (yaw = 0, pitch = 0, roll = 0) => {
  const [a, b, c] = [yaw, pitch, roll].map(v => v * Math.PI / 360)
  const mul = (p, q) => [
    p[3] * q[0] + p[0] * q[3] + p[1] * q[2] - p[2] * q[1], p[3] * q[1] - p[0] * q[2] + p[1] * q[3] + p[2] * q[0],
    p[3] * q[2] + p[0] * q[1] - p[1] * q[0] + p[2] * q[3], p[3] * q[3] - p[0] * q[0] - p[1] * q[1] - p[2] * q[2]]
  return mul(mul([0, Math.sin(a), 0, Math.cos(a)], [Math.sin(b), 0, 0, Math.cos(b)]), [0, 0, Math.sin(c), Math.cos(c)])
}
const rot = ([x, y, z, w], [a, b, c]) => {
  const t = [2 * (y * c - z * b), 2 * (z * a - x * c), 2 * (x * b - y * a)]
  return [a + w * t[0] + y * t[2] - z * t[1], b + w * t[1] + z * t[0] - x * t[2], c + w * t[2] + x * t[1] - y * t[0]]
}

export class Scene {
  mats = []; groups = []; lights = []; prims = 0
  mat(color, o = {}) { this.mats.push({ color, rough: 1, metal: 0, emit: 0, pattern: 0, scale: 1, spec: .04, ...o }); return this.mats.length - 1 }
  /* Pieces inside a group are placed relative to it. */
  group(build, at = [0, 0, 0], yaw = 0) {
    const list = []; const q = quat(yaw)
    const put = (type, mat, c, h, round = 0, r = [0, 0, 0]) => {
      const p = rot(q, c).map((v, i) => v + at[i]); const own = quat(yaw + r[0], r[1], r[2])
      const reach = [0, 1, 2].map(i => { const e = [[h[0], 0, 0], [0, h[1], 0], [0, 0, h[2]]].map(v => rot(own, v)[i]); return Math.abs(e[0]) + Math.abs(e[1]) + Math.abs(e[2]) })
      list.push({ type, mat, a: p, b: h, round, q: own, lo: p.map((v, i) => v - reach[i]), hi: p.map((v, i) => v + reach[i]) })
    }
    const world = v => rot(q, v).map((n, i) => n + at[i])
    const api = {
      box: (m, c, s, r) => put(0, m, c, s.map(v => v / 2), 0, r), soft: (m, c, s, round, r) => put(1, m, c, s.map(v => v / 2), round, r),
      ball: (m, c, s, r) => put(2, m, c, typeof s === 'number' ? [s, s, s] : s, 0, r), tube: (m, c, radius, height, r) => put(3, m, c, [radius, height / 2, radius], 0, r),
      tri: (m, a, b, c) => { const v = [a, b, c].map(world); list.push({ type: 4, mat: m, a: v[0], b: v[1], round: 0, q: [...v[2], 0], lo: [0, 1, 2].map(i => Math.min(...v.map(p => p[i]))), hi: [0, 1, 2].map(i => Math.max(...v.map(p => p[i]))) }) },
      rod: (m, a, b, radius) => { const v = [a, b].map(world); list.push({ type: 5, mat: m, a: v[0], b: v[1], round: radius, q: [0, 0, 0, 1], lo: [0, 1, 2].map(i => Math.min(v[0][i], v[1][i]) - radius), hi: [0, 1, 2].map(i => Math.max(v[0][i], v[1][i]) + radius) }) },
    }
    build(api)
    if (list.length) { this.groups.push(list); this.prims += list.length }
  }
  portal(corner, u, v, power = 1) { this.lights.push([0, corner, u, v, power]) }
  bulb(center, radius, color) { this.lights.push([1, center, [radius, 0, 0], color, 1]) }
  data() {
    const W = 1024; const texels = []; const push = (...v) => texels.push(...v)
    const table = this.groups.map(list => {
      const start = texels.length / 4
      for (const p of list) push(p.type, p.mat, p.round, 0, ...p.a, 0, ...p.b, 0, ...p.q)
      return { start, count: list.length, lo: [0, 1, 2].map(i => Math.min(...list.map(p => p.lo[i])) - 1e-3), hi: [0, 1, 2].map(i => Math.max(...list.map(p => p.hi[i])) + 1e-3) }
    })
    const groups = texels.length / 4; for (const g of table) push(...g.lo, g.start, ...g.hi, g.count)
    const mats = texels.length / 4; for (const m of this.mats) push(...m.color, m.pattern, m.rough, m.metal, m.emit, m.scale, m.spec, 0, 0, 0)
    const lights = texels.length / 4; for (const [k, c, u, v, power] of this.lights) push(...c, k, ...u, power, ...v, 0)
    const height = Math.ceil(texels.length / 4 / W); const array = new Float32Array(W * height * 4); array.set(texels)
    return { array, width: W, height, groups, groupCount: table.length, mats, lights, lightCount: this.lights.length }
  }
}

const shader = place => `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D D; uniform vec2 size; uniform ivec4 base; uniform ivec2 count; uniform int frame, samples, aux; uniform float exposure;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1; layout(location=2) out vec4 o2;
#define PI 3.14159265
uint seed; float rnd(){ seed=seed*747796405u+2891336453u; uint w=((seed>>((seed>>28u)+4u))^seed)*277803737u; w=(w>>22u)^w; return float(w)/4294967296.; }
vec4 tx(int i){ return texelFetch(D, ivec2(i&1023, i>>10), 0); }
vec3 qr(vec4 q, vec3 v){ return v+2.*cross(q.xyz, cross(q.xyz,v)+q.w*v); }
float h1(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
struct Hit{ float t; vec3 n; int m; vec3 l; vec3 ln; };
float iround(vec3 ro, vec3 rd, vec3 s, float r){
  vec3 m=1./rd, n=m*ro, k=abs(m)*(s+r), t1=-n-k, t2=-n+k; float tN=max(max(t1.x,t1.y),t1.z), tF=min(min(t2.x,t2.y),t2.z);
  if(tN>tF||tF<0.) return -1.; float t=tN; vec3 pos=ro+t*rd, g=sign(pos); ro*=g; rd*=g; pos*=g; pos-=s; pos=max(pos.xyz,pos.yzx);
  if(min(min(pos.x,pos.y),pos.z)<0.) return t; vec3 oc=ro-s, dd=rd*rd, oo=oc*oc, od=oc*rd; float ra2=r*r; t=1e20;
  float b=od.x+od.y+od.z, c=oo.x+oo.y+oo.z-ra2, h=b*b-c; if(h>0.) t=-b-sqrt(h);
  float a=dd.y+dd.z; b=od.y+od.z; c=oo.y+oo.z-ra2; h=b*b-a*c; if(h>0.){ h=(-b-sqrt(h))/a; if(h>0.&&h<t&&abs(ro.x+rd.x*h)<s.x) t=h; }
  a=dd.z+dd.x; b=od.z+od.x; c=oo.z+oo.x-ra2; h=b*b-a*c; if(h>0.){ h=(-b-sqrt(h))/a; if(h>0.&&h<t&&abs(ro.y+rd.y*h)<s.y) t=h; }
  a=dd.x+dd.y; b=od.x+od.y; c=oo.x+oo.y-ra2; h=b*b-a*c; if(h>0.){ h=(-b-sqrt(h))/a; if(h>0.&&h<t&&abs(ro.z+rd.z*h)<s.z) t=h; }
  return t>1e19?-1.:t; }
bool trace(vec3 ro, vec3 rd, float far, bool any, out Hit H){
  H.t=far; H.m=-1; vec3 inv=1./rd;
  for(int g=0; g<count.x; g++){
    vec4 lo=tx(base.x+g*2), hi=tx(base.x+g*2+1); vec3 a=(lo.xyz-ro)*inv, b=(hi.xyz-ro)*inv, mn=min(a,b), mx=max(a,b);
    float tn=max(max(mn.x,mn.y),mn.z), tf=min(min(mx.x,mx.y),mx.z); if(tn>tf||tf<0.||tn>H.t) continue;
    int s=int(lo.w), n=int(hi.w);
    for(int i=0;i<n;i++){
      vec4 p0=tx(s+i*4), p1=tx(s+i*4+1), p2=tx(s+i*4+2), q=tx(s+i*4+3); int ty=int(p0.x); float t=-1.; vec3 nn=vec3(0), lp, ln;
      if(ty==4){ vec3 e1=p2.xyz-p1.xyz, e2=q.xyz-p1.xyz, r=ro-p1.xyz, c=cross(e1,e2), k=cross(r,rd); float d=1./dot(rd,c), u=d*dot(-k,e2), v=d*dot(k,e1); t=d*dot(-c,r); if(u<0.||v<0.||u+v>1.) t=-1.; nn=normalize(c); lp=vec3(u,v,0); ln=nn; }
      else if(ty==5){ float near=max(0.,dot((p1.xyz+p2.xyz)*.5-ro,rd)-length(p2.xyz-p1.xyz)); vec3 O=ro+rd*near, ba=p2.xyz-p1.xyz, oa=O-p1.xyz; float bb=dot(ba,ba), bd=dot(ba,rd), bo=dot(ba,oa); vec3 dq=rd-ba*(bd/bb), oq=oa-ba*(bo/bb); float A=dot(dq,dq), B=dot(dq,oq), tc=-B/max(A,1e-9); vec3 cq=oq+dq*tc; float k2=p0.z*p0.z-dot(cq,cq), h=k2, C;
        if(h>=0.){ float tt=tc-sqrt(k2/max(A,1e-9)), y=bo+tt*bd; if(y>0.&&y<bb) t=tt; else { vec3 oc=y<=0.?oa:O-p2.xyz; B=dot(rd,oc); C=dot(oc,oc)-p0.z*p0.z; h=B*B-C; if(h>0.) t=-B-sqrt(h); } if(t>0.){ vec3 p=oa+t*rd; nn=normalize(p-ba*clamp(dot(p,ba)/bb,0.,1.)); lp=p; ln=nn; t+=near; } } }
      else { vec4 iq=vec4(-q.xyz,q.w); vec3 o=qr(iq,ro-p1.xyz), d=qr(iq,rd), h=p2.xyz;
        if(ty==0){ vec3 m=1./d, k=abs(m)*h, a1=-m*o-k, a2=-m*o+k; float tN=max(max(a1.x,a1.y),a1.z), tF=min(min(a2.x,a2.y),a2.z); if(tN<=tF&&tF>0.){ if(tN>1e-4){ t=tN; ln=-sign(d)*step(a1.yzx,a1.xyz)*step(a1.zxy,a1.xyz); } else { t=tF; ln=sign(d)*step(a2.xyz,a2.yzx)*step(a2.xyz,a2.zxy)*-1.; } } }
        else if(ty==1){ t=iround(o,d,h-p0.z,p0.z); if(t>0.){ vec3 p=o+t*d; vec3 e=h-p0.z; ln=normalize(sign(p)*max(abs(p)-e,0.)+1e-6*sign(p)); } }
        else if(ty==2){ vec3 on=o/h, dn=d/h; float A=dot(dn,dn), B=dot(on,dn), C=dot(on,on)-1., k=B*B-A*C; if(k>0.){ t=(-B-sqrt(k))/A; ln=normalize((o+t*d)/(h*h)); } }
        else { float A=dot(d.xz,d.xz), B=dot(o.xz,d.xz), C=dot(o.xz,o.xz)-h.x*h.x, k=B*B-A*C; if(k>0.){ float a1=(-B-sqrt(k))/A, y=o.y+a1*d.y; if(abs(y)<h.y&&a1>0.){ t=a1; ln=vec3((o.xz+t*d.xz)/h.x,0).xzy; } else { float s1=-sign(d.y); a1=(s1*h.y-o.y)/d.y; vec2 p=o.xz+a1*d.xz; if(a1>0.&&dot(p,p)<h.x*h.x){ t=a1; ln=vec3(0,s1,0); } } } }
        if(t>0.){ lp=o+t*d; nn=qr(q,ln); } }
      if(t>1e-4&&t<H.t){ H.t=t; H.n=dot(nn,rd)>0.?-nn:nn; H.m=int(p0.y); H.l=lp; H.ln=ln; if(any) return true; } } }
  return H.m>=0; }
vec2 facing(vec3 l, vec3 n){ vec3 a=abs(n); return a.y>a.x&&a.y>a.z?l.xz:a.x>a.z?l.zy:l.xy; }
vec3 pattern(int id, float s, vec3 c, Hit H, vec3 p, inout float rough){
  vec2 u=facing(H.l,H.ln)*s;
  if(id==1){ vec2 q=p.zx*s; float row=floor(q.y/.14); q.x+=h1(vec2(row,3.))*1.7; vec2 id2=vec2(floor(q.x/1.5),row); float tone=h1(id2), g=fbm(vec2(q.x*2.2,q.y*34.)+id2*9.), e=min(fract(q.y/.14),1.-fract(q.y/.14))*.14, e2=min(fract(q.x/1.5),1.-fract(q.x/1.5))*1.5; rough=.28+.22*g; return c*(.72+.42*tone)*(.72+.5*g)*mix(.35,1.,smoothstep(0.,.0035,min(e,e2))); }
  if(id==2){ float g=fbm(vec2(u.x*1.6,u.y*26.)); rough=.38+.2*g; return c*(.66+.62*g); }
  if(id==3){ float w=.5+.5*sin(u.x*900.)*sin(u.y*900.), g=fbm(u*38.); return c*(.8+.25*g+.1*w); }
  if(id==4) return c*(.95+.08*fbm(u*5.)+.02*vn(u*160.));
  if(id==5){ vec2 q=H.l.xz*s; float r=length(q*vec2(1,1.35)), band=smoothstep(.02,.0,abs(fract(r*3.2)-.5)-.1), g=fbm(q*50.); return mix(c,vec3(.75,.72,.66),band*.55)*(.75+.45*g); }
  if(id==6){ float g=fbm(u*3.)*.6+fbm(u*21.)*.4; rough=.42+.4*g; return c*(.7+.55*g); }
  if(id==7){ vec2 q=fract(u/.05)-.5; return c*mix(.12,1.,smoothstep(.1,.13,length(q))); }
  if(id==8){ vec2 q=u; float a=fbm(q*1.6+3.), b=sin(q.x*4.+a*7.)*.5+.5; vec3 k=mix(vec3(.02,.05,.2),vec3(.1,.42,.8),a*1.3); k=mix(k,vec3(.9,.42,.2),smoothstep(.62,.9,b*a*1.7)); return k; }
  if(id==9){ rough=.22+.2*fbm(vec2(u.x*3.,u.y*180.)); return c*(.9+.15*vn(vec2(u.x*2.,u.y*260.))); }
  if(id==10){ float v=smoothstep(.012,0.,abs(H.l.x*.35))*.2; return c*(.65+.7*fbm(u*9.))+v*c; }
  return c; }
${place}
vec3 cosine(vec3 n){ float a=rnd()*2.*PI, z=rnd()*2.-1.; return normalize(n+vec3(sqrt(1.-z*z)*vec2(cos(a),sin(a)),z)*.9999); }
vec3 radiance(vec3 ro, vec3 rd, out vec3 alb, out vec4 nd){
  vec3 L=vec3(0), T=vec3(1); bool spec=true; alb=vec3(1); nd=vec4(0,0,0,0);
  for(int b=0;b<6;b++){ Hit H; bool hit=trace(ro,rd,1e4,false,H); Hit G; if(ground(ro,rd,H.t,G)){ H=G; hit=true; }
    if(!hit){ vec3 e=sky(rd,b==0); if(b==0){ alb=max(e,vec3(1e-3)); L=alb; } else if(spec) L+=T*min(e,vec3(6)); break; }
    vec3 p=ro+rd*H.t; vec4 m0=tx(base.y+H.m*3), m1=tx(base.y+H.m*3+1); float rough=m1.x; vec3 n=H.n, c=pattern(int(m0.w),m1.w,m0.rgb,H,p,rough);
    if(H.m>=900){ c=H.l; rough=H.ln.x; m1=vec4(rough,0,0,1); }
    if(b==0){ alb=max(c,vec3(.02)); nd=vec4(n,1./H.t); if(H.m==901) alb=vec3(1); if(aux>0&&m1.z<=0.) break; }
    if(m1.z>0.){ if(b==0) alb=c*m1.z; if(spec||b==0) L+=T*c*m1.z; break; }
    if(H.m==901){ float k=pow(1.-max(dot(-rd,n),0.),5.); T*=vec3(.2,.24,.27)+.76*k; if(b==0) alb=vec3(1); rd=reflect(rd,n); rd.y=abs(rd.y); ro=p+n*4e-3; spec=true; continue; }
    float f0=H.m>=900?H.ln.y:tx(base.y+H.m*3+2).x, F=mix(f0,1.,pow(1.-max(dot(-rd,n),0.),5.)*(1.-rough*.75)); bool metal=m1.y>.5;
    if(metal||rnd()<F){ vec3 r=reflect(rd,n); rd=normalize(r+rough*rough*(cosine(n)-n*.5)); if(dot(rd,n)<0.) rd=reflect(rd,n); if(metal) T*=c; spec=true; ro=p+n*2e-3; continue; }
    T*=c; spec=false; ro=p+n*2e-3; vec3 s=sunColor();
    if(s.x>0.){ vec3 d=normalize(sunDir()+.012*(vec3(rnd(),rnd(),rnd())-.5)); float k=dot(n,d); if(k>0.){ Hit S; if(!trace(ro,d,1e4,true,S)&&!shaded(ro,d)) L+=T*s*k; } }
    #ifndef OPEN
    if(count.y>0){ int i=min(int(rnd()*float(count.y)),count.y-1); vec4 a=tx(base.z+i*3), u=tx(base.z+i*3+1), v=tx(base.z+i*3+2); vec3 q,ln,e;float area;
      if(a.w<.5){ q=a.xyz+u.xyz*rnd()+v.xyz*rnd(); vec3 c2=cross(u.xyz,v.xyz); area=length(c2); ln=c2/area; }
      else { vec3 z=normalize(ro-a.xyz); q=a.xyz+u.x*cosine(z); ln=normalize(q-a.xyz); area=2.*PI*u.x*u.x; }
      vec3 d=q-ro; float r2=dot(d,d), r=sqrt(r2); d/=r; float k=dot(n,d), g=abs(dot(ln,d));
      if(k>0.){ Hit S; if(!trace(ro,d,r-(a.w<.5?2e-3:.03),true,S)){ e=a.w<.5?sky(d,false)*u.w:v.xyz; L+=T*e*min(k*g*area/(PI*r2),8.)*float(count.y); } } }
#else
    spec=true;
#endif
    rd=cosine(n); if(b>2){ float q=max(max(T.x,T.y),T.z); if(rnd()>q) break; T/=q; } }
  return min(L,vec3(12)); }
void main(){ vec3 sum=vec3(0), alb=vec3(0); vec4 nd=vec4(0);
  for(int s=0;s<samples;s++){ seed=uint(gl_FragCoord.x)*1973u+uint(gl_FragCoord.y)*9277u*4099u+uint(frame*64+s)*26699u; rnd();rnd();
    vec2 j=aux==1?vec2(.5):vec2(rnd(),rnd()); vec2 uv=(floor(gl_FragCoord.xy)+j)/size; float a=(uv.x-.5)*2.*PI, e=(uv.y-.5)*PI; vec3 rd=vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)), al; vec4 g;
    sum+=radiance(vec3(0),rd,al,g); alb+=al; nd+=g; }
  o0=vec4(sum,float(samples)); o1=vec4(alb,float(samples)); o2=nd; }`

const filter = `#version 300 es
precision highp float; uniform sampler2D C,N; uniform int stride,pass; uniform vec2 size; out vec4 o;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), S=ivec2(size); vec4 n=texelFetch(N,p,0); vec3 c=texelFetch(C,p,0).rgb, sum=vec3(0); float w=0., k[3]=float[3](.375,.25,.0625); float lc=dot(c,vec3(.33));
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ ivec2 q=ivec2((p.x+x*stride+S.x)%S.x, clamp(p.y+y*stride,0,S.y-1)); vec4 m=texelFetch(N,q,0); vec3 d=min(texelFetch(C,q,0).rgb,pass==0?vec3(6):vec3(99)); float l=dot(d,vec3(.33));
    float g=k[abs(x)]*k[abs(y)]*pow(max(dot(n.xyz,m.xyz),0.),32.)*exp(-abs(n.w-m.w)/(n.w*.04+1e-4)); g*=pass==0?1./(1.+l):exp(-abs(l-lc)/(.22*lc+.02)); if(dot(n.xyz,n.xyz)<.01) g=x==0&&y==0?1.:0.; sum+=d*g; w+=g; }
  o=vec4(w>0.?sum/w:c,1); }`
const finish = `#version 300 es
precision highp float; uniform sampler2D C,M,A,N; uniform float exposure; out vec4 o;
vec3 aces(vec3 x){ x*=exposure; mat3 a=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), S=textureSize(C,0); vec4 n=texelFetch(N,p,0); vec2 f=gl_FragCoord.xy*.5-.5; ivec2 b=ivec2(floor(f)); vec3 sum=vec3(0), plain=vec3(0); float w=0.,v=0.;
  for(int y=-1;y<=2;y++) for(int x=-1;x<=2;x++){ ivec2 q=ivec2((b.x+x+S.x)%S.x,clamp(b.y+y,0,S.y-1)); vec4 m=texelFetch(M,q,0); vec3 d=texelFetch(C,q,0).rgb; vec2 e=f-vec2(b+ivec2(x,y)); float g=exp(-dot(e,e)*1.1); plain+=d*g; v+=g;
    g*=pow(max(dot(n.xyz,m.xyz),0.),24.)*exp(-abs(n.w-m.w)/(n.w*.03+1e-4)); sum+=d*g; w+=g; }
  vec3 c=dot(n.xyz,n.xyz)<.002?vec3(1):w>1e-3?sum/w:plain/v; c=aces(c*texelFetch(A,p,0).rgb); c=mix(c*12.92,1.055*pow(max(c,vec3(.0031)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5)-.5)/255.; o=vec4(c,1); }`

export async function bake({ scene, place, width, frames, samples = 2, exposure = 1, tile = 256, denoise = 5, detail = 3 }) {
  const height = width / 2; const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const gl = canvas.getContext('webgl2', { antialias: false, preserveDrawingBuffer: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend')
  const compile = source => {
    const program = gl.createProgram()
    for (const [type, text] of [[gl.VERTEX_SHADER, '#version 300 es\nvoid main(){ gl_Position=vec4(vec2((gl_VertexID<<1)&2,gl_VertexID&2)*2.-1.,0,1); }'], [gl.FRAGMENT_SHADER, source]]) {
      const s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(program, s)
    }
    gl.linkProgram(program); if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); return program
  }
  const texture = (w, h, data = null) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, data)
    for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); return t
  }
  const target = textures => {
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f)
    textures.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); gl.drawBuffers(textures.map((_, i) => gl.COLOR_ATTACHMENT0 + i)); return f
  }
  const data = scene.data(); const D = texture(data.width, data.height, data.array); const main = compile(shader(place))
  const set = (program, values) => { gl.useProgram(program); for (const [name, [kind, ...v]] of Object.entries(values)) gl[`uniform${kind}`](gl.getUniformLocation(program, name), ...v) }
  const bind = list => list.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) })
  /* Average, with the texture of things apart from the light they receive. */
  const average = compile(`#version 300 es
precision highp float; uniform sampler2D C,A,N; layout(location=0) out vec4 a; layout(location=1) out vec4 b; layout(location=2) out vec4 c;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 x=texelFetch(C,p,0), y=texelFetch(A,p,0), n=texelFetch(N,p,0); b=vec4(y.rgb/y.w,1); a=vec4(x.rgb/x.w/b.rgb,1); c=vec4(length(n.xyz)>0.?normalize(n.xyz)*min(1.,length(n.xyz)/x.w*1.02):vec3(0),n.w/x.w); }`)
  const render = async (w, h, passes, count, aux) => {
    const sums = [0, 1, 2].map(() => texture(w, h)); const frame = target(sums); gl.clearColor(0, 0, 0, 0); gl.disable(gl.SCISSOR_TEST); gl.clear(gl.COLOR_BUFFER_BIT)
    for (let i = 0; i < passes; i++) for (let y = 0; y < h; y += tile) for (let x = 0; x < w; x += tile) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame); gl.viewport(0, 0, w, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(x, y, tile, tile); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE)
      bind([D]); set(main, { D: ['1i', 0], size: ['2f', w, h], base: ['4i', data.groups, data.mats, data.lights, 0], count: ['2i', data.groupCount, data.lightCount], frame: ['1i', i], samples: ['1i', count], aux: ['1i', aux] })
      gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish(); globalThis.progress = [aux, (i + y / h) / passes]; await new Promise(r => setTimeout(r, 4))
    }
    gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST); if (aux === 1) return { frame }
    const out = [0, 1, 2].map(() => texture(w, h)); gl.bindFramebuffer(gl.FRAMEBUFFER, target(out)); gl.viewport(0, 0, w, h); bind(sums); set(average, { C: ['1i', 0], A: ['1i', 1], N: ['1i', 2] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish()
    sums.forEach(t => gl.deleteTexture(t)); return out
  }
  /* The light, slow and smooth, at half size; then the detail at full size. */
  const [w2, h2] = [width / 2, height / 2]; let [from, , M] = await render(w2, h2, frames, samples, 0); let to = texture(w2, h2)
  const smooth = compile(filter)
  for (let i = 0; i < denoise; i++) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target([to])); gl.viewport(0, 0, w2, h2); bind([from, M]); set(smooth, { C: ['1i', 0], N: ['1i', 1], stride: ['1i', i ? 1 << (i - 1) : 1], pass: ['1i', i], size: ['2f', w2, h2] }); gl.drawArrays(gl.TRIANGLES, 0, 3); [from, to] = [to, from]
  }
  const [none, B, N] = await render(width, height, detail, 2, 2); gl.deleteTexture(none)
  const join = compile(finish); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, width, height); bind([from, M, B, N]); set(join, { C: ['1i', 0], M: ['1i', 1], A: ['1i', 2], N: ['1i', 3], exposure: ['1f', exposure] }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.finish()
  const picture = canvas.toDataURL('image/png')
  /* Distance of the first surface: a quarter of its inverse, in 12 bits. */
  const w = 1024, h = 512; const exact = await render(w, h, 1, 1, 1); gl.bindFramebuffer(gl.FRAMEBUFFER, exact.frame); gl.readBuffer(gl.COLOR_ATTACHMENT2)
  const values = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, values)
  const small = new OffscreenCanvas(w, h); const image = new ImageData(w, h)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = Math.min(4095, Math.round(values[((h - 1 - y) * w + x) * 4 + 3] * .25 * 4095)); image.data.set([v >> 4, (v & 15) << 4, 0, 255], (y * w + x) * 4)
  }
  small.getContext('2d').putImageData(image, 0, 0); const blob = await small.convertToBlob(); const depth = await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(blob) })
  return { picture, depth }
}
