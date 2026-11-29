import { Link } from "react-router-dom";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { HugeiconsIcon } from "@hugeicons/react";
import {
    UnavailableIcon,
    CheckmarkBadge02Icon,
    Location06Icon,
} from "@hugeicons/core-free-icons";

import getShortLocation from "../utils/getShortLocation";

import defaultProfileImage from "../assets/default-profile.jpg";

export default function ProfileListItem({ profile }) {
    const displayName =
        profile.recyclerProfile?.org_name || profile.name || "Unknown";

    const secondaryInfo =
        profile.role === "recycler"
            ? `Est. ${new Date(profile.recyclerProfile?.established_date).getFullYear()} · Joined ${new Date(profile.created_at).getFullYear()}`
            : profile.role === "moderator" ?
                `Created ${new Date(profile.created_at).toLocaleString("default", { month: "short" })} ${new Date(profile.created_at).getFullYear()}`
                : `Joined ${new Date(profile.created_at).getFullYear()}`;

    const isPendingRecycler =
        profile.role === "recycler" &&
        profile.recyclerProfile?.verified_status !== true;

    return (
        <Link
            to={`/profile/${profile.user_id}`}
            className={`profile__list-item ${profile.is_suspended ? "profile__list-item--suspended" : isPendingRecycler ? "profile__list-item--pending" : ""
                }`}
        >
            <img
                src={profile.profile_image || defaultProfileImage}
                alt={displayName}
                className="profile__list-item-avatar"
            />

            <div className="profile__list-item-main">
                <span className="profile__list-item-name">
                    {displayName}
                    {profile.role === "recycler" && !isPendingRecycler && (
                        <Tippy content="Verified Recycler">
                            <HugeiconsIcon
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                                icon={CheckmarkBadge02Icon}
                            />
                        </Tippy>
                    )}
                </span>

                <span className="profile__list-item-meta">
                    {profile.role !== "moderator" && (
                        <HugeiconsIcon
                            icon={Location06Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                    )}
                    {profile.role !== "moderator" ? getShortLocation(profile.address) + " ·" || "Unknown location  ·" : ""} {secondaryInfo}
                </span>
            </div>

            <div className="profile__list-item-badges">
                {isPendingRecycler && (
                    <span className="profile__status-badge profile__status-badge--pending">
                        <HugeiconsIcon
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                            icon={CheckmarkBadge02Icon}
                        />
                        Pending Verification
                    </span>
                )}

                {profile.is_suspended && (
                    <span className="profile__status-badge profile__status-badge--danger">
                        <HugeiconsIcon
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                            icon={UnavailableIcon}
                        />
                        Suspended
                    </span>
                )}
            </div>
        </Link>
    );
}