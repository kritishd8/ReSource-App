import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import { Location06Icon, Tag02Icon, CheckmarkSquare03Icon, DeliveryTruck01Icon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { formatNumber } from "../utils/formatNumber";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";
import getShortLocation from "../utils/getShortLocation";

export default function ListingCard({ listing }) {
  const { t } = useTranslation();
    const shouldShowTooltip = getShortLocation(listing.pickup_location).length > 20;
    const shouldShowTooltipName = listing.title.length > 18;

    return (
        <Link to={`/listing/${listing.listing_id}`} className={`listing-card`}>
            <div className="listing-card__image">
                <img
                    src={listing.images?.[0] ? listing.images[0].image_url : "/placeholder.jpg"}
                    alt={listing.title}
                />
                {listing.status !== "active" && (
                    <div className={`${listing.status} listing-card__status`}>
                        {listing.status === "pending" ? (
                            <>
                                <HugeiconsIcon
                                    icon={DeliveryTruck01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                <p>Pick up scheduled</p>
                            </>
                        ) : (
                            <>
                                <HugeiconsIcon
                                    icon={CheckmarkSquare03Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                <p>Picked Up</p>
                            </>
                        )}
                    </div>
                )}
            </div>

            <div className="listing-card__content">
                {shouldShowTooltip && (
                    <Tippy content={getShortLocation(listing.pickup_location) || "Unknown location"}>
                        <p className="listing-card__content__location">
                            <HugeiconsIcon
                                icon={Location06Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {getShortLocation(listing.pickup_location) || "Unknown location"}
                        </p>
                    </Tippy>
                )}

                {!shouldShowTooltip && (
                    <p className="listing-card__content__location">
                        <HugeiconsIcon
                            icon={Location06Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        {getShortLocation(listing.pickup_location) || "Unknown location"}
                    </p>
                )}
                
                {shouldShowTooltipName && (
                    <Tippy content={listing.title || "Unknown title"}>
                        <h3 className="listing-card__content__title">{listing.title || "Unknown title"}</h3>
                    </Tippy>
                )}

                {!shouldShowTooltipName && (
                    <h3 className="listing-card__content__title">{listing.title || "Unknown title"}</h3>
                )}

                <div className="listing-card__content__row">
                    <p className="listing-card__content__row__price">Rs. {formatCurrency(listing.price)}/-</p>
                    <p className="for">{t('listing.for')}</p>
                    <div className="listing-card__content__row__quantity-unit">
                        <span className="quantity">{formatNumber(listing.quantity)}</span>
                        <span className="unit">{listing.unit}</span>
                    </div>
                </div>
                <p className="listing-card__content__category">
                    <HugeiconsIcon
                        icon={Tag02Icon}
                        color="currentColor"
                        strokeWidth="2"
                        className="hugeicons-icon"
                    />
                    {translateCategory(listing.category?.category_name, t)}
                </p>
            </div>
        </Link>

    );
}
