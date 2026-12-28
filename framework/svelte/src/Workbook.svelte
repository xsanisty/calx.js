<script>
  import { getContext, setContext, onMount, onDestroy } from 'svelte';
  import { writable } from 'svelte/store';

  export let name = 'default';
  export let dataSource = null;

  const calxContext = getContext('calx');
  let workbook = null;
  const sheets = writable(new Map());
  const updateCallbacks = new Map();

  setContext('workbook', {
    workbook: writable(null),
    sheets,
    registerSheet: (sheetName, sheet) => {
      sheets.update(s => {
        s.set(sheetName, sheet);
        return s;
      });
    },
    registerUpdateCallback: (sheetName, callback) => {
      updateCallbacks.set(sheetName, callback);
    },
    updateAllSheets: () => {
      updateCallbacks.forEach((callback) => {
        if (typeof callback === 'function') {
          callback();
        }
      });
    },
    getCellValue: (sheetName, cellAddress) => {
      if (!workbook) return null;
      const sheet = workbook.getSheet(sheetName);
      return sheet ? sheet.getCellValue(cellAddress) : null;
    },
    setCellValue: (sheetName, cellAddress, value) => {
      if (!workbook) return;
      const sheet = workbook.getSheet(sheetName);
      if (sheet) {
        const cell = sheet.getCell(cellAddress);
        if (cell) {
          cell.value = value;
        }
      }
    }
  });

  onMount(async () => {
    const Calx = window.Calx;
    if (!Calx) {
      console.error('CalxJS library not found');
      return;
    }

    let data = null;
    if (dataSource) {
      if (typeof dataSource === 'string') {
        try {
          const response = await fetch(dataSource);
          data = await response.json();
        } catch (error) {
          console.error('Failed to load data source:', error);
        }
      } else {
        data = dataSource;
      }
    }

    workbook = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook();
    workbook.autoCalculate = calxContext.autoCalculate;

    calxContext.workbooks.update(wb => {
      wb.set(name, workbook);
      return wb;
    });

    const context = getContext('workbook');
    context.workbook.set(workbook);
  });

  onDestroy(() => {
    calxContext.workbooks.update(wb => {
      wb.delete(name);
      return wb;
    });
  });
</script>

<div class="calx-workbook">
  <slot />
</div>

<style>
  .calx-workbook {
    width: 100%;
  }
</style>
