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
      document.title = `${title} - ReSource`;
    }
  };

  const setListingTitle = (listingData) => {
    const title = listingData?.title || listingData?.waste_type || 'Waste Listing';
    updateTitle(title);
  };

  const setProfileTitle = (userData) => {
    const title = userData?.username || userData?.name || 'Profile';
    updateTitle(title);
  };

  const setDeliveryTitle = (deliveryData) => {
    const title = deliveryData?.title || deliveryData?.id || 'Delivery';
    updateTitle(title);
  };

  const setCollectorTitle = (collectorData) => {
    const title = collectorData?.name || collectorData?.username || 'Collector';
    updateTitle(title);
  };

  const setTitle = (title) => {
    updateTitle(title);
  };

  // Set default titles for static routes
  useEffect(() => {
    const staticTitles = {
      '/': 'ReSource - Sustainable Waste Management',
      '/login': 'Login - ReSource',
      '/signup': 'Sign Up - ReSource',
      '/signup/role': 'Choose Your Role - ReSource',
      '/profile': 'Profile - ReSource',
      '/profile/edit': 'Edit Profile - ReSource',
      '/forgot-password': 'Forgot Password - ReSource',
      '/reset-password': 'Reset Password - ReSource',
      '/listing/create': 'Create Listing - ReSource',
      '/dashboard': 'Dashboard - ReSource',
      '/search': 'Search - ReSource',
      '/leaderboard': 'Impact Leaderboard - ReSource',
      '/recycler/onboarding': 'Recycler Onboarding - ReSource',
      '/recycler/dashboard': 'Recycler Dashboard - ReSource',
      '/moderator/dashboard/recyclers': 'Recyclers Management - ReSource',
      '/moderator/dashboard/users': 'Users Management - ReSource',
      '/moderator/dashboard': 'Moderator Dashboard - ReSource',
      '/moderator/dashboard/listings': 'Listings Management - ReSource',
      '/moderator/dashboard/unassigned': 'Unassigned Listings - ReSource',
      '/moderator/dashboard/collectors': 'Collectors Management - ReSource',
      '/moderator/dashboard/collectors/create': 'Create Collector - ReSource',
      '/moderator/dashboard/moderators': 'Moderators Management - ReSource',
      '/moderator/create': 'Create Moderator - ReSource',
    };

    // Check exact static route matches first
    if (staticTitles[location.pathname]) {
      document.title = staticTitles[location.pathname];
    }
    // Edit listing path: /listing/:id/edit
    else if (location.pathname.startsWith('/listing/') && location.pathname.endsWith('/edit')) {
      document.title = 'Edit Listing - ReSource';
    }
    // Then handle dynamic routes with generic titles until data loads
    else if (location.pathname.startsWith('/listing/')) {
      document.title = 'Loading... - ReSource';
    } else if (location.pathname.startsWith('/profile/') && location.pathname !== '/profile/edit') {
      document.title = 'Loading... - ReSource';
    } else if (location.pathname.startsWith('/collector/profile/')) {
      document.title = 'Loading... - ReSource';
    } else if (location.pathname.startsWith('/delivery/')) {
      document.title = 'Loading... - ReSource';
    } else {
      document.title = 'ReSource - Sustainable Waste Management';
    }
  }, [location.pathname]);

  const value = {
    setListingTitle,
    setProfileTitle,
    setDeliveryTitle,
    setCollectorTitle,
    setTitle
  };

  return (
    <DocumentTitleContext.Provider value={value}>
      {children}
    </DocumentTitleContext.Provider>
  );
};
