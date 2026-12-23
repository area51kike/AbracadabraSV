<template>
  <q-page padding class="contenedor">
    <h1 class="text-h4">Administración</h1>
    <p v-if="!sesion.admin">No tienes acceso.</p>

    <template v-else>
      <h2 class="text-h6">Contrataciones</h2>
      <q-table
        flat
        bordered
        :rows="contrataciones"
        :columns="columnas"
        row-key="id"
        no-data-label="Sin datos"
      />

      <h2 class="text-h6">Magos</h2>
      <q-list bordered separator class="bg-white">
        <q-item v-for="m in magos" :key="m.id">
          <q-item-section>
            <router-link :to="`/mago/${m.id}`"
              >{{ m.nombre }} ({{ m.ciudad }})</router-link
            >
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="m.aprobado"
              label="Publicado"
              @update:model-value="v => aprobar('magos', m.id, v)"
            />
          </q-item-section>
        </q-item>
      </q-list>

      <h2 class="text-h6">Testimonios</h2>
      <q-list bordered separator class="bg-white">
        <q-item v-for="t in testimonios" :key="t.id">
          <q-item-section>
            <q-item-label>{{ t.texto }}</q-item-label>
            <q-item-label caption>{{ t.clienteNombre }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="t.aprobado"
              label="Publicado"
              @update:model-value="v => aprobar('testimonios', t.id, v)"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </template>
  </q-page>
</template>

<script setup>
import { collection, doc, onSnapshot, updateDoc } from 'firebase/firestore'
import { onUnmounted, ref, watch } from 'vue'
import { avisarError, db, lista, sesion } from '@/lib/firebase.js'

const contrataciones = ref([])
const magos = ref([])
const testimonios = ref([])
const columnas = [
  ['fechaEvento', 'Fecha'],
  ['clienteNombre', 'Cliente'],
  ['magoNombre', 'Mago'],
  ['lugar', 'Lugar'],
  ['estado', 'Estado']
].map(([name, label]) => ({
  name,
  label,
  field: name,
  align: 'left',
  sortable: true
}))

let bajas = []
const limpiar = () => bajas.splice(0).forEach(baja => baja())
const escuchar = (nombre, destino) =>
  onSnapshot(
    collection(db, nombre),
    s => (destino.value = lista(s)),
    avisarError
  )

watch(
  () => sesion.admin,
  admin => {
    limpiar()
    if (!admin) return
    bajas = [
      escuchar('contrataciones', contrataciones),
      escuchar('magos', magos),
      escuchar('testimonios', testimonios)
    ]
  },
  { immediate: true }
)
onUnmounted(limpiar)

const aprobar = (coleccion, id, aprobado) =>
  updateDoc(doc(db, coleccion, id), { aprobado }).catch(avisarError)
</script>
