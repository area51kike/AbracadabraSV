const LADO_MAXIMO = 1600
const CALIDAD = 0.82

async function abrir(archivo) {
  try {
    return await createImageBitmap(archivo)
  } catch {
    // Fotos HEIC/HEIF (iPhone) que el navegador no sabe abrir
    try {
      const { heicTo } = await import('heic-to/csp')
      const jpg = await heicTo({ blob: archivo, type: 'image/jpeg', quality: 0.95 })
      return await createImageBitmap(jpg)
    } catch {
      throw new Error('No se pudo leer esa imagen. Prueba con otra.')
    }
  }
}

const exportar = (lienzo, tipo) => new Promise(ok => lienzo.toBlob(ok, tipo, CALIDAD))

// Reduce el tamaño y convierte a WebP (o JPG si el navegador no crea WebP)
export async function optimizarImagen(archivo) {
  const imagen = await abrir(archivo)
  const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(imagen.width * escala)
  lienzo.height = Math.round(imagen.height * escala)
  const ctx = lienzo.getContext('2d')
  ctx.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
  imagen.close()

  const webp = await exportar(lienzo, 'image/webp')
  if (webp?.type === 'image/webp') return webp
  // JPG no tiene transparencia: se pone fondo blanco
  ctx.globalCompositeOperation = 'destination-over'
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, lienzo.width, lienzo.height)
  return exportar(lienzo, 'image/jpeg')
}
