<template>
  <q-page class="section">
    <div class="narrow">
      <h1>Únete como mago</h1>
      <p class="lead"
        >Comparte tus datos y tu trabajo. Revisamos cada solicitud antes de
        aceptarla.</p
      >

      <q-card flat class="panel">
        <q-form class="q-gutter-y-sm" @submit="submit">
          <q-input
            v-model.trim="form.stageName"
            outlined
            label="Nombre artístico"
            :rules="required"
          />
          <q-input
            v-model.trim="form.name"
            outlined
            label="Nombre real"
            :rules="required"
          />
          <q-input
            v-model.trim="form.phone"
            outlined
            type="tel"
            label="Teléfono o WhatsApp"
            :rules="phoneRules"
          />
          <q-select
            v-model="form.place"
            outlined
            label="Departamento"
            :options="departments"
            :rules="required"
          />
          <q-select
            v-model="form.skills"
            outlined
            multiple
            use-chips
            label="Especialidades"
            :options="specialties"
            :rules="atLeastOne"
          />
          <q-input
            v-model.trim="form.video"
            outlined
            label="Enlace a un video o red social"
            :rules="required"
          />
          <q-checkbox
            v-model="form.consent"
            label="Acepto que me contacten con estos datos"
          />
          <q-btn
            type="submit"
            unelevated
            rounded
            no-caps
            color="secondary"
            size="lg"
            class="full-width"
            label="Enviar mi solicitud"
            :disable="!form.consent"
          />
          <q-banner v-if="notice" rounded class="bg-orange-1 q-mt-sm">{{
            notice
          }}</q-banner>
        </q-form>
      </q-card>
    </div>
  </q-page>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { departments, specialties } from '@/data/content.js'
import { sendToWhatsApp } from '@/utils/whatsapp.js'

const notice = ref('')
const form = reactive({
  stageName: '',
  name: '',
  phone: '',
  place: null,
  skills: [],
  video: '',
  consent: false
})

const required = [v => !!v || 'Este campo es obligatorio']
const atLeastOne = [v => v.length > 0 || 'Elige al menos una']
const phoneRules = [
  v => (v || '').replace(/\D/g, '').length >= 8 || 'Escribe al menos 8 dígitos'
]

function submit() {
  const sent = sendToWhatsApp('Registro de mago', {
    'Nombre artístico': form.stageName,
    Nombre: form.name,
    Teléfono: form.phone,
    Departamento: form.place,
    Especialidades: form.skills.join(', '),
    Video: form.video
  })
  notice.value = sent
    ? ''
    : 'El envío aún no está activo: falta configurar el número de WhatsApp.'
}
</script>
