import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import useDriver from "../hooks/useDriver";
import api from "../hooks/api";
import defaultProfileImage from "../assets/default-profile.jpg";
import logoImage from "../assets/logo.png"

import { HugeiconsIcon } from '@hugeicons/react';
import { Logout01Icon, UserIcon, Globe02Icon, Menu01Icon, HelpCircleIcon, Tag02Icon } from '@hugeicons/core-free-icons';
import { useTranslation } from "react-i18next";

const Navbar = ({ variant = "landing", logoLink = "/" }) => {
    const { driver, driverLoading } = useDriver();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const dropdownRef = useRef(null);
    const mobileMenuRef = useRef(null);

    const getDashboardPath = () => {
        // Collector frontend only has one dashboard path
        return "/dashboard";
    };

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setDropdownOpen(false);
            }
            if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
                setMobileMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleLogout = async () => {
        try {
            await api.post("/driver/logout");
            navigate("/login");
        } catch (err) {
            console.error("Logout failed:", err);
        }
    }

    const handleHelpRedirect = () => {
        navigate("/help");
        setMobileMenuOpen(false);
    };

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'np' : 'en';
        i18n.changeLanguage(newLang);
    };

    return (
        <nav className={`navbar navbar--${variant}`}>
            <div className="navbar__logo">
                <img src={logoImage} alt="Logo" className="logo-image"/>
                <Link to={logoLink}>ReSource</Link>
            </div>

            <div className="navbar__right">
                {/* Language Toggle Button */}
                <button 
                    className="navbar__language-toggle"
                    onClick={toggleLanguage}
                    title={i18n.language === 'en' ? 'Switch to Nepali' : 'Switch to English'}
                >
                    <HugeiconsIcon
                        icon={Globe02Icon}
                        color="currentColor"
                        strokeWidth="2"
                        className="hugeicons-icon"
                    />
                    <span className="navbar__language-toggle__label">{i18n.language === 'en' ? 'EN' : 'NP'}</span>
                </button>

                {/* Mobile Menu Button - Only visible on mobile */}
                {variant === "driver" && driver && (
                    <div className="navbar__mobile-menu mobile-only" ref={mobileMenuRef}>
                        <button
                            className="navbar__mobile-menu-btn"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            <HugeiconsIcon
                                icon={Menu01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        </button>
                        {mobileMenuOpen && (
                            <div className="navbar__mobile-dropdown">
                                <button
                                    onClick={() => {
                                        navigate("/earnings");
                                        setMobileMenuOpen(false);
                                    }}
                                    className="navbar__mobile-dropdown-item"
                                >
                                    <HugeiconsIcon
                                        icon={Tag02Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t('navbar.earnings')}
                                </button>
                                <button
                                    onClick={handleHelpRedirect}
                                    className="navbar__mobile-dropdown-item"
                                >
                                    <HugeiconsIcon
                                        icon={HelpCircleIcon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t('navbar.help')}
                                </button>
                                <button
                                    onClick={handleLogout}
                                    className="navbar__mobile-dropdown-item logout"
                                >
                                    <HugeiconsIcon
                                        icon={Logout01Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t('navbar.logout')}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {variant === "landing" && (
                    <>
                        <ul className="navbar__links">
                            <li><a href="#how-it-works">{t('navbar.aboutCollectors')}</a></li>
                            <li><a href="#why-join">{t('navbar.collectorVision')}</a></li>
                            <li><a href="#our-impact">{t('navbar.ourImpact')}</a></li>
                        </ul>

                        <div className="navbar__action">
                            <Link to={(!driverLoading && driver) ? getDashboardPath() : "/signup"} className="btn-primary big-screen-only">
                                {(!driverLoading && driver) ? t('navbar.openDashboard') : t('navbar.getStarted')}
                            </Link>
                        </div>
                    </>
                )}

                {variant === "driver" && driver && (
                    <>
                        <div
                            className="navbar__profile"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                        >
                            <img
                                src={driver.photo ? driver.photo : defaultProfileImage}
                                alt="Profile"
                                className="navbar__profile-img"
                            />
                            {dropdownOpen && (
                                <div className="navbar__dropdown">
                                    <Link to="/earnings" className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={Tag02Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.earnings')}
                                    </Link>
                                    <Link to={`/profile/${driver.driver_id}`} className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={UserIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.profile')}
                                    </Link>
                                    <button
                                        onClick={handleLogout}
                                        className="navbar__dropdown-item logout"
                                    >
                                        <HugeiconsIcon
                                            icon={Logout01Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.logout')}
                                    </button>
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
