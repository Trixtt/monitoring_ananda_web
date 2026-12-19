<template>
  <div class="number-field group relative">
    <input
      ref="field"
      v-bind="inputAttrs"
      v-model="model"
      type="number"
      :min="min"
      :max="max"
      :step="step"
      :placeholder="placeholder"
      :disabled="disabled"
      :class="['input pr-11', attrs.class]"
    />
    <div
      class="number-field__steppers absolute right-1 top-1/2 -translate-y-1/2 h-[calc(100%-8px)] w-9 flex flex-col overflow-hidden rounded-md border-l border-surface-variant dark:border-midnight-border opacity-0 pointer-events-none transition-opacity group-hover:opacity-100 group-hover:pointer-events-auto focus-within:opacity-100 focus-within:pointer-events-auto"
    >
      <button
        type="button"
        class="flex flex-1 items-center justify-center text-on-surface-variant dark:text-midnight-muted hover:bg-surface-container-low dark:hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
        :disabled="disabled || atMax"
        aria-label="Tambah nilai"
        @click="stepBy(1)"
      >
        <span class="material-symbols-outlined text-[16px]">keyboard_arrow_up</span>
      </button>
      <button
        type="button"
        class="flex flex-1 items-center justify-center border-t border-surface-variant dark:border-midnight-border text-on-surface-variant dark:text-midnight-muted hover:bg-surface-container-low dark:hover:bg-white/10 disabled:opacity-30 disabled:pointer-events-none transition-colors"
        :disabled="disabled || atMin"
        aria-label="Kurangi nilai"
        @click="stepBy(-1)"
      >
        <span class="material-symbols-outlined text-[16px]">keyboard_arrow_down</span>
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })

const props = defineProps({
  min: { type: [Number, String], default: undefined },
  max: { type: [Number, String], default: undefined },
  step: { type: [Number, String], default: 1 },
  placeholder: { type: String, default: undefined },
  disabled: { type: Boolean, default: false }
})

const [model, modifiers] = defineModel({
  type: [Number, String],
  default: '',
  set(value) {
    if (modifiers.number && value !== '' && value !== null && value !== undefined) return Number(value)
    return value
  }
})
const attrs = useAttrs()
const field = ref(null)

const inputAttrs = computed(() => {
  const rest = { ...attrs }
  delete rest.class
  return rest
})

const decimals = computed(() => {
  const text = String(props.step)
  return text.includes('.') ? text.split('.')[1].length : 0
})

const current = computed(() =>
  model.value === '' || model.value === null || model.value === undefined ? null : Number(model.value)
)

const atMin = computed(() => current.value !== null && props.min !== undefined && current.value <= Number(props.min))
const atMax = computed(() => current.value !== null && props.max !== undefined && current.value >= Number(props.max))

function stepBy(direction) {
  if (props.disabled) return
  const base = current.value ?? Number(props.min ?? 0)
  const lower = props.min === undefined ? -Infinity : Number(props.min)
  const upper = props.max === undefined ? Infinity : Number(props.max)
  const next = Number((base + direction * Number(props.step)).toFixed(decimals.value))
  model.value = Math.min(upper, Math.max(lower, next))
}

function focus() {
  field.value?.focus()
}

function select() {
  field.value?.select()
}

defineExpose({ focus, select })
</script>
