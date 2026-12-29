import { createEffect, onCleanup, JSX } from 'solid-js';
import { Calx } from '@xsanisty/calxjs';
import { useWorkbook } from './Workbook';

export function Sheet(props: {
  name: string;
  children: JSX.Element;
}) {
  let containerRef: HTMLDivElement | undefined;
  const workbookContext = useWorkbook();
  let sheet: any = null;

  // Runs again when the workbook is there, data from a URL takes a while
  createEffect(() => {
    const workbook = workbookContext.workbook;
    if (!workbook || sheet) return;

    // Use the loaded sheet if there is one
    sheet = workbook.getSheets()[props.name] || workbook.createSheet(props.name);
    workbookContext.registerSheet(props.name, sheet);

    setTimeout(() => {
      if (containerRef) {
        processElements(containerRef, sheet);
        workbook.build();
        workbook.calculate();

        // Register update callback for cross-sheet updates
        workbookContext.registerUpdateCallback(props.name, () => {
          if (containerRef) {
            updateDisplays(containerRef);
          }
        });

        // Sheets that were there already may use this one
        workbookContext.updateAllSheets();

        // Add input listener
        containerRef.addEventListener('input', handleInput);
      }
    }, 0);
  });

  onCleanup(() => {
    if (containerRef) {
      containerRef.removeEventListener('input', handleInput);
    }
  });

  function processElements(container: HTMLElement, sheet: any) {
    const elements = container.querySelectorAll('[data-cell]');
    const DataType = Calx.DataType as any;

    elements.forEach((element: Element) => {
      const cellAddress = element.getAttribute('data-cell');
      const formula = element.getAttribute('data-formula');
      const type = element.getAttribute('data-type');
      const format = element.getAttribute('data-format');

      if (!cellAddress) return;

      const loaded = workbookContext.getLoadedCell(props.name, cellAddress);
      const isInput = element.tagName === 'INPUT' || element.tagName === 'TEXTAREA';
      const cellConfig: any = {};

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
          (element as HTMLInputElement).value = String(loaded.value ?? '');
        }
      } else if (isInput) {
        cellConfig.value = (element as HTMLInputElement).value;
      }

      // Set the type with the value, so that dates are converted
      const typeName = type || ((element as HTMLInputElement).type === 'date' ? 'date' : '');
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

      (element as any)._calxCell = cell;
    });
  }

  function handleInput(event: Event) {
    const element = event.target as any;
    if (!element._calxCell) return;

    const cell = element._calxCell;
    cell.value = element.value;

    // Update all sheets for cross-sheet references
    workbookContext.updateAllSheets();
  }

  function updateDisplays(container: HTMLElement) {
    const elements = container.querySelectorAll('[data-cell]');
    elements.forEach((element: Element) => {
      const cell = (element as any)._calxCell;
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
      } else if (cell.formula && (element as HTMLInputElement).type !== 'date') {
        (element as HTMLInputElement).value = String(cell.value ?? '');
      } else if ((element as HTMLInputElement).type === 'date' && typeof cell.value === 'number') {
        const date = new Date((cell.value - 25569) * 86400 * 1000);
        (element as HTMLInputElement).value = date.toISOString().split('T')[0];
      }
    });
  }

  return (
    <div ref={containerRef} class="calx-sheet" data-sheet={props.name}>
      {props.children}
    </div>
  );
}
