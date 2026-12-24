// Revisión de perfiles por Telegram
import { importPKCS8, SignJWT } from 'jose'

const CAMPOS = {
  nombre: 'Nombre',
  ciudad: 'Ciudad',
  frase: 'Frase',
  descripcion: 'Descripción',
  especialidades: 'Especialidades',
  foto: 'Portada',
  galeria: 'Galería',
  videos: 'Videos'
}

let acceso = { token: '', vence: 0 }

// Sesión de la cuenta de servicio: salta las reglas de Firestore
async function tokenServicio(env) {
  if (Date.now() < acceso.vence) return acceso.token
  const cuenta = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT)
  const llave = await importPKCS8(cuenta.private_key, 'RS256')
  const firma = await new SignJWT({ scope: 'https://www.googleapis.com/auth/datastore' })
    .setProtectedHeader({ alg: 'RS256' })
    .setIssuer(cuenta.client_email)
    .setAudience('https://oauth2.googleapis.com/token')
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(llave)
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: firma
    })
  })
  if (!r.ok) throw new Error(`Google no dio acceso: ${await r.text()}`)
  const datos = await r.json()
  acceso = { token: datos.access_token, vence: Date.now() + (datos.expires_in - 60) * 1000 }
  return acceso.token
}

async function firestore(env, ruta, opciones = {}) {
  return fetch(
    `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents/${ruta}`,
    {
      ...opciones,
      headers: {
        Authorization: `Bearer ${await tokenServicio(env)}`,
        'Content-Type': 'application/json'
      }
    }
  )
}

async function leer(env, ruta) {
  const r = await firestore(env, ruta)
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${await r.text()}`)
  return r.json()
}

async function escribir(env, ruta, fields, extra = '') {
  const mascara = Object.keys(fields)
    .map(k => `updateMask.fieldPaths=${k}`)
    .join('&')
  const r = await firestore(env, `${ruta}?${mascara}${extra}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields })
  })
  if (!r.ok) throw new Error(`Firestore ${r.status}: ${await r.text()}`)
}

async function telegram(env, metodo, datos) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/${metodo}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  })
  const respuesta = await r.json()
  if (!respuesta.ok) throw new Error(`Telegram ${metodo}: ${respuesta.description}`)
  return respuesta.result
}

const texto = v => v?.stringValue || ''
const textos = v => (v?.arrayValue?.values || []).map(x => x.stringValue)

function perfil(fields) {
  return {
    nombre: texto(fields.nombre),
    ciudad: texto(fields.ciudad),
    frase: texto(fields.frase),
    descripcion: texto(fields.descripcion),
    especialidades: textos(fields.especialidades),
    foto: texto(fields.foto),
    galeria: textos(fields.galeria),
    videos: textos(fields.videos)
  }
}

// Identifica la versión exacta que viste, para no aprobar otra
const version = documento => documento.updateTime.replace(/\D/g, '')

async function enviarFotos(env, urls) {
  const ids = []
  for (let i = 0; i < urls.length; i += 10) {
    const grupo = urls.slice(i, i + 10)
    const base = { chat_id: env.TELEGRAM_CHAT_ID, disable_notification: true }
    try {
      const enviados =
        grupo.length === 1
          ? [await telegram(env, 'sendPhoto', { ...base, photo: grupo[0] })]
          : await telegram(env, 'sendMediaGroup', {
              ...base,
              media: grupo.map(media => ({ type: 'photo', media }))
            })
      ids.push(...enviados.map(m => m.message_id))
    } catch (error) {
      console.error(error)
      const aviso = await telegram(env, 'sendMessage', {
        ...base,
        text: `No pude mostrar estas fotos:\n${grupo.join('\n')}`.slice(0, 4000)
      })
      ids.push(aviso.message_id)
    }
  }
  return ids
}

// El mago guardó: te avisa por Telegram
export async function pedirRevision(env, uid, origenArchivos, sitio) {
  const documento = await leer(env, `magos/${uid}`)
  if (!documento) return
  if (documento.fields.aprobado?.booleanValue) return

  const anterior = (await leer(env, `revisiones/${uid}`))?.fields || {}
  const actual = version(documento)
  if (texto(anterior.version) === actual) return // ya te avisé de esta versión

  const p = perfil(documento.fields)
  const publicado = JSON.parse(texto(anterior.publicado) || 'null')
  const cambios = publicado
    ? Object.keys(CAMPOS).filter(k => JSON.stringify(publicado[k]) !== JSON.stringify(p[k]))
    : []
  const esCambio = Boolean(publicado || documento.fields.verificado?.booleanValue)

  // Quita el aviso anterior para que solo haya uno pendiente por mago
  for (const m of anterior.mensajes?.arrayValue?.values || []) {
    await telegram(env, 'deleteMessage', {
      chat_id: env.TELEGRAM_CHAT_ID,
      message_id: Number(m.integerValue)
    }).catch(() => {})
  }

  const fotos = [...new Set([p.foto, ...p.galeria].filter(Boolean))]
  const propias = fotos.filter(u => u.startsWith(`${origenArchivos}/f/magos/${uid}/`))
  const externas = fotos.filter(u => !propias.includes(u))
  const ids = await enviarFotos(env, propias)

  const lineas = [
    esCambio ? '✏️ CAMBIOS en un perfil ya aprobado' : '🆕 PERFIL NUEVO',
    cambios.length ? `Cambió: ${cambios.map(k => CAMPOS[k]).join(', ')}` : '',
    '',
    `Nombre: ${p.nombre}`,
    p.ciudad && `Ciudad: ${p.ciudad}`,
    p.frase && `Frase: ${p.frase}`,
    p.especialidades.length && `Especialidades: ${p.especialidades.join(', ')}`,
    `Fotos: ${fotos.length}`,
    p.videos.length && `Videos:\n${p.videos.join('\n')}`,
    externas.length && `⚠️ Fotos de fuera de tu servidor:\n${externas.join('\n')}`,
    sitio && `Ver en la app (entra como admin): ${sitio}/#/mago/${uid}`,
    '',
    p.descripcion
  ]
  const mensaje = await telegram(env, 'sendMessage', {
    chat_id: env.TELEGRAM_CHAT_ID,
    text: lineas.filter(l => typeof l === 'string').join('\n').slice(0, 4000),
    link_preview_options: { is_disabled: true },
    reply_markup: {
      inline_keyboard: [
        [
          { text: '✅ Aprobar', callback_data: `a|${uid}|${actual}` },
          { text: '❌ Rechazar', callback_data: `r|${uid}|${actual}` }
        ]
      ]
    }
  })
  ids.push(mensaje.message_id)

  await escribir(env, `revisiones/${uid}`, {
    estado: { stringValue: 'pendiente' },
    version: { stringValue: actual },
    mensajes: { arrayValue: { values: ids.map(id => ({ integerValue: String(id) })) } }
  })
}

// Pulsaste un botón en Telegram
export async function responderBoton(env, boton) {
  const avisar = text =>
    telegram(env, 'answerCallbackQuery', { callback_query_id: boton.id, text })
  if (String(boton.message?.chat.id) !== String(env.TELEGRAM_CHAT_ID))
    return avisar('No autorizado')

  const [accion, uid, vista] = boton.data.split('|')
  const documento = await leer(env, `magos/${uid}`)
  if (!documento) return avisar('Ese perfil ya no existe')
  if (version(documento) !== vista)
    return avisar('El perfil cambió después de este aviso. No se aplicó.')

  const aprobar = accion === 'a'
  // La condición updateTime evita aprobar un cambio hecho en este instante
  await escribir(
    env,
    `magos/${uid}`,
    { aprobado: { booleanValue: aprobar } },
    `&currentDocument.updateTime=${encodeURIComponent(documento.updateTime)}`
  )
  await escribir(env, `revisiones/${uid}`, {
    estado: { stringValue: aprobar ? 'aprobado' : 'rechazado' },
    ...(aprobar && {
      publicado: { stringValue: JSON.stringify(perfil(documento.fields)) }
    })
  })

  await avisar(aprobar ? 'Aprobado' : 'Rechazado')
  await telegram(env, 'editMessageText', {
    chat_id: env.TELEGRAM_CHAT_ID,
    message_id: boton.message.message_id,
    text: `${aprobar ? '✅ APROBADO' : '❌ RECHAZADO'}\n\n${boton.message.text}`.slice(0, 4000),
    link_preview_options: { is_disabled: true }
  })
}
