import { Route, Routes } from 'react-router-dom'
import { Suspense, lazy } from "react";
import './i18n/config';

// import Landing from "./pages/Landing";
const Landing = lazy(()=> import("./pages/Landing"));

// import Login from "./pages/Login";
const Login = lazy(()=> import("./pages/Login"));

// import Signup from './pages/Signup';
const Signup = lazy(()=>import("./pages/Signup"));

const ForgotPassword = lazy(()=> import("./pages/ForgotPassword"));
const ResetPassword = lazy(()=> import("./pages/ResetPassword"));

const Dashboard = lazy(()=> import("./pages/Dashboard"));
const History = lazy(()=> import("./pages/History"));
const Earnings = lazy(()=> import("./pages/Earnings"));

const Profile = lazy(()=> import("./pages/Profile"));
const EditProfile = lazy(()=> import("./pages/EditProfile"));

const DeliveryStatus = lazy(()=> import("./pages/DeliveryStatus"));

import PageLoader from "./components/PageLoader";
import { LoadingProvider } from "./contexts/LoadingContext";
import { DocumentTitleProvider } from "./contexts/DocumentTitleContext";
import GlobalPageLoader from "./components/GlobalPageLoader";
import { useNavigationLoading } from "./hooks/useNavigationLoading";

function AppContent() {
  useNavigationLoading();
  
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path='/' element={<Landing />} />

        <Route path='/login' element={<Login />} />
        <Route path='/signup' element={<Signup />} />

        <Route path='/forgot-password' element={<ForgotPassword />} />
        <Route path='/reset-password' element={<ResetPassword />} />

        <Route path='/dashboard' element={<Dashboard />} />
        <Route path='/history' element={<History />} />
        <Route path='/earnings' element={<Earnings />} />

        <Route path='/profile/:id' element={<Profile />} />
        <Route path='/profile/edit' element={<EditProfile />} />

        <Route path='/delivery/:deliveryId' element={<DeliveryStatus />} />
      </Routes>
    </Suspense>
  );
}

function App() {
  return (
    <LoadingProvider>
      <DocumentTitleProvider>
        <GlobalPageLoader>
          <AppContent />
        </GlobalPageLoader>
      </DocumentTitleProvider>
    </LoadingProvider>
  );
}

export default App
