import { initializeApp } from 'firebase/app'
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from 'firebase/auth'
import { doc, getDoc, getFirestore } from 'firebase/firestore'
import { Notify } from 'quasar'
import { reactive } from 'vue'

export const configurado = Boolean(import.meta.env.QCLI_FB_API_KEY)

const app = initializeApp({
  apiKey: import.meta.env.QCLI_FB_API_KEY || 'sin-configurar',
  authDomain:
    import.meta.env.QCLI_FB_AUTH_DOMAIN || 'sin-configurar.firebaseapp.com',
  projectId: import.meta.env.QCLI_FB_PROJECT_ID || 'sin-configurar',
  appId: import.meta.env.QCLI_FB_APP_ID || 'sin-configurar'
})

export const auth = getAuth(app)
export const db = getFirestore(app)

export const sesion = reactive({ usuario: null, admin: false, lista: false })

onAuthStateChanged(auth, async usuario => {
  sesion.usuario = usuario
  sesion.admin = false
  if (usuario) {
    try {
      sesion.admin = (await getDoc(doc(db, 'admins', usuario.uid))).exists()
    } catch {
      sesion.admin = false
    }
  }
  sesion.lista = true
})

export function avisarError(error) {
  console.error(error)
  Notify.create({
    type: 'negative',
    message: 'No se pudo completar. Intenta de nuevo.'
  })
}

export const entrar = () =>
  signInWithPopup(auth, new GoogleAuthProvider()).catch(avisarError)
export const salir = () => signOut(auth)

export const porFecha = (a, b) =>
  (b.creado?.seconds || 0) - (a.creado?.seconds || 0)
export const lista = snap =>
  snap.docs.map(d => ({ id: d.id, ...d.data() })).sort(porFecha)
