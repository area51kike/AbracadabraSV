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
            ? 'Tu perfil está publicado.'
            : 'Tu perfil se publicará cuando un administrador lo apruebe.'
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
        <q-select
          v-model="form.ciudad"
          outlined
          label="Departamento"
          :options="departments"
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

        <q-file
          outlined
          label="Foto principal"
          accept="image/*,.heic,.heif"
          :model-value="null"
          :disable="!existe || subiendo"
          @update:model-value="subirFoto"
        >
          <template #prepend><q-icon name="photo_camera" /></template>
        </q-file>
        <img
          v-if="form.foto"
          :src="form.foto"
          alt="Foto principal"
          class="previa-principal"
        />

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
            class="col-4 col-sm-3"
          >
            <img
              :src="url"
              alt="Foto de galería"
              class="full-width foto rounded-borders"
            />
            <div class="row items-center justify-between">
              <q-btn flat round dense icon="chevron_left" aria-label="Mover antes" :disable="i === 0" @click="mover(i, -1)" />
              <q-btn flat round dense icon="star" aria-label="Usar como foto principal" :color="form.foto === url ? 'amber' : 'grey'" @click="form.foto = url" />
              <q-btn flat round dense icon="delete" color="negative" aria-label="Quitar" @click="quitar(i)" />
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

        <q-btn
          type="submit"
          color="primary"
          no-caps
          label="Guardar"
          :loading="guardando"
          :disable="subiendo"
        />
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
import { Notify } from 'quasar'
import { reactive, ref, watch } from 'vue'
import { departments } from '@/data/content.js'
import { subirImagen } from '@/lib/archivos.js'
import { optimizarImagen } from '@/utils/imagen.js'
import { avisarError, db, entrar, sesion } from '@/lib/firebase.js'

const router = useRouter()
const form = reactive({
  nombre: '',
  ciudad: '',
  descripcion: '',
  foto: '',
  galeria: [],
  frase: '',
  color: '#5b2bd9',
  especialidades: []
})
const videosTexto = ref('')
const aprobado = ref(false)
const existe = ref(false)
const cargado = ref(false)
const subiendo = ref(false)
const guardando = ref(false)
const requerido = v => Boolean(v?.trim()) || 'Campo obligatorio'

async function cargar(usuario) {
  const snap = await getDoc(doc(db, 'magos', usuario.uid))
  if (snap.exists()) {
    const { nombre, ciudad, descripcion, foto, galeria, videos } = snap.data()
    Object.assign(form, { nombre, ciudad, descripcion, foto, galeria })
    const extra = snap.data()
    Object.assign(form, { frase: extra.frase || '', color: extra.color || '#5b2bd9', especialidades: extra.especialidades || [] })
    videosTexto.value = videos.join('\n')
    aprobado.value = snap.data().aprobado
    existe.value = true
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
    await updateDoc(referenciaPerfil(), cambio)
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
  subiendo.value = false
}

const subirFoto = archivo => archivo && subir([archivo], 'perfil')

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
    await updateDoc(referenciaPerfil(), { galeria })
    form.galeria = galeria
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
    if (existe.value) await updateDoc(referencia, datos)
    else
      await setDoc(referencia, {
        ...datos,
        aprobado: false,
        creado: serverTimestamp()
      })
    existe.value = true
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
