import { Link, useLocation } from "react-router-dom";
import useDriver from "../hooks/useDriver";
import defaultProfileImage from "../assets/default-profile.jpg";

import { HugeiconsIcon } from '@hugeicons/react';
import {
    Home01Icon,
    Clock01Icon,
    Tag02Icon,
} from '@hugeicons/core-free-icons';
import { useTranslation } from "react-i18next";

const BottomNav = ({ isAuthenticated = false }) => {
    const { driver } = useDriver();
    const location = useLocation();
    const { t } = useTranslation();

    const isActive = (path) => {
        return location.pathname === path;
    };

    if (!isAuthenticated || !driver) return null;

    return (
        <>
            <nav className="bottom-nav">
                <div className="bottom-nav__container has-3-items">
                    {/* Home Button */}
                    <Link
                        to="/dashboard"
                        className={`bottom-nav__item ${isActive('/dashboard') ? 'active' : ''}`}
                    >
                        <HugeiconsIcon
                            icon={Home01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="bottom-nav__icon"
                        />
                    </Link>

                    {/* Earnings Button */}
                    <Link
                        to="/earnings"
                        className={`bottom-nav__item ${isActive('/earnings') ? 'active' : ''}`}
                    >
                        <HugeiconsIcon
                            icon={Tag02Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="bottom-nav__icon"
                        />
                    </Link>

                    <Link
                        to="/history"
                        className={`bottom-nav__item ${isActive('/history') ? 'active' : ''}`}
                    >
                        <HugeiconsIcon
                            icon={Clock01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="bottom-nav__icon"
                        />
                    </Link>

                    {/* Profile Button - Direct link to profile */}
                    <Link
                        to={`/profile/${driver?.driver_id}`}
                        className={`bottom-nav__item bottom-nav__profile-link ${isActive(`/profile/${driver?.driver_id}`) ? 'active' : ''}`}
                    >
                        <img
                            src={driver.profile_image ? driver.profile_image : defaultProfileImage}
                            alt={t('navbar.profile')}
                            className="bottom-nav__profile-img"
                        />
                    </Link>
                </div>
            </nav>

        </>
    );
};

export default BottomNav;
