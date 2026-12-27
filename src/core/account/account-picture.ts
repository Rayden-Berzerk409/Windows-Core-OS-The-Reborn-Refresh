const pictureSize = 256

export const accountPictureTypes =
  'image/png,image/jpeg,image/webp'

export function isAccountPicture(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^data:image\/(png|jpeg|webp);base64,/.test(value)
  )
}

/* The picture never leaves the browser. Redrawing it as a small
   square also drops the metadata of the original photo. */
export async function readAccountPicture(file: File): Promise<string> {
  if (!accountPictureTypes.split(',').includes(file.type)) {
    throw new Error('Unsupported picture type')
  }

  const bitmap = await createImageBitmap(file)

  try {
    const canvas = document.createElement('canvas')
    canvas.width = pictureSize
    canvas.height = pictureSize

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is not available')

    const side = Math.min(bitmap.width, bitmap.height)

    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, pictureSize, pictureSize)
    context.imageSmoothingQuality = 'high'
    context.drawImage(
      bitmap,
      (bitmap.width - side) / 2,
      (bitmap.height - side) / 2,
      side,
      side,
      0,
      0,
      pictureSize,
      pictureSize,
    )

    return canvas.toDataURL('image/jpeg', 0.9)
  } finally {
    bitmap.close()
  }
}
