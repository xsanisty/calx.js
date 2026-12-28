import React, { useEffect, useRef, ReactNode } from 'react';
import { Calx } from '@xsanisty/calxjs';
import { useWorkbookContext } from './Workbook';

interface SheetProps {
  name: string;
  onCalculated?: (sheet: any) => void;
  onReady?: (sheet: any) => void;
  children: ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({ name, onCalculated, onReady, children }) => {
  const workbookContext = useWorkbookContext();
  const containerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<any>(null);

  useEffect(() => {
    if (!workbookContext.workbook || !containerRef.current) return;

    const { workbook } = workbookContext;
    const sheet = workbook.createSheet(name);
    sheetRef.current = sheet;

    workbookContext.registerSheet(name, sheet);

    // Process elements with data-cell attributes
    processElements(containerRef.current, sheet);

    // Build and calculate
    workbook.build();
    workbook.calculate();

    // Update displays
    updateDisplays(containerRef.current);

    // Register update callback for cross-sheet updates
    workbookContext.registerUpdateCallback(name, () => {
      updateDisplays(containerRef.current);
    });

    onReady?.(sheet);

    // Set up event delegation
    const handleInput = (e: Event) => {
      const target = e.target as any;
      if (target._calxCell) {
        target._calxCell.value = target.value;
        // Update all sheets for cross-sheet references
        workbookContext.updateAllSheets();
        onCalculated?.(sheet);
      }
    };

    containerRef.current.addEventListener('input', handleInput);

    return () => {
      containerRef.current?.removeEventListener('input', handleInput);
    };
  }, [workbookContext.workbook]);

  const processElements = (container: HTMLElement, sheet: any) => {
    const elements = container.querySelectorAll('[data-cell]');
    const DataType = Calx.DataType as any;

    elements.forEach((element: Element) => {
      const cellAddress = element.getAttribute('data-cell');
      const formula = element.getAttribute('data-formula');
      const type = element.getAttribute('data-type');
      const format = element.getAttribute('data-format');

      if (!cellAddress) return;

      const cellConfig: any = {};

      if (formula) {
        cellConfig.formula = formula.startsWith('=') ? formula : '=' + formula;
      } else if (element.tagName === 'INPUT' || element.tagName === 'TEXTAREA') {
        cellConfig.value = (element as HTMLInputElement).value;
      }

      // Set the type with the value, so that dates are converted
      const typeName = type || ((element as HTMLInputElement).type === 'date' ? 'date' : '');
      const dataType = DataType[typeName.toUpperCase()];
      if (dataType) {
        cellConfig.type = dataType;
      }

      const cell = sheet.createCell(cellAddress, cellConfig);

      if (format) {
        cell.format = format;
      }

      if (element.tagName !== 'INPUT' && element.tagName !== 'TEXTAREA' && !formula) {
        element.textContent = cell.value;
      }

      (element as any)._calxCell = cell;
    });
  };

  const updateDisplays = (container: HTMLElement | null) => {
    if (!container) return;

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
      } else if ((element as HTMLInputElement).type === 'date' && typeof cell.value === 'number') {
        const date = new Date((cell.value - 25569) * 86400 * 1000);
        (element as HTMLInputElement).value = date.toISOString().split('T')[0];
      }
    });
  };

  return (
    <div ref={containerRef} className="calx-sheet" data-sheet={name}>
      {children}
    </div>
  );
};
