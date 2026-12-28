<template>
  <div class="calx-container">
    <slot></slot>
  </div>
</template>

<script setup>
import { provide, reactive, onMounted } from 'vue'

const props = defineProps({
  autoCalculate: {
    type: Boolean,
    default: true
  }
})

// Create reactive state for the Calx context
const calxContext = reactive({
  workbooks: new Map(),
  autoCalculate: props.autoCalculate
})

// Provide context to child components
provide('calxContext', calxContext)

onMounted(() => {
  console.log('CalxJS initialized with', calxContext.workbooks.size, 'workbook(s)')
})
</script>

<style scoped>
.calx-container {
  width: 100%;
}
</style>
