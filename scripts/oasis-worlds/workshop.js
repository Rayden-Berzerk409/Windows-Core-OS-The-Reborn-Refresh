import { EYE, Scene } from './tracer.js'
/* A machine shop with a workbench waiting for a hologram. */
const F = -EYE, H = 2.4
export const exposure = 2.6
export const place = `
vec3 sunDir(){ return vec3(0,1,0); } vec3 sunColor(){ return vec3(0); }
bool shaded(vec3 ro, vec3 rd){ return false; }
bool ground(vec3 ro, vec3 rd, float far, out Hit H){ return false; }
vec3 sky(vec3 d, bool eye){ return mix(vec3(1.7,1.7,1.65),vec3(1.3,1.6,2.1),clamp(d.y*1.4,0.,1.))*(eye?.5:1.); }`
export function build() {
  const s = new Scene(); let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647
  const green = s.mat([.36, .42, .11], { pattern: 4 }), wall = s.mat([.62, .63, .62], { pattern: 4 }), floor = s.mat([.34, .34, .33], { pattern: 6, rough: .5, scale: .8 }), blue = s.mat([.05, .17, .42], { rough: .35 })
  const top = s.mat([.07, .075, .085], { pattern: 6, rough: .4, scale: 3 }), light = s.mat([.72, .74, .75], { rough: .35 }), mid = s.mat([.36, .39, .42], { rough: .4 }), dark = s.mat([.05, .055, .06], { rough: .3 }), glass = s.mat([.02, .03, .035], { rough: .05, spec: .08 })
  const steel = s.mat([.72, .73, .75], { metal: 1, pattern: 9, rough: .3 }), red = s.mat([.62, .05, .04], { rough: .35 }), yellow = s.mat([.86, .56, .04], { rough: .4 }), oak = s.mat([.5, .33, .18], { pattern: 2, rough: .6 }), peg = s.mat([.46, .48, .5], { pattern: 7 }), lamp = s.mat([1, .96, .9], { emit: 11 }), screen = s.mat([.1, .45, .9], { emit: 1.6 }), ok = s.mat([.1, .9, .3], { emit: 3 }), white = s.mat([.85, .85, .83], { rough: .5 })
  s.group(g => {
    g.box(floor, [0, F - .1, -.5], [10.4, .2, 10]); g.box(wall, [0, H + .1, -.5], [10.4, .2, 10]); g.box(green, [0, .4, -5.1], [10.4, 4.4, .2]); g.box(wall, [5.1, .4, -.5], [.2, 4.4, 10])
    g.box(wall, [-5.1, .4, -.5], [.2, 4.4, 10]); g.box(wall, [0, F + 1.3, 4.1], [10.4, 2.6, .2]); g.box(wall, [0, H, 4.1], [10.4, .6, .2]); g.box(dark, [0, F + .06, -4.98], [10, .12, .03])
  })
  s.group(g => { for (let i = 0; i < 9; i++) g.box(dark, [-5 + i * 1.25, 1.5, 4.08], [.05, 1.2, .08]) }); s.portal([-5, 1.02, 4.02], [10, 0, 0], [0, 1.08, 0], 1.4)
  for (const [x, z] of [[-1.7, -2.6], [1.7, -2.6], [0, .8]]) { s.group(g => { g.box(mid, [x, H - .27, z], [1.7, .06, .32]); g.box(lamp, [x, H - .306, z], [1.56, .012, .2]); for (const k of [-.7, .7]) g.rod(dark, [x + k, H, z], [x + k, H - .24, z], .006) }); s.portal([x - .78, H - .32, z - .1], [1.56, 0, 0], [0, 0, .2], 5) }
  // Workbench.
  s.group(g => {
    g.soft(top, [0, .82, 0], [2.3, .07, 1.05], .02); for (const x of [-1.06, 1.06]) for (const z of [-.44, .44]) g.box(blue, [x, .39, z], [.08, .79, .08]); g.box(blue, [0, .72, .46], [2.1, .12, .04]); g.box(blue, [0, .72, -.46], [2.1, .12, .04]); g.box(blue, [0, .2, 0], [2.1, .035, .9])
    g.box(blue, [.72, .5, .1], [.6, .52, .78]); for (let i = 0; i < 3; i++) { g.box(light, [.72, .32 + i * .18, .495], [.54, .15, .012]); g.box(dark, [.72, .36 + i * .18, .51], [.2, .015, .02]) }
    g.box(red, [-.5, .33, .1], [.5, .22, .26]); g.tube(steel, [-.95, .3, -.15], .12, .16)
  }, [0, F, -2])
  s.group(g => { g.rod(red, [-.95, .87, .33], [-.78, .87, .39], .012); g.rod(steel, [-.78, .87, .39], [-.66, .866, .43], .006); g.rod(red, [-.93, .87, .4], [-.76, .87, .32], .011); g.tube(steel, [-.98, .885, .1], .035, .06); g.tube(steel, [-.89, .875, .12], .024, .04); g.soft(yellow, [.92, .885, -.32], [.16, .06, .08], .015, [25]); g.box(white, [.88, .859, .28], [.21, .006, .3], [-14]) }, [0, F, -2])
  // Lathe on the right, milling centre on the left.
  s.group(g => {
    g.soft(light, [0, 1.05, 0], [2.3, 2.1, 1.3], .05); g.box(glass, [-.25, 1.25, .66], [1.2, .95, .03]); for (const x of [-.86, .36]) g.box(mid, [x, 1.25, .67], [.04, 1.02, .04]); g.box(mid, [-.25, 1.75, .67], [1.26, .04, .04]); g.rod(steel, [.28, .95, .73], [.28, 1.5, .73], .016)
    g.soft(dark, [.82, 1.4, .7], [.5, .72, .1], .02); g.box(screen, [.82, 1.57, .752], [.36, .24, .008]); for (let i = 0; i < 12; i++) g.box(i % 5 ? light : yellow, [.68 + (i % 4) * .092, 1.34 - Math.floor(i / 4) * .07, .754], [.06, .042, .012]); g.tube(red, [.94, 1.12, .76], .025, .03, [0, 90, 0]); g.tube(ok, [.7, 1.12, .755], .014, .02, [0, 90, 0]); g.box(blue, [0, .16, .655], [2.2, .18, .02]); g.tube(ok, [.95, 2.2, 0], .035, .16)
  }, [3.45, F, -3.1], -48)
  s.group(g => {
    g.soft(light, [0, 1.1, 0], [1.9, 2.2, 1.3], .06); g.box(glass, [0, 1.2, .66], [1.05, 1, .03]); g.box(blue, [0, 1.95, .655], [1.8, .2, .02]); g.box(mid, [.72, 1.2, .67], [.28, 1.1, .05]); g.box(screen, [.72, 1.5, .7], [.2, .16, .008]); g.tube(yellow, [.72, 1.25, .7], .03, .04, [0, 90, 0]); for (let i = 0; i < 4; i++) g.tube(i ? dark : red, [.66 + (i % 2) * .12, 1.05 - Math.floor(i / 2) * .1, .7], .018, .03, [0, 90, 0])
    g.box(dark, [0, .12, .655], [1.8, .1, .02]); g.tube(mid, [-.6, 2.35, -.2], .16, .3)
  }, [-3.6, F, -3.2], 46)
  // Pegboard with tools and electric boxes.
  s.group(g => {
    g.box(peg, [-.55, 1.72, 0], [1.9, .95, .03]); for (let i = 0; i < 6; i++) { const x = -1.32 + i * .17, l = .2 + i * .025; g.rod(steel, [x, 2, .04], [x, 2 - l, .04], .009); g.ball(steel, [x, 2.01, .04], [.022, .022, .01]) }
    for (let i = 0; i < 4; i++) { const x = -.18 + i * .13; g.rod([red, yellow, blue, red][i], [x, 2, .045], [x, 1.89, .045], .017); g.rod(steel, [x, 1.89, .045], [x, 1.74, .045], .006) }
    g.rod(oak, [-1.2, 1.55, .05], [-.86, 1.55, .05], .014); g.box(dark, [-.84, 1.55, .05], [.05, .13, .05]); g.box(steel, [-.3, 1.5, .04], [.5, .1, .006]); g.box(oak, [.02, 1.5, .05], [.13, .12, .03])
  }, [-.2, F, -4.96])
  s.group(g => { g.box(mid, [0, 1.95, .06], [.36, .5, .14]); g.box(yellow, [0, 2.03, .135], [.1, .09, .004]); g.rod(mid, [0, 1.7, .05], [0, .1, .05], .017); g.rod(mid, [0, 2.2, .05], [0, 3.9, .05], .017); g.box(mid, [.42, 1.35, .05], [.18, .28, .1]) }, [1.55, F, -4.98])
  s.group(g => { g.rod(yellow, [-5, 2.7, 0], [5, 2.7, 0], .045); g.rod(steel, [-5, 2.88, .02], [5, 2.88, .02], .03) }, [0, F + .3, -4.88])
  // Behind: shelves with boxes, a tool trolley, a stool and barrels.
  const tones = [blue, red, yellow, mid, oak, white]
  s.group(g => { for (let i = 0; i < 4; i++) g.box(mid, [0, .15 + i * .55, 0], [2.6, .04, .5]); for (const x of [-1.28, 1.28]) for (const z of [-.23, .23]) g.box(blue, [x, .95, z], [.04, 1.9, .04]) }, [1.9, F, 3.6])
  for (let i = 0; i < 3; i++) s.group(g => { let x = -1.18; while (x < .95) { const w = .2 + rnd() * .26, h = .16 + rnd() * .22; g.soft(tones[Math.floor(rnd() * 6)], [x + w / 2, h / 2, 0], [w - .03, h, .36], .012); x += w } }, [1.9, F + .175 + i * .55, 3.6])
  s.group(g => { g.soft(red, [0, .52, 0], [.7, .8, .46], .02); for (let i = 0; i < 5; i++) g.box(steel, [0, .24 + i * .14, .235], [.6, .02, .02]); for (const x of [-.28, .28]) for (const z of [-.18, .18]) g.ball(dark, [x, .06, z], .055); g.box(top, [0, .93, 0], [.72, .02, .48]); g.rod(steel, [-.2, .96, 0], [.14, .96, .08], .01) }, [-1.9, F, 2.4], 160)
  s.group(g => { g.tube(dark, [0, .68, 0], .19, .06); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.rod(steel, [Math.cos(a) * .1, .65, Math.sin(a) * .1], [Math.cos(a) * .22, .01, Math.sin(a) * .22], .012) } }, [1.75, F, -.75])
  for (const [x, z, m] of [[-4.3, 1.1, blue], [-4.35, 1.85, blue], [-3.75, 1.5, yellow]]) s.group(g => { g.tube(m, [0, .43, 0], .29, .86); for (const y of [.28, .58]) g.tube(m, [0, y, 0], .3, .02); g.tube(dark, [0, .865, 0], .27, .012) }, [x, F, z])
  s.group(g => { for (let i = 0; i < 12; i++) g.box(i % 2 ? yellow : dark, [-1.65 + i * .3, .003, 0], [.3, .006, .08]) }, [0, F, -.85])
  return s
}
