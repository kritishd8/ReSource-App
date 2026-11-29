import { createContext, useContext, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

const DocumentTitleContext = createContext();

export const useDocumentTitle = () => {
  return useContext(DocumentTitleContext);
};

export const DocumentTitleProvider = ({ children }) => {
  const location = useLocation();

  const updateTitle = (title) => {
    if (title) {
      document.title = `${title} - ReSource Collector`;
    }
  };

  const setProfileTitle = (userData) => {
    const title = userData?.name || userData?.username || 'Profile';
    updateTitle(title);
  };

  const setDeliveryTitle = (deliveryData) => {
    const title = deliveryData?.title || deliveryData?.id || 'Delivery';
    updateTitle(title);
  };

  const setTitle = (title) => {
    updateTitle(title);
  };

  // Set default titles for static routes
  useEffect(() => {
    const staticTitles = {
      '/': 'ReSource Collector - Waste Management',
      '/login': 'Login - ReSource Collector',
      '/signup': 'Sign Up - ReSource Collector',
      '/forgot-password': 'Forgot Password - ReSource Collector',
      '/reset-password': 'Reset Password - ReSource Collector',
      '/dashboard': 'Dashboard - ReSource Collector',
      '/earnings': 'Weekly Earnings - ReSource Collector',
      '/profile': 'Profile - ReSource Collector',
      '/profile/edit': 'Edit Profile - ReSource Collector',
    };

    // Handle dynamic routes with generic titles until data loads
    if (location.pathname.startsWith('/profile/') && location.pathname !== '/profile/edit') {
      document.title = 'Loading... - ReSource Collector';
    } else if (location.pathname.startsWith('/delivery/')) {
      document.title = 'Loading... - ReSource Collector';
    } else if (staticTitles[location.pathname]) {
      document.title = staticTitles[location.pathname];
    } else {
      document.title = 'ReSource Collector - Waste Management';
    }
  }, [location.pathname]);

  const value = {
    setProfileTitle,
    setDeliveryTitle,
    setTitle
  };

  return (
    <DocumentTitleContext.Provider value={value}>
      {children}
    </DocumentTitleContext.Provider>
  );
};
