<template>
  <div class="atajos items-center">
    <q-chip clickable icon="account_balance" color="amber-3" @click="pago">Enviar datos de pago</q-chip>
    <q-chip v-for="p in porcentajes" :key="p" clickable icon="savings" color="amber-3" @click="anticipo(p)">Pedir anticipo {{ p }}%</q-chip>
    <q-chip v-for="(b, i) in datos.botones" :key="i" clickable @click="$emit('enviar', { texto: b.texto })">{{ b.nombre }}</q-chip>
    <q-btn flat round icon="edit" aria-label="Editar mis botones" :disable="!cargado" @click="abrir" />
  </div>

  <q-dialog v-model="editando">
    <q-card style="width: 420px; max-width: 95vw">
      <q-card-section class="q-gutter-y-sm">
        <div class="chat-nombre">Mis botones de cobro</div>
        <q-input v-model="borrador.banco" outlined dense maxlength="60" label="Banco" />
        <q-input v-model="borrador.tipo" outlined dense maxlength="30" label="Tipo de cuenta (ahorro, corriente)" />
        <q-input v-model="borrador.numero" outlined dense maxlength="40" label="Número de cuenta" />
        <q-input v-model="borrador.titular" outlined dense maxlength="80" label="Titular" />
        <q-input v-model="borrador.anticipos" outlined dense maxlength="30" label="Anticipos en % (ejemplo: 25, 50)" />
        <div v-for="(b, i) in borrador.botones" :key="i" class="row no-wrap q-gutter-x-xs">
          <q-input v-model="b.nombre" class="col-4" outlined dense maxlength="30" label="Botón" />
          <q-input v-model="b.texto" class="col" outlined dense autogrow maxlength="500" label="Mensaje que envía" />
          <q-btn flat round icon="delete" aria-label="Quitar botón" @click="borrador.botones.splice(i, 1)" />
        </div>
        <q-btn v-if="borrador.botones.length < 6" flat no-caps icon="add" label="Agregar botón" @click="borrador.botones.push({ nombre: '', texto: '' })" />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn v-close-popup flat no-caps label="Cancelar" />
        <q-btn unelevated no-caps color="primary" label="Guardar" @click="guardar" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { doc, getDoc, setDoc } from 'firebase/firestore'
import { Notify } from 'quasar'
import { computed, onMounted, ref } from 'vue'
import { avisarError, db, sesion } from '@/lib/firebase.js'

const props = defineProps({ cotizado: { type: Number, default: 0 } })
const emit = defineEmits(['enviar'])
const vacio = { banco: '', tipo: '', numero: '', titular: '', anticipos: '25, 50', botones: [] }
const datos = ref(vacio)
const borrador = ref(vacio)
const editando = ref(false)
const cargado = ref(false)
const referencia = doc(db, 'cobro', sesion.usuario.uid)

const porcentajes = computed(() => [
  ...new Set(String(datos.value.anticipos).split(',').map(Number).filter(n => n > 0 && n <= 100))
])

onMounted(async () => {
  try {
    const snap = await getDoc(referencia)
    datos.value = { ...vacio, ...snap.data() }
    cargado.value = true
  } catch (error) {
    avisarError(error)
  }
})

function abrir() {
  borrador.value = JSON.parse(JSON.stringify(datos.value))
  editando.value = true
}

async function guardar() {
  const nuevo = {
    ...borrador.value,
    botones: borrador.value.botones.filter(b => b.nombre.trim() && b.texto.trim())
  }
  try {
    await setDoc(referencia, nuevo)
    datos.value = nuevo
    editando.value = false
  } catch (error) {
    avisarError(error)
  }
}

function bloqueCuenta() {
  const d = datos.value
  return `Banco: ${d.banco}\nTipo: ${d.tipo}\nNúmero de cuenta: ${d.numero}\nTitular: ${d.titular}`
}

function listo() {
  if (datos.value.numero && datos.value.titular) return true
  Notify.create('Primero guarda tu cuenta con el botón del lápiz')
  return false
}

function pago() {
  if (listo()) emit('enviar', { texto: `Datos para tu pago\n${bloqueCuenta()}` })
}

function anticipo(p) {
  if (!listo()) return
  if (!props.cotizado) return Notify.create('Primero envía un precio')
  const monto = Math.round(props.cotizado * p) / 100
  emit('enviar', { monto, texto: `Anticipo del ${p}% para apartar la fecha\n${bloqueCuenta()}` })
}
</script>
