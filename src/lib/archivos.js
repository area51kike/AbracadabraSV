import { auth } from './firebase.js'

export async function subirImagen(archivo, carpeta, alAvanzar) {
  const servidor = import.meta.env.QCLI_UPLOAD_URL
  if (!servidor) throw new Error('Falta QCLI_UPLOAD_URL en el archivo .env')
  const token = await auth.currentUser.getIdToken()

  return new Promise((ok, fallo) => {
    const envio = new XMLHttpRequest()
    envio.open('POST', `${servidor}/subir?carpeta=${carpeta}`)
    envio.timeout = 60000
    envio.setRequestHeader('Authorization', `Bearer ${token}`)
    envio.setRequestHeader('Content-Type', archivo.type)
    envio.upload.onprogress = e => e.lengthComputable && alAvanzar?.(e.loaded / e.total)
    envio.onload = () =>
      envio.status === 200
        ? ok(JSON.parse(envio.responseText).url)
        : fallo(new Error(envio.responseText || `Error ${envio.status}`))
    envio.onerror = () => fallo(new Error('No se pudo conectar con el servidor de fotos'))
    envio.ontimeout = () => fallo(new Error('El servidor de fotos tardó demasiado'))
    envio.send(archivo)
  })
}

// Avisa al administrador que hay un perfil por revisar
export async function avisarRevision() {
  const servidor = import.meta.env.QCLI_UPLOAD_URL
  if (!servidor) throw new Error('Falta QCLI_UPLOAD_URL en el archivo .env')
  const token = await auth.currentUser.getIdToken()
  const r = await fetch(`${servidor}/revisar`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!r.ok) throw new Error(await r.text())
}
