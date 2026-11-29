import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { HugeiconsIcon } from "@hugeicons/react";
import {
    Location06Icon,
    Tag02Icon,
    CheckmarkSquare03Icon,
    DeliveryTruck01Icon,
} from "@hugeicons/core-free-icons";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import getShortLocation from "../utils/getShortLocation";
import { normalizeDeliveryStatus } from "../utils/deliveryStatus";
import { formatNumber } from "../utils/formatNumber";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";

export default function DeliveryCard({ delivery }) {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const pickupLocation = getShortLocation(delivery.pickup?.listing?.pickup_location) || "Unknown location";
    const title = delivery.pickup?.listing?.title || "Untitled Delivery";
    const category = delivery.pickup?.listing?.category?.category_name || "Unknown";
    const quantity = delivery.pickup?.listing?.quantity || 0;
    const unit = delivery.pickup?.listing?.unit || "";
    const price = delivery.pickup?.listing?.price || "N/A";
    const deliveryCharge = delivery.pickup?.listing?.delivery_charge || 0;

    const statusLabels = {
        heading_to_pickup: "Heading to pickup",
        picked_up: "Picked up & heading to delivery",
        delivered: "Delivered",
        cancelled: "Cancelled",
    };

    const statusColors = {
        heading_to_pickup: "pending",
        picked_up: "pending",
        delivered: "completed",
        cancelled: "danger",
    };

    const displayStatus = normalizeDeliveryStatus(delivery.status);

    const shouldShowTooltip = pickupLocation.length > 20;

    const handleClick = () => {
        navigate(`/delivery/${delivery?.delivery_id}`);
    };

    return (
        <div className="listing-card" onClick={handleClick} style={{ cursor: "pointer" }}>
            <div className="listing-card__image">
                <img
                    src={delivery.pickup?.listing?.images?.[0]?.image_url || "/placeholder.jpg"}
                    alt={title}
                />
                <div
                    className={`listing-card__status ${statusColors[displayStatus] || "blue"}`}
                >
                    {displayStatus === "picked_up" || displayStatus === "delivered" ? (
                        <>
                            <HugeiconsIcon
                                icon={CheckmarkSquare03Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            <p>{statusLabels[displayStatus] || delivery.status}</p>
                        </>
                    ) : (
                        <>
                            <HugeiconsIcon
                                icon={DeliveryTruck01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            <p>{statusLabels[displayStatus] || delivery.status}</p>
                        </>
                    )}
                </div>
            </div>

            <div className="listing-card__content">
                {shouldShowTooltip ? (
                    <Tippy content={pickupLocation}>
                        <p className="listing-card__content__location">
                            <HugeiconsIcon
                                icon={Location06Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {pickupLocation}
                        </p>
                    </Tippy>
                ) : (
                    <p className="listing-card__content__location">
                        <HugeiconsIcon
                            icon={Location06Icon}
                            color="currentColor"
                            strokeWidth="2"
                            className="hugeicons-icon"
                        />
                        {pickupLocation}
                    </p>
                )}

                <h3 className="listing-card__content__title">{title}</h3>

                <div className="listing-card__content__row">
                    <p className="listing-card__content__row__price">Rs. {formatCurrency(price)}/-</p>
<p className="for">{t('listing.for')}</p>
                    <div className="listing-card__content__row__quantity-unit">
                        <span className="quantity">{formatNumber(quantity)}</span>
                        <span className="unit">{unit}</span>
                    </div>
                </div>

                <p className="listing-card__content__category">
                    Delivery charge: Rs. {formatCurrency(deliveryCharge)}
                </p>

                <p className="listing-card__content__category">
                    <HugeiconsIcon
                        icon={Tag02Icon}
                        color="currentColor"
                        strokeWidth="2"
                        className="hugeicons-icon"
                    />
                    {translateCategory(category, t)}
                </p>
            </div>
        </div>
    );
}
