import { useEffect, useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import api from './api';

const pageTitles = {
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
      else if (location.pathname.startsWith('/profile/') && location.pathname !== '/profile/edit') {
        // Fetch profile data
        try {
          const profileId = params.id;
          if (profileId) {
            const res = await api.get(`/profile/${profileId}`);
            const name = res.data.user?.name || res.data.user?.username || 'Collector Profile';
            title = `${name} - ReSource Collector`;
          }
        } catch {
          title = 'Collector Profile - ReSource Collector';
        }
      }
      else if (location.pathname.startsWith('/delivery/')) {
        // Fetch delivery data
        try {
          const deliveryId = params.deliveryId;
          if (deliveryId) {
            const res = await api.get(`/delivery/${deliveryId}`);
            const deliveryTitle = res.data.delivery?.title || `Delivery #${deliveryId}`;
            title = `${deliveryTitle} - ReSource Collector`;
          }
        } catch {
          title = 'Delivery Status - ReSource Collector';
        }
      }
      else {
        // Default title
        title = 'ReSource Collector - Waste Management';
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
