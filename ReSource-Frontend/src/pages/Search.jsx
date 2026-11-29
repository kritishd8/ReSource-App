import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../hooks/api";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import ListingCard from "../components/ListingCard";
import useMe from "../hooks/useMe";
import { useToast } from "../contexts/ToastContext";
import Back from "../components/Back";

import { formatNumber } from "../utils/formatNumber";
import { translateCategory } from "../utils/translateCategory";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Search02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  FilterIcon,
  Cancel01Icon,
  SortingIcon,
  Tag02Icon,
} from "@hugeicons/core-free-icons";

const SORT_OPTIONS = [
  { value: "asc", label: "Price ↑" },
  { value: "desc", label: "Price ↓" },
];

function Search() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();

  // ── Local state synced from URL ──────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState(params.get("q") || "");
  const [selectedCats, setSelectedCats] = useState(
    params.get("category_id")
      ? params.get("category_id").split(",").map(Number)
      : [],
  );
  const [minPrice, setMinPrice] = useState(params.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(params.get("maxPrice") || "");
  const [sortPrice, setSortPrice] = useState(params.get("sortPrice") || "");

  // ── Data ─────────────────────────────────────────────────────────────
  const [categories, setCategories] = useState([]);
  const [listings, setListings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loadingListings, setLoadingListings] = useState(true);
  const [visible, setVisible] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const page = params.get("page") ? parseInt(params.get("page")) : 1;
  const debounceRef = useRef(null);

  // ── Animation ──────────────────────────────────────────────────────
  useEffect(() => {
    setVisible(true);
  }, []);

  // ── Fetch categories once ──────────────────────────────────────────
  useEffect(() => {
    api
      .get("/waste-categories")
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  // ── Fetch listings whenever URL params change ──────────────────────
  useEffect(() => {
    const fetchListings = async () => {
      setLoadingListings(true);
      try {
        const qs = new URLSearchParams();
        if (params.get("q")) qs.set("q", params.get("q"));
        if (params.get("category_id"))
          qs.set("category_id", params.get("category_id"));
        if (params.get("minPrice")) qs.set("minPrice", params.get("minPrice"));
        if (params.get("maxPrice")) qs.set("maxPrice", params.get("maxPrice"));
        if (params.get("sortPrice"))
          qs.set("sortPrice", params.get("sortPrice"));
        qs.set("page", String(page));

        const res = await api.get(`/listings/filter?${qs.toString()}`);
        console.log(res.data);
        setListings(res.data.listings || []);
        setPagination(res.data.pagination);
      } catch {
        showToast({ message: "Failed to load listings", type: "error" });
      } finally {
        setLoadingListings(false);
      }
    };

    fetchListings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.toString()]);

  // ── Helpers ────────────────────────────────────────────────────────
  const pushParams = useCallback(
    (updates, resetPage = true) => {
      const next = new URLSearchParams(params);
      Object.entries(updates).forEach(([k, v]) => {
        if (v !== "" && v != null) next.set(k, String(v));
        else next.delete(k);
      });
      if (resetPage) next.set("page", "1");
      setParams(next, { replace: true });
    },
    [params, setParams],
  );

  const goToPage = (newPage) => {
    const next = new URLSearchParams(params);
    next.set("page", String(newPage));
    setParams(next);
  };

  // ── Handlers ───────────────────────────────────────────────────────
  const handleSearchChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      pushParams({ q: val });
    }, 400);
  };

  const clearSearch = () => {
    setSearchQuery("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    pushParams({ q: "" });
  };

  const toggleCat = (id) => {
    const next = selectedCats.includes(id)
      ? selectedCats.filter((c) => c !== id)
      : [...selectedCats, id];
    setSelectedCats(next);
    pushParams({ category_id: next.length ? next.join(",") : "" });
  };

  const handleSort = (value) => {
    const next = sortPrice === value ? "" : value;
    setSortPrice(next);
    pushParams({ sortPrice: next });
  };

  const handlePriceApply = () => pushParams({ minPrice, maxPrice });
  const handlePriceKey = (e) => {
    if (e.key === "Enter") handlePriceApply();
  };

  const clearAll = () => {
    setSearchQuery("");
    setSelectedCats([]);
    setMinPrice("");
    setMaxPrice("");
    setSortPrice("");
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setParams(new URLSearchParams());
  };

  const hasFilters =
    searchQuery ||
    selectedCats.length > 0 ||
    minPrice ||
    maxPrice ||
    sortPrice;

  // ── Auth guard ─────────────────────────────────────────────────────
  if (!loading && !user) {
    navigate("/");
    return null;
  }

  if (loading) return null;

  return (
    <>
      <Navbar
        variant="User"
        isAuthenticated={!!user}
        isVerified={user?.email_verified}
        logoLink="/dashboard"
      />

      <section
        className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}
      >
        <div className="dashboard__listings">
          <Back />
          {/* ── Heading row ── */}
          <div className="dashboard__heading-container">
            <h2 className="dashboard__heading">Browse Available Listings</h2>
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
                  placeholder="Search listings by name…"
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

              {/* Price range */}
              <div className="admin-filter-group">
                <p className="admin-filter-group__label">Price Range (Rs.)</p>
                <div className="admin-filter-group__price-row">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    min="0"
                    onChange={(e) => setMinPrice(e.target.value)}
                    onKeyDown={handlePriceKey}
                    className="admin-filter-group__price-input"
                  />
                  <span className="admin-filter-group__price-sep">—</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    min="0"
                    onChange={(e) => setMaxPrice(e.target.value)}
                    onKeyDown={handlePriceKey}
                    className="admin-filter-group__price-input"
                  />
                  <button
                    className="admin-filter-group__price-apply"
                    onClick={handlePriceApply}
                  >
                    Apply
                  </button>
                </div>
              </div>

              {/* Categories */}
              <div className="admin-filter-group">
                <p className="admin-filter-group__label">
                  <HugeiconsIcon
                    icon={Tag02Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                  />
                  Category
                </p>
                <div className="admin-filter-group__options">
                  {categories.map((cat) => (
                    <button
                      key={cat.category_id}
                      className={`admin-filter-pill${selectedCats.includes(cat.category_id) ? " admin-filter-pill--active" : ""}`}
                      onClick={() => toggleCat(cat.category_id)}
                    >
{translateCategory(cat.category_name, t)}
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
                {(minPrice || maxPrice) && (
                  <span className="admin-chip">
                    Rs. {minPrice || "0"} — {maxPrice || "∞"}
                    <button
                      className="admin-chip__remove"
                      onClick={() => {
                        setMinPrice("");
                        setMaxPrice("");
                        pushParams({ minPrice: "", maxPrice: "" });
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
                {selectedCats.map((id) => {
                  const cat = categories.find((c) => c.category_id === id);
                  return cat ? (
                    <span key={id} className="admin-chip">
                      {translateCategory(cat.category_name, t)}
                      <button
                        className="admin-chip__remove"
                        onClick={() => toggleCat(id)}
                      >
                        <HugeiconsIcon
                          icon={Cancel01Icon}
                          strokeWidth="2"
                          color="currentColor"
                          className="hugeicons-icon"
                        />
                      </button>
                    </span>
                  ) : null;
                })}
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
                <strong>{formatNumber(pagination.totalCount)}</strong>
                {pagination.totalCount === 1 ? " listing" : " listings"} found
                {params.get("q") && (
                  <span>
                    {" for "}
                    <strong>"{params.get("q")}"</strong>
                  </span>
                )}
              </p>
            )}
          </div>

          {/* ── Grid ── */}
          {loadingListings && <p>Loading listings…</p>}
          {!loadingListings && listings.length === 0 && (
            <p>No listings found.</p>
          )}

          <div
            className={`dashboard__listing-grid${loadingListings ? " loading-dim" : ""}`}
          >
            {listings.map((listing) => (
              <ListingCard key={listing.listing_id} listing={listing} />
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
                  {formatNumber(pagination.page)}
                </span>
                {" / "}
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

export default Search;
