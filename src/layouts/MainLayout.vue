<template>
  <q-layout view="hHh lpR fff">
    <q-header class="site-header">
      <q-toolbar class="wrap">
        <q-toolbar-title>
          <router-link to="/" class="brand"
            >Abracadabra <span>SV</span></router-link
          >
        </q-toolbar-title>
        <q-btn
          unelevated
          rounded
          no-caps
          color="primary"
          label="Contratar"
          @click="goToForm"
        />
      </q-toolbar>
    </q-header>

    <q-page-container>
      <router-view />
    </q-page-container>

    <footer class="site-footer">
      <div class="wrap row justify-between q-col-gutter-md">
        <div>© {{ year }} Abracadabra SV · El Salvador</div>
        <div
          ><router-link to="/soy-mago">¿Eres mago? Únete aquí</router-link></div
        >
      </div>
    </footer>
  </q-layout>
</template>

<script setup>
import { useRouter } from 'vue-router'

const router = useRouter()
const year = new Date().getFullYear()

async function goToForm() {
  await router.push('/')
  setTimeout(
    () =>
      document
        .getElementById('contratar')
        ?.scrollIntoView({ behavior: 'smooth' }),
    50
  )
}
</script>
