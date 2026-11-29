import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import useMe from "../hooks/useMe";
import api from "../hooks/api";
import usePushNotifications from "../hooks/usePushNotifications";

import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import { useSearchParams } from "react-router-dom";
import { useToast } from "../contexts/ToastContext";
import { Link } from "react-router-dom";
import ListingCard from "../components/ListingCard";
import ProfileCard from "../components/ProfileCard";

import { formatNumber } from "../utils/formatNumber";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, ArrowLeft01Icon } from "@hugeicons/core-free-icons";

function Dashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const [resending, setResending] = useState(false);

  const [visible, setVisible] = useState(false);

  const [recyclerProfiles, setRecyclerProfiles] = useState([]);

  usePushNotifications(user, "user");

  useEffect(() => {
    setVisible(true);
  }, []);

  const [params] = useSearchParams();
  const { showToast } = useToast();

  const [listings, setListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);

  const page = params.get("page") ? parseInt(params.get("page")) : 1;
  const recyclerPage = params.get("recyclerPage")
    ? parseInt(params.get("recyclerPage"))
    : 1;

  const [pagination, setPagination] = useState(null);
  const [recyclerPagination, setRecyclerPagination] = useState(null);

  const goToPage = (newPage) => {
    navigate(`/dashboard?page=${newPage}&recyclerPage=${recyclerPage}`, { replace: true });
    // Scroll to My Listings header after navigation with navbar offset
    setTimeout(() => {
        const myListingsHeader = document.querySelector('#my-listings-section .dashboard__heading');
        if (myListingsHeader) {
            const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
            const scrollOffset = myListingsHeader.offsetTop - navbarHeight - 20;
            window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
        }
    }, 150);
  };

  const goToRecyclerPage = (newPage) => {
    navigate(`/dashboard?page=${page}&recyclerPage=${newPage}`, { replace: true });
    // Scroll to Recyclers header after navigation with navbar offset
    setTimeout(() => {
        const recyclersHeader = document.querySelector('#recyclers-section .dashboard__heading');
        if (recyclersHeader) {
            const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
            const scrollOffset = recyclersHeader.offsetTop - navbarHeight - 20;
            window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
        }
    }, 150);
  };

  useEffect(() => {
    const fetchListings = async () => {
      try {
        const res = await api.get(
          `/listings/me?page=${page}`,
        );
        setListings(res.data.listings || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: t("dashboard.toast.failedListings"), type: "error" });
      } finally {
        setLoadingListings(false);
      }
    };

    if (user?.email_verified) {
      fetchListings();
    }
  }, [user, page]);

  useEffect(() => {
    const fetchRecyclers = async () => {
      try {
        const res = await api.get(
          `/profile/recycler-profiles?page=${recyclerPage}`,
        );
        setRecyclerProfiles(res.data.recyclers || []);
        setRecyclerPagination(res.data.pagination);
      } catch {
        showToast({ message: t("dashboard.toast.failedRecyclers"), type: "error" });
      }
    };

    if (user?.email_verified) {
      fetchRecyclers();
    }
  }, [user, recyclerPage]);

  useEffect(() => {
    const verified = params.get("verified");

    if (verified === "true") {
      showToast({ message: t("dashboard.toast.emailVerified"), type: "success" });
    }
    if (verified === "expired") {
      showToast({ message: t("dashboard.toast.verificationExpired"), type: "error" });
    }
    if (verified === "invalid" || verified === "error") {
      showToast({ message: t("dashboard.toast.verificationFailed"), type: "error" });
    }
  }, []);

  // redirect to landing page if not logged in
  if (!loading && !user) {
    navigate("/");
    return null;
  }

  if (user?.role === "recycler" && user?.email_verified) {
    navigate("/recycler/onboarding");
    return null;
  }

  if (
    (user?.role === "admin" || user?.role === "moderator") &&
    user?.email_verified
  ) {
    navigate("/moderator/dashboard");
    return null;
  }

  const resendVerification = async () => {
    if (!user?.email) return;

    try {
      setResending(true);
      await api.post("/auth/resend-verification", {
        email: user.email,
      });
      showToast({ message: t("dashboard.toast.verificationResent"), type: "success" });
    } catch (err) {
      showToast({
        message: err.response?.data?.message || t("dashboard.toast.failedResend"),
        type: "error",
      });
    } finally {
      setResending(false);
    }
  };

  if (loading) return null;

  return (
    <>
      <Navbar
        variant="User"
        isAuthenticated={!!user}
        isVerified={user?.email_verified}
        logoLink="/dashboard"
      />

      {!user?.email_verified && (
        <div className="dashboard__alert">
          <p>
            {user?.role === "user" && (
              <>
                {t("dashboard.verifyAlertUser")}
                <button onClick={resendVerification} disabled={resending}>
                  {resending ? t("dashboard.sending") : t("dashboard.resendVerification")}
                </button>
              </>
            )}

            {user?.role === "recycler" && (
              <>
                {t("dashboard.verifyAlertRecycler")}
                <button onClick={resendVerification} disabled={resending}>
                  {resending ? t("dashboard.sending") : t("dashboard.resendVerification")}
                </button>
              </>
            )}
          </p>
        </div>
      )}

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div id="my-listings-section" className="dashboard__listings">
          {user?.role === "user" && user?.email_verified && (
            <h2 className="dashboard__heading">{t("dashboard.myListings")}</h2>
          )}

          {loadingListings && user?.role === "user" && user?.email_verified && (
            <p>{t("dashboard.loadingListings")}</p>
          )}

          {!loadingListings && listings.length === 0 && (
            <p>{t("dashboard.noListings")}</p>
          )}

          <div className="dashboard__listing-grid">
            {listings.map((listing) => (
              <ListingCard key={listing.listing_id} listing={listing} />
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn pagination__prev"
                disabled={!pagination.hasPrev}
                onClick={() => goToPage(pagination.page - 1)}
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  color="currentColor"
                  strokeWidth="2"
                  className="hugeicons-icon"
                />
              </button>

              <span className="pagination__page">
                <span className="pagination__page-active">
                  {formatNumber(pagination.page)}
                </span>{" "}
                /{" "}
                <span className="pagination__page-total">
                  {formatNumber(pagination.totalPages)}
                </span>
              </span>

              <button
                className="pagination-btn pagination__next"
                disabled={!pagination.hasNext}
                onClick={() => goToPage(pagination.page + 1)}
              >
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  color="currentColor"
                  strokeWidth="2"
                  className="hugeicons-icon"
                />
              </button>
            </div>
          )}

          {user?.role === "user" && user?.email_verified && (
            <h2 className="dashboard__heading">{t("dashboard.recyclers")}</h2>
          )}
          <div id="recyclers-section" className="dashboard__listing-grid dashboard__recyclers-grid">
            {recyclerProfiles.map((recycler) => (
              <ProfileCard key={recycler.user_id} profile={recycler} />
            ))}
          </div>
          {recyclerPagination && recyclerPagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="pagination-btn pagination__prev"
                disabled={!recyclerPagination.hasPrev}
                onClick={() => goToRecyclerPage(recyclerPagination.page - 1)}
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  color="currentColor"
                  strokeWidth="2"
                  className="hugeicons-icon"
                />
              </button>

              <span className="pagination__page">
                <span className="pagination__page-active">
                  {formatNumber(recyclerPagination.page)}
                </span>{" "}
                /{" "}
                <span className="pagination__page-total">
                  {formatNumber(recyclerPagination.totalPages)}
                </span>
              </span>

              <button
                className="pagination-btn pagination__next"
                disabled={!recyclerPagination.hasNext}
                onClick={() => goToRecyclerPage(recyclerPagination.page + 1)}
              >
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  color="currentColor"
                  strokeWidth="2"
                  className="hugeicons-icon"
                />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Navigation - Only for authenticated users */}
      {user && (
        <BottomNav
          variant="User"
          isAuthenticated={!!user}
          isVerified={user?.email_verified}
        />
      )}
    </>
  );
}

export default Dashboard;
