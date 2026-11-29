import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useLoading } from '../contexts/LoadingContext';

export const useNavigationLoading = () => {
  const { setLoading } = useLoading();
  const location = useLocation();

  useEffect(() => {
    // Show loading when route changes
    setLoading('navigation', true);
    
    // Hide loading after a short delay to allow content to start rendering
    const timer = setTimeout(() => {
      setLoading('navigation', false);
    }, 300);

    return () => {
      clearTimeout(timer);
      setLoading('navigation', false);
    };
  }, [location.pathname, setLoading]);
};

export default useNavigationLoading;
