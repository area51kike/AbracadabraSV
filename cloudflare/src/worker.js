import { createRemoteJWKSet, jwtVerify } from 'jose'

const LLAVES = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
)
const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAXIMO = 5 * 1024 * 1024

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const origen = request.headers.get('Origin')
    const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origen)
    const cors = local || env.ORIGENES.split(',').includes(origen)
      ? {
          'Access-Control-Allow-Origin': origen,
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          Vary: 'Origin'
        }
      : {}
    const responder = (cuerpo, status) =>
      new Response(cuerpo, { status, headers: cors })

    if (request.method === 'OPTIONS') return responder(null, 204)

    if (request.method === 'GET' && url.pathname.startsWith('/f/')) {
      const objeto = await env.ARCHIVOS.get(url.pathname.slice(3))
      if (!objeto) return responder('No existe', 404)
      return new Response(objeto.body, {
        headers: {
          'Content-Type': objeto.httpMetadata.contentType,
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff'
        }
      })
    }

    if (request.method !== 'POST' || url.pathname !== '/subir')
      return responder('No existe', 404)

    const token = request.headers.get('Authorization')?.replace('Bearer ', '')
    let uid
    try {
      const { payload } = await jwtVerify(token, LLAVES, {
        issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
        audience: env.FIREBASE_PROJECT_ID,
        algorithms: ['RS256']
      })
      uid = payload.sub
    } catch {
      return responder('Sesión no válida', 401)
    }

    // Solo quien tiene perfil de mago puede subir
    const perfil = await fetch(
      `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/magos/${uid}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (!perfil.ok) return responder('Primero crea tu perfil', 403)

    const tipo = request.headers.get('Content-Type')
    if (!TIPOS[tipo]) return responder('Solo JPG, PNG o WebP', 415)
    if (Number(request.headers.get('Content-Length')) > MAXIMO)
      return responder('Máximo 5 MB', 413)
    const datos = await request.arrayBuffer()
    if (datos.byteLength > MAXIMO) return responder('Máximo 5 MB', 413)

    const carpeta = url.searchParams.get('carpeta') === 'perfil' ? 'perfil' : 'galeria'
    const clave = `magos/${uid}/${carpeta}/${crypto.randomUUID()}.${TIPOS[tipo]}`
    await env.ARCHIVOS.put(clave, datos, {
      httpMetadata: { contentType: tipo }
    })
    return Response.json({ url: `${url.origin}/f/${clave}` }, { headers: cors })
  }
}
