import React, { createContext, useContext, ReactNode } from 'react';

interface CalxContextValue {
  workbooks: Map<string, any>;
  autoCalculate: boolean;
}

const CalxContext = createContext<CalxContextValue | null>(null);

export const useCalxContext = () => {
  const context = useContext(CalxContext);
  if (!context) {
    throw new Error('useCalxContext must be used within a Calx component');
  }
  return context;
};

interface CalxProps {
  autoCalculate?: boolean;
  children: ReactNode;
}

export const Calx: React.FC<CalxProps> = ({ autoCalculate = true, children }) => {
  const [workbooks] = React.useState(() => new Map());

  const contextValue: CalxContextValue = {
    workbooks,
    autoCalculate
  };

  return (
    <CalxContext.Provider value={contextValue}>
      <div className="calx-container">
        {children}
      </div>
    </CalxContext.Provider>
  );
};
