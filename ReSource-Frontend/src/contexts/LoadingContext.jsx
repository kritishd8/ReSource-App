import { createContext, useContext, useState, useCallback } from 'react';

const LoadingContext = createContext();

export const useLoading = () => {
  const context = useContext(LoadingContext);
  if (!context) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
};

export const LoadingProvider = ({ children }) => {
  const [loadingStates, setLoadingStates] = useState(new Set());

  const setLoading = useCallback((key, isLoading) => {
    setLoadingStates(prev => {
      const newStates = new Set(prev);
      if (isLoading) {
        newStates.add(key);
      } else {
        newStates.delete(key);
      }
      return newStates;
    });
  }, []);

  const createLoadingHook = useCallback((key) => {
    return (isLoading) => setLoading(key, isLoading);
  }, [setLoading]);

  const isGlobalLoading = loadingStates.size > 0;

  return (
    <LoadingContext.Provider value={{
      setLoading,
      createLoadingHook,
      isGlobalLoading,
      loadingCount: loadingStates.size
    }}>
      {children}
    </LoadingContext.Provider>
  );
};
