import { createRemoteJWKSet, jwtVerify } from 'jose'
import { pedirRevision, responderBoton } from './revision.js'

const LLAVES = createRemoteJWKSet(
  new URL(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  )
)
const TIPOS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const MAXIMO = 5 * 1024 * 1024
// Cuántas fotos puede guardar cada mago y cuántas subir en 24 horas
const TOTAL_SIN_APROBAR = 25
const TOTAL_APROBADO = 100
const POR_DIA = 30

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

    // Telegram llama aquí cuando pulsas Aprobar o Rechazar
    if (request.method === 'POST' && url.pathname === '/telegram') {
      const secreto = request.headers.get('X-Telegram-Bot-Api-Secret-Token')
      if (!env.TELEGRAM_WEBHOOK_SECRET || secreto !== env.TELEGRAM_WEBHOOK_SECRET)
        return responder('No autorizado', 401)
      const { callback_query: boton } = await request.json()
      try {
        if (boton) await responderBoton(env, boton)
      } catch (error) {
        console.error(error)
      }
      return responder('ok', 200)
    }

    if (request.method !== 'POST' || !['/subir', '/revisar'].includes(url.pathname))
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

    if (url.pathname === '/revisar') {
      const sitio = env.ORIGENES.split(',').find(o => o.startsWith('https://'))
      try {
        await pedirRevision(env, uid, url.origin, sitio)
      } catch (error) {
        console.error(error)
        return responder('No se pudo avisar al administrador', 502)
      }
      return responder(null, 204)
    }

    // Solo quien tiene perfil de mago puede subir
    const perfil = await fetch(
      `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/magos/${uid}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (!perfil.ok) return responder('Primero crea tu perfil', 403)

    const { fields } = await perfil.json()
    // verificado: ya estuvo publicado y ahora tiene cambios en revisión
    const confiable = fields?.aprobado?.booleanValue || fields?.verificado?.booleanValue
    const tope = confiable ? TOTAL_APROBADO : TOTAL_SIN_APROBAR
    const { objects } = await env.ARCHIVOS.list({ prefix: `magos/${uid}/`, limit: 1000 })
    if (objects.length >= tope)
      return responder('Llegaste al límite de fotos. Escribe al administrador.', 429)
    const ayer = Date.now() - 24 * 60 * 60 * 1000
    if (objects.filter(o => o.uploaded.getTime() > ayer).length >= POR_DIA)
      return responder('Muchas fotos por hoy. Intenta mañana.', 429)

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
