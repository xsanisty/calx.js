import { createContext, useContext, onMount, onCleanup, JSX, createSignal } from 'solid-js';
import { createStore } from 'solid-js/store';
import { useCalx } from './CalxContext';

interface WorkbookContextType {
  workbook: any | null;
  sheets: Map<string, any>;
  registerSheet: (name: string, sheet: any) => void;
  updateCallbacks: Map<string, () => void>;
  registerUpdateCallback: (name: string, callback: () => void) => void;
  updateAllSheets: () => void;
}

const WorkbookContext = createContext<WorkbookContextType>();

export function Workbook(props: {
  name: string;
  dataSource?: string | object;
  children: JSX.Element;
}) {
  const calxContext = useCalx();
  const [workbook, setWorkbook] = createSignal<any>(null);
  const [state] = createStore<WorkbookContextType>({
    get workbook() {
      return workbook();
    },
    sheets: new Map(),
    updateCallbacks: new Map(),
    registerSheet(name: string, sheet: any) {
      this.sheets.set(name, sheet);
    },
    registerUpdateCallback(name: string, callback: () => void) {
      this.updateCallbacks.set(name, callback);
    },
    updateAllSheets() {
      this.updateCallbacks.forEach((callback) => {
        if (typeof callback === 'function') {
          callback();
        }
      });
    }
  });

  onMount(async () => {
    const Calx = (window as any).Calx;
    if (!Calx) {
      console.error('CalxJS library not found');
      return;
    }

    const wb = Calx.createWorkbook();
    wb.autoCalculate = calxContext.autoCalculate;
    setWorkbook(wb);
    calxContext.workbooks.set(props.name, wb);

    // Load data source if provided
    if (props.dataSource) {
      if (typeof props.dataSource === 'string') {
        await wb.loadFromJSON(props.dataSource);
      } else {
        wb.loadData(props.dataSource);
      }
    }
  });

  onCleanup(() => {
    calxContext.workbooks.delete(props.name);
  });

  return (
    <WorkbookContext.Provider value={state}>
      <div class="calx-workbook">
        {props.children}
      </div>
    </WorkbookContext.Provider>
  );
}

export function useWorkbook() {
  const context = useContext(WorkbookContext);
  if (!context) {
    throw new Error('useWorkbook must be used within Workbook');
  }
  return context;
}
