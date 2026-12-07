import { createApp, h } from 'vue';
import { createRouter, createWebHistory, RouterView } from 'vue-router';
import HomePage from './HomePage.vue';
import './shared.css';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', component: HomePage, meta: { title: 'Harry Balenciaga' } },
    {
      path: '/host',
      alias: '/host.html',
      component: () => import('./HostPage.jsx'),
      meta: { title: 'TV Host — Harry Balenciaga' },
    },
    {
      path: '/join',
      alias: '/join.html',
      component: () => import('./JoinPage.jsx'),
      meta: { title: 'Join — Harry Balenciaga' },
    },
    { path: '/index.html', redirect: '/' },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
});

router.afterEach((route) => {
  document.title = route.meta.title;
});
createApp({ render: () => h(RouterView) })
  .use(router)
  .mount('#spa-root');
