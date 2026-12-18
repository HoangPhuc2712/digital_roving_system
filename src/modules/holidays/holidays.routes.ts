export const holidaysRoutes = [
  {
    path: '/holidays',
    name: 'holidays',
    component: () => import('./pages/HolidayList.vue'),
    meta: { requiresAuth: true, permission: 'holidays.manage' },
  },
]
