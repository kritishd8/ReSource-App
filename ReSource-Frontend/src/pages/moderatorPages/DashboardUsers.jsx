import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useMe from "../../hooks/useMe";
import api from "../../hooks/api";
import Navbar from "../../components/Navbar";
import ProfileListItem from "../../components/ProfileListItem";
import { useToast } from "../../contexts/ToastContext";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  FilterIcon,
  Search02Icon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons";

const STATUS_OPTIONS = [
  { value: "", label: "All" },
  { value: "false", label: "Active" },
  { value: "true", label: "Suspended" },
];

function DashboardUsers() {
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();

  const [params, setParams] = useSearchParams();
  const page = params.get("page") ? parseInt(params.get("page")) : 1;

  // ── Local state synced from URL ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(params.get("q") || "");
  const [suspended, setSuspended] = useState(params.get("suspended") || "");

  // ── Data ─────────────────────────────────────────────────────────────
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [visible, setVisible] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const debounceRef = useRef(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  // Fetch users whenever URL params change
  useEffect(() => {
    if (!user?.email_verified) return;

    const fetchUsers = async () => {
      setLoadingUsers(true);
      try {
        const qs = new URLSearchParams();
        if (params.get("q")) qs.set("q", params.get("q"));
        if (params.get("suspended"))
          qs.set("suspended", params.get("suspended"));
        qs.set("page", String(page));

        const res = await api.get(`/profile/user-profiles?${qs.toString()}`);
        setUsers(res.data.users || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: "Failed to load users", type: "error" });
      } finally {
        setLoadingUsers(false);
      }
    };

    fetchUsers();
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
    setSuspended(value);
    pushParams({ suspended: value });
  };

  const clearAll = () => {
    setSearchQuery("");
    setSuspended("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setParams(new URLSearchParams());
  };

  const hasFilters = searchQuery || suspended !== "";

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
        activeLink="users"
      />

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div className="dashboard__listings">
          {/* ── Heading row ── */}
          <div className="dashboard__heading-container">
            <h2 className="dashboard__heading">Users</h2>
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
                  placeholder="Search by name or email…"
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
                      className={`admin-filter-pill${suspended === opt.value ? " admin-filter-pill--active" : ""}${opt.value === "true" ? " admin-filter-pill--danger" : ""}${opt.value === "false" ? " admin-filter-pill--success" : ""}`}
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
                {suspended === "true" && (
                  <span className="admin-chip">
                    Suspended
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setSuspended("");
                        pushParams({ suspended: "" });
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
                {suspended === "false" && (
                  <span className="admin-chip">
                    Active
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setSuspended("");
                        pushParams({ suspended: "" });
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
            {!loadingUsers && pagination && (
              <p className="admin-results-count">
                <strong>{pagination.totalCount}</strong>
                {pagination.totalCount === 1 ? " user" : " users"} found
              </p>
            )}
          </div>

          {/* ── List ── */}
          {loadingUsers && <p>Loading users…</p>}
          {!loadingUsers && users.length === 0 && <p>No users found.</p>}

          <div className="dashboard__listing-grid dashboard__recyclers-grid dashboard__users-list">
            {users.map((userProfile) => (
              <ProfileListItem
                key={userProfile.user_id}
                profile={userProfile}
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
    </>
  );
}

export default DashboardUsers;
