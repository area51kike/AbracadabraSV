<template>
  <q-page padding class="wrap q-pa-md">
    <q-btn flat no-caps icon="arrow_back" label="Volver a los magos" to="/" class="q-mb-sm no-print" />
    <div v-if="cargando" class="text-center"><q-spinner size="40px" /></div>
    <p v-else-if="!mago">No encontramos este perfil.</p>

    <template v-else>
      <div class="perfil-cabeza row q-col-gutter-lg items-center">
        <div v-if="mago.foto" class="col-12 col-md-5">
          <img
            :src="mago.foto"
            :alt="mago.nombre"
            class="perfil-foto"
          />
        </div>
        <div class="col">
          <h1 class="q-my-none">{{ mago.nombre }}</h1>
          <div class="text-grey-7">{{ mago.ciudad }}</div>
          <div v-if="promedio" class="row items-center q-gutter-x-sm">
            <q-rating :model-value="promedio" readonly color="amber" icon-half="star_half" />
            <span>{{ promedio.toFixed(1) }} ({{ testimonios.filter(t => t.estrellas).length }})</span>
          </div>
          <div class="q-mt-sm q-gutter-sm no-print">
            <q-btn outline no-caps color="primary" :icon="favorito ? 'favorite' : 'favorite_border'" :label="favorito ? 'En favoritos' : 'Guardar favorito'" @click="alternar" />
            <q-btn outline no-caps color="primary" icon="picture_as_pdf" label="Dossier en PDF" @click="imprimir" />
          </div>
          <p class="q-mt-md" style="white-space: pre-line">{{
            mago.descripcion
          }}</p>
        </div>
      </div>

      <div class="row q-col-gutter-md q-mt-md no-print">
        <div v-for="b in bloques" :key="b.titulo" class="col-12 col-md-4">
          <div class="bloque">
            <q-icon :name="b.icono" size="34px" color="primary" />
            <h3>{{ b.titulo }}</h3>
            <p>{{ b.texto }}</p>
          </div>
        </div>
      </div>
      <q-banner v-if="mago.sinCuenta" rounded class="bg-amber-2 q-mt-md no-print">
        {{ mago.nombre }} todavía no activa su chat en la app. Guárdalo en favoritos para contactarlo cuando lo haga.
      </q-banner>

      <template v-if="mago.galeria?.length">
        <h2 class="text-h5">Galería</h2>
        <div class="row q-col-gutter-sm">
          <div v-for="url in mago.galeria" :key="url" class="col-6 col-sm-4">
            <img
              :src="url"
              alt="Foto del show"
              class="full-width foto rounded-borders"
            />
          </div>
        </div>
      </template>

      <template v-if="videos.length">
        <h2 class="text-h5">Videos</h2>
        <div class="row q-col-gutter-md">
          <div v-for="id in videos" :key="id" class="col-12 col-sm-6">
            <iframe
              class="video"
              :src="`https://www.youtube-nocookie.com/embed/${id}`"
              title="Video del mago"
              referrerpolicy="strict-origin-when-cross-origin"
              allowfullscreen
            />
          </div>
        </div>
      </template>

      <template v-if="testimonios.length">
        <h2 class="text-h5">Testimonios</h2>
        <q-card
          v-for="t in testimonios"
          :key="t.id"
          flat
          bordered
          class="q-mb-sm"
        >
          <q-card-section>
            <q-rating v-if="t.estrellas" :model-value="t.estrellas" readonly color="amber" />
            <div>{{ t.texto }}</div>
            <div class="text-caption text-grey-7">{{ t.clienteNombre }}</div>
          </q-card-section>
        </q-card>
      </template>

      <div v-if="!mago.sinCuenta" class="no-print">
      <h2 class="text-h5">Contratar</h2>
      <q-btn
        v-if="!sesion.usuario"
        color="primary"
        no-caps
        label="Entra con Google para contactar"
        @click="entrar"
      />
      <p v-else-if="sesion.usuario.uid === mago.id">Este es tu perfil.</p>
      <q-form v-else class="q-gutter-md" @submit="solicitar">
        <q-input
          v-model="form.fechaEvento"
          outlined
          type="date"
          stack-label
          label="Fecha del evento"
          :rules="[requerido]"
        />
        <q-input
          v-model="form.lugar"
          outlined
          label="Lugar"
          maxlength="120"
          :rules="[requerido]"
        />
        <q-input
          v-model="form.detalle"
          outlined
          type="textarea"
          label="Cuéntale de tu evento"
          maxlength="1000"
          :rules="[requerido]"
        />
        <q-btn
          type="submit"
          color="primary"
          no-caps
          label="Enviar solicitud y abrir chat"
          :loading="enviando"
        />
      </q-form>
      </div>
    </template>
  </q-page>
</template>

<script setup>
import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  where
} from 'firebase/firestore'
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  avisarError,
  configurado,
  db,
  entrar,
  lista,
  sesion
} from '@/lib/firebase.js'
import { guardarFavoritos, leerFavoritos } from '@/utils/favoritos.js'

const { params } = useRoute()
const router = useRouter()
const mago = ref(null)
const testimonios = ref([])
const cargando = ref(configurado)
const enviando = ref(false)
const form = reactive({ fechaEvento: '', lugar: '', detalle: '' })
const requerido = v => Boolean(v?.trim()) || 'Campo obligatorio'

const videos = computed(() =>
  (mago.value?.videos || [])
    .map(
      url => url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/)?.[1]
    )
    .filter(Boolean)
)

const promedio = computed(() => {
  const notas = testimonios.value.map(t => t.estrellas).filter(Boolean)
  return notas.length ? notas.reduce((a, b) => a + b, 0) / notas.length : 0
})
const favorito = ref(leerFavoritos().includes(params.id))
function alternar() {
  favorito.value = !favorito.value
  const resto = leerFavoritos().filter(id => id !== params.id)
  guardarFavoritos(favorito.value ? [...resto, params.id] : resto)
}
const imprimir = () => window.print()

const bloques = [
  { icono: 'event', titulo: 'Cuenta tu evento', texto: 'Fecha, lugar, edades y número de invitados. Con eso el mago prepara el show ideal.' },
  { icono: 'forum', titulo: 'Conversen los detalles', texto: 'Acuerden duración, horario y lo que se necesita en el lugar.' },
  { icono: 'auto_awesome', titulo: 'Recibe tu cotización', texto: 'Cada show es distinto, por eso el precio se conversa directamente en el chat.' }
]

async function cargar() {
  const snap = await getDoc(doc(db, 'magos', params.id))
  if (!snap.exists()) return
  mago.value = { id: snap.id, ...snap.data() }
  testimonios.value = lista(
    await getDocs(
      query(
        collection(db, 'testimonios'),
        where('magoId', '==', params.id),
        where('aprobado', '==', true)
      )
    )
  )
}

async function solicitar() {
  enviando.value = true
  try {
    const nueva = await addDoc(collection(db, 'contrataciones'), {
      ...form,
      magoId: mago.value.id,
      magoNombre: mago.value.nombre,
      clienteId: sesion.usuario.uid,
      clienteNombre: sesion.usuario.displayName || 'Cliente',
      estado: 'solicitada',
      creado: serverTimestamp()
    })
    router.push(`/solicitud/${nueva.id}`)
  } catch (error) {
    avisarError(error)
  } finally {
    enviando.value = false
  }
}

if (configurado) {
  cargar()
    .catch(avisarError)
    .finally(() => (cargando.value = false))
}
</script>
