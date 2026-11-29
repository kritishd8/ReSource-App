import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";
import api from "../hooks/api";

import { HugeiconsIcon } from "@hugeicons/react";
import {
    Cancel01Icon,
    FilterIcon,
    Tag02Icon,
    SortingIcon,
    ArrowUp01Icon,
    ArrowDown01Icon,
} from "@hugeicons/core-free-icons";

function FilterModal({ isOpen, onClose, initialFilters = {} }) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [selectedCategories, setSelectedCategories] = useState(
        initialFilters.category_id ? initialFilters.category_id.split(",").map(Number) : []
    );
    const [minPrice, setMinPrice] = useState(initialFilters.minPrice || "");
    const [maxPrice, setMaxPrice] = useState(initialFilters.maxPrice || "");
    const [sortPrice, setSortPrice] = useState(initialFilters.sortPrice || "");

    useEffect(() => {
        if (!isOpen) return;
        api.get("/waste-categories")
            .then((res) => setCategories(res.data.categories || []))
            .catch(() => {});
    }, [isOpen]);

    // Sync if initialFilters change (e.g. reopening with existing state)
    useEffect(() => {
        setSelectedCategories(
            initialFilters.category_id
                ? initialFilters.category_id.split(",").map(Number)
                : []
        );
        setMinPrice(initialFilters.minPrice || "");
        setMaxPrice(initialFilters.maxPrice || "");
        setSortPrice(initialFilters.sortPrice || "");
    }, [isOpen]);

    if (!isOpen) return null;

    const toggleCategory = (id) => {
        setSelectedCategories((prev) =>
            prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
        );
    };

    const toggleSort = (value) => {
        setSortPrice((prev) => (prev === value ? "" : value));
    };

    const handleClear = () => {
        setSelectedCategories([]);
        setMinPrice("");
        setMaxPrice("");
        setSortPrice("");
    };

    const hasFilters =
        selectedCategories.length > 0 || minPrice || maxPrice || sortPrice;

    const handleApply = () => {
        const qs = new URLSearchParams();
        if (selectedCategories.length > 0)
            qs.set("category_id", selectedCategories.join(","));
        if (minPrice) qs.set("minPrice", minPrice);
        if (maxPrice) qs.set("maxPrice", maxPrice);
        if (sortPrice) qs.set("sortPrice", sortPrice);
        qs.set("page", "1");

        onClose();
        navigate(`/search?${qs.toString()}`);
    };

    const handleBackdropClick = (e) => {
        if (e.target === e.currentTarget) onClose();
    };

    return (
        <div className="filter-modal__backdrop" onClick={handleBackdropClick}>
            <div className="filter-modal">
                {/* Header */}
                <div className="filter-modal__header">
                    <h3 className="filter-modal__title">
                        <HugeiconsIcon
                            icon={FilterIcon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        Filter Listings
                    </h3>
                    <button className="filter-modal__close" onClick={onClose} aria-label="Close">
                        <HugeiconsIcon
                            icon={Cancel01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                    </button>
                </div>

                <hr />

                {/* Body */}
                <div className="filter-modal__body">

                    {/* Sort by price */}
                    <div className="filter-modal__section">
                        <h4 className="filter-modal__section-title">
                            <HugeiconsIcon
                                icon={SortingIcon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            Sort by Price
                        </h4>
                        <div className="filter-modal__sort-btns">
                            <button
                                className={`btn${sortPrice === "asc" ? " btn-primary" : " btn-secondary"}`}
                                onClick={() => toggleSort("asc")}
                            >
                                <HugeiconsIcon
                                    icon={ArrowUp01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                Low → High
                            </button>
                            <button
                                className={`btn${sortPrice === "desc" ? " btn-primary" : " btn-secondary"}`}
                                onClick={() => toggleSort("desc")}
                            >
                                <HugeiconsIcon
                                    icon={ArrowDown01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                High → Low
                            </button>
                        </div>
                    </div>

                    <hr />

                    {/* Price range */}
                    <div className="filter-modal__section">
                        <h4 className="filter-modal__section-title">Price Range (Rs.)</h4>
                        <div className="filter-modal__price-range">
                            <input
                                type="number"
                                placeholder="Min"
                                value={minPrice}
                                min="0"
                                onChange={(e) => setMinPrice(e.target.value)}
                                className="filter-modal__price-input"
                            />
                            <span className="filter-modal__price-sep">—</span>
                            <input
                                type="number"
                                placeholder="Max"
                                value={maxPrice}
                                min="0"
                                onChange={(e) => setMaxPrice(e.target.value)}
                                className="filter-modal__price-input"
                            />
                        </div>
                    </div>

                    <hr />

                    {/* Categories */}
                    <div className="filter-modal__section">
                        <h4 className="filter-modal__section-title">
                            <HugeiconsIcon
                                icon={Tag02Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            Categories
                            {selectedCategories.length > 0 && (
                                <span className="filter-modal__section-badge">
                                    {selectedCategories.length}
                                </span>
                            )}
                        </h4>
                        <div className="filter-modal__categories">
                            {categories.map((cat) => (
                                <label
                                    key={cat.category_id}
                                    className={`filter-modal__cat-label${
                                        selectedCategories.includes(cat.category_id)
                                            ? " filter-modal__cat-label--active"
                                            : ""
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedCategories.includes(cat.category_id)}
                                        onChange={() => toggleCategory(cat.category_id)}
                                    />
                                    {translateCategory(cat.category_name, t)}
                                </label>
                            ))}
                        </div>
                    </div>
                </div>

                <hr />

                {/* Footer */}
                <div className="filter-modal__footer">
                    <button
                        className="btn btn-secondary filter-modal__clear-btn"
                        onClick={handleClear}
                        disabled={!hasFilters}
                    >
                        Clear All
                    </button>
                    <button className="btn btn-primary filter-modal__apply-btn" onClick={handleApply}>
                        Apply Filters
                    </button>
                </div>
            </div>
        </div>
    );
}

export default FilterModal;
