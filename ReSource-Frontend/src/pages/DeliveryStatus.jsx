import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import api from "../hooks/api";
import useMe from "../hooks/useMe";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";

import {
    DELIVERY_STATUS_STEPS,
    DELIVERY_STATUS_LABELS,
    getDeliveryStepIndex,
} from "../utils/deliveryStatus";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { HugeiconsIcon } from "@hugeicons/react";
import {
    Tick02Icon,
    Pickup02Icon,
    PackageDeliveredIcon,
    TruckDeliveryIcon,
    Tag02Icon,
    LinkCircle02Icon,
    Alert02Icon,
    HelpCircleIcon,
    Search02Icon
} from "@hugeicons/core-free-icons";

function DeliveryStatus() {
    const { t } = useTranslation();
    const { deliveryId } = useParams();
    const navigate = useNavigate();
    const { user } = useMe();
    const { setDeliveryTitle } = useDocumentTitle();

    const [delivery, setDelivery] = useState(null);
    const [listing, setListing] = useState(null);
    const [buyer, setBuyer] = useState(null);
    const [seller, setSeller] = useState(null);
    const [pricing, setPricing] = useState(null);

    useEffect(() => {
        const fetchDelivery = async () => {
            try {
                const res = await api.get(`/delivery/${deliveryId}`);
                setDelivery(res.data.delivery);
                setListing(res.data.delivery.pickup.listing);
                setBuyer(res.data.delivery.pickup.recycler);
                setSeller(res.data.delivery.pickup.listing.user);
                setPricing(res.data.pricing || null);

                // Update document title with delivery info
                setDeliveryTitle(res.data.delivery);
            } catch {
                navigate("/dashboard");
            }
        };

        fetchDelivery();
    }, [deliveryId]);

    if (!delivery) return null;

    const pickupStatus = delivery.pickup.pickup_status;
    const hasCollector = !!delivery.driver;
    const isDeliveryCancelled = delivery.status === "cancelled";

    const showSearchingBanner =
        !hasCollector && pickupStatus === "searching";
    const showCancelledBanner =
        !hasCollector && pickupStatus === "cancelled";
    const showTracker =
        hasCollector ||
        (!isDeliveryCancelled &&
            (pickupStatus === "accepted" || pickupStatus === "completed"));

    const currentIndex = showTracker
        ? getDeliveryStepIndex(delivery.status)
        : null;

    return (
        <>
            <Navbar
                variant="User"
                isAuthenticated={!!user}
                isVerified={user?.email_verified}
                logoLink="/dashboard"
                hideCreateBtn
            />

            <section className="delivery-status">
                <Back />
                <h1>{t("delivery.deliveryInfo")}</h1>

                {showSearchingBanner && (
                    <div className="delivery-status__searching">
                        <HugeiconsIcon
                            icon={Search02Icon}
                            color="currentColor"
                            strokeWidth="2.5"
                            className="hugeicons-icon"
                        />
                        <p>{t("delivery.searchingCollector")}</p>
                    </div>
                )}

                {showCancelledBanner && (
                    <div className="delivery-status__searching">
                        <HugeiconsIcon
                            icon={Search02Icon}
                            color="currentColor"
                            strokeWidth="2.5"
                            className="hugeicons-icon"
                        />
                        <p>{t("delivery.noCollectorsAccepted")}</p>
                    </div>
                )}

                {delivery.driver && (
                    <div className="delivery-status__collector">
                        <div
                            className="delivery-status__collector-card"
                            onClick={() => { navigate(`/collector/profile/${delivery.driver.driver_id}`) }}
                        >
                            <img
                                src={delivery.driver.photo || "https://picsum.photos/80"}
                                alt="Collector"
                            />
                            <div>
                                <p className="delivery-status__parties-info__container-label">{t("delivery.reSourceCollector")}</p>
                                <p className="name">{delivery.driver.name}</p>
                                <p className="meta">{delivery.driver.phone}</p>
                                <p className="meta">
                                    {delivery.driver.vehicle_name ??
                                        delivery.driver.vehicle_type}
                                    {delivery.driver.vehicle_number && delivery.driver.vehicle_type !== "cycle" && ` (${delivery.driver.vehicle_number})`}
                                </p>
                            </div>
                        </div>
                    </div>
                )}

                <p className="delivery-status__parties-info__container-label">{t("delivery.pickupTracking")}</p>
                {showTracker && (
                    <div className="delivery-status__tracker">
                        {DELIVERY_STATUS_STEPS.map((step, index) => {
                            const isCompleted = index < currentIndex;
                            const isActive = index === currentIndex;

                            return (
                                <div key={step} className="delivery-status__step">
                                    <div className="delivery-status__dot-wrapper">
                                        <div
                                            className={`dot ${isCompleted ? "completed" : ""} ${isActive ? "active" : ""}`}
                                        >
                                            {
                                                step === "heading_to_pickup" ? <HugeiconsIcon
                                                    icon={isCompleted ? Tick02Icon : Pickup02Icon}
                                                    color="currentColor"
                                                    strokeWidth={isCompleted ? "3" : "1.75"}
                                                    className="hugeicons-icon"
                                                /> : step === "picked_up" ? <HugeiconsIcon
                                                    icon={isCompleted ? Tick02Icon : TruckDeliveryIcon}
                                                    color="currentColor"
                                                    strokeWidth={isCompleted ? "3" : "1.75"}
                                                    className="hugeicons-icon"
                                                /> : step === "delivered" ? <HugeiconsIcon
                                                    icon={isCompleted ? Tick02Icon : PackageDeliveredIcon}
                                                    color="currentColor"
                                                    strokeWidth={isCompleted ? "3" : "1.75"}
                                                    className="hugeicons-icon"
                                                /> : null
                                            }
                                        </div>
                                    </div>

                                    <span className={`label ${isActive ? "active" : ""}`}>
                                        {t("delivery.statusLabels." + step)}
                                    </span>

                                    {index < DELIVERY_STATUS_STEPS.length - 1 && (
                                        <div className={`bar ${index < currentIndex ? "completed" : ""}`} />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                <h1>{t("delivery.listingInfo")}</h1>

                <div className="delivery-status__summary">
                    <img
                        src={listing?.images?.[0]?.image_url || "/placeholder.jpg"}
                        alt={listing?.title}
                        onClick={() => navigate(`/listing/${listing?.listing_id}`)}
                        style={{ cursor: "pointer" }}
                    />

                    <div className="delivery-status__summary-info">
                        <div>
                            {listing?.category?.category_name === "E-waste"
                                || listing?.category?.category_name === "Metal"
                                || listing?.category?.category_name === "Plastic" ? (
                                <div className={`delivery-status__listing-alert ${listing?.category?.category_name === "E-waste" ? "delivery-status__listing-alert__danger" : "delivery-status__listing-alert__warning"}`} >
                                    <HugeiconsIcon
                                        icon={Alert02Icon}
                                        color="currentColor"
                                        strokeWidth="2.5"
                                        className="hugeicons-icon"
                                    />
                                    {listing?.category?.category_name === "E-waste" ? (
                                        <Tippy content={
                                            <>
                                                <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                                {t("delivery.generallyHazardous")}
                                            </>
                                        }>
                                            <p>
                                                {t("delivery.protectiveGear")}
                                            </p>
                                        </Tippy>
                                    ) : (
                                        <Tippy content={
                                            <>
                                                <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                                {t("delivery.canBeHazardous")}
                                            </>
                                        }>
                                            <p>
                                                {t("delivery.handleWithCare")}
                                            </p>
                                        </Tippy>
                                    )}
                                </div>
                            ) : ("")}
                            <p className="listing-card__content__category">
                                <HugeiconsIcon
                                    icon={Tag02Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
{translateCategory(listing.category?.category_name, t)}
                                    </p>
                            <p className="delivery-status__summary-info__meta">
                                <span className="delivery-status__summary-info__meta-price">Rs. {formatCurrency(listing?.price)}</span>
                                {t("delivery.for")}
                                <span className="delivery-status__summary-info__meta-quantity">{listing?.quantity} {listing?.unit}</span>
                            </p>
                        </div>

                        {user?.role !== "user" && pricing && (
                            <div className="delivery-status__pricing">
                                <div className="delivery-status__pricing-row">
                                    <span>{t("delivery.subtotal")}</span>
                                    <strong>Rs. {formatCurrency(pricing.subtotal)}</strong>
                                </div>
                                <div className="delivery-status__pricing-row">
                                    <span>{t("delivery.deliveryCharge")}</span>
                                    <strong>Rs. {formatCurrency(pricing.deliveryCharge)}</strong>
                                </div>
                                <div className="delivery-status__pricing-row delivery-status__pricing-row--total">
                                    <span>{t("delivery.total")}</span>
                                    <strong>Rs. {formatCurrency(pricing.total)}</strong>
                                </div>
                            </div>
                        )}

                        <div className="delivery-status__parties">
                            {seller && (
                                <div
                                    className="delivery-status__parties-item can-open"
                                    onClick={() => { navigate(`/profile/${seller?.user_id}`) }}
                                >
                                    <img
                                        src={seller?.profile_image || "/placeholder.jpg"}
                                        alt={seller?.name}
                                    />
                                    <div className="delivery-status__parties-info__container">
                                        <p className="delivery-status__parties-info__container-label">{t("delivery.seller")}</p>
                                        <p className="delivery-status__parties-info__container-value">{seller.name}</p>
                                    </div>
                                </div>
                            )}

                            {buyer && (
                                <div
                                    className="delivery-status__parties-item can-open"
                                    onClick={() => { navigate(`/profile/${buyer?.user_id}`) }}
                                >
                                    <img
                                        src={buyer?.user?.profile_image || "/placeholder.jpg"}
                                        alt={buyer?.org_name}
                                    />
                                    <div className="delivery-status__parties-info__container">
                                        <p className="delivery-status__parties-info__container-label">{t("delivery.buyer")}</p>
                                        <p className="delivery-status__parties-info__container-value">{buyer.org_name}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Bottom Navigation - Only for authenticated users */}
            {user && user.role !== "moderator" && user.role !== "admin" && (
                <BottomNav
                    variant="User"
                    isAuthenticated={!!user}
                    isVerified={user?.email_verified}
                />
            )}
        </>
    );
}

export default DeliveryStatus;
