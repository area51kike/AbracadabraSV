const routes = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [{ path: '', component: () => import('@/pages/IndexPage.vue') }]
  },
  // Zona aparte para magos
  {
    path: '/soy-mago',
    component: () => import('@/layouts/MagoLayout.vue'),
    children: [{ path: '', component: () => import('@/pages/JoinPage.vue') }]
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue')
  }
]

export default routes
