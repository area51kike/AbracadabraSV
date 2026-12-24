<template>
  <q-page padding class="contenedor">
    <q-btn
      v-if="sesion.lista && !sesion.usuario"
      color="primary"
      no-caps
      label="Entrar con Google"
      @click="entrar"
    />

    <template v-else-if="solicitud">
      <header class="ficha elegante">
      <h1 class="titulo"
        >{{ solicitud.magoNombre }} y {{ solicitud.clienteNombre }}</h1
      >
      <div class="dato">{{ solicitud.fechaEvento }} {{ hora12(solicitud.horaEvento) }} · {{ solicitud.lugar }}</div>
      <q-expansion-item dense label="Ver detalles de la solicitud"><p style="white-space: pre-line">{{ solicitud.detalle }}</p></q-expansion-item>
      <q-badge outline color="primary">{{ solicitud.estado }}</q-badge>
      </header>

      <div class="q-my-md q-gutter-sm">
        <template v-if="esMago">
          <q-btn
            v-if="solicitud.estado === 'solicitada'"
            color="positive"
            no-caps
            label="Aceptar"
            @click="cambiar('aceptada')"
          />
          <q-btn
            v-if="solicitud.estado === 'aceptada'"
            color="positive"
            no-caps
            label="Marcar como realizado"
            @click="cambiar('realizada')"
          />
        </template>
        <q-btn
          v-if="!esMago && solicitud.estado === 'aceptada'"
          color="positive"
          no-caps
          label="El show ya se realizó"
          @click="cambiar('realizada')"
        />
        <q-btn
          v-if="abierta"
          outline
          color="negative"
          no-caps
          label="Cancelar"
          @click="cambiar('cancelada')"
        />
      </div>

      <q-expansion-item v-if="!esMago" class="bg-white q-mb-md" label="Consejos para que tu show salga genial">
        <ul class="q-pr-md">
          <li>Di las edades y cuántas personas asistirán.</li>
          <li>Aparta un espacio donde el público quede de frente, sin paso a sus espaldas.</li>
          <li>Programa el show antes o después de la comida, no durante.</li>
          <li>Avisa si es al aire libre y si hay electricidad.</li>
          <li>Confirma la dirección y la hora de llegada unos días antes.</li>
        </ul>
      </q-expansion-item>

      <q-card flat bordered class="chat">
        <q-card-section class="chat-barra row items-center no-wrap">
          <q-avatar color="amber" text-color="black"><img v-if="!esMago && fotoMago" :src="fotoMago" alt="" /><span v-else>{{ esMago ? solicitud.clienteNombre.charAt(0) : '🎩' }}</span></q-avatar>
          <div class="col q-ml-md"><div class="chat-nombre">{{ esMago ? solicitud.clienteNombre : solicitud.magoNombre }}</div><div>{{ esMago ? 'Tu cliente' : 'Tu mago' }}</div></div>
          <q-btn flat no-caps icon="palette" label="Personalizar">
            <q-menu>
              <div class="q-pa-md" style="width: 250px">
                <div>Color de tus mensajes</div>
                <q-btn v-for="t in temas" :key="t.nombre" round unelevated size="sm" class="q-mr-sm q-my-sm" :style="{ background: t.color }" :icon="estilo.color === t.color ? 'check' : undefined" text-color="white" :aria-label="t.nombre" @click="estilo.color = t.color" />
                <div>Fondo</div>
                <q-btn-toggle v-model="estilo.fondo" no-caps spread :options="fondos" class="q-my-sm" />
                <q-toggle v-model="estilo.grande" label="Letra grande" />
              </div>
            </q-menu>
          </q-btn>
        </q-card-section>
        <div ref="caja" class="chat-caja q-pa-md" :class="[`fondo-${estilo.fondo}`, { grande: estilo.grande }]" :style="{ '--burbuja': estilo.color }">
          <p v-if="!mensajes.length" class="text-center">🎩 Escribe el primer mensaje o toca una sugerencia.</p>
          <div v-for="(m, i) in mensajes" :key="m.id" class="column">
            <div v-if="dia(m) !== dia(mensajes[i - 1])" class="chat-dia">{{ dia(m) }}</div>
            <div class="burbuja" :class="{ mia: m.autorId === sesion.usuario.uid }">
              <div v-if="m.monto" class="cotizacion">{{ m.texto.startsWith('Anticipo') ? 'Anticipo' : 'Cotización' }} <strong>${{ Number(m.monto).toFixed(2) }}</strong></div>
              <div>{{ m.texto }}</div>
              <q-btn v-if="cuenta(m)" outline dense no-caps icon="content_copy" label="Copiar número de cuenta" class="q-px-sm q-mt-sm" @click="copiar(cuenta(m))" />
              <small>{{ hora(m) }}</small>
            </div>
          </div>
        </div>
        <q-card-section>
          <q-banner v-if="falloEnvio" rounded class="bg-red-2 q-mb-md" role="alert">{{ falloEnvio }}</q-banner>
          <CobroMago v-if="esMago && abierta" :cotizado="cotizado" @enviar="mandar" />
          <div class="atajos">
            <q-chip v-for="a in atajos" :key="a" clickable @click="texto = a">{{ a }}</q-chip>
          </div>
          <q-form class="row no-wrap items-end q-gutter-x-sm" @submit="enviar">
            <q-input v-model="texto" class="col" outlined autogrow maxlength="1000" placeholder="Escribe tu respuesta" @keydown.enter.exact.prevent="enviar">
              <template #prepend>
                <q-btn flat round icon="mood" aria-label="Emojis">
                  <q-menu><div class="q-pa-sm"><q-btn v-for="e in emojis" :key="e" flat :label="e" @click="texto += e" /></div></q-menu>
                </q-btn>
              </template>
            </q-input>
            <q-btn type="submit" class="btn-enviar" unelevated no-caps icon="send" label="Enviar" :disable="!texto.trim()" />
          </q-form>
          <q-expansion-item v-if="esMago && abierta" class="caja-cotizar q-mt-sm" icon="request_quote" label="Enviar un precio">
          <q-form class="q-pa-sm" @submit="cotizar">
            <div class="row q-col-gutter-sm">
              <q-input v-model.number="monto" class="col-12 col-sm-3" outlined bg-color="white" type="number" min="1" step="0.01" prefix="$" label="Monto" />
              <q-input v-model="incluye" class="col-12 col-sm" outlined bg-color="white" maxlength="900" label="Qué incluye" />
              <div class="col-12 col-sm-auto"><q-btn type="submit" class="btn-cotizar full-width" unelevated no-caps icon="request_quote" label="Cotizar" /></div>
            </div>
          </q-form>
          </q-expansion-item>
        </q-card-section>
      </q-card>

      <template v-if="!esMago && solicitud.estado === 'realizada'">
        <h2 class="text-h6">Tu testimonio</h2>
        <p v-if="testimonio">{{
          testimonio.aprobado
            ? 'Publicado. ¡Gracias!'
            : 'Enviado, pendiente de revisión.'
        }}</p>
        <q-form v-else @submit="opinar">
          <q-rating v-model="estrellas" size="2em" color="amber" />
          <q-input
            v-model="opinion"
            outlined
            type="textarea"
            maxlength="600"
            label="¿Cómo estuvo el show?"
          />
          <p class="text-caption">Se mostrará junto a tu nombre.</p>
          <q-btn
            type="submit"
            color="primary"
            no-caps
            label="Enviar testimonio"
          />
        </q-form>
      </template>
    </template>
  </q-page>
</template>

<script setup>
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { copyToClipboard, Notify } from 'quasar'
import CobroMago from '@/components/CobroMago.vue'
import { computed, nextTick, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { avisarError, db, entrar, sesion } from '@/lib/firebase.js'
import { hora12 } from '@/utils/hora.js'

const { params } = useRoute()
const referencia = doc(db, 'contrataciones', params.id)
const solicitud = ref(null)
const mensajes = ref([])
const testimonio = ref(null)
const texto = ref('')
const opinion = ref('')
const estrellas = ref(5)
const monto = ref(null)
const incluye = ref('')
const atajos = computed(() =>
  esMago.value
    ? ['¡Hola! Gracias por escribirme ✨', '¿Qué edades y cuántas personas habrá?', '¿A qué hora y en qué dirección exacta?', '¿Habrá espacio techado y electricidad?']
    : ['¿Cuánto dura el show?', '¿Qué necesitas en el lugar?', '¿Tienes libre esa fecha?']
)
const esMago = computed(() => solicitud.value?.magoId === sesion.usuario?.uid)
const abierta = computed(() =>
  ['solicitada', 'aceptada'].includes(solicitud.value?.estado)
)

const temas = [
  { nombre: 'Violeta', color: '#5b2bd9' },
  { nombre: 'Rojo', color: '#b4234a' },
  { nombre: 'Verde', color: '#0b6e56' },
  { nombre: 'Noche', color: '#1b1035' }
]
const fondos = [
  { label: 'Cartas', value: 'cartas' },
  { label: 'Claro', value: 'claro' },
  { label: 'Noche', value: 'noche' }
]
const emojis = ['✨', '🎩', '🃏', '👍', '🎉', '😊', '🙏', '📍']
let guardado = {}
try {
  guardado = JSON.parse(localStorage.getItem('estiloChat')) || {}
} catch {
  guardado = {}
}
const estilo = reactive({ color: '#5b2bd9', fondo: 'cartas', grande: false, ...guardado })
watch(estilo, e => {
  try {
    localStorage.setItem('estiloChat', JSON.stringify(e))
  } catch {
    // sin almacenamiento: el estilo dura hasta cerrar la página
  }
})

const fotoMago = ref('')
watch(() => solicitud.value?.magoId, async id => {
  if (!id) return
  const snap = await getDoc(doc(db, 'magos', id)).catch(() => null)
  fotoMago.value = snap?.data()?.foto || ''
})
const fecha = m => m?.creado?.toDate() || new Date()
const dia = m => (m ? fecha(m).toLocaleDateString('es-SV', { day: 'numeric', month: 'long' }) : '')
const hora = m => fecha(m).toLocaleTimeString('es-SV', { hour: 'numeric', minute: '2-digit' })
const caja = ref(null)
watch(mensajes, async () => {
  await nextTick()
  caja.value?.scrollTo({ top: caja.value.scrollHeight })
})

let bajas = []
const limpiar = () => bajas.splice(0).forEach(baja => baja())

watch(
  () => sesion.usuario,
  usuario => {
    limpiar()
    solicitud.value = null
    mensajes.value = []
    if (!usuario) return
    bajas = [
      onSnapshot(referencia, s => (solicitud.value = s.data()), avisarError),
      onSnapshot(
        query(collection(referencia, 'mensajes'), orderBy('creado')),
        s => (mensajes.value = s.docs.map(d => ({ id: d.id, ...d.data() }))),
        avisarError
      ),
      onSnapshot(
        doc(db, 'testimonios', params.id),
        s => (testimonio.value = s.data()),
        () => {}
      )
    ]
  },
  { immediate: true }
)
onUnmounted(limpiar)

const cambiar = estado => updateDoc(referencia, { estado }).catch(avisarError)

const falloEnvio = ref('')
function enviar() {
  const mensaje = texto.value.trim()
  if (!mensaje) return
  texto.value = ''
  falloEnvio.value = ''
  addDoc(collection(referencia, 'mensajes'), {
    texto: mensaje,
    autorId: sesion.usuario.uid,
    creado: serverTimestamp()
  }).catch(error => {
    texto.value = mensaje
    falloEnvio.value = `No se envió tu mensaje (${error.code || error.message})`
    avisarError(error)
  })
}

function cotizar() {
  if (!(monto.value > 0) || !incluye.value.trim()) return
  addDoc(collection(referencia, 'mensajes'), {
    texto: incluye.value.trim(),
    monto: monto.value,
    autorId: sesion.usuario.uid,
    creado: serverTimestamp()
  }).catch(avisarError)
  monto.value = null
  incluye.value = ''
}

const cotizado = computed(
  () => mensajes.value.findLast(m => m.monto && !m.texto.startsWith('Anticipo'))?.monto || 0
)
function mandar({ texto, monto }) {
  addDoc(collection(referencia, 'mensajes'), {
    texto: texto.slice(0, 1000),
    ...(monto ? { monto } : {}),
    autorId: sesion.usuario.uid,
    creado: serverTimestamp()
  }).catch(avisarError)
}
const cuenta = m =>
  m.autorId === solicitud.value.magoId ? m.texto.match(/^Número de cuenta: (.+)$/m)?.[1] : ''
const copiar = numero =>
  copyToClipboard(numero)
    .then(() => Notify.create('Número copiado'))
    .catch(avisarError)

function opinar() {
  if (!opinion.value.trim()) return
  setDoc(doc(db, 'testimonios', params.id), {
    magoId: solicitud.value.magoId,
    clienteId: sesion.usuario.uid,
    clienteNombre: solicitud.value.clienteNombre,
    texto: opinion.value.trim(),
    estrellas: estrellas.value,
    aprobado: false,
    creado: serverTimestamp()
  }).catch(avisarError)
}
</script>
