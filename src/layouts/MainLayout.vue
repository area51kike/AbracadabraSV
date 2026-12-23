<template>
  <q-layout view="hHh lpR fff">
    <q-header class="barra">
      <q-toolbar class="wrap">
        <q-toolbar-title>
          <router-link to="/" class="marca"
            >♠ Abracadabra <span>SV</span></router-link
          >
        </q-toolbar-title>
        <q-btn
          flat
          no-caps
          icon="forum"
          :label="$q.screen.gt.xs ? 'Mis chats' : undefined"
          to="/solicitudes"
          aria-label="Mis chats"
        />
        <q-btn
          flat
          no-caps
          icon="auto_fix_high"
          :label="$q.screen.gt.xs ? 'Soy mago' : undefined"
          to="/soy-mago"
          aria-label="Soy mago"
        />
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
    <q-page-container>
      <router-view :key="$route.path" />
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { entrar, salir, sesion } from '@/lib/firebase.js'
</script>
