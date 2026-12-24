<template>
  <q-layout view="hHh lpR fFf">
    <q-header class="barra">
      <q-toolbar class="wrap">
        <q-btn
          v-if="$route.path !== '/'"
          flat
          round
          icon="arrow_back"
          aria-label="Volver"
          @click="volver"
        />
        <q-toolbar-title>
          <router-link to="/" class="marca"
            >♠ Abracadabra <span>SV</span></router-link
          >
        </q-toolbar-title>
        <q-btn
          v-if="sesion.admin"
          flat
          round
          icon="bar_chart"
          to="/admin"
          aria-label="Administración"
        />
        <q-btn
          v-if="!sesion.usuario"
          unelevated
          no-caps
          color="amber"
          text-color="black"
          label="Entrar"
          @click="entrar"
        />
        <q-btn
          v-else
          flat
          round
          icon="logout"
          aria-label="Salir"
          @click="salir"
        />
      </q-toolbar>
    </q-header>
    <q-footer class="menu-abajo">
      <q-tabs no-caps indicator-color="amber">
        <q-route-tab to="/" exact icon="auto_fix_high" label="Magos" />
        <q-route-tab to="/solicitudes" icon="forum" label="Mis chats" />
        <q-route-tab to="/soy-mago" icon="person" label="Soy mago" />
      </q-tabs>
    </q-footer>
    <q-page-container>
      <router-view :key="$route.path" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { entrar, salir, sesion } from '@/lib/firebase.js'

const router = useRouter()
const volver = () =>
  window.history.state?.back ? router.back() : router.push('/')
</script>
