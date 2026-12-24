<template>
  <q-page padding class="contenedor">
    <h1 class="text-h4">Mi perfil de mago</h1>
    <q-btn
      v-if="sesion.lista && !sesion.usuario"
      color="primary"
      no-caps
      label="Entrar con Google"
      @click="entrar"
    />

    <template v-else-if="cargado">
      <q-banner
        rounded
        class="q-mb-md"
        :class="aprobado ? 'bg-green-1' : 'bg-orange-1'"
      >
        {{
          aprobado
            ? 'Tu perfil está publicado. Si cambias textos, fotos o videos, el público seguirá viendo la versión anterior hasta que los revisemos.'
            : rechazado
              ? 'Tus cambios no fueron aprobados. Corrígelos y guarda para enviarlos otra vez.'
              : 'En revisión. Si ya estabas publicado, se sigue viendo tu versión anterior.'
        }}
      </q-banner>

      <q-form class="q-gutter-md formulario" @submit="guardar">
        <q-input
          v-model="form.nombre"
          outlined
          label="Nombre artístico"
          maxlength="60"
          :rules="[requerido]"
        />
        <q-input
          v-model="form.descripcion"
          outlined
          type="textarea"
          label="Sobre tu show"
          maxlength="1500"
          :rules="[requerido]"
        />
        <q-input v-model="form.frase" outlined maxlength="100" label="Tu frase (aparece bajo tu nombre)" />
        <q-select v-model="form.especialidades" outlined multiple use-chips label="Especialidades"
          :options="['Infantil', 'Mentalismo', 'Magia de cerca', 'Escenario', 'Comedia', 'Eventos de empresa']" />
        <div>
          <div class="q-mb-xs">Color de tu perfil</div>
          <q-btn v-for="c in ['#5b2bd9', '#e0385f', '#0f8a6d', '#c98a00', '#221a4a']" :key="c" round unelevated class="q-mr-sm"
            :style="{ background: c }" :icon="form.color === c ? 'check' : undefined" text-color="white" :aria-label="c" @click="form.color = c" />
        </div>
        <q-input
          v-model="videosTexto"
          outlined
          type="textarea"
          label="Videos de YouTube (un enlace por línea, máximo 6)"
        />

        <q-banner v-if="!existe" rounded class="bg-blue-1">
          Guarda tu perfil para poder subir fotos.
        </q-banner>

        <div class="text-h6">Tu foto de portada</div>
        <p>Es la primera que ven tus clientes.</p>
        <img v-if="form.foto" :src="form.foto" alt="Foto de portada" class="previa-principal" />
        <q-btn v-if="form.foto" outline no-caps icon="edit" label="Editar portada" :disable="subiendo" @click="editarUrl(form.foto)" />
        <q-file outlined label="Subir una portada nueva" accept="image/*,.heic,.heif" :model-value="null" :disable="!existe || subiendo" @update:model-value="elegirPortada">
          <template #prepend><q-icon name="photo_camera" /></template>
        </q-file>
        <EditorFoto :archivo="porEditar" @cancelar="porEditar = null" @listo="guardarEditada" />

        <q-file
          outlined
          multiple
          label="Agregar a la galería (máximo 12)"
          accept="image/*,.heic,.heif"
          :model-value="null"
          :disable="!existe || subiendo || form.galeria.length >= 12"
          :hint="`${form.galeria.length} de 12 fotos`"
          @update:model-value="subirGaleria"
        >
          <template #prepend><q-icon name="collections" /></template>
        </q-file>
        <div class="row q-col-gutter-sm">
          <div
            v-for="(url, i) in form.galeria"
            :key="url"
            class="col-6 col-sm-3"
          >
            <img
              :src="url"
              alt="Foto de galería"
              class="full-width foto rounded-borders"
            />
            <q-badge v-if="form.foto === url" color="amber" text-color="black">Portada actual</q-badge>
            <q-btn v-else unelevated no-caps dense color="primary" class="full-width" label="Poner de portada" @click="confirmarPortada(url)" />
            <div class="row justify-between no-wrap">
              <q-btn flat round dense icon="chevron_left" aria-label="Mover antes" :disable="i === 0" @click="mover(i, -1)" />
              <q-btn flat round dense icon="edit" aria-label="Editar foto" :disable="subiendo" @click="editarUrl(url)" />
              <q-btn flat round dense color="negative" icon="delete" aria-label="Quitar foto" @click="confirmarQuitar(i)" />
              <q-btn flat round dense icon="chevron_right" aria-label="Mover después" :disable="i === form.galeria.length - 1" @click="mover(i, 1)" />
            </div>
          </div>
        </div>

        <q-banner
          v-if="fallos.length"
          rounded
          class="bg-red-1 text-negative"
          role="alert"
        >
          <strong>No se subieron estas fotos:</strong>
          <div v-for="(f, n) in fallos" :key="n">{{ f }}</div>
        </q-banner>

        <q-card v-if="progreso.vista || subiendo" flat bordered class="q-pa-sm">
          <div class="row items-center q-col-gutter-sm">
            <div v-if="progreso.vista" class="col-auto">
              <img
                :src="progreso.vista"
                alt="Vista previa"
                class="previa-mini"
              />
            </div>
            <div class="col" aria-live="polite">
              <div>{{ progreso.texto }}</div>
              <q-linear-progress
                :value="progreso.valor"
                :indeterminate="!progreso.valor"
                class="q-mt-sm"
              />
            </div>
          </div>
        </q-card>

        <div class="barra-guardar">
        <q-btn
          type="submit"
          color="primary"
          no-caps
          label="Guardar cambios"
          class="full-width"
          size="lg"
          :loading="guardando"
          :disable="subiendo"
        />
        </div>
      </q-form>

      <q-expansion-item
        class="q-mt-lg bg-white"
        icon="school"
        label="Guía para cotizar tu show"
      >
        <q-card>
          <q-card-section>
            Antes de dar un precio, considera:
            <ul>
              <li>Duración del show y tipo de público.</li>
              <li>Transporte y distancia.</li>
              <li>Tiempo de preparación, montaje y ensayo.</li>
              <li>Materiales y equipo que se gastan.</li>
              <li>Fecha y horario (fines de semana, temporada alta).</li>
            </ul>
            No regales tu trabajo: cobrar muy barato afecta a todo el gremio.
          </q-card-section>
        </q-card>
      </q-expansion-item>
    </template>
  </q-page>
</template>

<script setup>
import { useRouter } from 'vue-router'
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { Dialog, Notify } from 'quasar'
import { reactive, ref, watch } from 'vue'
import EditorFoto from '@/components/EditorFoto.vue'
import { avisarRevision, subirImagen } from '@/lib/archivos.js'
import { optimizarImagen } from '@/utils/imagen.js'
import { avisarError, db, entrar, sesion } from '@/lib/firebase.js'

const router = useRouter()
const form = reactive({
  nombre: '',
  descripcion: '',
  foto: '',
  galeria: [],
  frase: '',
  color: '#5b2bd9',
  especialidades: []
})
const videosTexto = ref('')
const aprobado = ref(false)
const rechazado = ref(false)
let guardado = {} // lo que hay ahora en Firestore
const existe = ref(false)
const cargado = ref(false)
const subiendo = ref(false)
const guardando = ref(false)
const requerido = v => Boolean(v?.trim()) || 'Campo obligatorio'

async function cargar(usuario) {
  const snap = await getDoc(doc(db, 'magos', usuario.uid))
  if (snap.exists()) {
    const { nombre, descripcion, foto, galeria, videos } = snap.data()
    Object.assign(form, { nombre, descripcion, foto, galeria })
    const extra = snap.data()
    Object.assign(form, { frase: extra.frase || '', color: extra.color || '#5b2bd9', especialidades: extra.especialidades || [] })
    videosTexto.value = videos.join('\n')
    aprobado.value = snap.data().aprobado
    existe.value = true
    guardado = snap.data()
    if (!aprobado.value) {
      const revision = await getDoc(doc(db, 'revisiones', usuario.uid)).catch(() => null)
      rechazado.value = revision?.data()?.estado === 'rechazado'
    }
  }
  cargado.value = true
}

watch(
  () => sesion.usuario,
  usuario => usuario && cargar(usuario).catch(avisarError),
  { immediate: true }
)

const progreso = reactive({ texto: '', valor: 0, vista: '' })
const fallos = ref([])
const kb = bytes => `${Math.round(bytes / 1024)} KB`
const referenciaPerfil = () => doc(db, 'magos', sesion.usuario.uid)

const PREDETERMINADOS = { frase: '', color: '#5b2bd9', especialidades: [] }

// Guarda solo lo que cambió; si lo ve el público, el perfil pasa a revisión
async function actualizar(cambio) {
  const nuevo = Object.fromEntries(
    Object.entries(cambio).filter(
      ([k, v]) => JSON.stringify(v) !== JSON.stringify(guardado[k] ?? PREDETERMINADOS[k])
    )
  )
  const claves = Object.keys(nuevo)
  if (!claves.length) return
  if (claves.some(k => k !== 'color')) {
    if (aprobado.value) nuevo.verificado = true
    nuevo.aprobado = false
  }
  await updateDoc(referenciaPerfil(), nuevo)
  // El color se ve al instante; falla sin problema si aún no está publicado
  if ('color' in nuevo)
    await updateDoc(doc(db, 'publicados', sesion.usuario.uid), { color: nuevo.color }).catch(() => {})
  guardado = { ...guardado, ...JSON.parse(JSON.stringify(nuevo)) }
  if ('aprobado' in nuevo) {
    aprobado.value = false
    rechazado.value = false
  }
}

// Si el aviso falla, el cambio ya quedó guardado
async function enviarARevision() {
  if (aprobado.value) return
  try {
    await avisarRevision()
  } catch (error) {
    console.error(error)
    Notify.create({
      type: 'warning',
      message: 'Se guardó, pero no pudimos avisar al administrador. Pulsa "Guardar cambios" otra vez.'
    })
  }
}

async function procesar(archivo, carpeta, posicion) {
  Object.assign(progreso, {
    texto: `${posicion}Optimizando ${archivo.name}…`,
    valor: 0,
    vista: ''
  })
  const ligera = await optimizarImagen(archivo)
  progreso.vista = URL.createObjectURL(ligera)
  const peso = `${kb(archivo.size)} → ${kb(ligera.size)}`
  progreso.texto = `${posicion}Subiendo (${peso})`
  try {
    const url = await subirImagen(ligera, carpeta, v => (progreso.valor = v))
    const cambio =
      carpeta === 'perfil' ? { foto: url } : { galeria: [...form.galeria, url] }
    await actualizar(cambio)
    Object.assign(form, cambio)
    Notify.create({ type: 'positive', message: `Foto guardada (${peso})` })
  } finally {
    URL.revokeObjectURL(progreso.vista)
    progreso.vista = ''
  }
}

async function subir(archivos, carpeta) {
  subiendo.value = true
  fallos.value = []
  for (const [i, archivo] of archivos.entries()) {
    const posicion =
      archivos.length > 1 ? `${i + 1} de ${archivos.length}: ` : ''
    try {
      await procesar(archivo, carpeta, posicion)
    } catch (error) {
      console.error(error)
      fallos.value.push(`${archivo.name}: ${error.message}`)
      Notify.create({
        type: 'negative',
        message: `${archivo.name}: ${error.message}`
      })
    }
  }
  await enviarARevision() // un solo aviso por tanda de fotos
  subiendo.value = false
}

const porEditar = ref(null)
let destino = null // null = portada nueva; si no, la foto que se está editando

async function elegirPortada(archivo) {
  if (!archivo) return
  try {
    destino = null
    porEditar.value = await optimizarImagen(archivo)
  } catch (error) {
    avisarError(error)
  }
}

async function editarUrl(url) {
  try {
    const r = await fetch(`${url}?editar`, { cache: 'reload' })
    if (!r.ok) throw new Error('No se pudo abrir la foto')
    destino = url
    porEditar.value = await r.blob()
  } catch (error) {
    avisarError(error)
  }
}

// La portada anterior pasa a la galería para que no se pierda
function conAnterior(nueva, galeria) {
  const vieja = form.foto
  if (!vieja || vieja === nueva || galeria.includes(vieja) || galeria.length >= 12) return galeria
  return [...galeria, vieja]
}

async function aplicar(cambio) {
  const antes = { foto: form.foto, galeria: [...form.galeria] }
  try {
    await actualizar(cambio)
    Object.assign(form, cambio)
    await enviarARevision()
    Notify.create({
      message: 'Cambio guardado',
      timeout: 8000,
      actions: [{ label: 'Deshacer', color: 'amber', handler: () => actualizar(antes).then(() => Object.assign(form, antes)).then(enviarARevision).catch(avisarError) }]
    })
  } catch (error) {
    avisarError(error)
  }
}

async function guardarEditada(blob) {
  porEditar.value = null
  subiendo.value = true
  try {
    const url = await subirImagen(blob, destino && destino !== form.foto ? 'galeria' : 'perfil')
    if (!destino) await aplicar({ foto: url, galeria: conAnterior(url, form.galeria) })
    else await aplicar({
      foto: form.foto === destino ? url : form.foto,
      galeria: form.galeria.map(g => (g === destino ? url : g))
    })
  } catch (error) {
    avisarError(error)
  } finally {
    subiendo.value = false
  }
}

const preguntar = (title, message, ok, hacer) =>
  Dialog.create({ title, message, ok: { label: ok, noCaps: true }, cancel: { label: 'Cancelar', flat: true, noCaps: true } }).onOk(hacer)
const confirmarPortada = url =>
  preguntar('¿Cambiar tu portada?', 'Tus clientes verán esta foto primero. La anterior se guarda en la galería si hay espacio.', 'Sí, cambiar', () => aplicar({ foto: url, galeria: conAnterior(url, form.galeria) }))
const confirmarQuitar = i =>
  preguntar('¿Quitar esta foto?', 'Saldrá de tu galería.', 'Quitar', () => quitar(i))

function subirGaleria(archivos) {
  if (!archivos?.length) return
  const libres = 12 - form.galeria.length
  if (archivos.length > libres)
    Notify.create(`Solo se subirán ${libres} fotos.`)
  subir(Array.from(archivos).slice(0, libres), 'galeria')
}

async function quitar(i) {
  const galeria = form.galeria.filter((_, n) => n !== i)
  try {
    await actualizar({ galeria })
    form.galeria = galeria
    await enviarARevision()
    Notify.create('Foto quitada')
  } catch (error) {
    avisarError(error)
  }
}

function mover(i, paso) {
  const [url] = form.galeria.splice(i, 1)
  form.galeria.splice(i + paso, 0, url)
}

async function guardar() {
  guardando.value = true
  const referencia = doc(db, 'magos', sesion.usuario.uid)
  const datos = {
    ...form,
    videos: videosTexto.value
      .split('\n')
      .map(v => v.trim())
      .filter(Boolean)
      .slice(0, 6)
  }
  try {
    if (existe.value) await actualizar(datos)
    else {
      await setDoc(referencia, {
        ...datos,
        aprobado: false,
        creado: serverTimestamp()
      })
      guardado = JSON.parse(JSON.stringify(datos))
    }
    existe.value = true
    await enviarARevision()
    Notify.create({ type: 'positive', message: 'Perfil guardado' })
    router.push(`/mago/${sesion.usuario.uid}`)
  } catch (error) {
    avisarError(error)
  } finally {
    guardando.value = false
  }
}
</script>

<style scoped>
.formulario {
  background: #fff;
  border-radius: 18px;
  padding: 0 16px 16px 0;
}
.previa-principal {
  display: block;
  max-width: 220px;
  width: 100%;
  border-radius: 12px;
}
.previa-mini {
  width: 72px;
  height: 72px;
  object-fit: cover;
  border-radius: 8px;
  display: block;
}
</style>
