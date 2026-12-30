import signature from '../../assets/branding/WCOS_Signature_White.mp4'

/* The original animation of Windows Core OS - The Reborn, in white over black.
   With reduced motion only its last frame is shown. */
export function BrandSignature({ still }: { readonly still: boolean }) {
  return <video className="wcos-signature" src={signature} width={1520} height={400} muted playsInline autoPlay={!still} preload="auto"
    aria-label="Windows Core OS - The Reborn" disablePictureInPicture
    onLoadedMetadata={still ? event => { event.currentTarget.currentTime = event.currentTarget.duration - .05 } : undefined} />
}
