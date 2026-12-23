const pagina = (path, component) => ({ path, component })

const routes = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      pagina('', () => import('@/pages/IndexPage.vue')),
      pagina('mago/:id', () => import('@/pages/MagoPage.vue')),
      pagina('soy-mago', () => import('@/pages/MiPerfilPage.vue')),
      pagina('solicitudes', () => import('@/pages/SolicitudesPage.vue')),
      pagina('solicitud/:id', () => import('@/pages/SolicitudPage.vue')),
      pagina('admin', () => import('@/pages/AdminPage.vue'))
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue')
  }
]

export default routes
