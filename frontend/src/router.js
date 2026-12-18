import { createRouter, createWebHistory } from 'vue-router';

// App.vue keeps the shared study state alive while the route selects the visible screen.
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home' },
    { path: '/goals', name: 'goals' },
    { path: '/history', name: 'history' },
    { path: '/statistics', name: 'statistics' },
    { path: '/guide', name: 'guide' },
    { path: '/focus', name: 'focus' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior(to, from, savedPosition) {
    return savedPosition || { top: 0 };
  },
});
