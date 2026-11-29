import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import useMe from "../hooks/useMe";
import api from "../hooks/api";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import { useToast } from "../contexts/ToastContext";
import ListingCard from "../components/ListingCard";

import { formatNumber } from "../utils/formatNumber";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowLeft01Icon,
  FilterIcon,
  Search02Icon,
} from "@hugeicons/core-free-icons";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import FilterModal from "../components/FilterModal";

function RecyclerDashboard() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();
  const [params] = useSearchParams();

  const page = params.get("page") ? parseInt(params.get("page")) : 1;
  const boughtPage = params.get("boughtPage") ? parseInt(params.get("boughtPage")) : 1;
  const [pagination, setPagination] = useState(null);
  const [boughtPagination, setBoughtPagination] = useState(null);

  const goToPage = (newPage) => {
    navigate(`/recycler/dashboard?page=${newPage}&boughtPage=${boughtPage}`, { replace: true });
    // Scroll to available listings header after navigation with navbar offset
    setTimeout(() => {
        const listingsHeader = document.querySelector('#available-listings-section .dashboard__heading');
        if (listingsHeader) {
            const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
            const scrollOffset = listingsHeader.offsetTop - navbarHeight - 20;
            window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
        }
    }, 150);
  };

  const goToBoughtPage = (newPage) => {
    navigate(`/recycler/dashboard?page=${page}&boughtPage=${newPage}`, { replace: true });
    // Scroll to bought listings header after navigation with navbar offset
    setTimeout(() => {
        const boughtHeader = document.querySelector('#bought-listings-section .dashboard__heading');
        if (boughtHeader) {
            const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
            const scrollOffset = boughtHeader.offsetTop - navbarHeight - 20;
            window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
        }
    }, 150);
  };

  const [visible, setVisible] = useState(false);
  const [listings, setListings] = useState([]);
  const [boughtListings, setBoughtListings] = useState([]);
  const [loadingListings, setLoadingListings] = useState(true);
  const [loadingBought, setLoadingBought] = useState(true);
  const [resending, setResending] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);

  const [isRecyclerNull, setIsRecyclerNull] = useState(false);
  const [checkedRecycler, setCheckedRecycler] = useState(false);

  /* animation */
  useEffect(() => {
    setVisible(true);
  }, []);

  /* fetch recycler profile ONCE */
  useEffect(() => {
    api
      .get("/recycler/me")
      .then((res) => {
        if (res.data === null) {
          setIsRecyclerNull(true);
        }
      })
      .catch((err) => {
        console.log("/me error:", err);
      })
      .finally(() => setCheckedRecycler(true));
  }, []);

  useEffect(() => {
    if (loading || !checkedRecycler) return;

    // not logged in
    if (!user) {
      navigate("/");
      return;
    }

    // wrong role
    if (user?.role !== "recycler") {
      navigate("/dashboard");
      return;
    }

    // verified but no recycler profile → onboarding
    if (user.email_verified && isRecyclerNull) {
      navigate("/recycler/onboarding");
    }
  }, [user, loading, checkedRecycler, isRecyclerNull, navigate]);

  /* fetch available listings */
  useEffect(() => {
    const fetchListings = async () => {
      try {
        const categoryIds = user.recyclerProfile.accepted_categories
          .map((c) => c.category_id)
          .join(",");
        const res = await api.get(
          `/listings/filter?category_id=${categoryIds}&page=${page}`,
        );
        setListings(res.data.listings || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: t("dashboard.toast.failedListings"), type: "error" });
      } finally {
        setLoadingListings(false);
      }
    };

    if (user?.email_verified && !isRecyclerNull) {
      setLoadingListings(true);
      fetchListings();
    } else {
      setLoadingListings(false);
    }
  }, [user, isRecyclerNull, page]);

  /* fetch bought listings */
  useEffect(() => {
    const fetchBought = async () => {
      try {
        const res = await api.get(`/listings/bought?page=${boughtPage}`);
        setBoughtListings(res.data.listings || []);
        setBoughtPagination(res.data.pagination);
      } catch {
        showToast({ message: t("dashboard.toast.failedBought"), type: "error" });
      } finally {
        setLoadingBought(false);
      }
    };

    if (user?.email_verified && !isRecyclerNull) {
      setLoadingBought(true);
      fetchBought();
    }
  }, [user, isRecyclerNull, boughtPage]);

  /* email verification toast */
  useEffect(() => {
    const verified = params.get("verified");

    if (verified === "true") {
      showToast({ message: t("dashboard.toast.emailVerified"), type: "success" });
    } else if (verified === "expired") {
      showToast({ message: t("dashboard.toast.verificationExpired"), type: "error" });
    } else if (verified === "invalid" || verified === "error") {
      showToast({ message: t("dashboard.toast.verificationFailed"), type: "error" });
    }
  }, []);

  const resendVerification = async () => {
    if (!user?.email) return;

    try {
      setResending(true);
      await api.post("/auth/resend-verification", { email: user.email });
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

  if (loading || !checkedRecycler) return null;

  return (
    <>
      <Navbar
        variant="User"
        isAuthenticated={!!user}
        isVerified={user?.email_verified}
        logoLink="/recycler/dashboard"
      />

      {/* EMAIL NOT VERIFIED */}
      {!user?.email_verified && (
        <div className="dashboard__alert">
          <p>
            {t("dashboard.verifyRecyclerAlert")}
            <button onClick={resendVerification} disabled={resending}>
              {resending ? t("dashboard.sending") : t("dashboard.resendVerification")}
            </button>
          </p>
        </div>
      )}

      {/* VERIFIED + RECYCLER EXISTS */}
      {user?.email_verified && !isRecyclerNull && (
        <section
          className={`smooth-appear ${
            visible ? "show dashboard__content" : "dashboard__content"
          }`}
        >
          {/* AVAILABLE LISTINGS */}
          <div id="available-listings-section" className="dashboard__listings">
            <div className="dashboard__heading-container">
              <h2 className="dashboard__heading">{t("dashboard.availableListings")}</h2>
              <div className="dashboard__heading-btns">
                <Tippy content={t("dashboard.browseListings")}>
                  <button className="btn" onClick={() => navigate("/search")}>
                    <HugeiconsIcon
                      icon={Search02Icon}
                      color="currentColor"
                      strokeWidth="2"
                      className="hugeicons-icon"
                    />
                  </button>
                </Tippy>
                <Tippy content={t("dashboard.filterListings")}>
                  <button className="btn" onClick={() => setFilterOpen(true)}>
                    <HugeiconsIcon
                      icon={FilterIcon}
                      color="currentColor"
                      strokeWidth="2"
                      className="hugeicons-icon"
                    />
                  </button>
                </Tippy>
              </div>
            </div>

            {loadingListings && <p>{t("dashboard.loadingListings")}</p>}
            {!loadingListings && listings.length === 0 && (
              <p>{t("dashboard.noAvailableListings")}</p>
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

            <div className="dashboard__heading-container">
              <h2 className="dashboard__heading">{t("dashboard.boughtByMe")}</h2>
            </div>

            {loadingBought && <p>{t("dashboard.loadingBought")}</p>}
            {!loadingBought && boughtListings.length === 0 && (
              <p>{t("dashboard.noBoughtListings")}</p>
            )}

            <div id="bought-listings-section" className="dashboard__listing-grid">
              {boughtListings.map((listing) => (
                <ListingCard key={listing.listing_id} listing={listing} />
              ))}
            </div>

            {boughtPagination && boughtPagination.totalPages > 1 && (
              <div className="pagination">
                <button
                  className="pagination-btn pagination__prev"
                  disabled={!boughtPagination.hasPrev}
                  onClick={() => goToBoughtPage(boughtPagination.page - 1)}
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
                    {formatNumber(boughtPagination.page)}
                  </span>{" "}
                  /{" "}
                  <span className="pagination__page-total">
                    {formatNumber(boughtPagination.totalPages)}
                  </span>
                </span>

                <button
                  className="pagination-btn pagination__next"
                  disabled={!boughtPagination.hasNext}
                  onClick={() => goToBoughtPage(boughtPagination.page + 1)}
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
      )}

      <FilterModal isOpen={filterOpen} onClose={() => setFilterOpen(false)} />

      {/* Bottom Navigation - Only for authenticated users */}
      {user && user.role === "recycler" && (
        <BottomNav
          variant="User"
          isAuthenticated={!!user}
          isVerified={user?.email_verified}
        />
      )}
    </>
  );
}

export default RecyclerDashboard;
