import { Link } from "react-router-dom";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import getShortLocation from "../utils/getShortLocation";

import { HugeiconsIcon } from "@hugeicons/react";
import {
    UnavailableIcon,
    CheckmarkBadge02Icon,
    Location06Icon,
} from "@hugeicons/core-free-icons";

import defaultProfileImage from "../assets/default-profile.jpg";

export default function DriverListItem({ driver }) {
    const displayName =
        driver.name || "Unknown";

    return (
        <Link
            to={`/collector/profile/${driver.driver_id}`}
            className={`profile__list-item ${!driver.active ? "profile__list-item--pending" : ""}`}
        >
            <img
                src={driver.photo || defaultProfileImage}
                alt={displayName}
                className="profile__list-item-avatar"
            />

            <div className="profile__list-item-main">
                <span className="profile__list-item-name">
                    {displayName}
                </span>

                <span className="profile__list-item-meta">
                    <HugeiconsIcon
                        icon={Location06Icon}
                        color="currentColor"
                        strokeWidth="2"
                        className="hugeicons-icon"
                    />
                    {getShortLocation(driver.location) + " ·" || "Unknown location  ·"} {`Joined ${new Date(driver.created_at).getFullYear()}`}
                </span>
            </div>

            <div className="profile__list-item-badges">
                {!driver.active && (
                    <span className="profile__status-badge profile__status-badge--pending">
                        <HugeiconsIcon
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                            icon={UnavailableIcon}
                        />
                        Inactive
                    </span>
                )}
            </div>
        </Link>
    );
}