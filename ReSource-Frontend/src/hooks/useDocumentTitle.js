import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import api from './api';

const pageTitles = {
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
  '/delivery': 'Delivery Status - ReSource',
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

export const useDocumentTitle = () => {
  const location = useLocation();
  const params = useParams();
  const [dynamicTitle, setDynamicTitle] = useState('');

  useEffect(() => {
    const fetchDynamicTitle = async () => {
      let title = '';

      // Check for exact match first
      if (pageTitles[location.pathname]) {
        title = pageTitles[location.pathname];
      }
      // Handle dynamic routes with data fetching
      else if (location.pathname.startsWith('/listing/') && !location.pathname.includes('/edit')) {
        // Fetch listing data
        try {
          const listingId = params.id;
          if (listingId) {
            const res = await api.get(`/listings/${listingId}`);
            const listingTitle = res.data.listing?.title || 'Waste Listing';
            title = `${listingTitle} - ReSource`;
          }
        } catch {
          title = 'Waste Listing - ReSource';
        }
      }
      else if (location.pathname.startsWith('/profile/') && location.pathname !== '/profile/edit') {
        // Fetch profile data
        try {
          const profileId = params.id;
          if (profileId) {
            const res = await api.get(`/profile/${profileId}`);
            const username = res.data.user?.username || res.data.user?.name || 'User Profile';
            title = `${username} - ReSource`;
          }
        } catch {
          title = 'User Profile - ReSource';
        }
      }
      else if (location.pathname.startsWith('/collector/profile/')) {
        // Fetch collector profile data
        try {
          const profileId = params.id;
          if (profileId) {
            const res = await api.get(`/collector/profile/${profileId}`);
            const name = res.data.collector?.name || res.data.collector?.username || 'Collector Profile';
            title = `${name} - ReSource`;
          }
        } catch {
          title = 'Collector Profile - ReSource';
        }
      }
      else if (location.pathname.startsWith('/delivery/')) {
        // Fetch delivery data
        try {
          const deliveryId = params.deliveryId;
          if (deliveryId) {
            const res = await api.get(`/delivery/${deliveryId}`);
            const deliveryTitle = res.data.delivery?.title || `Delivery #${deliveryId}`;
            title = `${deliveryTitle} - ReSource`;
          }
        } catch {
          title = 'Delivery Status - ReSource';
        }
      }
      else if (location.pathname.startsWith('/listing/') && location.pathname.includes('/edit')) {
        title = 'Edit Listing - ReSource';
      }
      else {
        // Default title
        title = 'ReSource - Sustainable Waste Management';
      }

      setDynamicTitle(title);
    };

    fetchDynamicTitle();
  }, [location.pathname, params.id, params.deliveryId]);

  useEffect(() => {
    if (dynamicTitle) {
      document.title = dynamicTitle;
    }
  }, [dynamicTitle]);
};
