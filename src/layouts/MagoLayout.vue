<template>
  <q-layout view="hHh lpR fff">
    <q-header class="mago-header">
      <q-toolbar class="wrap">
        <q-toolbar-title class="brand"
          >Abracadabra <span>Magos</span></q-toolbar-title
        >
        <q-btn flat no-caps icon="arrow_back" label="Volver al sitio" to="/" />
      </q-toolbar>
    </q-header>
    <q-page-container>
      <router-view />
    </q-page-container>
  </q-layout>
</template>
