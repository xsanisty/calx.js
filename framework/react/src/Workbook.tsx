import React, { createContext, useContext, useEffect, useRef, useState, ReactNode } from 'react';
import { Calx } from '@xsanisty/calxjs';
import { useCalxContext } from './Calx';

interface WorkbookContextValue {
  workbook: any;
  sheets: Map<string, any>;
  registerSheet: (name: string, sheet: any) => void;
  getCellValue: (sheetName: string, cellAddress: string) => any;
  setCellValue: (sheetName: string, cellAddress: string, value: any) => void;
  getLoadedCell: (sheetName: string, cellAddress: string) => any;
  registerUpdateCallback: (name: string, callback: () => void) => void;
  refreshSheets: () => void;
  updateAllSheets: () => void;
}

const WorkbookContext = createContext<WorkbookContextValue | null>(null);

export const useWorkbookContext = () => {
  const context = useContext(WorkbookContext);
  if (!context) {
    throw new Error('useWorkbookContext must be used within a Workbook component');
  }
  return context;
};

interface WorkbookProps {
  name?: string;
  dataSource?: string | object;
  onCalculated?: (workbook: any) => void;
  onReady?: (workbook: any) => void;
  children: ReactNode;
}

export const Workbook: React.FC<WorkbookProps> = ({
  name = 'default',
  dataSource,
  onCalculated,
  onReady,
  children
}) => {
  const calxContext = useCalxContext();
  const [workbook, setWorkbook] = useState<any>(null);
  const loadedData = useRef<any>(null);

  // Sheets keep the functions of the first render, this gives them the current handler
  const onCalculatedRef = useRef(onCalculated);
  onCalculatedRef.current = onCalculated;

  const [sheets] = useState(() => new Map());
  const [updateCallbacks] = useState(() => new Map<string, () => void>());

  useEffect(() => {
    const initWorkbook = async () => {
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

      loadedData.current = data;
      const wb = data ? Calx.createWorkbookFromData(data) : Calx.createWorkbook();
      wb.autoCalculate = calxContext.autoCalculate;

      setWorkbook(wb);
      calxContext.workbooks.set(name, wb);
      onReady?.(wb);
    };

    initWorkbook();

    return () => {
      calxContext.workbooks.delete(name);
    };
  }, []);

  const registerSheet = (sheetName: string, sheet: any) => {
    sheets.set(sheetName, sheet);
  };

  const registerUpdateCallback = (name: string, callback: () => void) => {
    updateCallbacks.set(name, callback);
  };

  const refreshSheets = () => {
    updateCallbacks.forEach((callback) => {
      if (typeof callback === 'function') {
        callback();
      }
    });
  };

  const updateAllSheets = () => {
    refreshSheets();
    onCalculatedRef.current?.(workbook);
  };

  const getLoadedCell = (sheetName: string, cellAddress: string) =>
    loadedData.current?.sheets?.[sheetName]?.cells?.[cellAddress];

  const getCellValue = (sheetName: string, cellAddress: string) => {
    if (!workbook) return null;
    const sheet = workbook.getSheet(sheetName);
    return sheet ? sheet.getCellValue(cellAddress) : null;
  };

  const setCellValue = (sheetName: string, cellAddress: string, value: any) => {
    if (!workbook) return;
    const sheet = workbook.getSheet(sheetName);
    if (sheet) {
      const cell = sheet.getCell(cellAddress);
      if (cell) {
        cell.value = value;
      }
    }
  };

  const contextValue: WorkbookContextValue = {
    workbook,
    sheets,
    registerSheet,
    getCellValue,
    setCellValue,
    getLoadedCell,
    registerUpdateCallback,
    refreshSheets,
    updateAllSheets
  };

  return (
    <WorkbookContext.Provider value={contextValue}>
      <div className="calx-workbook">
        {children}
      </div>
    </WorkbookContext.Provider>
  );
};
