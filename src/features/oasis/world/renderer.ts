import { DEPTH_HEIGHT, DEPTH_WIDTH, type PlaceShape } from './depth'
import { compose, facing, multiply, normalize, type Mat4, type Vec3 } from './math'
import { modelOf, STRIDE, type HologramId, type Part } from './models'

/* One eye: the screen of the computer has one and a headset has two. */
export interface Eye { readonly view: Mat4; readonly projection: Mat4; readonly viewport: readonly [number, number, number, number] }

export interface ShownHologram {
  readonly model: HologramId
  readonly matrix: Mat4
  readonly time: number
  /* 0 together, 1 taken apart. */
  readonly apart?: (part: string) => number
  readonly tint?: (part: string) => { readonly color: Vec3; readonly strength: number } | null
  readonly ghost?: boolean
  /* Leaves some parts for another drawing. */
  readonly only?: (part: string) => boolean
  /* Turn of a part around the axis of the machine. */
  readonly turned?: (part: string) => number
  readonly shadow?: Vec3 | null
  readonly framed?: boolean
}
export interface ShownPanel { readonly texture: WebGLTexture; readonly matrix: Mat4; readonly opacity: number }
export interface Scene {
  readonly holograms: readonly ShownHologram[]
  readonly panels: readonly ShownPanel[]
  readonly beams: readonly { readonly from: Vec3; readonly to: Vec3; readonly normal: Vec3; readonly pressed: boolean }[]
  /* The mesh that recognizes the room: where it starts and how far it goes. */
  readonly pulse: { readonly origin: Vec3; readonly radius: number; readonly strength: number }
  /* What the light has uncovered so far, in meters. */
  readonly uncovered: number
  readonly dim: number
  /* The visitor sees their own room behind the holograms. */
  readonly through: boolean
}

const COLUMNS = 512, ROWS = 256, MESH_X = 150, MESH_Y = 74
const head = '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n'
const common = `#define PI 3.14159265
vec2 around(vec3 d){ return vec2(atan(d.x,-d.z)/(2.*PI)+.5, .5-asin(clamp(d.y,-1.,1.))/PI); }
vec3 ray(vec2 uv){ float a=(uv.x-.5)*2.*PI, e=(.5-uv.y)*PI; return vec3(sin(a)*cos(e),sin(e),-cos(a)*cos(e)); }\n`

const placeVertex = `${head}${common}uniform sampler2D shape; uniform mat4 view, projection; uniform ivec2 grid; out vec3 at;
void main(){ ivec2 c=ivec2(gl_VertexID%(grid.x+1),gl_VertexID/(grid.x+1)); vec2 uv=vec2(c)/vec2(grid); ivec2 S=textureSize(shape,0);
  float d=texelFetch(shape,ivec2(int(uv.x*float(S.x))%S.x,min(int(uv.y*float(S.y)),S.y-1)),0).r; at=ray(uv)*d; gl_Position=projection*view*vec4(at,1); }`
const placeFragment = `${head}${common}uniform sampler2D picture; uniform vec3 origin; uniform float uncovered, dim; in vec3 at; out vec4 o;
void main(){ vec3 c=textureLod(picture,around(normalize(at)),0.).rgb; float r=distance(at,origin); c*=smoothstep(uncovered,uncovered-1.1,r); o=vec4(c*dim,1); }`

const meshVertex = `${head}${common}uniform sampler2D shape; uniform mat4 view, projection; uniform ivec2 grid; out vec3 at; out vec3 corner;
float h(ivec2 p){ return fract(sin(float((p.x+grid.x)%grid.x)*127.1+float(p.y)*311.7)*43758.5453); }
void main(){ int cell=gl_VertexID/6, k=gl_VertexID%6; ivec2 c=ivec2(cell%grid.x,cell/grid.x); bool flip=h(c+7)>.5;
  int corners[6]=int[6](0,1,2,1,3,2), other[6]=int[6](0,1,3,0,3,2); int w=flip?other[k]:corners[k]; c+=ivec2(w&1,w>>1);
  corner=vec3(k%3==0,k%3==1,k%3==2); vec2 uv=(vec2(c)+(vec2(h(c),h(c+31))-.5)*.72)/vec2(grid); uv.y=clamp(uv.y,0.,1.); ivec2 S=textureSize(shape,0);
  float d=texelFetch(shape,ivec2(int(fract(uv.x)*float(S.x)),min(int(uv.y*float(S.y)),S.y-1)),0).r; at=ray(uv)*d*.994; gl_Position=projection*view*vec4(at,1); }`
const meshFragment = `${head}uniform vec3 origin; uniform float radius, strength; in vec3 at; in vec3 corner; out vec4 o;
void main(){ if(length(at)>40.) discard; vec3 w=fwidth(corner), e=smoothstep(vec3(0),w*1.25,corner); float line=1.-min(min(e.x,e.y),e.z), d=radius-distance(at,origin);
  float tail=smoothstep(0.,.12,d)*exp(-max(d,0.)*1.15), front=exp(-abs(d-.06)*16.); vec3 c=mix(vec3(.3,.45,1.),vec3(.45,.95,1.),front);
  o=vec4(c*(line*(tail*.95+front)+front*.2+tail*.035)*strength,0); }`

const modelVertex = `${head}layout(location=0) in vec3 position; layout(location=1) in vec3 normal; layout(location=2) in vec4 color; layout(location=3) in vec3 look;
uniform mat4 view, projection, model; out vec3 at, n; out vec4 c; out vec3 l;
void main(){ vec4 p=model*vec4(position,1); at=p.xyz; n=mat3(model)*normal; c=color; l=look; gl_Position=projection*view*p; }`
const modelFragment = `${head}${common}uniform sampler2D picture; uniform vec3 eye, sun, sunColor; uniform vec4 tint; uniform float ghost, dim, levels; in vec3 at, n; in vec4 c; in vec3 l; out vec4 o;
vec3 lit(vec3 d,float lod){ vec3 t=textureLod(picture,around(d),lod).rgb; return pow(t,vec3(2.2)); }
void main(){ vec3 N=normalize(n), V=normalize(eye-at); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float nv=max(dot(N,V),0.), rough=l.x, metal=l.y; vec3 base=pow(c.rgb,vec3(2.2));
  vec3 up=lit(N,levels-2.6)*.7+lit(normalize(N+vec3(0,.6,0)),levels-1.6)*.6+.1; vec3 f0=mix(vec3(.04),base,metal), F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 mirror=lit(R,mix(1.5,levels-2.5,sqrt(rough)))*1.35+.03; vec3 H=normalize(sun+V); float nh=max(dot(N,H),0.), a=max(rough*rough,.02), k=nh*nh*(a*a-1.)+1., D=a*a/(PI*k*k); float nl=max(dot(N,sun),0.);
  vec3 light=base*(1.-metal)*(up*1.25+sunColor*nl*.75)+mirror*F*1.25+sunColor*nl*min(D*.25,14.)*F; light=mix(light,base*max(l.z,1.),min(l.z,1.)*.75)+base*max(l.z-.6,0.);
  light+=tint.rgb*tint.a*(.28+1.2*pow(1.-nv,2.)); vec3 q=light*1.05; q=clamp((q*(2.51*q+.03))/(q*(2.43*q+.59)+.14),0.,1.); q=pow(q,vec3(1./2.2)); float alpha=c.a;
  if(ghost>0.){ float rim=pow(1.-nv,1.6), stripe=.75+.25*sin(at.y*420.); q=mix(vec3(.22,.62,1.),vec3(.75,.95,1.),rim); alpha=(.1+.75*rim)*stripe*ghost; }
  o=vec4(q*dim*alpha,alpha); }`

const flatVertex = `${head}uniform mat4 view, projection, model; out vec2 uv; void main(){ vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1); uv=vec2(p.x,1.-p.y); gl_Position=projection*view*model*vec4(p-.5,0,1); }`
const flatFragment = `${head}uniform sampler2D surface; uniform int kind; uniform vec4 color; in vec2 uv; out vec4 o;
void main(){ if(kind==0){ o=texture(surface,uv)*color.a; return; } vec2 p=uv*2.-1.; float r=length(p);
  if(kind==1){ o=vec4(0,0,0,color.a*pow(max(0.,1.-r),1.7)); return; }
  if(kind==2){ float w=fwidth(r)*1.2, a=smoothstep(1.,1.-w,r)*smoothstep(.62-w,.62,r)+.9*smoothstep(.2+w,.2,r); o=color*a; return; }
  o=color*(1.-abs(p.y))*smoothstep(0.,.25,uv.x); }`

export class WorldRenderer {
  readonly gl: WebGL2RenderingContext
  readonly canvas: HTMLCanvasElement
  sun: Vec3 = [0, 1, 0]
  sunColor: Vec3 = [1, 1, 1]
  /* Smoothing of the picture for the things that reflect it. */
  private levels = 10
  private readonly programs: Record<'place' | 'mesh' | 'model' | 'flat', WebGLProgram>
  private readonly slots = new Map<WebGLProgram, Map<string, WebGLUniformLocation | null>>()
  private readonly picture: WebGLTexture
  private readonly shape: WebGLTexture
  private readonly grid: WebGLVertexArrayObject
  private readonly none: WebGLVertexArrayObject
  private readonly parts = new Map<Part, { readonly vao: WebGLVertexArrayObject; readonly count: number }>()
  private readonly bar: { readonly vao: WebGLVertexArrayObject; readonly count: number }

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL 2 is not available')
    this.gl = gl
    this.canvas = canvas
    this.programs = {
      place: this.program(placeVertex, placeFragment), mesh: this.program(meshVertex, meshFragment),
      model: this.program(modelVertex, modelFragment), flat: this.program(flatVertex, flatFragment),
    }
    this.picture = this.texture(gl.RGBA8, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([20, 24, 40, 255]))
    this.shape = this.texture(gl.R32F, 1, 1, gl.RED, gl.FLOAT, new Float32Array([90]))
    this.none = gl.createVertexArray()
    this.grid = gl.createVertexArray()
    const index = new Uint32Array(COLUMNS * ROWS * 6)
    for (let y = 0, i = 0; y < ROWS; y++) for (let x = 0; x < COLUMNS; x++) {
      const a = y * (COLUMNS + 1) + x, c = a + COLUMNS + 1
      index.set([a, c, a + 1, a + 1, c, c + 1], i)
      i += 6
    }
    gl.bindVertexArray(this.grid)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    const box: number[] = []
    for (const [a, b, c] of [[0, 1, 2], [1, 2, 0], [2, 0, 1]]) for (const s of [-.5, .5]) for (const [x, y] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, -.5], [.5, .5], [-.5, .5]]) {
      const p = [0, 0, 0], n = [0, 0, 0]
      p[a] = x; p[b] = y; p[c] = s; n[c] = s * 2
      box.push(...p, ...n, .55, .85, 1, 1, .5, 0, 1.3)
    }
    this.bar = this.upload(new Float32Array(box))
  }

  private program(vertex: string, fragment: string): WebGLProgram {
    const { gl } = this, program = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)
      if (!shader) throw new Error('No shader')
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(program, shader)
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(shader) ?? 'Shader')
    }
    gl.linkProgram(program)
    return program
  }

  private slot(program: WebGLProgram, name: string) {
    const known = this.slots.get(program) ?? new Map<string, WebGLUniformLocation | null>()
    this.slots.set(program, known)
    if (!known.has(name)) known.set(name, this.gl.getUniformLocation(program, name))
    return known.get(name) ?? null
  }

  private use(program: WebGLProgram, eye: Eye, values: Readonly<Record<string, number | readonly number[] | Mat4>>, whole: readonly string[] = []) {
    const { gl } = this
    gl.useProgram(program)
    for (const [name, value] of Object.entries({ ...values, view: eye.view, projection: eye.projection })) {
      const slot = this.slot(program, name)
      if (!slot) continue
      if (typeof value === 'number') { if (whole.includes(name)) gl.uniform1i(slot, value); else gl.uniform1f(slot, value) }
      else if (value.length === 16) gl.uniformMatrix4fv(slot, false, value as Mat4)
      else if (value.length === 2) gl.uniform2iv(slot, [...value])
      else if (value.length === 3) gl.uniform3fv(slot, [...value])
      else gl.uniform4fv(slot, [...value])
    }
  }

  private texture(format: number, w: number, h: number, layout: number, type: number, data: ArrayBufferView | null) {
    const { gl } = this, texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, 0, format, w, h, 0, layout, type, data)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, name, gl.NEAREST)
    return texture
  }

  private upload(data: Float32Array) {
    const { gl } = this, vao = gl.createVertexArray()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [4, 6], [3, 10]].forEach(([size, offset], i) => {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, offset * 4)
    })
    gl.bindVertexArray(null)
    return { vao, count: data.length / STRIDE }
  }

  /* The picture may be an image or the camera of the visitor. */
  setPicture(source: TexImageSource, width: number, still = true) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, this.picture)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    if (still) gl.generateMipmap(gl.TEXTURE_2D)
    this.levels = Math.log2(width) - 1
  }

  setShape(shape: PlaceShape) {
    const { gl } = this
    gl.bindTexture(gl.TEXTURE_2D, this.shape)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, DEPTH_WIDTH, DEPTH_HEIGHT, 0, gl.RED, gl.FLOAT, shape.distances)
  }

  /* A window drawn as a picture, for the eyes of a headset and for photos. */
  panel(source: TexImageSource, old?: WebGLTexture): WebGLTexture {
    const { gl } = this, texture = old ?? gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8)
    return texture
  }

  private flat(eye: Eye, model: Mat4, kind: number, color: readonly number[], texture?: WebGLTexture) {
    const { gl } = this
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, texture ?? this.picture)
    this.use(this.programs.flat, eye, { model, kind, color, surface: 0 }, ['kind', 'surface'])
    gl.bindVertexArray(this.none)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  private piece(eye: Eye, mesh: { readonly vao: WebGLVertexArrayObject; readonly count: number }, model: Mat4, scene: Scene, tint: readonly number[], ghost: number) {
    const { gl } = this, v = eye.view
    const position = [0, 4, 8].map(i => -(v[i] * v[12] + v[i + 1] * v[13] + v[i + 2] * v[14]))
    this.use(this.programs.model, eye, {
      model, picture: 0, eye: position, sun: this.sun, sunColor: this.sunColor, tint, ghost,
      dim: ghost ? 1 : Math.max(.35, scene.dim), levels: this.levels,
    }, ['picture'])
    gl.bindVertexArray(mesh.vao)
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count)
  }

  private hologram(eye: Eye, item: ShownHologram, scene: Scene, glass: boolean) {
    const { gl } = this, model = modelOf(item.model)
    for (const part of model.parts) {
      if (!!part.glass !== glass || item.only?.(part.name) === false) continue
      let mesh = this.parts.get(part)
      if (!mesh) this.parts.set(part, mesh = this.upload(part.data))
      const k = item.apart?.(part.name) ?? 0, t = item.time, away = (part.apart ?? [0, 0, 0]).map(v => v * k) as unknown as Vec3
      const machine = item.turned?.(part.name) ?? 0, a = machine || (part.spin ? t * part.spin.speed : 0), c = Math.cos(a), s = Math.sin(a), f = part.flap ? (Math.sin(t * 9) * .55 + .35) * part.flap : 0
      const own = machine || part.spin?.axis === 'x' ? compose([1, 0, 0], [0, c, s], [0, -s, c], away)
        : part.flap ? compose([Math.cos(f), Math.sin(f), 0], [-Math.sin(f), Math.cos(f), 0], [0, 0, 1], [Math.sin(f) * .2, .2 - Math.cos(f) * .2, 0])
        : compose([c, 0, -s], [0, 1, 0], [s, 0, c], away)
      const tint = item.tint?.(part.name)
      this.piece(eye, mesh, multiply(item.matrix, own), scene, tint ? [...tint.color, tint.strength] : [0, 0, 0, 0], item.ghost ? 1 : 0)
    }
    if (!item.framed || glass) return
    /* The frame that tells which hologram is being adjusted. */
    const { low, high } = model, m = item.matrix, unit = Math.hypot(m[0], m[1], m[2]), thin = .0032 / unit
    const size = high.map((v, i) => v - low[i]), mid = high.map((v, i) => (v + low[i]) / 2)
    gl.disable(gl.CULL_FACE)
    for (let axis = 0; axis < 3; axis++) for (const a of [0, 1]) for (const b of [0, 1]) {
      const p = [...mid], q = [thin, thin, thin], [u, w] = [(axis + 1) % 3, (axis + 2) % 3]
      q[axis] = size[axis]; p[u] = a ? high[u] : low[u]; p[w] = b ? high[w] : low[w]
      this.piece(eye, this.bar, multiply(m, compose([1, 0, 0], [0, 1, 0], [0, 0, 1], p as unknown as Vec3, q[0], q[1], q[2])), scene, [0, 0, 0, 0], 0)
    }
    for (let i = 0; i < 8; i++) {
      const p = [0, 1, 2].map(k => i >> k & 1 ? high[k] : low[k]) as unknown as Vec3
      this.piece(eye, this.bar, multiply(m, compose([1, 0, 0], [0, 1, 0], [0, 0, 1], p, thin * 5)), scene, [0, 0, 0, 0], 0)
    }
  }

  begin(framebuffer: WebGLFramebuffer | null, through: boolean) {
    const { gl } = this
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.SCISSOR_TEST)
    gl.depthMask(true)
    gl.clearColor(0, 0, 0, through ? 0 : 1)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
  }

  draw(eye: Eye, scene: Scene) {
    const { gl } = this
    gl.viewport(...eye.viewport)
    gl.enable(gl.DEPTH_TEST)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, this.shape)
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, this.picture)
    if (!scene.through && scene.uncovered > 0) {
      this.use(this.programs.place, eye, { shape: 1, picture: 0, grid: [COLUMNS, ROWS], origin: scene.pulse.origin, uncovered: scene.uncovered, dim: scene.dim }, ['shape', 'picture'])
      gl.bindVertexArray(this.grid)
      gl.drawElements(gl.TRIANGLES, COLUMNS * ROWS * 6, gl.UNSIGNED_INT, 0)
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(false)
    if (scene.pulse.strength > .01) {
      this.use(this.programs.mesh, eye, { shape: 1, grid: [MESH_X, MESH_Y], ...scene.pulse }, ['shape'])
      gl.bindVertexArray(this.none)
      gl.drawArrays(gl.TRIANGLES, 0, MESH_X * MESH_Y * 6)
    }
    for (const item of scene.holograms) if (item.shadow && !item.ghost) {
      const { low, high } = modelOf(item.model), size = Math.hypot(item.matrix[0], item.matrix[1], item.matrix[2]) * Math.max(high[0] - low[0], high[2] - low[2])
      const lift = Math.max(0, item.matrix[13] + low[1] * Math.hypot(item.matrix[4], item.matrix[5], item.matrix[6]) - item.shadow[1])
      this.flat(eye, facing(item.shadow, [0, 1, 0], size * (1.5 + lift)), 1, [0, 0, 0, .62 / (1 + lift * 3)])
    }
    gl.depthMask(true)
    for (const item of scene.holograms) if (!item.ghost) this.hologram(eye, item, scene, false)
    gl.depthMask(false)
    for (const item of scene.holograms) if (item.ghost) this.hologram(eye, item, scene, false)
    for (const item of scene.holograms) this.hologram(eye, item, scene, true)
    /* Windows go over the walls, as in the screen. */
    gl.disable(gl.DEPTH_TEST)
    for (const panel of scene.panels) this.flat(eye, panel.matrix, 0, [1, 1, 1, panel.opacity], panel.texture)
    for (const beam of scene.beams) {
      const d: Vec3 = [beam.to[0] - beam.from[0], beam.to[1] - beam.from[1], beam.to[2] - beam.from[2]], l = Math.hypot(...d), x = normalize(d)
      const middle = beam.from.map((v, i) => v + d[i] / 2) as unknown as Vec3
      for (const y of [[0, 1, 0], normalize([x[2], 0, -x[0]])] as Vec3[]) this.flat(eye, compose(x, y, [0, 0, 1], middle, l, beam.pressed ? .007 : .005, 1), 3, [.55, .8, 1, .75])
      this.flat(eye, facing(beam.to.map((v, i) => v + beam.normal[i] * .004) as unknown as Vec3, beam.normal, (beam.pressed ? .017 : .025) * Math.max(1, l * .6)), 2, [1, 1, 1, 1])
    }
    gl.enable(gl.DEPTH_TEST)
    gl.depthMask(true)
    gl.bindVertexArray(null)
  }

  /* The canvas may be used again, so its context is kept alive. */
  dispose() {
    const { gl } = this
    gl.deleteTexture(this.picture)
    gl.deleteTexture(this.shape)
    Object.values(this.programs).forEach(program => gl.deleteProgram(program))
    for (const { vao } of [...this.parts.values(), this.bar]) gl.deleteVertexArray(vao)
    gl.deleteVertexArray(this.grid)
  }
}
