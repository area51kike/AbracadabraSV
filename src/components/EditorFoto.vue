<template>
  <q-dialog :model-value="!!archivo" persistent>
    <q-card style="width: 420px; max-width: 95vw">
      <q-card-section>
        <div class="text-h6">Ajusta tu foto</div>
        <canvas ref="lienzo" width="960" height="1200" class="full-width rounded-borders" />
        <div v-for="c in controles" :key="c.k">
          <div>{{ c.nombre }}</div>
          <q-slider v-model="v[c.k]" :min="c.min" :max="c.max" :step="c.paso" :aria-label="c.nombre" />
        </div>
        <q-btn outline no-caps icon="rotate_right" label="Girar" @click="v.giro = (v.giro + 90) % 360" />
        <q-btn flat no-caps label="Restablecer" @click="Object.assign(v, inicial)" />
      </q-card-section>
      <q-card-actions align="right">
        <q-btn flat no-caps label="Cancelar" @click="$emit('cancelar')" />
        <q-btn color="primary" no-caps label="Usar esta foto" :disable="!imagen" @click="terminar" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { nextTick, reactive, ref, shallowRef, watch } from 'vue'

const props = defineProps({ archivo: { type: Blob, default: null } })
const emit = defineEmits(['listo', 'cancelar'])
const inicial = { zoom: 1, x: 0, y: 0, luz: 100, contraste: 100, giro: 0 }
const v = reactive({ ...inicial })
const lienzo = ref(null)
const imagen = shallowRef(null)
const controles = [
  { k: 'zoom', nombre: 'Acercar', min: 1, max: 3, paso: 0.05 },
  { k: 'x', nombre: 'Mover a los lados', min: -1, max: 1, paso: 0.02 },
  { k: 'y', nombre: 'Mover arriba o abajo', min: -1, max: 1, paso: 0.02 },
  { k: 'luz', nombre: 'Luz', min: 60, max: 150, paso: 1 },
  { k: 'contraste', nombre: 'Contraste', min: 60, max: 150, paso: 1 }
]

function dibujar() {
  const c = lienzo.value
  const img = imagen.value
  if (!c || !img) return
  const ctx = c.getContext('2d')
  const vertical = v.giro % 180 !== 0
  const ancho = vertical ? img.height : img.width
  const alto = vertical ? img.width : img.height
  const escala = Math.max(c.width / ancho, c.height / alto) * v.zoom
  const sobraX = (ancho * escala - c.width) / 2
  const sobraY = (alto * escala - c.height) / 2
  ctx.clearRect(0, 0, c.width, c.height)
  ctx.save()
  ctx.filter = `brightness(${v.luz}%) contrast(${v.contraste}%)`
  ctx.translate(c.width / 2 - v.x * sobraX, c.height / 2 - v.y * sobraY)
  ctx.rotate((v.giro * Math.PI) / 180)
  ctx.scale(escala, escala)
  ctx.drawImage(img, -img.width / 2, -img.height / 2)
  ctx.restore()
}

watch(() => props.archivo, async archivo => {
  imagen.value = null
  if (!archivo) return
  Object.assign(v, inicial)
  imagen.value = await createImageBitmap(archivo)
  await nextTick()
  dibujar()
})
watch(v, dibujar)

const terminar = () => lienzo.value.toBlob(b => emit('listo', b), 'image/jpeg', 0.88)
</script>
