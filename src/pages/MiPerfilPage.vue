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

      <q-form class="q-gutter-md" @submit="guardar">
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
        <q-input
          v-model="videosTexto"
          outlined
          type="textarea"
          label="Videos de YouTube (un enlace por línea, máximo 6)"
        />

        <q-file
          outlined
          label="Foto principal"
          accept="image/jpeg,image/png,image/webp"
          :loading="subiendo"
          @update:model-value="subirFoto"
        />
        <img
          v-if="form.foto"
          :src="form.foto"
          alt="Foto principal"
          style="max-width: 200px"
        />

        <q-file
          outlined
          label="Agregar a la galería (máximo 12)"
          accept="image/jpeg,image/png,image/webp"
          :loading="subiendo"
          @update:model-value="subirGaleria"
        />
        <div class="row q-col-gutter-sm">
          <div
            v-for="(url, i) in form.galeria"
            :key="url"
            class="col-4 col-sm-2"
          >
            <img :src="url" alt="Foto de galería" class="full-width" />
            <q-btn
              flat
              dense
              no-caps
              color="negative"
              label="Quitar"
              @click="form.galeria.splice(i, 1)"
            />
          </div>
        </div>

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
import { avisarError, db, entrar, sesion } from '@/lib/firebase.js'

const form = reactive({
  nombre: '',
  ciudad: '',
  descripcion: '',
  foto: '',
  galeria: []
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

async function subir(archivo, carpeta, guardarUrl) {
  if (!archivo) return
  if (!existe.value) {
    Notify.create('Primero guarda tu perfil; después sube fotos.')
    return
  }
  subiendo.value = true
  try {
    guardarUrl(await subirImagen(archivo, carpeta))
    Notify.create('Foto subida. Pulsa Guardar.')
  } catch (error) {
    avisarError(error)
  } finally {
    subiendo.value = false
  }
}

const subirFoto = archivo => subir(archivo, 'perfil', url => (form.foto = url))
const subirGaleria = archivo => {
  if (form.galeria.length < 12) subir(archivo, 'galeria', url => form.galeria.push(url))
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
  } catch (error) {
    avisarError(error)
  } finally {
    guardando.value = false
  }
}
</script>
