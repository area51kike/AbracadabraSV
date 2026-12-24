<template>
  <q-page padding class="contenedor">
    <h1 class="text-h4">Administración</h1>
    <p v-if="!sesion.admin">No tienes acceso.</p>

    <template v-else>
      <h2 class="text-h6">Shows logrados con la app: {{ ranking.reduce((t, r) => t + r.total, 0) }}</h2>
      <q-list v-if="ranking.length" bordered separator class="bg-white q-mb-md">
        <q-item v-for="r in ranking" :key="r.id">
          <q-item-section>{{ r.nombre }}</q-item-section>
          <q-item-section side>{{ r.total }}</q-item-section>
        </q-item>
      </q-list>

      <h2 class="text-h6">Todas las solicitudes</h2>
      <q-table
        flat
        bordered
        :rows="contrataciones"
        :columns="columnas"
        row-key="id"
        no-data-label="Sin datos"
      />

      <h2 class="text-h6">Magos</h2>
      <q-btn
        v-if="porPublicar.length"
        outline no-caps color="primary" class="q-mb-sm"
        :label="`Recuperar perfiles ocultos (${porPublicar.length})`"
        @click="porPublicar.forEach(recuperar)"
      />
      <q-list bordered separator class="bg-white">
        <q-item v-for="m in magos" :key="m.id">
          <q-item-section>
            <router-link :to="`/mago/${m.id}`"
              >{{ m.nombre }}</router-link
            >
          </q-item-section>
          <q-item-section v-if="estaPublicado(m.id) && !m.aprobado" side>
            <q-btn flat no-caps color="primary" label="Aprobar cambios" @click="publicar(m.id, true)" />
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="estaPublicado(m.id)"
              label="Publicado"
              @update:model-value="v => publicar(m.id, v)"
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
import { collection, doc, onSnapshot, updateDoc, writeBatch } from 'firebase/firestore'
import { computed, onUnmounted, ref, watch } from 'vue'
import { avisarError, db, lista, sesion } from '@/lib/firebase.js'

const contrataciones = ref([])
const magos = ref([])
const testimonios = ref([])
const publicados = ref([])
const revisiones = ref([])
const estaPublicado = id => publicados.value.some(p => p.id === id)

// La versión que ya estaba aprobada, si el perfil quedó oculto por un cambio
function versionAnterior(id) {
  const rev = revisiones.value.find(x => x.id === id)
  if (!['pendiente', 'rechazado'].includes(rev?.estado)) return null
  return JSON.parse(rev.publicado || 'null')
}
const porPublicar = computed(() =>
  magos.value.filter(m => !estaPublicado(m.id) && (m.aprobado || versionAnterior(m.id)))
)
const ranking = computed(() => {
  const porMago = {}
  for (const c of contrataciones.value) {
    if (c.estado !== 'realizada') continue
    porMago[c.magoId] ??= { id: c.magoId, nombre: c.magoNombre, total: 0 }
    porMago[c.magoId].total++
  }
  return Object.values(porMago).sort((a, b) => b.total - a.total)
})
const columnas = [
  ['fechaEvento', 'Fecha'],
  ['horaEvento', 'Hora'],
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
      escuchar('publicados', publicados),
      escuchar('revisiones', revisiones),
      escuchar('testimonios', testimonios)
    ]
  },
  { immediate: true }
)
onUnmounted(limpiar)

// Copia el borrador a lo público, o lo retira
function publicar(id, visible) {
  const { id: _, ...datos } = magos.value.find(m => m.id === id)
  const lote = writeBatch(db)
  if (visible) lote.set(doc(db, 'publicados', id), { ...datos, aprobado: true })
  else lote.delete(doc(db, 'publicados', id))
  lote.update(doc(db, 'magos', id), { aprobado: visible })
  return lote.commit().catch(avisarError)
}

// Publica sin aprobar lo pendiente: el borrador sigue en revisión
function recuperar(mago) {
  if (mago.aprobado) return publicar(mago.id, true)
  const { id, ...datos } = mago
  const lote = writeBatch(db)
  lote.set(doc(db, 'publicados', id), { ...datos, ...versionAnterior(id), aprobado: true })
  return lote.commit().catch(avisarError)
}

const aprobar = (coleccion, id, aprobado) =>
  updateDoc(doc(db, coleccion, id), { aprobado }).catch(avisarError)
</script>
