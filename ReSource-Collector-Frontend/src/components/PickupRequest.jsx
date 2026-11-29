import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { HugeiconsIcon } from "@hugeicons/react";
import { Location06Icon, CheckmarkCircle01Icon, CancelCircleIcon } from "@hugeicons/core-free-icons";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { formatCurrency } from "../utils/pricing";
import { formatNumber } from "../utils/formatNumber";
import { translateCategory } from "../utils/translateCategory";
import getShortLocation from "../utils/getShortLocation";

export default function PickupRequest({ pickup, onReject, onAccept, timeout, onTimeout }) {
    const { t } = useTranslation();
    const pickupLocation = getShortLocation(pickup.pickup_location) || "Unknown location";
    const title = pickup.title || "Untitled Pickup";
    const category = pickup.category_name || "Unknown Category";
    const quantity = pickup.quantity || 0;
    const unit = pickup.unit || "";
    const price = pickup.price || "N/A";

    const shouldShowTooltip = pickupLocation.length > 25;

    const [secondsLeft, setSecondsLeft] = useState(timeout / 1000);
    const [animate, setAnimate] = useState(false);

    useEffect(() => {
        setAnimate(true);

        const interval = setInterval(() => {
            setSecondsLeft((prev) => {
                if (prev <= 1) {
                    clearInterval(interval);
                    if (onTimeout) onTimeout();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="pickup-request-list-item">

            {/* Countdown Bar */}
            <div
                className={`pickup-request-list-item__timer ${animate ? "animate" : ""}`}
                style={{ animationDuration: `${timeout}ms` }}
            />

            <div className="pickup-request-list-item__content">
                <span className="pickup-request-list-item__category">{translateCategory(category, t)}</span>
                <span className="pickup-request-list-item__title">{title}</span>

                <span className="pickup-request-list-item__price-unit">
                    Rs. {formatCurrency(price)}/- ({formatNumber(quantity)} {unit})
                </span>

                <div className="pickup-request-list-item__location">
                    {shouldShowTooltip ? (
                        <Tippy content={pickupLocation}>
                            <span>
                                <HugeiconsIcon
                                    icon={Location06Icon}
                                    strokeWidth="2"
                                    color="currentColor"
                                    className="hugeicons-icon"
                                />
                                {pickupLocation}
                            </span>
                        </Tippy>
                    ) : (
                        <>
                            <HugeiconsIcon
                                icon={Location06Icon}
                                strokeWidth="2"
                                color="currentColor"
                                className="hugeicons-icon"
                            />
                            {pickupLocation}
                        </>
                    )}
                </div>

                <div className="pickup-request-list-item__expiry">
                    {t("dashboard.offerExpiresIn", { seconds: secondsLeft })}
                </div>
            </div>

            <div className="pickup-request-list-item__actions">
                <button
                    className="pickup-request-list-item__reject-btn"
                    onClick={() => onReject(pickup.pickup_id)}
                >
                    <HugeiconsIcon
                        icon={CancelCircleIcon}
                        strokeWidth="2"
                        color="currentColor"
                        className="hugeicons-icon"
                    />
                    {t("dashboard.reject")}
                </button>
                <button
                    className="pickup-request-list-item__accept-btn"
                    onClick={() => onAccept(pickup.pickup_id)}
                >
                    <HugeiconsIcon
                        icon={CheckmarkCircle01Icon}
                        strokeWidth="2"
                        color="currentColor"
                        className="hugeicons-icon"
                    />
                    {t("dashboard.accept")}
                </button>
            </div>
        </div>
    );
}
