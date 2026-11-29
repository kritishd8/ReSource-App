import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkBadge02Icon, Location06Icon, Tag02Icon, UnavailableIcon } from '@hugeicons/core-free-icons';

import defaultProfileImage from "../assets/default-profile.jpg";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import getShortLocation from "../utils/getShortLocation";
import { translateCategory } from "../utils/translateCategory";

export default function ProfileCard({ profile }) {
  const { t } = useTranslation();
    const shouldShowTooltipLocation = profile.address.length > 20;
    const shouldShowTooltipName = profile.recyclerProfile?.org_name.length >= 20;

    return (
        <Link to={`/profile/${profile.user_id}`} className="listing-card profile-card">
            <div className="listing-card__image profile-card__image">
                <img
                    src={profile.profile_image ? profile.profile_image : defaultProfileImage}
                    alt={profile.name}
                />

                {profile.role === "recycler" && profile?.recyclerProfile?.verified_status !== true && (
                    <div className={`pending listing-card__status`}>
                        <>
                            <HugeiconsIcon
                                icon={CheckmarkBadge02Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            <p>Pending Verification</p>
                        </>
                    </div>
                )}

                {profile.is_suspended && (
                    <div className={`danger listing-card__status`}>
                        <>
                            <HugeiconsIcon
                                icon={UnavailableIcon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            <p>Suspended</p>
                        </>
                    </div>
                )}
            </div>

            <div className="listing-card__content">
                {shouldShowTooltipLocation && (
                    <Tippy content={getShortLocation(profile.address) || "Unknown location"}>
                        <p className="listing-card__content__location">
                            <HugeiconsIcon
                                icon={Location06Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {getShortLocation(profile.address) || "Unknown location"}
                        </p>
                    </Tippy>
                )}

                {!shouldShowTooltipLocation && (
                    <p className="listing-card__content__location">
                        <HugeiconsIcon
                            icon={Location06Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        {getShortLocation(profile.address) || "Unknown location"}
                    </p>
                )}

                {shouldShowTooltipName && (
                    <Tippy content={profile.recyclerProfile?.org_name || profile.name || "Unknown"}>
                        <h3 className="listing-card__content__title">{profile.recyclerProfile?.org_name || profile.name || "Unknown"}</h3>
                    </Tippy>
                )}

                {!shouldShowTooltipName && (
                    <h3 className="listing-card__content__title">{profile.recyclerProfile?.org_name || profile.name || "Unknown"}</h3>
                )}

                {profile?.role === "recycler" && (
                    <div className="listing-card__content__row">
                        <p className="for">Est. {new Date(profile.recyclerProfile?.established_date).getFullYear()}</p>
                    </div>
                )}

                {profile?.role === "user" && (
                    <div className="listing-card__content__row">
                        <p className="for">Joined {new Date(profile.created_at).getFullYear()}</p>
                    </div>
                )}

                {profile?.role === "recycler" && (
                    <p className="listing-card__content__category">
                        <HugeiconsIcon
                            icon={Tag02Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        {profile.recyclerProfile?.accepted_categories?.length
                            ? profile.recyclerProfile.accepted_categories
                                .map(c => translateCategory(c.category_name, t))
                                .join(", ")
                            : "Unknown"}
                    </p>
                )}
            </div>
        </Link>
    );
}
