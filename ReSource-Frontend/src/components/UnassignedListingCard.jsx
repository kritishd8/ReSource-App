import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import { Location06Icon, Tag02Icon, DeliveryTruck01Icon, Refresh03Icon, UserIcon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { formatNumber } from "../utils/formatNumber";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";
import getShortLocation from "../utils/getShortLocation";

export default function UnassignedListingCard({ listing, onReRequest, isReassigning, onAssignManually, isAssigning }) {
  const { t } = useTranslation();
    const shouldShowTooltip = getShortLocation(listing.pickup_location).length > 20;
    const shouldShowTooltipName = listing.title.length > 18;

    return (
        <div className="listing-card listing-card--unassigned">
            <Link to={`/listing/${listing.listing_id}`} className="listing-card__link">
                <div className="listing-card__image">
                    <img
                        src={listing.images?.[0] ? listing.images[0].image_url : "/placeholder.jpg"}
                        alt={listing.title}
                    />
                    <div className="pending listing-card__status">
                        <HugeiconsIcon
                            icon={DeliveryTruck01Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        <p>Unassigned</p>
                    </div>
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

            <button 
                className="listing-card__re-request-btn"
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onReRequest(listing.listing_id);
                }}
                disabled={isReassigning}
            >
                <HugeiconsIcon
                    icon={Refresh03Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className={`hugeicons-icon ${isReassigning ? 'spinning' : ''}`}
                />
                {isReassigning ? 'Re-requesting...' : 'Re-request Pickup'}
            </button>

            <button
                className="listing-card__assign-btn"
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onAssignManually(listing.listing_id);
                }}
                disabled={isAssigning}
            >
                <HugeiconsIcon
                    icon={UserIcon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
                {isAssigning ? 'Assigning...' : 'Assign Manually'}
            </button>
        </div>
    );
}
