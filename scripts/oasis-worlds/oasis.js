import { EYE, Scene } from './tracer.js'
/* The oasis that gives the shell its name: dunes, still water and palms at nightfall. */
export const exposure = 1.3
export const place = `
#define OPEN 1
const float WATER=-1.72;
vec3 sunDir(){ return normalize(vec3(.55,.42,-.72)); } vec3 sunColor(){ return vec3(.72,.8,1.2); }
float low(vec2 p){ return .5*vn(p)+.27*vn(p*2.03+17.1)+.17*vn(p*4.1+9.); }
float shore(vec2 p){ vec2 q=(p-vec2(.6,-10.5))/vec2(11.5,7.4); return length(q)-1.+.16*(low(p*.22)-.5)+.05*sin(atan(q.y,q.x)*3.); }
float height(vec2 p){ float d=shore(p), far=smoothstep(3.,60.,length(p)); float w=p.x*.055+p.y*.028+low(p*.03)*2.4, ridge=1.-abs(fract(w)-.5)*2.; ridge=pow(ridge,1.5);
  float h=-1.6+.12*(low(p*.5)-.5)+far*(ridge*6.5+low(p*.017)*7.-1.6); return mix(h,-2.7,smoothstep(.1,-.32,d))+.05*smoothstep(.35,.1,abs(d-.1)); }
float fine(vec2 p){ float r=sin((p.x*.8+p.y*.45+fbm(p*.6)*2.2)*17.); return height(p)+.011*r*(.4+fbm(p*.35+7.))*smoothstep(.04,.3,shore(p))*smoothstep(34.,6.,length(p)); }
bool shaded(vec3 ro, vec3 rd){ float t=.05; for(int i=0;i<48;i++){ vec3 p=ro+rd*t; float d=p.y-height(p.xz); if(d<0.) return true; t+=max(d*.6,.06); if(p.y>6.) break; } return false; }
bool ground(vec3 ro, vec3 rd, float far, out Hit H){ H.m=-1; float t=.02, end=min(far,260.), last=0.; if(rd.y>.35) return false; float tw=rd.y<0.?(WATER-ro.y)/rd.y:1e9; bool got=false;
  for(int i=0;i<190;i++){ vec3 p=ro+rd*t; float d=p.y-height(p.xz); if(d<.0012*t){ got=true; break; } last=t; t+=max(d*.42,.004+t*.002); if(t>end) break; }
  if(!got&&t<end&&rd.y<.03){ got=true; last=t; }
  if(got){ float a=last,b=t; for(int i=0;i<8;i++){ float m=.5*(a+b); vec3 p=ro+rd*m; if(p.y<height(p.xz)) b=m; else a=m; } t=b; }
  if(tw>1e-3&&tw<far&&(!got||tw<t)&&tw<260.){ vec2 p=(ro+rd*tw).xz; if(shore(p)<.25){ H.t=tw; H.m=901; vec2 e=p*5.; H.n=normalize(vec3((vn(e)-.5)*.018+(vn(e*.21)-.5)*.012,1.,(vn(e+9.)-.5)*.018)); H.l=vec3(.006,.03,.05); H.ln=vec3(.0,.03,0); return true; } }
  if(!got||t>far) return false; vec2 p=(ro+rd*t).xz; float e=.004+t*.0015; H.t=t; H.m=900; H.n=normalize(vec3(fine(p-vec2(e,0))-fine(p+vec2(e,0)),2.*e,fine(p-vec2(0,e))-fine(p+vec2(0,e))));
  float wet=smoothstep(.2,.02,shore(p)); H.l=mix(vec3(.52,.345,.225)*(.86+.22*fbm(p*3.)+.1*h1(floor(p*260.))),vec3(.2,.13,.09),wet*.8); float gr=.45*smoothstep(.5,.72,fbm(p*1.3+4.))*smoothstep(.42,.12,shore(p))*smoothstep(-.02,.08,shore(p)); H.l=mix(H.l,vec3(.05,.11,.05),gr*.8); H.ln=vec3(mix(.95,.35,wet),.03,0); return true; }
float star(vec3 d, float n, float keep){ vec3 a=abs(d); vec2 u; float f; if(a.x>a.y&&a.x>a.z){u=d.yz/a.x;f=d.x>0.?1.:2.;} else if(a.y>a.z){u=d.xz/a.y;f=d.y>0.?3.:4.;} else {u=d.xy/a.z;f=d.z>0.?5.:6.;} u*=n; vec2 i=floor(u); float h=h1(i+f*71.); if(h<keep) return 0.; vec2 c=.25+.5*vec2(h1(i+3.1+f),h1(i+8.7+f)); return smoothstep(.17,.0,length(fract(u)-c))*pow((h-keep)/(1.-keep),2.5); }
vec3 sky(vec3 d, bool eye){ float h=clamp(d.y,0.,1.), west=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(-.35,0,-1.))),0.),2.);
  vec3 c=mix(vec3(.075,.07,.2),vec3(.008,.014,.055),pow(h,.45)); c+=mix(vec3(.1,.06,.16),vec3(1.1,.4,.2),west)*exp(-h*mix(9.,6.5,west)); c+=vec3(.34,.1,.36)*exp(-h*3.6)*(.25+.75*west); c+=vec3(.03,.16,.2)*exp(-pow((h-.34)*5.,2.))*west;
  vec3 ax=normalize(vec3(.62,.35,.7)); float b=dot(d,ax), w=fbm(d.xy*3.+d.z*2.), g=exp(-b*b*(13.+9.*w)); vec2 q=vec2(d.x*2.1+d.y*1.3,d.z*2.1-d.y*1.7); float dust=smoothstep(.42,.72,fbm(q*2.3+w)); float night=smoothstep(.06,.5,h); c+=g*(vec3(.13,.13,.24)+vec3(.24,.12,.16)*fbm(q*1.4+5.))*(1.-.75*dust)*night;
  if(eye||true){ float s=star(d,70.,.955)*1.6+star(d,140.,.93)*.8+star(d,240.,.9)*.5*(.4+2.4*g); c+=s*mix(vec3(1.,.85,.7),vec3(.75,.88,1.2),h1(floor(d.xz*90.)))*smoothstep(.0,.35,h)*2.; }
  vec3 m=sunDir(); float r=acos(clamp(dot(d,m),-1.,1.)); if(r<.026){ vec3 u=normalize(cross(m,vec3(0,1,0))), v=cross(u,m); vec2 k=vec2(dot(d,u),dot(d,v))/.026; float z=sqrt(max(0.,1.-dot(k,k))); float lit=smoothstep(-.05,.35,dot(vec3(k,z),normalize(vec3(-.75,-.35,.45)))); c=mix(c,vec3(2.6,2.7,2.9)*(.75+.35*fbm(k*3.+2.)),lit*smoothstep(1.,.94,length(k))); } c+=vec3(.3,.36,.62)*(.1*exp(-r*9.)+.35*exp(-r*42.));
  return eye?c:c*vec3(.62,.55,.6); }`
export function build() {
  const s = new Scene(); let r = 23; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  const bark = s.mat([.2, .13, .09], { pattern: 10, scale: 2 }), leaf = s.mat([.055, .15, .07], { pattern: 0, rough: .6 }), young = s.mat([.09, .2, .07], { rough: .6 }), rock = s.mat([.3, .2, .16], { pattern: 6, scale: 2 }), reed = s.mat([.12, .17, .06])
  const palm = (x, z, h, lean, dir) => {
    const at = [x, -1.75, z], bend = t => [Math.cos(dir) * lean * t * t, h * t, Math.sin(dir) * lean * t * t]
    s.group(g => { for (let i = 0; i < 14; i++) { const a = bend(i / 14), b = bend((i + 1) / 14); g.rod(bark, a, b, .13 - i * .0035 + (i % 2) * .008) } }, at)
    const top = bend(1)
    for (let f = 0; f < 17; f++) s.group(g => {
      const a = f * 2.399 + rnd() * .3, rise = .95 - f * .085 + rnd() * .15, l = 1.75 + rnd() * .7, c = Math.cos(a), d = Math.sin(a), point = t => [top[0] + c * l * t * (1 - .16 * t), top[1] + rise * l * t - 1.15 * l * t * t * (.75 + .02 * f), top[2] + d * l * t * (1 - .16 * t)]
      for (let i = 0; i < 6; i++) g.rod(leaf, point(i / 6), point((i + 1) / 6), .014 - i * .0016)
      for (let i = 1; i < 38; i++) { const t = i / 38, p = point(t), n = point(t + .017), w = .5 * Math.sin(Math.min(1, t * 1.5 + .16) * Math.PI * .86) + .06; for (const k of [-1, 1]) g.tri(i % 3 ? leaf : young, p, n, [p[0] + c * .2 - d * k * w, p[1] - .13 - w * .42 - rnd() * .06, p[2] + d * .2 + c * k * w]) }
    }, at)
  }
  for (const p of [[-7.4, -5.6, 5.6, 1.5, .5], [-8.9, -7.1, 4.3, .9, 2.4], [-6.6, -4.2, 3.5, 1, 3.6], [8.8, -5.4, 5.2, 1.4, 2.6], [10.1, -7.2, 6.3, 1.1, 3.4], [7.4, -3.2, 3.1, .8, .3], [-3.4, -18.6, 5.4, 1, .2], [3.9, -18.9, 6, 1.3, 2.9], [5.3, -19.6, 4.4, .8, .7], [-1.2, 6.2, 4.6, 1, 4.2]]) palm(...p)
  for (const [x, z, k] of [[-4.6, -3.9, .5], [-4, -3.55, .26], [6.3, -4.1, .42], [2.9, -2.95, .2], [-9.7, -10, .7], [9.7, -13, .8]]) s.group(g => g.ball(rock, [0, 0, 0], [k, k * .55, k * .8], [rnd() * 180, 8, 0]), [x, -1.68, z])
  for (const [x, z] of [[-2.2, -3], [3.6, -3.1], [6.2, -4.7], [-6.6, -6.4], [-3.1, -3.4], [4.8, -3.4], [-5.8, -5], [7.6, -6.2]]) s.group(g => { for (let i = 0; i < 42; i++) { const a = rnd() * 6.28, d = rnd() * .5, h = .35 + rnd() * .75, b = [Math.cos(a) * d, 0, Math.sin(a) * d]; g.tri(reed, b, [b[0] + .02, 0, b[2] + .008], [b[0] * 1.6, h, b[2] * 1.6]) } }, [x, -1.76, z])
  return s
}
