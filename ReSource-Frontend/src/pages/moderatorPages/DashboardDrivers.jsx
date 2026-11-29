import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useMe from "../../hooks/useMe";
import api from "../../hooks/api";
import Navbar from "../../components/Navbar";
import DriverListItem from "../../components/DriverListItem";
import { useToast } from "../../contexts/ToastContext";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  FilterIcon,
  Search02Icon,
  Cancel01Icon,
  Add01Icon,
} from "@hugeicons/core-free-icons";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

function DashboardDrivers() {
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();

  const [params, setParams] = useSearchParams();
  const page = params.get("page") ? parseInt(params.get("page")) : 1;

  // ── Local state synced from URL ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(params.get("q") || "");
  const [activeFilter, setActiveFilter] = useState(params.get("active") || "");

  // ── Data ─────────────────────────────────────────────────────────────
  const [drivers, setDrivers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [visible, setVisible] = useState(false);
  const [loadingDrivers, setLoadingDrivers] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debounceRef = useRef(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  // Fetch drivers whenever URL params change
  useEffect(() => {
    if (!user?.email_verified) return;

    const fetchDrivers = async () => {
      setLoadingDrivers(true);
      try {
        const qs = new URLSearchParams();
        if (params.get("q")) qs.set("q", params.get("q"));
        if (params.get("active")) qs.set("active", params.get("active"));
        qs.set("page", String(page));

        const res = await api.get(`/driver/all?${qs.toString()}`);
        setDrivers(res.data.drivers || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: "Failed to load collectors", type: "error" });
      } finally {
        setLoadingDrivers(false);
      }
    };

    fetchDrivers();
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

  const handleStatus = (value) => {
    setActiveFilter(value);
    pushParams({ active: value });
  };

  const clearAll = () => {
    setSearchQuery("");
    setActiveFilter("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setParams(new URLSearchParams());
  };

  const hasFilters = searchQuery || activeFilter !== "";

  // ── Guards ───────────────────────────────────────────────────────────
  if (!loading && !user) {
    navigate("/");
    return null;
  }
  if (user && !["admin", "moderator"].includes(user.role)) {
    navigate("/moderator/dashboard");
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
        activeLink="collectors"
      />

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div className="dashboard__listings">
          {/* ── Heading row ── */}
          <div className="dashboard__heading-container">
            <h2 className="dashboard__heading">Collectors</h2>
            <div className="dashboard__heading-btns">
              <Tippy content="Create Collector">
                <button
                  className="btn"
                  onClick={() =>
                    navigate("/moderator/dashboard/collectors/create")
                  }
                >
                  <HugeiconsIcon
                    icon={Add01Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                  />
                </button>
              </Tippy>
            </div>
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
                  placeholder="Search by name or phone…"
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
              <div className="admin-filter-group">
                <p className="admin-filter-group__label">Status</p>
                <div className="admin-filter-group__options">
                  {STATUS_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={`admin-filter-pill${activeFilter === opt.value ? " admin-filter-pill--active" : ""}${opt.value === "true" ? " admin-filter-pill--success" : ""}${opt.value === "false" ? " admin-filter-pill--danger" : ""}`}
                      onClick={() => handleStatus(opt.value)}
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
                {activeFilter === "true" && (
                  <span className="admin-chip">
                    Active
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setActiveFilter("");
                        pushParams({ active: "" });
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
                {activeFilter === "false" && (
                  <span className="admin-chip">
                    Inactive
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setActiveFilter("");
                        pushParams({ active: "" });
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
            {!loadingDrivers && pagination && (
              <p className="admin-results-count">
                <strong>{pagination.totalCount}</strong>
                {pagination.totalCount === 1
                  ? " collector"
                  : " collectors"}{" "}
                found
              </p>
            )}
          </div>

          {/* ── List ── */}
          {loadingDrivers && <p>Loading collectors…</p>}
          {!loadingDrivers && drivers.length === 0 && (
            <p>No collectors found.</p>
          )}

          <div className="dashboard__listing-grid dashboard__recyclers-grid dashboard__users-list">
            {drivers.map((driver) => (
              <DriverListItem key={driver.driver_id} driver={driver} />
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
    </>
  );
}

export default DashboardDrivers;
