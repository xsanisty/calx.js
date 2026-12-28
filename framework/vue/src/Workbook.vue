<template>
  <div class="calx-workbook">
    <slot></slot>
  </div>
</template>

<script setup>
import { inject, provide, reactive, onMounted, watch, onBeforeUnmount } from 'vue'
import { Calx } from '@xsanisty/calxjs'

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
let loadedData = null
let resolveReady
const sheets = reactive(new Map())
const sheetUpdateCallbacks = reactive(new Map())

function refreshSheets() {
  sheetUpdateCallbacks.forEach(callback => callback())
}

// Update the page, and tell that the workbook is calculated
function updateAllSheets() {
  refreshSheets()
  emit('calculated', workbook)
}

// Create workbook context for child components
const workbookContext = reactive({
  workbook: null,
  ready: new Promise(resolve => { resolveReady = resolve }),
  getLoadedCell: (sheetName, cellAddress) => loadedData?.sheets?.[sheetName]?.cells?.[cellAddress],
  sheets,
  registerSheet: (sheetName, sheetInstance) => {
    sheets.set(sheetName, sheetInstance)
  },
  registerUpdateCallback: (sheetName, callback) => {
    sheetUpdateCallbacks.set(sheetName, callback)
  },
  refreshSheets,
  updateAllSheets,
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

  loadedData = data
  workbook = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook()
  workbook.autoCalculate = calxContext.autoCalculate

  workbookContext.workbook = workbook
  calxContext.workbooks.set(workbookId, workbook)

  emit('ready', workbook)
  resolveReady(workbook)
})

onBeforeUnmount(() => {
  calxContext.workbooks.delete(workbookId)
})

// Put loaded data in the workbook, which may have the sheets and cells already
function applyData(data) {
  for (const [sheetName, { cells }] of Object.entries(data.sheets)) {
    const sheet = workbook.getSheets()[sheetName] || workbook.createSheet(sheetName)

    for (const [address, cellData] of Object.entries(cells)) {
      const cell = sheet.cells[address]

      if (!cell) {
        sheet.createCell(address, cellData)
      } else if (cellData.formula) {
        cell.formula = cellData.formula
      } else {
        cell.value = cellData.value
      }
    }
  }
}

// Watch for data source changes
watch(() => props.dataSource, async (newSource) => {
  if (newSource && typeof newSource === 'string') {
    try {
      const response = await fetch(newSource)
      const data = await response.json()
      if (workbook) {
        loadedData = data
        applyData(data)
        sheetUpdateCallbacks.forEach(callback => callback(true))
        workbook.build()
        workbook.calculate()
        updateAllSheets()
      }
    } catch (error) {
      console.error('Failed to reload data source:', error)
    }
  }
})

defineExpose({
  workbook,
  calculate: () => {
    if (!workbook) return
    workbook.calculate()
    updateAllSheets()
  },
  build: () => workbook?.build(),
  getSheet: (name) => workbook?.getSheet(name)
})
</script>

<style scoped>
.calx-workbook {
  width: 100%;
}
</style>
