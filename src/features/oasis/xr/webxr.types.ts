/* The part of WebXR that Oasis uses. */
export type XRMode = 'immersive-vr' | 'immersive-ar'
export interface XRTransform { readonly matrix: Float32Array; readonly inverse: XRTransform }
export interface XRSpace { readonly kind?: 'space' }
export interface XRReference extends XRSpace { getOffsetReferenceSpace: (offset: object) => XRReference }
export interface XRPoseLike { readonly transform: XRTransform }
export interface XREye extends XRPoseLike { readonly projectionMatrix: Float32Array }
export interface XRInput {
  readonly targetRaySpace: XRSpace
  readonly targetRayMode: string
  readonly profiles: readonly string[]
  readonly gamepad?: { readonly axes: readonly number[]; readonly buttons: readonly { readonly pressed: boolean }[] } | null
}
export interface XRFrameLike {
  getViewerPose: (space: XRReference) => (XRPoseLike & { readonly views: readonly XREye[] }) | null | undefined
  getPose: (space: XRSpace, base: XRReference) => XRPoseLike | null | undefined
}
export interface XRLayerLike {
  readonly framebuffer: WebGLFramebuffer | null
  getViewport: (view: XREye) => { readonly x: number; readonly y: number; readonly width: number; readonly height: number } | null
}
export interface XRSessionLike extends EventTarget {
  readonly inputSources: Iterable<XRInput>
  requestReferenceSpace: (type: string) => Promise<XRReference>
  updateRenderState: (state: { baseLayer?: XRLayerLike; depthNear?: number; depthFar?: number }) => void
  requestAnimationFrame: (callback: (time: number, frame: XRFrameLike) => void) => number
  end: () => Promise<void>
}
export interface XRSystemLike extends EventTarget {
  isSessionSupported: (mode: XRMode) => Promise<boolean>
  requestSession: (mode: XRMode, options?: object) => Promise<XRSessionLike>
}
export const xrSystem = () => (navigator as unknown as { readonly xr?: XRSystemLike }).xr
interface XRWindow {
  readonly XRWebGLLayer: { new(session: XRSessionLike, gl: WebGL2RenderingContext, options?: object): XRLayerLike }
  readonly XRRigidTransform: { new(position?: object, orientation?: object): object }
}
export const xrWindow = () => window as unknown as XRWindow
