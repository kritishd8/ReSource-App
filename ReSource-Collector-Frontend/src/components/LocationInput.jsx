import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { HugeiconsIcon } from '@hugeicons/react';
import { Gps01Icon } from '@hugeicons/core-free-icons';

export default function LocationInput({ value, onChange, placeholder, error }) {
    const { t } = useTranslation();
    const [searchQuery, setSearchQuery] = useState(value?.split(",") || "");
    const [searchResults, setSearchResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const wrapperRef = useRef();
    const debounceRef = useRef();
    const [currentLocationLoading, setCurrentLocationLoading] = useState(false);

    useEffect(() => {
        if (value) {
            try {
                const parsed = JSON.parse(value);
                setSearchQuery(parsed.name || "");
            } catch {
                setSearchQuery(value);
            }
        }
    }, [value]);

    // close dropdown if clicked outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
                setSearchResults([]);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const searchLocation = async (query) => {
        if (!query) return setSearchResults([]);
        try {
            setLoading(true);
            const res = await fetch(
                `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=5&countrycodes=NP`
            );
            const data = await res.json();
            setSearchResults(data);
        } catch (err) {
            console.error("Location search failed", err);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = (query) => {
        setSearchQuery(query);
        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            searchLocation(query);
        }, 400); // 400ms debounce
    };

    const handleSelect = (place) => {
        const newValue = JSON.stringify({
            name: place.display_name,
            lat: place.lat,
            lon: place.lon,
        });

        setSearchQuery(place.display_name);
        setSearchResults([]);
        onChange(newValue);
    };

    const handleUseCurrentLocation = () => {
        if (!navigator.geolocation) return alert("Geolocation not supported");

        setCurrentLocationLoading(true);

        navigator.geolocation.getCurrentPosition(
            async (pos) => {
                const lat = pos.coords.latitude;
                const lon = pos.coords.longitude;

                try {
                    const res = await fetch(
                        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}`
                    );
                    const data = await res.json();
                    const displayName = data.display_name || "Unknown Location";
                    const newValue = JSON.stringify({
                        name: displayName,
                        lat: lat,
                        lon: lon,
                    });
                    setCurrentLocationLoading(false);
                    setSearchQuery(displayName);
                    onChange(newValue);
                    setSearchResults([]);
                } catch (err) {
                    console.error("Reverse geocoding failed", err);
                    const newValue = `Unknown Location, ${lat}, ${lon}`;
                    setSearchQuery("Unknown Location");
                    onChange(newValue);
                }
            },
            (err) => alert("Unable to get location: " + err.message)
        );
    };

    return (
        <div className="location-input-wrapper" ref={wrapperRef}>
            <div className="location-input-controls">
                <input
                    type="text"
                    value={searchQuery}
                    placeholder={placeholder || t("location.searchLocation")}
                    onChange={(e) => handleSearch(e.target.value)}
                    className={error ? "error" : ""}
                />
                {loading && <p className="location-loading">{t("location.searching")}</p>}
                {searchResults.length > 0 && (
                    <ul className="location-results">
                        {searchResults.map((place, idx) => (
                            <li key={idx} onClick={() => handleSelect(place)}>
                                {place.display_name}
                            </li>
                        ))}
                    </ul>
                )}
            </div>
            <button type="button" className="btn-use-location" onClick={handleUseCurrentLocation}>
                <HugeiconsIcon
                    icon={Gps01Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
                {!currentLocationLoading ? t("location.useCurrentLocation") : t("location.locatingYou")}
            </button>

            {error && <span className="input-error">{error}</span>}
        </div>
    );
}