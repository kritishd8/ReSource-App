import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import useMe from "../../hooks/useMe";
import api from "../../hooks/api";
import Navbar from "../../components/Navbar";
import ProfileListItem from "../../components/ProfileListItem";
import { useToast } from "../../contexts/ToastContext";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  Search02Icon,
  Cancel01Icon,
  Add01Icon,
} from "@hugeicons/core-free-icons";

function DashboardModerators() {
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();

  const [params, setParams] = useSearchParams();
  const page = params.get("page") ? parseInt(params.get("page")) : 1;

  // ── Local state synced from URL ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(params.get("q") || "");

  // ── Data ─────────────────────────────────────────────────────────────
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [visible, setVisible] = useState(false);
  const [loadingMods, setLoadingMods] = useState(true);

  const debounceRef = useRef(null);

  useEffect(() => {
    setVisible(true);
  }, []);

  // Fetch moderators whenever URL params change
  useEffect(() => {
    if (!user?.email_verified) return;

    const fetchUsers = async () => {
      setLoadingMods(true);
      try {
        const qs = new URLSearchParams();
        if (params.get("q")) qs.set("q", params.get("q"));
        qs.set("page", String(page));

        const res = await api.get(
          `/profile/moderator-profiles?${qs.toString()}`,
        );
        setUsers(res.data.users || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: "Failed to load moderators", type: "error" });
      } finally {
        setLoadingMods(false);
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

  // ── Guards ───────────────────────────────────────────────────────────
  if (!loading && !user) {
    navigate("/");
    return null;
  }
  if (user && !["admin"].includes(user.role)) {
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
        activeLink="moderators"
      />

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div className="dashboard__listings">
          {/* ── Heading row ── */}
          <div className="dashboard__heading-container">
            <h2 className="dashboard__heading">Moderators</h2>
            <div className="dashboard__heading-btns">
              <Tippy content="Create Moderator">
                <button
                  className="btn"
                  onClick={() => navigate("/moderator/create")}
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
            {/* Search bar */}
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
            </div>

            {/* Active chips */}
            {searchQuery && (
              <div className="admin-chips">
                <span className="admin-chip">
                  "{searchQuery}"
                  <button className="admin-chip__remove" onClick={clearSearch}>
                    <HugeiconsIcon
                      icon={Cancel01Icon}
                      strokeWidth="2"
                      color="currentColor"
                      className="hugeicons-icon"
                    />
                  </button>
                </span>
                <button
                  className="admin-chip admin-chip--clear-all"
                  onClick={clearSearch}
                >
                  Clear all
                </button>
              </div>
            )}

            {/* Results count */}
            {!loadingMods && pagination && (
              <p className="admin-results-count">
                <strong>{pagination.totalCount}</strong>
                {pagination.totalCount === 1
                  ? " moderator"
                  : " moderators"}{" "}
                found
              </p>
            )}
          </div>

          {/* ── List ── */}
          {loadingMods && <p>Loading moderators…</p>}
          {!loadingMods && users.length === 0 && <p>No moderators found.</p>}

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

export default DashboardModerators;
