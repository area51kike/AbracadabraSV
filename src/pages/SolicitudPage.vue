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
      <h1 class="text-h5"
        >{{ solicitud.magoNombre }} y {{ solicitud.clienteNombre }}</h1
      >
      <div>{{ solicitud.fechaEvento }} · {{ solicitud.lugar }}</div>
      <p style="white-space: pre-line">{{ solicitud.detalle }}</p>
      <q-badge outline color="primary">{{ solicitud.estado }}</q-badge>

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

      <q-card flat bordered>
        <q-card-section>
          <p v-if="!mensajes.length" class="text-grey-7"
            >Escribe el primer mensaje.</p
          >
          <q-chat-message
            v-for="m in mensajes"
            :key="m.id"
            :text="[m.monto ? `💰 Cotización: $${m.monto}. ${m.texto}` : m.texto]"
            :sent="m.autorId === sesion.usuario.uid"
            :bg-color="
              m.autorId === sesion.usuario.uid ? 'deep-purple-1' : 'grey-3'
            "
          />
        </q-card-section>
        <q-card-section>
          <div class="q-gutter-xs q-mb-sm">
            <q-chip v-for="a in atajos" :key="a" clickable @click="texto = a">{{ a }}</q-chip>
          </div>
          <q-form v-if="esMago && abierta" class="row q-col-gutter-sm q-mb-sm" @submit="cotizar">
            <q-input v-model.number="monto" class="col-4" outlined dense type="number" min="1" step="0.01" prefix="$" label="Monto" />
            <q-input v-model="incluye" class="col" outlined dense maxlength="900" label="Qué incluye" />
            <div class="col-auto"><q-btn type="submit" outline color="primary" no-caps label="Cotizar" /></div>
          </q-form>
          <q-form @submit="enviar">
            <q-input
              v-model="texto"
              outlined
              dense
              maxlength="1000"
              placeholder="Mensaje"
            >
              <template #after
                ><q-btn
                  type="submit"
                  flat
                  round
                  icon="send"
                  aria-label="Enviar"
              /></template>
            </q-input>
          </q-form>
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
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc
} from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { avisarError, db, entrar, sesion } from '@/lib/firebase.js'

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

function enviar() {
  const mensaje = texto.value.trim()
  if (!mensaje) return
  texto.value = ''
  addDoc(collection(referencia, 'mensajes'), {
    texto: mensaje,
    autorId: sesion.usuario.uid,
    creado: serverTimestamp()
  }).catch(avisarError)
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
