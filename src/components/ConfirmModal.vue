<script setup>
import { watch, onBeforeUnmount } from 'vue'
import { IconAlertCircle } from './Icons'

const props = defineProps({
  open: Boolean,
  title: String,
  description: String,
  confirmLabel: { type: String, default: 'Confirmar' },
  cancelLabel: { type: String, default: 'Cancelar' },
  loading: Boolean,
  onConfirm: Function,
  onCancel: Function,
})

const onKey = (e) => {
  if (e.key === 'Escape' && !props.loading) props.onCancel?.()
}

watch(
  () => props.open,
  (open) => {
    if (open) window.addEventListener('keydown', onKey)
    else window.removeEventListener('keydown', onKey)
  },
  { immediate: true }
)
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))
</script>

<template>
  <div
    v-if="open"
    class="modal-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
    @click="!loading && onCancel?.()"
  >
    <div class="modal-card" @click.stop>
      <div class="modal-header">
        <div class="modal-icon-danger">
          <IconAlertCircle :size="20" />
        </div>
        <div>
          <h3 id="modal-title" class="modal-title">{{ title }}</h3>
          <p class="modal-desc">{{ description }}</p>
        </div>
      </div>
      <div class="modal-actions">
        <button type="button" class="btn btn-secondary" :disabled="loading" @click="onCancel?.()">
          {{ cancelLabel }}
        </button>
        <button type="button" class="btn btn-danger" :disabled="loading" @click="onConfirm?.()">
          <template v-if="loading">
            <span class="spinner-sm" aria-hidden="true" />
            Removendo…
          </template>
          <template v-else>{{ confirmLabel }}</template>
        </button>
      </div>
    </div>
  </div>
</template>
