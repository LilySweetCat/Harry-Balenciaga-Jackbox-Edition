import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';

const backend = 'http://127.0.0.1:' + (process.env.PORT || 3000);

export default defineConfig({
  plugins: [vue(), vueJsx()],
  publicDir: false,
  server: {
    host: true,
    proxy: {
      '/socket.io': { target: backend, ws: true },
      '^/assets/(characters|BGM|BG|video|tutorials|SFX)/': { target: backend },
    },
  },
});
