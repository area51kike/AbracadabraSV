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
          v-if="abierta"
          outline
          color="negative"
          no-caps
          label="Cancelar"
          @click="cambiar('cancelada')"
        />
      </div>

      <q-card flat bordered>
        <q-card-section>
          <p v-if="!mensajes.length" class="text-grey-7"
            >Escribe el primer mensaje.</p
          >
          <q-chat-message
            v-for="m in mensajes"
            :key="m.id"
            :text="[m.texto]"
            :sent="m.autorId === sesion.usuario.uid"
            :bg-color="
              m.autorId === sesion.usuario.uid ? 'deep-purple-1' : 'grey-3'
            "
          />
        </q-card-section>
        <q-card-section>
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

function opinar() {
  if (!opinion.value.trim()) return
  setDoc(doc(db, 'testimonios', params.id), {
    magoId: solicitud.value.magoId,
    clienteId: sesion.usuario.uid,
    clienteNombre: solicitud.value.clienteNombre,
    texto: opinion.value.trim(),
    aprobado: false,
    creado: serverTimestamp()
  }).catch(avisarError)
}
</script>
