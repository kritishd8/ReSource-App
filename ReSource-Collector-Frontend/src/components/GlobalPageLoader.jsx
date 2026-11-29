import { useLoading } from '../contexts/LoadingContext';
import PageLoader from './PageLoader';

const GlobalPageLoader = ({ children }) => {
  const { isGlobalLoading } = useLoading();

  return (
    <>
      {children}
      {isGlobalLoading && <PageLoader />}
    </>
  );
};

export default GlobalPageLoader;
