import { onUnmounted, ref } from 'vue';
import { t } from './i18n';

export const tr = (key, ...args) => t('ru', key, ...args);
export const renderList = (items, render) =>
  items.length ? items.map(render) : null;

export function useToast() {
  const message = ref('');
  const visible = ref(false);
  let timer;
  function toast(text) {
    message.value = text;
    visible.value = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      visible.value = false;
    }, 2800);
  }
  onUnmounted(() => clearTimeout(timer));
  const renderToast = () => (
    <div class={['toast', { show: visible.value }]} role="status">
      {message.value}
    </div>
  );
  return { toast, renderToast };
}
