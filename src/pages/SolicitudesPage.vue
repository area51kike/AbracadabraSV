<template>
  <q-page padding class="contenedor elegante">
    <h1 class="titulo">Solicitudes y chats</h1>
    <q-btn
      v-if="sesion.lista && !sesion.usuario"
      color="primary"
      no-caps
      label="Entrar con Google"
      @click="entrar"
    />

    <template v-else>
      <section v-for="grupo in grupos" :key="grupo.campo">
        <h2 class="subtitulo">{{ grupo.titulo }}</h2>
        <p v-if="grupo.campo === 'magoId' && grupo.items.length">
          {{ grupo.items.length }} solicitudes,
          {{ grupo.items.filter(s => s.estado === 'aceptada').length }} por realizar y
          {{ grupo.items.filter(s => s.estado === 'realizada').length }} shows hechos.
        </p>
        <p v-if="!grupo.items.length" class="text-grey-7">Nada por ahora.</p>
        <q-list v-else class="tarjetas">
          <q-item
            v-for="s in grupo.items"
            :key="s.id"
            :to="`/solicitud/${s.id}`"
          >
            <q-item-section avatar>
              <q-avatar size="52px" class="inicial">{{ s[grupo.nombre]?.charAt(0) }}</q-avatar>
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ s[grupo.nombre] }}</q-item-label>
              <q-item-label caption
                >{{ s.fechaEvento }} {{ hora12(s.horaEvento) }} · {{ s.lugar }}</q-item-label
              >
            </q-item-section>
            <q-item-section side
              ><q-badge outline color="primary">{{
                s.estado
              }}</q-badge></q-item-section
            >
          </q-item>
        </q-list>
      </section>
    </template>
  </q-page>
</template>

<script setup>
import { collection, onSnapshot, query, where } from 'firebase/firestore'
import { onUnmounted, reactive, watch } from 'vue'
import { avisarError, db, entrar, lista, sesion } from '@/lib/firebase.js'
import { hora12 } from '@/utils/hora.js'

const grupos = reactive([
  {
    campo: 'clienteId',
    nombre: 'magoNombre',
    titulo: 'Magos que contacté',
    items: []
  },
  {
    campo: 'magoId',
    nombre: 'clienteNombre',
    titulo: 'Clientes que me contactaron',
    items: []
  }
])
let bajas = []
const limpiar = () => bajas.splice(0).forEach(baja => baja())

watch(
  () => sesion.usuario,
  usuario => {
    limpiar()
    if (!usuario) return
    bajas = grupos.map(grupo =>
      onSnapshot(
        query(
          collection(db, 'contrataciones'),
          where(grupo.campo, '==', usuario.uid)
        ),
        snap => (grupo.items = lista(snap)),
        avisarError
      )
    )
  },
  { immediate: true }
)
onUnmounted(limpiar)
</script>
