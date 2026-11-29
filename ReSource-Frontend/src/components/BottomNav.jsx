import { Link, useLocation, useNavigate } from "react-router-dom";
import useMe from "../hooks/useMe";
import defaultProfileImage from "../assets/default-profile.jpg";

import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import {
    Home01Icon,
    Add01Icon,
    Award01Icon,
} from '@hugeicons/core-free-icons';

const BottomNav = ({ isAuthenticated = false, isVerified = false }) => {
    const { user } = useMe();
    const navigate = useNavigate();
    const location = useLocation();
    const { t } = useTranslation();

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

    const isActive = (path) => {
        return location.pathname === path;
    };

    if (!isAuthenticated || !user) return null;

    return (
        <>
            <nav className="bottom-nav">
                <div className="bottom-nav__container has-4-items">
                    {/* Home Button */}
                    <Link
                        to={getDashboardPath()}
                        className={`bottom-nav__item ${isActive(getDashboardPath()) ? 'active' : ''}`}
                    >
                        <HugeiconsIcon
                            icon={Home01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="bottom-nav__icon"
                        />
                    </Link>

                    {/* Leaderboard Button */}
                    <Link
                        to="/leaderboard"
                        className={`bottom-nav__item ${isActive('/leaderboard') ? 'active' : ''}`}
                    >
                        <HugeiconsIcon
                            icon={Award01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="bottom-nav__icon"
                        />
                    </Link>

                    {/* Profile Button - Direct link to profile */}
                    <Link
                        to={`/profile/${user.user_id}`}
                        className={`bottom-nav__item bottom-nav__profile-link ${isActive(`/profile/${user.user_id}`) ? 'active' : ''}`}
                    >
                        <img
                            src={user.profile_image ? user.profile_image : defaultProfileImage}
                            alt={t('navbar.profile')}
                            className="bottom-nav__profile-img"
                        />
                    </Link>

                    {/* Create Button - Only for regular users, floating design */}
                    {user.role === "user" && !isActive('/listing/create') && (
                        <button
                            onClick={() => navigate("/listing/create")}
                            disabled={!isVerified}
                            className={`bottom-nav__item bottom-nav__create ${!isVerified ? 'disabled' : ''}`}
                        >
                            <HugeiconsIcon
                                icon={Add01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="bottom-nav__icon"
                            />
                        </button>
                    )}
                </div>
            </nav>

        </>
    );
};

export default BottomNav;
