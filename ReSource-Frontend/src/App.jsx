import { Routes, Route } from "react-router-dom";
import { Suspense, lazy } from "react";
import './i18n/config';

// import Landing from "./pages/Landing";
const Landing = lazy(() => import("./pages/Landing"));

// import Login from "./pages/Login";
const Login = lazy(() => import("./pages/Login"));

// import Signup from "./pages/Signup";
const Signup = lazy(() => import("./pages/Signup"));

// import RoleSelect from "./pages/RoleSelect";
const RoleSelect = lazy(() => import("./pages/RoleSelect"));

// import DriverProfile from "./pages/DriverProfile";
const DriverProfile = lazy(() => import("./pages/DriverProfile"));

// import Dashboard from "./pages/Dashboard";
const Dashboard = lazy(() => import("./pages/Dashboard"));

// import Profile from "./pages/Profile";
const Profile = lazy(() => import("./pages/Profile"));

// import EditProfile from "./pages/EditProfile";
const EditProfile = lazy(() => import("./pages/EditProfile"));

// import ForgotPassword from "./pages/ForgotPassword";
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));

// import ResetPassword from "./pages/ResetPassword";
const ResetPassword = lazy(() => import("./pages/ResetPassword"));

// import WasteListingView from "./pages/WasteListingView";
const WasteListingView = lazy(() => import("./pages/WasteListingView"));

// import CreateListing from "./pages/CreateListing";
const CreateListing = lazy(() => import("./pages/CreateListing"));

// import EditListing from "./pages/EditListing";
const EditListing = lazy(() => import("./pages/EditListing"));

// import RecyclerOnboarding from "./pages/RecyclerOnboarding";
const RecyclerOnboarding = lazy(() => import("./pages/RecyclerOnboarding"));

// import RecyclerDashboard from "./pages/RecyclerDashboard";
const RecyclerDashboard = lazy(() => import("./pages/RecyclerDashboard"));

// import DeliveryStatus from "./pages/DeliveryStatus";
const DeliveryStatus = lazy(() => import("./pages/DeliveryStatus"));

// import ImpactLeaderboard from "./pages/ImpactLeaderboard";
const ImpactLeaderboard = lazy(() => import("./pages/ImpactLeaderboard"));

// import Search from "./pages/Search";
const Search = lazy(() => import("./pages/Search"));

// Admin and Moderator pages
// import DashboardRecyclers from "./pages/moderatorPages/DashboardRecyclers";
const DashboardRecyclers = lazy(
  () => import("./pages/moderatorPages/DashboardRecyclers"),
);

// import DashboardUsers from "./pages/moderatorPages/DashboardUsers";
const DashboardUsers = lazy(
  () => import("./pages/moderatorPages/DashboardUsers"),
);

// import DashboardListings from "./pages/moderatorPages/DashboardListings";
const DashboardListings = lazy(
  () => import("./pages/moderatorPages/DashboardListings"),
);

// import DashboardModerators from "./pages/moderatorPages/DashboardModerators";
const DashboardModerators = lazy(
  () => import("./pages/moderatorPages/DashboardModerators"),
);

// import DashboardDrivers from "./pages/moderatorPages/DashboardDrivers";
const DashboardDrivers = lazy(
  () => import("./pages/moderatorPages/DashboardDrivers"),
);

// import DashboardUnassignedListings from "./pages/moderatorPages/DashboardUnassignedListings";
const DashboardUnassignedListings = lazy(
  () => import("./pages/moderatorPages/DashboardUnassignedListings"),
);

// import CreateModerator from "./pages/moderatorPages/CreateModerator";
const CreateModerator = lazy(
  () => import("./pages/moderatorPages/CreateModerator"),
);

// import CreateDriver from "./pages/moderatorPages/CreateDriver";
const CreateDriver = lazy(() => import("./pages/moderatorPages/CreateDriver"));

// import AddWasteCategory from "./pages/moderatorPages/AddWasteCategory";
const AddWasteCategory = lazy(() => import("./pages/moderatorPages/AddWasteCategory"));

//? Protectors
import RecyclerOnly from "./contexts/RecyclerOnly";
import UserOnly from "./contexts/UserOnly";
import {
  ModeratorOrAdminOnly,
  AdminOnly,
  ModeratorOnly,
} from "./contexts/ModeratorOrAdminOnly";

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
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        <Route path="/signup/role" element={<RoleSelect />} />

        <Route path="/profile/:id" element={<Profile />} />
        <Route path="/profile/" element={<Profile />} />

        <Route path="/profile/edit" element={<EditProfile />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        <Route path="/listing/:id" element={<WasteListingView />} />

        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/search" element={<Search />} />

        {/* <Route path="/collector/login" element={<DriverLogin />} />
      <Route path="/collector/signup" element={<DriverSignup />} /> */}
        {/* <Route path="/collector" element={<DriverLanding />} />
      <Route path="/collector/dashboard" element={<DriverDashboard />} />
      <Route path="/collector/delivery/:deliveryId" element={<DriverDeliveryStatus />} /> */}
        <Route path="/collector/profile/:id" element={<DriverProfile />} />
        {/* <Route path="/collector/profile/edit" element={<DriverEditProfile />} />
      <Route path="/collector/forgot-password" element={<DriverForgotPassword />} />
      <Route path="/collector/reset-password" element={<DriverResetPassword />} /> */}

        <Route path="/delivery/:deliveryId" element={<DeliveryStatus />} />

        <Route path="/leaderboard" element={<ImpactLeaderboard />} />

        {/* Protected for User only */}
        <Route
          path="/listing/:id/edit"
          element={
            <UserOnly>
              <EditListing />
            </UserOnly>
          }
        />
        <Route
          path="/listing/create"
          element={
            <UserOnly>
              <CreateListing />
            </UserOnly>
          }
        />

        {/* Protected for Recycler only */}
        <Route
          path="/recycler/onboarding"
          element={
            <RecyclerOnly>
              <RecyclerOnboarding />
            </RecyclerOnly>
          }
        />
        <Route
          path="/recycler/dashboard"
          element={
            <RecyclerOnly>
              <RecyclerDashboard />
            </RecyclerOnly>
          }
        />

        {/* Protected for Moderators and Admins only */}
        <Route
          path="moderator/dashboard/recyclers"
          element={
            <ModeratorOrAdminOnly>
              <DashboardRecyclers />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/users"
          element={
            <ModeratorOrAdminOnly>
              <DashboardUsers />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/"
          element={
            <ModeratorOrAdminOnly>
              <DashboardListings />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/listings"
          element={
            <ModeratorOrAdminOnly>
              <DashboardListings />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/unassigned"
          element={
            <ModeratorOrAdminOnly>
              <DashboardUnassignedListings />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/collectors"
          element={
            <ModeratorOrAdminOnly>
              <DashboardDrivers />
            </ModeratorOrAdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/collectors/create"
          element={
            <ModeratorOrAdminOnly>
              <CreateDriver />
            </ModeratorOrAdminOnly>
          }
        />

        {/* ADMIN Only */}
        <Route
          path="moderator/dashboard/moderators"
          element={
            <AdminOnly>
              <DashboardModerators />
            </AdminOnly>
          }
        />
        <Route
          path="moderator/create"
          element={
            <AdminOnly>
              <CreateModerator />
            </AdminOnly>
          }
        />
        <Route
          path="moderator/dashboard/categories"
          element={
            <AdminOnly>
              <AddWasteCategory />
            </AdminOnly>
          }
        />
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

export default App;
