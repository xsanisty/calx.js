<script>
  import { getContext, onMount, onDestroy } from 'svelte';
  import { Calx } from '@xsanisty/calxjs';

  export let name;

  const workbookContext = getContext('workbook');
  let sheet = null;
  let container;

  onMount(() => {
    const workbook = workbookContext.workbook;
    workbook.subscribe(wb => {
      if (wb && !sheet) {
        // Use the loaded sheet if there is one
        sheet = wb.getSheets()[name] || wb.createSheet(name);
        workbookContext.registerSheet(name, sheet);

        setTimeout(() => {
          processElements();
          wb.build();
          wb.calculate();

          // Register update callback for cross-sheet updates
          workbookContext.registerUpdateCallback(name, () => {
            updateDisplays();
          });

          // Sheets that were there already may use this one
          workbookContext.updateAllSheets();
        });
      }
    });
  });

  function processElements() {
    if (!container) return;

    const elements = container.querySelectorAll('[data-cell]');
    const DataType = Calx.DataType;

    elements.forEach(element => {
      const cellAddress = element.getAttribute('data-cell');
      const formula = element.getAttribute('data-formula');
      const type = element.getAttribute('data-type');
      const format = element.getAttribute('data-format');

      if (!cellAddress) return;

      const loaded = workbookContext.getLoadedCell(name, cellAddress);
      const isInput = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
      const cellConfig = {};

      if (formula) {
        cellConfig.formula = formula.startsWith('=') ? formula : '=' + formula;
      } else if (loaded) {
        // Loaded data replaces what the template has
        if (loaded.formula) {
          cellConfig.formula = loaded.formula;
        } else {
          cellConfig.value = loaded.value;
        }

        if (isInput) {
          element.value = String(loaded.value ?? '');
        }
      } else if (isInput) {
        cellConfig.value = element.value;
      }

      // Set the type with the value, so that dates are converted
      const typeName = type || (element.type === 'date' ? 'date' : '');
      const dataType = DataType[typeName.toUpperCase()];
      if (dataType) {
        cellConfig.type = dataType;
      }

      // Loaded cells exist already
      let cell = sheet.cells[cellAddress];
      if (!cell) {
        cell = sheet.createCell(cellAddress, cellConfig);
      } else {
        if (cellConfig.type) cell.type = cellConfig.type;

        if (cellConfig.formula) {
          cell.formula = cellConfig.formula;
        } else if (cellConfig.value !== undefined) {
          cell.value = cellConfig.value;
        }
      }

      if (format) {
        cell.format = format;
      }

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && !formula) {
        element.textContent = cell.value;
      }

      element._calxCell = cell;
    });
  }

  function handleInput(event) {
    const element = event.target;
    if (!element._calxCell) return;

    const cell = element._calxCell;
    cell.value = element.value;

    // Update all sheets for cross-sheet references
    workbookContext.updateAllSheets();
  }

  function updateDisplays() {
    if (!container) return;

    const elements = container.querySelectorAll('[data-cell]');
    elements.forEach(element => {
      const cell = element._calxCell;
      if (!cell) return;

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA') {
        const format = element.getAttribute('data-format');
        let displayValue = cell.value;

        if (format === 'date' && typeof displayValue === 'number') {
          const date = new Date((displayValue - 25569) * 86400 * 1000);
          displayValue = date.toLocaleDateString(undefined, { timeZone: 'UTC' });
        } else if (format === 'currency' && !isNaN(displayValue || 0)) {
          displayValue = '$' + parseFloat(displayValue || 0).toFixed(2);
        } else if (format === 'percentage' && !isNaN(displayValue || 0)) {
          displayValue = (parseFloat(displayValue || 0) * 100).toFixed(2) + '%';
        }

        element.textContent = displayValue;
      } else if (cell.formula && element.type !== 'date') {
        element.value = String(cell.value ?? '');
      } else if (element.type === 'date' && typeof cell.value === 'number') {
        const date = new Date((cell.value - 25569) * 86400 * 1000);
        element.value = date.toISOString().split('T')[0];
      }
    });
  }

  onDestroy(() => {
    if (container) {
      container.removeEventListener('input', handleInput);
    }
  });
</script>

<div
  bind:this={container}
  class="calx-sheet"
  data-sheet={name}
  on:input={handleInput}
>
  <slot />
</div>

<style>
  .calx-sheet {
    width: 100%;
  }
</style>
