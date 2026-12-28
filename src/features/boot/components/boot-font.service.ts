let nativeFont: FontFace | undefined

export async function loadLocalBootFont(file: Blob) {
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

/* The development server offers the font from the private folder outside the
   repository. A build never contains nor requests it. */
export async function loadPrivateBootFont(): Promise<void> {
  try {
    const response = await fetch('/__wcos-reference/boot/segoe_slboot.ttf')
    if (response.ok) await loadLocalBootFont(await response.blob())
  } catch {
    // The vector ring takes its place.
  }
}

export function isLocalBootFontReady(): boolean {
  return nativeFont !== undefined
}