import { auth } from './firebase.js'

export async function subirImagen(archivo) {
  const respuesta = await fetch(`${import.meta.env.QCLI_UPLOAD_URL}/subir`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${await auth.currentUser.getIdToken()}`,
      'Content-Type': archivo.type
    },
    body: archivo
  })
  if (!respuesta.ok) throw new Error(await respuesta.text())
  return (await respuesta.json()).url
}
