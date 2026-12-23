<template>
  <q-page class="wrap q-pa-md">
    <header class="portada">
      <h1>Nuestros magos</h1>
      <div class="filtros">
        <q-select
          v-model="ciudad"
          dense
          outlined
          clearable
          bg-color="white"
          label="¿Dónde es tu evento?"
          :options="departments"
          class="filtro"
          @update:model-value="cargar(true)"
        />
        <q-toggle v-model="soloFavoritos" label="Solo favoritos" />
      </div>
    </header>

    <div class="magos">
      <router-link
        v-for="m in visibles"
        :key="m.id"
        :to="`/mago/${m.id}`"
        class="mago"
      >
        <img v-if="m.foto" :src="m.foto" :alt="m.nombre" loading="lazy" />
        <div v-else class="sin-foto">🎩</div>
        <div class="datos">
          <h2>{{ m.nombre }}</h2>
          <span class="lugar"><q-icon name="place" /> {{ m.ciudad }}</span>
          <p>{{ m.descripcion }}</p>
          <strong>Ver perfil y contratar</strong>
        </div>
      </router-link>
    </div>

    <div class="text-center q-my-lg">
      <q-spinner v-if="cargando" size="40px" color="primary" />
      <p v-else-if="soloFavoritos && magos.length && !visibles.length"
        >No hay favoritos entre los magos cargados.</p
      >
      <template v-else-if="!magos.length">
        <p>Aún no hay magos publicados {{ ciudad ? `en ${ciudad}` : '' }}.</p>
        <q-btn
          outline
          no-caps
          color="primary"
          label="Soy mago, quiero aparecer"
          to="/soy-mago"
        />
      </template>
      <q-btn
        v-if="!cargando && hayMas"
        outline
        no-caps
        color="primary"
        label="Ver más magos"
        @click="cargar()"
      />
    </div>
  </q-page>
</template>

<script setup>
import {
  collection,
  getDocs,
  limit,
  query,
  startAfter,
  where
} from 'firebase/firestore'
import { computed, ref } from 'vue'
import { departments } from '@/data/content.js'
import { avisarError, configurado, db } from '@/lib/firebase.js'
import { leerFavoritos } from '@/utils/favoritos.js'

const POR_PAGINA = 24
const magos = ref([])
const ciudad = ref(null)
const cargando = ref(false)
const hayMas = ref(false)
const soloFavoritos = ref(false)
const visibles = computed(() => {
  if (!soloFavoritos.value) return magos.value
  const ids = leerFavoritos()
  return magos.value.filter(m => ids.includes(m.id))
})
let ultimo = null
let turno = 0

async function cargar(reiniciar) {
  if (!configurado) return
  const mio = ++turno
  if (reiniciar) {
    magos.value = []
    ultimo = null
  }
  cargando.value = true
  const filtros = [where('aprobado', '==', true)]
  if (ciudad.value) filtros.push(where('ciudad', '==', ciudad.value))
  if (ultimo) filtros.push(startAfter(ultimo))
  try {
    const snap = await getDocs(
      query(collection(db, 'magos'), ...filtros, limit(POR_PAGINA))
    )
    if (mio !== turno) return
    magos.value.push(...snap.docs.map(d => ({ id: d.id, ...d.data() })))
    ultimo = snap.docs.at(-1) || ultimo
    hayMas.value = snap.size === POR_PAGINA
  } catch (error) {
    avisarError(error)
  } finally {
    if (mio === turno) cargando.value = false
  }
}
cargar()
</script>
