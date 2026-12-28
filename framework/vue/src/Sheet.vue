<template>
  <div class="calx-sheet" :data-sheet="name">
    <slot></slot>
  </div>
</template>

<script setup>
import { inject, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'

// Use global Calx object
const DataType = window.Calx?.DataType || {}

const props = defineProps({
  name: {
    type: String,
    required: true
  }
})

const emit = defineEmits(['ready', 'calculated'])

const workbookContext = inject('workbookContext')
let sheet = null

onMounted(async () => {
  await nextTick()

  const workbook = workbookContext.workbook
  if (!workbook) {
    console.error('Workbook not found')
    return
  }

  // Create sheet
  sheet = workbook.createSheet(props.name)
  workbookContext.registerSheet(props.name, sheet)

  // Process all elements with data-cell attribute
  const container = document.querySelector(`[data-sheet="${props.name}"]`)
  if (container) {
    processElements(container, sheet)
  }

  // Build dependencies and calculate
  workbook.build()
  workbook.calculate()

  // Update displays after initial calculation
  if (container) {
    updateDisplays(container)
  }

  // Register update callback for cross-sheet updates
  workbookContext.registerUpdateCallback(props.name, () => {
    const container = document.querySelector(`[data-sheet="${props.name}"]`)
    if (container) {
      updateDisplays(container)
    }
  })

  emit('ready', sheet)

  // Listen for changes on input elements
  if (container) {
    container.addEventListener('input', handleInput)
  }
})

onBeforeUnmount(() => {
  const container = document.querySelector(`[data-sheet="${props.name}"]`)
  if (container) {
    container.removeEventListener('input', handleInput)
  }
})

function processElements(container, sheet) {
  const elements = container.querySelectorAll('[data-cell]')

  elements.forEach(element => {
    const cellAddress = element.getAttribute('data-cell')
    const formula = element.getAttribute('data-formula')
    const type = element.getAttribute('data-type')
    const format = element.getAttribute('data-format')

    if (!cellAddress) return

    // Create cell
    const cellConfig = {}

    if (formula) {
      cellConfig.formula = formula.startsWith('=') ? formula : '=' + formula
    } else if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
      cellConfig.value = element.value
    }

    // Set the type with the value, so that dates are converted
    const typeName = type || (element.type === 'date' ? 'date' : '')
    const dataType = DataType[typeName.toUpperCase()]
    if (dataType) {
      cellConfig.type = dataType
    }

    const cell = sheet.createCell(cellAddress, cellConfig)

    // Set format
    if (format) {
      cell.format = format
    }

    // Update display for output elements
    if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && !formula) {
      element.textContent = cell.value
    }

    // Store reference
    element._calxCell = cell
  })
}

function handleInput(event) {
  const element = event.target
  if (!element._calxCell) return

  const cell = element._calxCell
  cell.value = element.value

  // Update all sheets for cross-sheet references
  workbookContext.updateAllSheets()
}

function updateDisplays() {
  const container = document.querySelector(`[data-sheet="${props.name}"]`)
  if (!container) return

  const elements = container.querySelectorAll('[data-cell]')
  elements.forEach(element => {
    const cell = element._calxCell
    if (!cell) return

    if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') {
      const format = element.getAttribute('data-format')
      let displayValue = cell.value

      // Apply formatting if specified
      if (format === 'date' && typeof displayValue === 'number') {
        const date = new Date((displayValue - 25569) * 86400 * 1000)
        displayValue = date.toLocaleDateString(undefined, { timeZone: 'UTC' })
      } else if (format === 'currency' && !isNaN(displayValue || 0)) {
        displayValue = '$' + parseFloat(displayValue || 0).toFixed(2)
      } else if (format === 'percentage' && !isNaN(displayValue || 0)) {
        displayValue = (parseFloat(displayValue || 0) * 100).toFixed(2) + '%'
      }

      element.textContent = displayValue
    } else if (element.tagName === 'INPUT' && element.type === 'date' && typeof cell.value === 'number') {
      // Handle date inputs
      const date = new Date((cell.value - 25569) * 86400 * 1000)
      element.value = date.toISOString().split('T')[0]
    }
  })

  emit('calculated')
}

defineExpose({
  sheet,
  updateDisplays
})
</script>

<style scoped>
.calx-sheet {
  width: 100%;
}
</style>
