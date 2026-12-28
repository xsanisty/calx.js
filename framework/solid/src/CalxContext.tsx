import { createContext, useContext, JSX } from 'solid-js';
import { createStore } from 'solid-js/store';

interface CalxContextType {
  workbooks: Map<string, any>;
  autoCalculate: boolean;
}

const CalxContext = createContext<CalxContextType>();

export function CalxProvider(props: {
  autoCalculate?: boolean;
  children: JSX.Element;
}) {
  const [state] = createStore<CalxContextType>({
    workbooks: new Map(),
    autoCalculate: props.autoCalculate ?? true
  });

  return (
    <CalxContext.Provider value={state}>
      <div class="calx-container">
        {props.children}
      </div>
    </CalxContext.Provider>
  );
}

export function useCalx() {
  const context = useContext(CalxContext);
  if (!context) {
    throw new Error('useCalx must be used within CalxProvider');
  }
  return context;
}
