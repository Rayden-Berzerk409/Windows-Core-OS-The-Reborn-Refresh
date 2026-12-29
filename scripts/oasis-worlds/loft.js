import { EYE, Scene } from './tracer.js'
/* A living room at sunset. */
const F = -EYE, H = 1.45
export const exposure = 1.5
export const place = `
vec3 sunDir(){ return normalize(vec3(-.66,.33,-.67)); }
vec3 sunColor(){ return vec3(3.6,2.3,1.35); }
bool shaded(vec3 ro, vec3 rd){ return false; }
bool ground(vec3 ro, vec3 rd, float far, out Hit H){ return false; }
vec3 sky(vec3 d, bool eye){ float h=max(d.y,0.); vec3 c=mix(vec3(2.1,.92,.46),vec3(.42,.62,1.25),pow(h,.36)); c+=vec3(2.2,1.,.35)*pow(max(dot(d,sunDir()),0.),14.); c+=.5*vec3(1,.8,.7)*smoothstep(.45,.8,fbm(vec2(d.x,d.z)/(d.y+.12)*1.3))*smoothstep(0.,.25,d.y);
  float a=atan(d.z,d.x)*26., b1=.05+.13*pow(h1(vec2(floor(a),1.)),2.), a2=atan(d.z,d.x)*15.+.4, b2=.02+.23*pow(h1(vec2(floor(a2),7.)),3.); float e=d.y+.02;
  if(e<b1) c=mix(vec3(1.05,.66,.52),vec3(.42,.44,.62),.45)*(.86+.2*h1(vec2(floor(a),2.)));
  if(e<b2){ vec2 w=vec2(fract(a2)*9.,e*170.); float on=step(.3,fract(w.x))*step(.35,fract(w.y))*step(.8,h1(floor(w)+floor(a2)*3.)); c=vec3(.13,.13,.24)*(.7+.5*h1(vec2(floor(a2),4.)))+on*vec3(1.6,.95,.4); }
  if(d.y<-.06){ vec2 w=d.xz/-d.y; float g=fbm(w*vec2(2.,9.)); c=mix(vec3(.12,.15,.27),vec3(.95,.52,.34),smoothstep(-.34,-.05,d.y)*.7)*(.65+.7*g); } return c*(eye?.5:1.5); }`
export function build() {
  const s = new Scene(); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  const plaster = s.mat([.78, .75, .7], { pattern: 4 }), ceiling = s.mat([.86, .84, .8], { pattern: 4 }), floor = s.mat([.5, .3, .16], { pattern: 1, rough: .35 })
  const walnut = s.mat([.34, .19, .1], { pattern: 2, rough: .45, scale: 1.3 }), oak = s.mat([.62, .4, .21], { pattern: 2, rough: .5 }), black = s.mat([.03, .03, .035], { rough: .35 })
  const grey = s.mat([.36, .38, .41], { pattern: 3 }), pale = s.mat([.62, .61, .58], { pattern: 3 }), wine = s.mat([.36, .07, .08], { pattern: 3 }), blue = s.mat([.07, .17, .36], { pattern: 3 }), mustard = s.mat([.66, .39, .08], { pattern: 3 })
  const rug = s.mat([.26, .29, .36], { pattern: 5, scale: 1 }), white = s.mat([.85, .84, .82], { rough: .25 }), leaf = s.mat([.07, .22, .07], { pattern: 10, rough: .45 }), brass = s.mat([.83, .6, .3], { metal: 1, rough: .28 })
  const picture = s.mat([1, 1, 1], { pattern: 8 }), clay = s.mat([.55, .27, .17], { rough: .8 }), curtain = s.mat([.72, .68, .62], { pattern: 3, scale: .5 }), slate = s.mat([.13, .14, .16], { pattern: 6, scale: 1 }), glow = s.mat([1, .72, .42], { emit: 9 })
  // Shell of the room: x -3.6..4.2, z -4.2..3.4. The west wall is a window.
  s.group(g => {
    g.box(floor, [.3, F - .1, -.4], [8.2, .2, 8]); g.box(ceiling, [.3, H + .1, -.4], [8.2, .2, 8])
    g.box(plaster, [.3, 0, -4.3], [8.2, 3.6, .2]); g.box(plaster, [.3, 0, 3.5], [8.2, 3.6, .2]); g.box(plaster, [4.3, 0, -.4], [.2, 3.6, 8])
    g.box(plaster, [-3.7, F + .12, -.4], [.2, .5, 8]); g.box(plaster, [-3.7, H, -.4], [.2, .5, 8]); g.box(plaster, [-3.7, 0, -4], [.2, 3.6, .7]); g.box(plaster, [-3.7, 0, 2.5], [.2, 3.6, 1.9])
    g.box(white, [.3, F + .05, -4.18], [8, .1, .03]); g.box(white, [4.18, F + .05, -.4], [.03, .1, 8]); g.box(white, [.3, F + .05, 3.38], [8, .1, .03])
  })
  s.group(g => { for (let i = 0; i < 5; i++) g.box(black, [-3.66, .1, -3.65 + i * 1.3], [.09, 2.75, .05]); g.box(black, [-3.66, .62, -1.05], [.09, .04, 5.3]); g.box(black, [-3.66, F + .39, -1.05], [.12, .05, 5.3]); g.box(black, [-3.66, 1.2, -1.05], [.12, .05, 5.3]) })
  s.portal([-3.62, F + .4, -3.65], [0, 0, 5.2], [0, 2.78, 0])
  for (const z of [-3.86, 1.62]) s.group(g => { for (let i = 0; i < 9; i++) g.tube(curtain, [-3.42 + (i % 2) * .05, -.1, z + i * .072 - .28], .052, 2.92) })
  s.group(g => { for (let i = 0; i < 3; i++) g.box(walnut, [.3, H - .08, -3 + i * 2.4], [8, .16, .15]) })
  // Slatted panel and low cabinet in front.
  s.group(g => { g.box(black, [.55, -.05, -4.19], [2.7, 3, .02]); for (let i = 0; i < 27; i++) g.box(oak, [-.75 + i * .1, -.05, -4.15], [.062, 3, .06]) })
  s.group(g => {
    g.soft(walnut, [.55, F + .36, -3.88], [2.5, .4, .46], .015); for (let i = 0; i < 4; i++) g.box(black, [-.34 + i * .6, F + .36, -3.645], [.006, .36, .004])
    for (const x of [-.55, 1.65]) for (const z of [-4.02, -3.74]) g.tube(brass, [x, F + .08, z], .014, .16)
    g.ball(clay, [-.35, F + .72, -3.9], [.12, .16, .12]); g.tube(clay, [-.35, F + .88, -3.9], .045, .1); for (let i = 0; i < 6; i++) { const a = i * 1.1; g.rod(oak, [-.35, F + .9, -3.9], [-.35 + Math.cos(a) * .16, F + 1.35 + rnd() * .2, -3.9 + Math.sin(a) * .1], .004) }
    g.box(blue, [.95, F + .58, -3.88], [.3, .035, .22], [8]); g.box(pale, [.95, F + .612, -3.88], [.27, .03, .2], [-5]); g.box(mustard, [.95, F + .64, -3.88], [.24, .025, .17], [12]); g.ball(brass, [.95, F + .7, -3.88], .05)
    g.tube(white, [1.5, F + .68, -3.9], .06, .24)
  })
  s.group(g => { g.box(walnut, [2.85, .12, -4.17], [1.14, .84, .05]); g.box(white, [2.85, .12, -4.145], [1.08, .78, .02]); g.box(picture, [2.85, .12, -4.13], [.86, .56, .01]) })
  s.group(g => { for (const [x, y, w, h] of [[-2.5, .32, .42, .56], [-1.95, .1, .42, .56], [-1.4, .32, .42, .56]]) { g.box(black, [x, y, -4.18], [w, h, .03]); g.box(white, [x, y, -4.16], [w - .04, h - .04, .01]); g.box(picture, [x, y, -4.15], [w - .16, h - .18, .008]) } })
  // Rug, table and seats.
  s.group(g => { g.tube(rug, [.35, F + .008, -2.05], 1.62, .016) })
  s.group(g => {
    g.soft(oak, [0, .42, 0], [1.25, .045, .66], .02); g.box(oak, [0, .16, 0], [1.05, .025, .5]); for (const x of [-.54, .54]) for (const z of [-.26, .26]) g.rod(black, [x * .92, .4, z * .92], [x, .01, z], .014)
    g.box(wine, [-.4, .46, .1], [.26, .03, .2], [20]); g.box(white, [-.4, .487, .1], [.24, .024, .18], [12]); g.tube(white, [.42, .49, -.14], .04, .09); g.box(blue, [.1, .19, 0], [.3, .035, .22], [-12])
  }, [.35, F, -2.05])
  const sofa = (width, seats) => g => {
    g.soft(grey, [0, .2, 0], [width, .22, .9], .05); g.soft(grey, [0, .5, .37], [width, .6, .2], .08); for (const x of [-1, 1]) g.soft(grey, [x * (width / 2 - .08), .36, 0], [.17, .5, .9], .07)
    const w = (width - .36) / seats; for (let i = 0; i < seats; i++) { const x = (i - (seats - 1) / 2) * w; g.soft(grey, [x, .4, -.08], [w - .012, .19, .76], .065); g.soft(grey, [x, .66, .22], [w - .02, .42, .19], .085, [0, 10, 0]) }
    for (const x of [-1, 1]) for (const z of [-.36, .36]) g.tube(walnut, [x * (width / 2 - .12), .05, z], .02, .1)
  }
  s.group(sofa(2.35, 3), [3.35, F, -2.1], 90)
  s.group(g => { g.soft(mustard, [0, 0, 0], [.42, .42, .13], .06, [0, 18, 14]) }, [3.3, F + .68, -2.85], 84); s.group(g => { g.soft(blue, [0, 0, 0], [.42, .42, .13], .06, [0, 18, -10]) }, [3.3, F + .68, -1.4], 98)
  s.group(sofa(.98, 1), [-2.15, F, -2.75], -38)
  s.group(g => { g.soft(wine, [0, .24, 0], [.72, .34, .72], .07); for (const x of [-.26, .26]) for (const z of [-.26, .26]) g.tube(walnut, [x, .035, z], .018, .07) }, [1.85, F, -.95], 12)
  // Floor lamp.
  s.group(g => { g.tube(brass, [0, .012, 0], .15, .024); g.rod(brass, [0, .02, 0], [0, 1.52, 0], .011); g.ball(glow, [0, 1.6, 0], .13) }, [3.55, F, -3.65]); s.bulb([3.55, F + 1.6, -3.65], .13, [9, 6.5, 3.8])
  // Plant.
  const plant = (at, size, leaves) => {
    s.group(g => { g.tube(white, [0, .17 * size, 0], .17 * size, .34 * size); g.tube(slate, [0, .345 * size, 0], .15 * size, .01) }, at)
    s.group(g => {
      for (let i = 0; i < leaves; i++) {
        const a = i * 2.4 + rnd(), up = .55 + rnd() * .95, out = .12 + rnd() * .36, c = Math.cos(a), d = Math.sin(a), tip = [c * (out + .3) * size, (up + .02 - rnd() * .16) * size, d * (out + .3) * size], root = [c * out * size, up * size, d * out * size], w = .1 * size
        g.rod(leaf, [0, .33 * size, 0], root, .006); g.tri(leaf, root, [root[0] * .45 + tip[0] * .55 - d * w, root[1] + .035, root[2] * .45 + tip[2] * .55 + c * w], tip); g.tri(leaf, root, tip, [root[0] * .45 + tip[0] * .55 + d * w, root[1] + .035, root[2] * .45 + tip[2] * .55 - c * w])
      }
    }, at)
  }
  plant([-3.02, F, -3.6], 1.12, 30); plant([3.75, F, .4], .9, 24)
  // Back: shelves, desk and door.
  const spines = [wine, blue, mustard, pale, slate, white, walnut, clay]
  s.group(g => { for (let i = 0; i < 6; i++) g.box(walnut, [0, .1 + i * .44, 0], [2.4, .03, .34]); for (const x of [-1.2, 0, 1.2]) g.box(walnut, [x, 1.2, 0], [.03, 2.24, .34]) }, [1.6, F, 3.2])
  for (let shelf = 0; shelf < 5; shelf++) for (const side of [-1, 1]) s.group(g => {
    let x = -.56; const end = shelf % 2 === (side > 0 ? 0 : 1) ? .15 : .5
    while (x < end) { const w = .022 + rnd() * .034, h = .2 + rnd() * .13; g.box(spines[Math.floor(rnd() * 8)], [x + w / 2, h / 2, -.02 + rnd() * .03], [w - .002, h, .22]); x += w }
    if (end < .3) g.ball(shelf % 3 ? clay : white, [.36, .1, 0], [.1, .1, .1])
  }, [1.6 + side * .6, F + .115 + shelf * .44, 3.18])
  s.group(g => { g.box(white, [0, 1.05, 0], [1, 2.1, .06]); g.box(oak, [0, 1.03, -.03], [.88, 2.02, .04]); g.ball(brass, [.36, 1, -.08], .028) }, [-1.4, F, 3.38])
  s.group(g => { g.soft(oak, [0, .74, 0], [.6, .035, 1.5], .012); for (const x of [-.25, .25]) for (const z of [-.68, .68]) g.box(black, [x, .36, z], [.03, .72, .03]); g.box(black, [.1, .92, 0], [.02, .34, .6]); g.box(picture, [.088, .92, 0], [.004, .32, .57]); g.box(black, [.13, .77, 0], [.14, .02, .2]); g.box(white, [-.12, .765, 0], [.14, .015, .42]) }, [3.85, F, 1.9])
  return s
}
