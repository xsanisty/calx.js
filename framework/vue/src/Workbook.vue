<template>
  <div class="calx-workbook">
    <slot></slot>
  </div>
</template>

<script setup>
import { inject, provide, reactive, onMounted, watch, onBeforeUnmount } from 'vue'

// Use global Calx object
const Calx = window.Calx

const props = defineProps({
  name: {
    type: String,
    default: 'default'
  },
  dataSource: {
    type: [String, Object],
    default: null
  }
})

const emit = defineEmits(['calculated', 'ready'])

const calxContext = inject('calxContext')
const workbookId = props.name

// Create workbook instance
let workbook = null
const sheets = reactive(new Map())
const sheetUpdateCallbacks = reactive(new Map())

// Create workbook context for child components
const workbookContext = reactive({
  workbook: null,
  sheets,
  registerSheet: (sheetName, sheetInstance) => {
    sheets.set(sheetName, sheetInstance)
  },
  registerUpdateCallback: (sheetName, callback) => {
    sheetUpdateCallbacks.set(sheetName, callback)
  },
  updateAllSheets: () => {
    // Trigger update for all registered sheets
    sheetUpdateCallbacks.forEach((callback) => {
      if (typeof callback === 'function') {
        callback()
      }
    })
  },
  getCellValue: (sheetName, cellAddress) => {
    if (!workbook) return null
    const sheet = workbook.getSheet(sheetName)
    return sheet ? sheet.getCellValue(cellAddress) : null
  },
  setCellValue: (sheetName, cellAddress, value) => {
    if (!workbook) return
    const sheet = workbook.getSheet(sheetName)
    if (sheet) {
      const cell = sheet.getCell(cellAddress)
      if (cell) {
        cell.value = value
      }
    }
  }
})

provide('workbookContext', workbookContext)

onMounted(async () => {
  // Create workbook
  let data = null

  if (props.dataSource) {
    if (typeof props.dataSource === 'string') {
      // Load from URL
      try {
        const response = await fetch(props.dataSource)
        data = await response.json()
      } catch (error) {
        console.error('Failed to load data source:', error)
      }
    } else {
      data = props.dataSource
    }
  }

  workbook = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook()
  workbook.autoCalculate = calxContext.autoCalculate

  workbookContext.workbook = workbook
  calxContext.workbooks.set(workbookId, workbook)

  // Listen for calculation events
  workbook.dispatcher.listen('calculated', () => {
    emit('calculated', workbook)
  })

  emit('ready', workbook)
})

onBeforeUnmount(() => {
  calxContext.workbooks.delete(workbookId)
})

// Watch for data source changes
watch(() => props.dataSource, async (newSource) => {
  if (newSource && typeof newSource === 'string') {
    try {
      const response = await fetch(newSource)
      const data = await response.json()
      if (workbook) {
        workbook.loadData(data)
        workbook.build()
        workbook.calculate()
      }
    } catch (error) {
      console.error('Failed to reload data source:', error)
    }
  }
})

defineExpose({
  workbook,
  calculate: () => workbook?.calculate(),
  build: () => workbook?.build(),
  getSheet: (name) => workbook?.getSheet(name)
})
</script>

<style scoped>
.calx-workbook {
  width: 100%;
}
</style>
