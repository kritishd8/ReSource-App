import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useMe from "../../hooks/useMe";
import api from "../../hooks/api";
import Navbar from "../../components/Navbar";
import UnassignedListingCard from "../../components/UnassignedListingCard";
import AssignDriverModal from "../../components/AssignDriverModal";
import { useToast } from "../../contexts/ToastContext";
import { useConfirm } from "../../contexts/ConfirmContext";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowLeft01Icon,
  Search02Icon,
  Cancel01Icon,
  Refresh03Icon,
  DeliveryTruck01Icon,
  FilterIcon,
  SortingIcon,
} from "@hugeicons/core-free-icons";

const SORT_OPTIONS = [
  { value: "asc", label: "Price ↑" },
  { value: "desc", label: "Price ↓" },
];

function DashboardUnassignedListings() {
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();
  const { confirm } = useConfirm();

  const [params, setParams] = useSearchParams();
  const page = params.get("page") ? parseInt(params.get("page")) : 1;

  // ── Local state synced from URL ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(params.get("q") || "");
  const [sortPrice, setSortPrice] = useState(params.get("sortPrice") || "");

  // ── Data ─────────────────────────────────────────────────────────────
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loadingListings, setLoadingListings] = useState(true);
  const [visible, setVisible] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [reassigningListing, setReassigningListing] = useState(null);
  const [assigningListing, setAssigningListing] = useState(null);
  const [showAssignModal, setShowAssignModal] = useState(null);

  const debounceRef = useRef(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  // Fetch listings whenever URL params change
  useEffect(() => {
    if (!user) return;
    const fetchListings = async () => {
      setLoadingListings(true);
      try {
        const qs = new URLSearchParams();
        if (params.get("q")) qs.set("q", params.get("q"));
        if (params.get("sortPrice")) qs.set("sortPrice", params.get("sortPrice"));
        qs.set("page", String(page));

        const res = await api.get(`/admin/unassigned-listings?${qs.toString()}`);
        setListings(res.data.listings || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: "Failed to load unassigned listings", type: "error" });
      } finally {
        setLoadingListings(false);
      }
    };
    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, params.toString()]);

  // ── Helpers ──────────────────────────────────────────────────────────
  const pushParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(params);
    Object.entries(updates).forEach(([k, v]) => {
      if (v !== "" && v != null) next.set(k, String(v));
      else next.delete(k);
    });
    if (resetPage) next.set("page", "1");
    setParams(next, { replace: true });
  };

  const goToPage = (newPage) => {
    const next = new URLSearchParams(params);
    next.set("page", String(newPage));
    setParams(next);
  };

  // ── Handlers ─────────────────────────────────────────────────────────
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => pushParams({ q: val }), 400);
  };

  const clearSearch = () => {
    setSearchQuery("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    pushParams({ q: "" });
  };

  const handleSort = (value) => {
    const next = sortPrice === value ? "" : value;
    setSortPrice(next);
    pushParams({ sortPrice: next });
  };

  const clearAll = () => {
    setSearchQuery("");
    setSortPrice("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setParams(new URLSearchParams());
  };

  const reRequestPickup = async (listingId) => {
    const confirmed = await confirm({
      title: "Re-request Pickup",
      message: "Are you sure you want to re-request pickup for this listing? This will send the request to all available drivers again.",
      type: "normal",
    });

    if (!confirmed) return;

    setReassigningListing(listingId);
    try {
      await api.post(`/admin/re-request-pickup/${listingId}`);
      showToast({
        message: "Pickup re-requested successfully! Drivers are being notified.",
        type: "success",
      });
      
      // Remove the listing from the current view since it's now being processed
      setListings(prev => prev.filter(listing => listing.listing_id !== listingId));
    } catch (err) {
      console.error(err);
      showToast({
        message: err?.response?.data?.message || "Failed to re-request pickup",
        type: "error",
      });
    } finally {
      setReassigningListing(null);
    }
  };

  const assignManually = async (listingId) => {
    setShowAssignModal(listingId);
  };

  const handleAssignDriver = async (driverId) => {
    const confirmed = await confirm({
      title: "Assign Driver",
      message: "Are you sure you want to assign this driver to the listing?",
      type: "normal",
    });

    if (!confirmed) return false;

    const listingId = showAssignModal;
    setAssigningListing(listingId);
    try {
      await api.post(`/admin/assign-driver/${listingId}`, { driver_id: driverId });
      showToast({ message: "Driver assigned successfully!", type: "success" });
      setListings(prev => prev.filter(l => l.listing_id !== listingId));
      setShowAssignModal(null);
      return true;
    } catch (err) {
      showToast({
        message: err?.response?.data?.message || "Failed to assign driver",
        type: "error",
      });
      return false;
    } finally {
      setAssigningListing(null);
    }
  };

  const hasFilters = searchQuery || sortPrice;

  // ── Guards ───────────────────────────────────────────────────────────
  if (!loading && !user) {
    navigate("/");
    return null;
  }
  if (user && !["admin", "moderator"].includes(user.role)) {
    navigate("/dashboard");
    return null;
  }
  if (loading) return null;

  return (
    <>
      <Navbar
        variant="Moderator"
        isAuthenticated={!!user}
        isVerified={user?.email_verified}
        logoLink="/moderator/dashboard"
        activeLink="unassigned"
      />

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div className="dashboard__listings">
          {/* ── Heading row ── */}
          <div className="dashboard__heading-container">
            <h2 className="dashboard__heading">Unassigned Listings</h2>
          </div>

          {/* ── Controls ── */}
          <div className="admin-controls">
            {/* Search bar + mobile filter toggle */}
            <div className="admin-controls__top-row">
              <div className="admin-search-bar">
                <HugeiconsIcon
                  icon={Search02Icon}
                  color="currentColor"
                  strokeWidth="2"
                  className="admin-search-bar__icon hugeicons-icon"
                />
                <input
                  type="text"
                  placeholder="Search listings by title…"
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="admin-search-bar__input"
                />
                {searchQuery && (
                  <button
                    className="admin-search-bar__clear"
                    onClick={clearSearch}
                  >
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      color="currentColor"
                      strokeWidth="2"
                      className="hugeicons-icon"
                    />
                  </button>
                )}
              </div>
              {/* Mobile only — desktop always shows the panel below */}
              <button
                className={`admin-filter-toggle${filtersOpen ? " admin-filter-toggle--active" : ""}`}
                onClick={() => setFiltersOpen((p) => !p)}
              >
                <HugeiconsIcon
                  icon={FilterIcon}
                  color="currentColor"
                  strokeWidth="2"
                  className="hugeicons-icon"
                />
                {filtersOpen ? "Hide Filters" : "Filters"}
                {hasFilters && <span className="admin-filter-dot" />}
              </button>
            </div>

            {/* Filter panel — always visible on desktop, toggled on mobile */}
            <div
              className={`admin-filter-panel${filtersOpen ? " admin-filter-panel--open" : ""}`}
            >
              {/* Sort */}
              <div className="admin-filter-group">
                <p className="admin-filter-group__label">
                  <HugeiconsIcon
                    icon={SortingIcon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                  />
                  Sort by Price
                </p>
                <div className="admin-filter-group__options">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={`admin-filter-pill${sortPrice === opt.value ? " admin-filter-pill--active" : ""}`}
                      onClick={() => handleSort(opt.value)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active chips */}
            {hasFilters && (
              <div className="admin-chips">
                {searchQuery && (
                  <span className="admin-chip">
                    "{searchQuery}"
                    <button
                      className="admin-chip__remove"
                      onClick={clearSearch}
                    >
                      <HugeiconsIcon
                        icon={Cancel01Icon}
                        strokeWidth="2"
                        color="currentColor"
                        className="hugeicons-icon"
                      />
                    </button>
                  </span>
                )}
                {sortPrice && (
                  <span className="admin-chip">
                    {sortPrice === "asc" ? "Price ↑" : "Price ↓"}
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setSortPrice("");
                        pushParams({ sortPrice: "" });
                      }}
                    >
                      <HugeiconsIcon
                        icon={Cancel01Icon}
                        strokeWidth="2"
                        color="currentColor"
                        className="hugeicons-icon"
                      />
                    </button>
                  </span>
                )}
                <button
                  className="admin-chip admin-chip--clear-all"
                  onClick={clearAll}
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Results count */}
            {!loadingListings && pagination && (
              <p className="admin-results-count">
                <strong>{pagination.totalCount}</strong>
                {pagination.totalCount === 1 ? " unassigned listing" : " unassigned listings"} found
              </p>
            )}
          </div>

          {/* ── Grid ── */}
          {loadingListings && <p>Loading unassigned listings…</p>}
          {!loadingListings && listings.length === 0 && (
            <p>No unassigned listings found.</p>
          )}

          <div
            className={`dashboard__listing-grid${loadingListings ? " loading-dim" : ""}`}
          >
            {listings.map((listing) => (
              <UnassignedListingCard 
                key={listing.listing_id} 
                listing={listing}
                onReRequest={reRequestPickup}
                isReassigning={reassigningListing === listing.listing_id}
                onAssignManually={assignManually}
                isAssigning={assigningListing === listing.listing_id}
              />
            ))}
          </div>

          {/* ── Pagination ── */}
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
                  {pagination.page}
                </span>
                {" / "}
                <span className="pagination__page-total">
                  {pagination.totalPages}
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
        </div>
      </section>

      {showAssignModal && (
        <AssignDriverModal
          listingId={showAssignModal}
          onClose={() => setShowAssignModal(null)}
          onAssign={handleAssignDriver}
        />
      )}
    </>
  );
}

export default DashboardUnassignedListings;
