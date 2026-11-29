import { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import useMe from "../hooks/useMe";
import api from "../hooks/api";
import defaultProfileImage from "../assets/default-profile.jpg";
import logoImage from "../assets/logo.png"

import { useToast } from "../contexts/ToastContext";
import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import { Add01Icon, Logout01Icon, UserIcon, Award01Icon, Menu01Icon, Globe02Icon, HelpCircleIcon } from '@hugeicons/core-free-icons';

const Navbar = ({ variant = "landing", isAuthenticated = false, isVerified = false, logoLink = "/", hideCreateBtn = false, activeLink = "" }) => {
    const { user, isLoading } = useMe();
    const navigate = useNavigate();
    const { t, i18n } = useTranslation();

    const { showToast } = useToast();

    const [dropdownOpen, setDropdownOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [isClosing, setIsClosing] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const dropdownRef = useRef(null);
    const mobileMenuRef = useRef(null);

    const getDashboardPath = () => {
        if (!user) return "/dashboard";
        
        switch (user.role) {
            case "recycler":
                return "/recycler/dashboard";
            case "admin":
            case "moderator":
                return "/moderator/dashboard/";
            default:
                return "/dashboard";
        }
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
            await api.post("/auth/logout");
            navigate("/login");
        } catch (err) {
            showToast({ message: `Failed to logout. Error: ${err}`, type: "error" });
            console.error("Logout failed:", err);
        }
    };

    const handleHelpRedirect = () => {
        navigate("/help");
        setMobileMenuOpen(false);
    };

    const toggleLanguage = () => {
        const newLang = i18n.language === 'en' ? 'np' : 'en';
        i18n.changeLanguage(newLang);
    };

    const closeSidebar = () => {
        setIsClosing(true);
        setTimeout(() => {
            setSidebarOpen(false);
            setIsClosing(false);
        }, 300);
    };

    return (
        <nav className={`navbar navbar--${variant}`}>
            <div className="navbar__logo">
                <img src={logoImage} alt="Logo" className="logo-image" />
                <Link to={logoLink}>ReSource</Link>
            </div>

            <div className="navbar__right">
                {/* Language Toggle Button - hidden for moderators/admins */}
                {variant !== "Moderator" && (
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
                )}

                {/* Mobile Menu Button - Only visible on mobile */}
                {variant === "User" && isAuthenticated && user && (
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

                {/* LANDING PAGE */}
                {variant === "landing" && (
                    <>
                        <ul className="navbar__links">
                            <li><a href="#how-it-works">{t('navbar.ourStory')}</a></li>
                            <li><a href="#for-everyone">{t('navbar.ourVision')}</a></li>
                            <li><a href="#our-partners">{t('navbar.ourPartners')}</a></li>
                        </ul>

                        <div className="navbar__action">
                            <Link to={(!isLoading && user) ? getDashboardPath() : "/signup"} className="btn-primary big-screen-only">
                                {(!isLoading && user) ? t('navbar.openDashboard') : t('navbar.getStarted')}
                            </Link>
                        </div>
                    </>
                )}

                {/* AUTHENTICATED APP NAV */}
                {variant === "User" && isAuthenticated && user && (
                    <div className="navbar__app" ref={dropdownRef}>
                        {user.role === "user" && (
                            <button
                                onClick={() => navigate("/listing/create")}
                                disabled={!isVerified}
                                className={`btn-primary create-listing-btn ${hideCreateBtn ? "hide" : ""
                                    }`}
                            >
                                <HugeiconsIcon
                                    icon={Add01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                {t('navbar.createListingBtn')}
                            </button>
                        )}

                        <div
                            className="navbar__profile"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                        >
                            <img
                                src={user.profile_image ? user.profile_image : defaultProfileImage}
                                alt="Profile"
                                className="navbar__profile-img"
                            />
                            {dropdownOpen && (
                                <div className="navbar__dropdown">
                                    <Link to={`/profile/${user.user_id}`} className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={UserIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.profile')}
                                    </Link>
                                    <Link to={`/leaderboard`} className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={Award01Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.leaderboard')}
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
                    </div>
                )}

                {variant === "Moderator" && isAuthenticated && user && (
                    <>
                        {/* Mobile Hamburger Menu */}
                        <button 
                            className="navbar__mobile-menu mobile-only"
                            onClick={() => setSidebarOpen(true)}
                        >
                            <HugeiconsIcon
                                icon={Menu01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        </button>

                        <ul className="navbar__links">
                            {activeLink !== "listings" && (
                                <li>
                                    <Link to="/moderator/dashboard/listings">{t('navbar.listings')}</Link>
                                </li>
                            )}
                            {activeLink !== "unassigned" && (
                                <li>
                                    <Link to="/moderator/dashboard/unassigned">{t('navbar.unassigned')}</Link>
                                </li>
                            )}
                            {activeLink !== "recyclers" && (
                                <li>
                                    <Link to="/moderator/dashboard/recyclers">{t('navbar.recyclers')}</Link>
                                </li>
                            )}
                            {activeLink !== "users" && (
                                <li>
                                    <Link to="/moderator/dashboard/users">{t('navbar.users')}</Link>
                                </li>
                            )}
                            {activeLink !== "collectors" && (
                                <li>
                                    <Link to="/moderator/dashboard/collectors">{t('navbar.collectors')}</Link>
                                </li>
                            )}
                            {user?.role === "admin" && activeLink !== "moderators" && (
                                <li>
                                    <Link to="/moderator/dashboard/moderators">{t('navbar.moderators')}</Link>
                                </li>
                            )}
                            {user?.role === "admin" && activeLink !== "categories" && (
                                <li>
                                    <Link to="/moderator/dashboard/categories">{t('navbar.categories')}</Link>
                                </li>
                            )}
                        </ul>

                        <div
                            className="navbar__profile"
                            onClick={() => setDropdownOpen((prev) => !prev)}
                        >
                            <img
                                src={user.profile_image ? user.profile_image : defaultProfileImage}
                                alt="Profile"
                                className="navbar__profile-img"
                            />
                            {dropdownOpen && (
                                <div className="navbar__dropdown">
                                    <Link to={`/profile/${user.user_id}`} className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={UserIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.profile')}
                                    </Link>
                                    <Link to={`/leaderboard`} className="navbar__dropdown-item">
                                        <HugeiconsIcon
                                            icon={Award01Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {t('navbar.leaderboard')}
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

                        {/* Mobile Sidebar */}
                        {sidebarOpen && (
                            <div className="navbar__sidebar-overlay" onClick={closeSidebar}>
                                <div className={`navbar__sidebar ${isClosing ? 'closing' : ''}`} onClick={(e) => e.stopPropagation()}>
                                    <div className="navbar__sidebar-header">
                                        <h3>{t('navbar.navigation')}</h3>
                                        <button 
                                            className="navbar__sidebar-close"
                                            onClick={closeSidebar}
                                        >
                                            ×
                                        </button>
                                    </div>
                                    <nav className="navbar__sidebar-nav">
                                        {activeLink !== "listings" && (
                                            <Link 
                                                to="/moderator/dashboard/listings" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.listings')}
                                            </Link>
                                        )}
                                        {activeLink !== "unassigned" && (
                                            <Link 
                                                to="/moderator/dashboard/unassigned" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.unassigned')}
                                            </Link>
                                        )}
                                        {activeLink !== "recyclers" && (
                                            <Link 
                                                to="/moderator/dashboard/recyclers" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.recyclers')}
                                            </Link>
                                        )}
                                        {activeLink !== "users" && (
                                            <Link 
                                                to="/moderator/dashboard/users" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.users')}
                                            </Link>
                                        )}
                                        {activeLink !== "collectors" && (
                                            <Link 
                                                to="/moderator/dashboard/collectors" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.collectors')}
                                            </Link>
                                        )}
                                        {user?.role === "admin" && activeLink !== "moderators" && (
                                            <Link 
                                                to="/moderator/dashboard/moderators" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.moderators')}
                                            </Link>
                                        )}
                                        {user?.role === "admin" && activeLink !== "categories" && (
                                            <Link 
                                                to="/moderator/dashboard/categories" 
                                                onClick={closeSidebar}
                                                className="navbar__sidebar-link"
                                            >
                                                {t('navbar.categories')}
                                            </Link>
                                        )}
                                    </nav>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </nav>
    );
};

export default Navbar;
