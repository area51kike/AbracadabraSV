<template>
  <q-field :model-value="modelValue" :rules="[validar]" borderless class="campo-fecha">
    <template #control>
      <div class="cartel">
        <div class="mes">
          <q-btn
            round
            flat
            icon="chevron_left"
            aria-label="Mes anterior"
            :disable="desfase === 0"
            @click="desfase--"
          />
          <div class="nombre-mes" aria-live="polite">{{ nombreMes }}</div>
          <q-btn round flat icon="chevron_right" aria-label="Mes siguiente" @click="desfase++" />
        </div>

        <div class="rejilla semana" aria-hidden="true">
          <span v-for="d in SEMANA" :key="d">{{ d }}</span>
        </div>

        <div class="rejilla">
          <span v-for="n in huecos" :key="`h${n}`" />
          <button
            v-for="d in dias"
            :key="d.fecha"
            type="button"
            class="dia"
            :class="{ finde: d.finde, hoy: d.fecha === hoy, elegido: d.fecha === modelValue }"
            :disabled="d.fecha < hoy"
            :aria-label="largo(d.fecha)"
            :aria-pressed="d.fecha === modelValue"
            @click="elegir(d.fecha)"
          >
            {{ d.numero }}
          </button>
        </div>

        <div class="boleto" aria-live="polite">
          <template v-if="modelValue">
            <div class="elegida">{{ largo(modelValue) }}</div>
            <div>{{ falta }}</div>
          </template>
          <div v-else class="elegida">Elige el día de tu show</div>
        </div>
      </div>
    </template>
  </q-field>
</template>

<script setup>
import { computed, ref } from 'vue'

const props = defineProps({ modelValue: { type: String, default: '' } })
const emit = defineEmits(['update:modelValue'])

const SEMANA = ['do', 'lu', 'ma', 'mi', 'ju', 'vi', 'sá']

const dos = n => String(n).padStart(2, '0')
const iso = d => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
const local = texto => new Date(`${texto}T00:00:00`)
const mayuscula = t => t.charAt(0).toUpperCase() + t.slice(1)

const ahora = new Date()
const hoy = iso(ahora)

// Meses de distancia respecto al mes actual
const desfase = ref(0)
const primero = computed(() => new Date(ahora.getFullYear(), ahora.getMonth() + desfase.value, 1))
const huecos = computed(() => primero.value.getDay())
const nombreMes = computed(() =>
  mayuscula(primero.value.toLocaleDateString('es-SV', { month: 'long', year: 'numeric' }))
)
const dias = computed(() => {
  const anio = primero.value.getFullYear()
  const mes = primero.value.getMonth()
  const total = new Date(anio, mes + 1, 0).getDate()
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(anio, mes, i + 1)
    return { numero: i + 1, fecha: iso(d), finde: d.getDay() % 6 === 0 }
  })
})

const largo = fecha =>
  mayuscula(
    local(fecha).toLocaleDateString('es-SV', {
      weekday: 'long',
      day: 'numeric',
      month: 'long'
    })
  )
const falta = computed(() => {
  const n = Math.round((local(props.modelValue) - local(hoy)) / 86400000)
  if (n === 0) return 'Es hoy'
  return n === 1 ? 'Es mañana' : `Faltan ${n} días`
})

const elegir = fecha => emit('update:modelValue', fecha)
const validar = f => (f && f >= hoy) || 'Elige una fecha desde hoy en adelante'
</script>

<style scoped>
.cartel {
  width: 100%;
  max-width: 420px;
  margin: 0 auto;
  padding: 12px 12px 0;
  color: #fff;
  background: radial-gradient(120% 70% at 50% 0%, #4a26b0 0%, var(--noche) 70%);
  border-radius: 24px;
  overflow: hidden;
}
.mes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: var(--oro);
}
.nombre-mes {
  font-family: 'Fraunces', serif;
  font-weight: 800;
  font-size: 1.45rem;
}
.rejilla {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 4px;
  justify-items: center;
}
.semana {
  margin: 8px 0;
  font-size: 0.85rem;
  color: #c9bdf5;
}
.dia {
  width: 100%;
  max-width: 44px;
  height: 46px;
  padding: 0;
  font: 700 1rem 'Nunito Sans', sans-serif;
  color: #fff;
  background: transparent;
  border: 1px solid transparent;
  border-radius: 10px;
  cursor: pointer;
}
.dia.finde {
  color: var(--oro);
  background: rgba(255, 255, 255, 0.08);
}
.dia:hover:enabled {
  border-color: var(--oro);
}
.dia:focus-visible {
  outline: 3px solid #fff;
  outline-offset: 1px;
}
.dia:disabled {
  color: #fff;
  background: transparent;
  opacity: 0.28 !important;
  cursor: default;
}
.dia.hoy {
  border-color: #c9bdf5;
}
/* El día elegido sale como una carta */
.dia.elegido {
  position: relative;
  color: var(--noche);
  background: var(--oro);
  border: 2px solid #fff;
  font-family: 'Fraunces', serif;
  font-size: 1.25rem;
  transform: rotate(-6deg) scale(1.12);
  animation: voltear 0.35s ease-out;
}
.dia.elegido::after {
  content: '♠';
  position: absolute;
  right: 3px;
  bottom: 0;
  font-size: 0.65rem;
}
@keyframes voltear {
  from {
    transform: rotateY(90deg);
  }
}
.boleto {
  position: relative;
  margin: 14px -12px 0;
  padding: 16px 24px;
  text-align: center;
  color: var(--noche);
  background: var(--oro);
  border-top: 3px dashed var(--noche);
}
.boleto::before,
.boleto::after {
  content: '';
  position: absolute;
  top: -12px;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #fff;
}
.boleto::before {
  left: -11px;
}
.boleto::after {
  right: -11px;
}
.elegida {
  font-family: 'Fraunces', serif;
  font-weight: 800;
  font-size: 1.25rem;
}
@media (prefers-reduced-motion: reduce) {
  .dia.elegido {
    animation: none;
  }
}
</style>
