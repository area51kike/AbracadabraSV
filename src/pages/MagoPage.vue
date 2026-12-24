<template>
  <q-page class="wrap q-pa-md">
    <q-btn
      flat
      no-caps
      icon="arrow_back"
      label="Volver a los magos"
      to="/"
      class="q-mb-sm no-print"
    />
    <div v-if="cargando" class="text-center"><q-spinner size="40px" /></div>
    <p v-else-if="!mago">No encontramos este perfil.</p>

    <template v-else>
      <q-banner v-if="vistaPrevia" rounded class="bg-orange-1 q-mb-md no-print">
        Vista previa de cambios en revisión. El público todavía no los ve.
      </q-banner>
      <div class="solo-print marca-dossier">♠ Abracadabra SV</div>
      <section class="perfil" :style="{ borderTop: `8px solid ${mago.color || '#5b2bd9'}` }">
        <img
          v-if="mago.foto"
          :src="mago.foto"
          :alt="mago.nombre"
          class="perfil-foto"
        />
        <div v-else class="sin-foto perfil-foto">🎩</div>
        <div>
          <h1>{{ mago.nombre }}</h1>
          <p v-if="mago.frase" class="frase">{{ mago.frase }}</p>
          <div v-if="mago.especialidades?.length">
            <q-chip v-for="e in mago.especialidades" :key="e" text-color="white" :style="{ background: mago.color }">{{ e }}</q-chip>
          </div>
          <div v-if="promedio" class="row items-center q-gutter-x-sm">
            <q-rating
              :model-value="promedio"
              readonly
              color="amber"
              icon-half="star_half"
            />
            <span
              >{{ promedio.toFixed(1) }} ({{
                testimonios.filter(t => t.estrellas).length
              }})</span
            >
          </div>
          <p class="bio">{{ mago.descripcion }}</p>
          <div class="q-gutter-sm no-print">
            <q-btn
              unelevated
              no-caps
              color="amber"
              text-color="black"
              :icon="favorito ? 'favorite' : 'favorite_border'"
              :label="favorito ? 'En favoritos' : 'Guardar favorito'"
              @click="alternar"
            />
            <q-btn
              outline
              no-caps
              color="white"
              icon="picture_as_pdf"
              label="Dossier en PDF"
              @click="imprimir"
            />
          </div>
        </div>
      </section>

      <q-banner
        v-if="mago.sinCuenta"
        rounded
        class="bg-amber-2 q-mt-md no-print"
      >
        {{ mago.nombre }} todavía no activa su chat en la app. Guárdalo en
        favoritos para contactarlo cuando lo haga.
      </q-banner>

      <template v-if="mago.galeria?.length">
        <h2>Galería</h2>
        <div class="row q-col-gutter-sm galeria">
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
        <h2 class="no-print">Videos</h2>
        <div class="row q-col-gutter-md no-print">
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
        <h2>Testimonios</h2>
        <q-card
          v-for="t in testimonios"
          :key="t.id"
          flat
          bordered
          class="q-mb-sm testimonio"
        >
          <q-card-section>
            <q-rating
              v-if="t.estrellas"
              :model-value="t.estrellas"
              readonly
              color="amber"
            />
            <div>{{ t.texto }}</div>
            <div class="text-caption text-grey-7">{{ t.clienteNombre }}</div>
          </q-card-section>
        </q-card>
      </template>

      <section v-if="publicado && !mago.sinCuenta" class="contratar no-print">
        <h2>Contratar a {{ mago.nombre }}</h2>
        <p>Envía los datos de tu evento y acuerden el precio en el chat.</p>
        <q-btn
          v-if="!sesion.usuario"
          color="primary"
          no-caps
          label="Entra con Google para contactar"
          @click="entrar"
        />
        <p v-else-if="sesion.usuario.uid === mago.id">Este es tu perfil.</p>
        <q-form v-else class="q-gutter-md" @submit="solicitar">
          <CalendarioEvento v-model="form.fechaEvento" />
          <q-select
            v-model="form.horaEvento"
            outlined
            emit-value
            map-options
            label="Hora del show"
            :options="horas"
            :rules="[horaValida]"
          >
            <template #prepend><q-icon name="schedule" /></template>
          </q-select>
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
      </section>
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
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CalendarioEvento from '@/components/CalendarioEvento.vue'
import {
  avisarError,
  configurado,
  db,
  entrar,
  lista,
  sesion
} from '@/lib/firebase.js'
import { HORAS, hora12 } from '@/utils/hora.js'
import { guardarFavoritos, leerFavoritos } from '@/utils/favoritos.js'

const { params } = useRoute()
const router = useRouter()
const mago = ref(null)
const testimonios = ref([])
const cargando = ref(configurado)
const enviando = ref(false)
const form = reactive({ fechaEvento: '', horaEvento: '', lugar: '', detalle: '' })
const requerido = v => Boolean(v?.trim()) || 'Campo obligatorio'
// Si el show es hoy, solo se ofrecen las horas que aún no pasan
const horas = computed(() =>
  HORAS.filter(
    h => new Date(`${form.fechaEvento || '9999-12-31'}T${h}`) > new Date()
  ).map(h => ({ value: h, label: hora12(h) }))
)
const horaValida = v =>
  horas.value.some(h => h.value === v) || 'Elige la hora del show'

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
// El título de la pestaña es el nombre que propone el PDF
function imprimir() {
  const titulo = document.title
  document.title = `Dossier - ${mago.value.nombre}`
  window.addEventListener('afterprint', () => (document.title = titulo), { once: true })
  window.print()
}

const bloques = [
  {
    icono: 'event',
    titulo: 'Cuenta tu evento',
    texto:
      'Fecha, lugar, edades y número de invitados. Con eso el mago prepara el show ideal.'
  },
  {
    icono: 'forum',
    titulo: 'Conversen los detalles',
    texto: 'Acuerden duración, horario y lo que se necesita en el lugar.'
  },
  {
    icono: 'auto_awesome',
    titulo: 'Recibe tu cotización',
    texto:
      'Cada show es distinto, por eso el precio se conversa directamente en el chat.'
  }
]

const publicado = ref(null)
const vistaPrevia = ref(false)

// El dueño y el admin ven los cambios pendientes; el resto, lo aprobado
async function verBorrador() {
  if (!sesion.lista || !(sesion.admin || sesion.usuario?.uid === params.id)) return
  const snap = await getDoc(doc(db, 'magos', params.id))
  if (!snap.exists() || snap.data().aprobado) return
  mago.value = { id: snap.id, ...snap.data() }
  vistaPrevia.value = true
}

async function cargar() {
  const snap = await getDoc(doc(db, 'publicados', params.id))
  if (snap.exists()) {
    publicado.value = { id: snap.id, ...snap.data() }
    mago.value = publicado.value
  }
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
      magoNombre: publicado.value.nombre,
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
  const carga = cargar()
  carga.catch(avisarError).finally(() => (cargando.value = false))
  // El borrador se pide después, para que la versión pública no lo tape
  watch(
    () => sesion.lista && sesion.usuario,
    () => carga.then(verBorrador).catch(() => {}),
    { immediate: true }
  )
}
</script>
