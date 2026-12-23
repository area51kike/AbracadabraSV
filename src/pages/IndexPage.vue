<template>
  <q-page>
    <section class="hero">
      <div class="wrap hero-grid">
        <div>
          <h1>Contrata un mago para tu evento</h1>
          <p class="lead">
            Cuéntanos qué vas a celebrar y te contactamos para cotizar. Magos en
            El Salvador para cumpleaños, bodas, empresas y colegios.
          </p>
        </div>

        <q-card id="contratar" flat class="panel">
          <h2 class="panel-title">Solicita tu show</h2>
          <q-form ref="formRef" class="q-gutter-y-sm" @submit="submit">
            <q-input
              v-model.trim="form.name"
              outlined
              label="Tu nombre"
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
              v-model="form.type"
              outlined
              label="Tipo de evento"
              :options="eventTypes"
              :rules="required"
            />
            <div class="row q-col-gutter-sm">
              <q-input
                v-model="form.date"
                class="col-12 col-sm-6"
                outlined
                type="date"
                stack-label
                label="Fecha"
                :rules="required"
              />
              <q-select
                v-model="form.place"
                class="col-12 col-sm-6"
                outlined
                label="Departamento"
                :options="departments"
                :rules="required"
              />
            </div>
            <q-input
              v-model.trim="form.notes"
              outlined
              autogrow
              label="Detalles (opcional)"
            />
            <q-btn
              type="submit"
              unelevated
              rounded
              no-caps
              color="primary"
              size="lg"
              class="full-width"
              label="Enviar solicitud por WhatsApp"
            />
            <q-banner v-if="notice" rounded class="bg-orange-1 q-mt-sm">{{
              notice
            }}</q-banner>
          </q-form>
        </q-card>
      </div>
    </section>

    <section class="section wrap">
      <h2>Así de fácil</h2>
      <div class="row q-col-gutter-lg">
        <div
          v-for="(step, i) in steps"
          :key="step.title"
          class="col-12 col-md-4"
        >
          <div class="step-number">{{ i + 1 }}</div>
          <h3>{{ step.title }}</h3>
          <p>{{ step.text }}</p>
        </div>
      </div>
    </section>

    <section v-if="gallery.length" class="section wrap">
      <h2>Galería</h2>
      <div class="row q-col-gutter-md">
        <div v-for="photo in gallery" :key="photo.src" class="col-6 col-md-4">
          <q-img
            :src="photo.src"
            :alt="photo.alt"
            :ratio="1"
            class="rounded-borders"
          />
        </div>
      </div>
    </section>

    <section v-if="testimonials.length" class="section wrap">
      <h2>Lo que dicen los clientes</h2>
      <div class="row q-col-gutter-md">
        <div
          v-for="t in testimonials"
          :key="t.name + t.event"
          class="col-12 col-md-4"
        >
          <q-card flat class="panel">
            <p>{{ t.text }}</p>
            <strong>{{ t.name }}</strong>
            <div class="text-grey-7">{{ t.event }}</div>
          </q-card>
        </div>
      </div>
    </section>
  </q-page>
</template>

<script setup>
import { reactive, ref } from 'vue'
import {
  eventTypes,
  departments,
  gallery,
  testimonials
} from '@/data/content.js'
import { sendToWhatsApp } from '@/utils/whatsapp.js'

const steps = [
  {
    title: 'Envías tu solicitud',
    text: 'Fecha, lugar y tipo de evento. Toma un minuto.'
  },
  {
    title: 'Te contactamos',
    text: 'Hablamos de lo que quieres y cotizamos tu show.'
  },
  {
    title: 'Disfrutas la magia',
    text: 'El mago llega a tu evento y tú solo disfrutas.'
  }
]

const formRef = ref(null)
const notice = ref('')
const form = reactive({
  name: '',
  phone: '',
  type: null,
  date: '',
  place: null,
  notes: ''
})

const required = [v => !!v || 'Este campo es obligatorio']
const phoneRules = [
  v => (v || '').replace(/\D/g, '').length >= 8 || 'Escribe al menos 8 dígitos'
]

function submit() {
  const sent = sendToWhatsApp('Solicitud de show', {
    Nombre: form.name,
    Teléfono: form.phone,
    Evento: form.type,
    Fecha: form.date,
    Departamento: form.place,
    Detalles: form.notes
  })
  notice.value = sent
    ? ''
    : 'El envío aún no está activo: falta configurar el número de WhatsApp.'
}
</script>
