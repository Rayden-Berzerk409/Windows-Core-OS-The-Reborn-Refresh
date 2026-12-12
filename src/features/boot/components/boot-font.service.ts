let nativeFont: FontFace | undefined

export async function loadLocalBootFont(file: File) {
  const face = new FontFace(
    'WCOSLocalBoot',
    await file.arrayBuffer()
  )

  await face.load()

  if (nativeFont) {
    document.fonts.delete(nativeFont)
  }

  document.fonts.add(face)
  nativeFont = face
}

export function isLocalBootFontReady(): boolean {
  return nativeFont !== undefined
}