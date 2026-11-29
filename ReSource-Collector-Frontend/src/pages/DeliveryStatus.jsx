import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import api from "../hooks/api";
import useDriver from "../hooks/useDriver";
import { useToast } from "../contexts/ToastContext";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";
import {
    DELIVERY_STATUS_STEPS,
    getDeliveryStatusLabels,
    normalizeDeliveryStatus,
    getDeliveryStepIndex,
    getStatusAdvanceButtonLabel,
    getStatusAdvanceSuccessMessage,
    getMapsRouteButtonLabel,
} from "../utils/deliveryStatus";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import { HugeiconsIcon } from '@hugeicons/react';
import {
    Tick02Icon,
    UserCheck01Icon,
    Pickup02Icon,
    PackageDeliveredIcon,
    TruckDeliveryIcon,
    PackageOpenIcon,
    Tag02Icon,
    LinkCircle02Icon,
    Alert02Icon,
    HelpCircleIcon,
    Location01Icon
} from "@hugeicons/core-free-icons";

const USER_FRONTEND_URL = import.meta.env.VITE_USER_FRONTEND_URL;

export default function DeliveryStatus() {
    const { t } = useTranslation();
    const { deliveryId } = useParams();
    const navigate = useNavigate();
    const { showToast } = useToast();
    const { driver, isLoading } = useDriver();
    const { setDeliveryTitle } = useDocumentTitle();

    const [delivery, setDelivery] = useState(null);
    const [visible, setVisible] = useState(false);
    const [updating, setUpdating] = useState(false);
    const [listing, setListing] = useState(null);
    const [buyer, setBuyer] = useState(null);
    const [seller, setSeller] = useState(null);
    const [pricing, setPricing] = useState(null);

    useEffect(() => setVisible(true), []);

    useEffect(() => {
        if (!driver && !isLoading) {
            navigate("/login");
            return;
        }

        const fetchDelivery = async () => {
            try {
                console.log(deliveryId);
                const res = await api.get(`/driver/deliveries/${deliveryId}`);
                setDelivery(res.data.delivery);
                setListing(res.data.delivery.pickup.listing);
                setBuyer(res.data.delivery.pickup.recycler);
                setSeller(res.data.delivery.pickup.listing.user);
                setPricing(res.data.pricing || null);

                // Update document title with delivery info
                setDeliveryTitle(res.data.delivery);
            } catch (err) {
                showToast({ message: err.response?.data?.message || t("dashboard.toast.failedAssigned"), type: "error" });
                navigate("/dashboard");
            }
        };

        if (driver) fetchDelivery();
    }, [driver, isLoading, deliveryId]);

    if (!delivery || !driver) return null;

    const currentIndex = getDeliveryStepIndex(delivery.status);
    const isAssignedDriver = delivery.driver_id === driver.driver_id;

    const handleNextStatus = async () => {
        if (!isAssignedDriver) return;

        const nextIndex = currentIndex + 1;
        if (nextIndex >= DELIVERY_STATUS_STEPS.length) return;

        const newStatus = DELIVERY_STATUS_STEPS[nextIndex];
        setUpdating(true);

        try {
            const res = await api.put(`/driver/deliveries/${delivery?.delivery_id}/status`, {
                status: newStatus,
            });
            setDelivery(res.data.delivery);
            showToast({ message: getStatusAdvanceSuccessMessage(newStatus, t), type: "success" });
        } catch (err) {
            console.error(err);
            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedUpdateStatus"), type: "error" });
        } finally {
            setUpdating(false);
        }
    };

    const generateGoogleMapsRoute = () => {
        try {
            // Debug: Log the raw location data
            console.log('Driver location:', driver.location);
            console.log('Pickup location:', listing.pickup_location);
            console.log('Buyer location:', buyer.location);
            console.log('Buyer user location:', buyer.user?.location);
            console.log('Full buyer object:', buyer);

            // Parse locations - handle both JSON string and already parsed object
            const driverLocation = typeof driver.location === 'string'
                ? JSON.parse(driver.location)
                : driver.location;

            const pickupLocation = typeof listing.pickup_location === 'string'
                ? JSON.parse(listing.pickup_location)
                : listing.pickup_location;

            // Handle buyer location - it's always in buyer.user.address
            const deliveryLocation = typeof buyer.user.address === 'string'
                ? JSON.parse(buyer.user.address)
                : buyer.user.address;

            console.log('Parsed delivery location:', deliveryLocation);

            // Extract coordinates - handle both 'lng' and 'lon' field names
            const driverCoords = {
                lat: parseFloat(driverLocation.lat),
                lng: parseFloat(driverLocation.lng || driverLocation.lon)
            };

            const pickupCoords = {
                lat: parseFloat(pickupLocation.lat),
                lng: parseFloat(pickupLocation.lng || pickupLocation.lon)
            };

            const deliveryCoords = {
                lat: parseFloat(deliveryLocation?.lat),
                lng: parseFloat(deliveryLocation?.lng || deliveryLocation?.lon)
            };

            console.log('Driver coords:', driverCoords);
            console.log('Pickup coords:', pickupCoords);
            console.log('Delivery coords:', deliveryCoords);

            // Validate that we have valid coordinates
            if (!driverCoords?.lat || !driverCoords?.lng ||
                !pickupCoords?.lat || !pickupCoords?.lng ||
                !deliveryCoords?.lat || !deliveryCoords?.lng) {
                throw new Error('Invalid location coordinates. Please check if all locations are properly set.');
            }

            // Build Google Maps URL with multiple waypoints
            // Format: /dir/origin/destination/waypoint1,waypoint2/
            const baseUrl = "https://www.google.com/maps/dir/";

            const origin = `${driverCoords.lat},${driverCoords.lng}`;
            const pickup = `${pickupCoords.lat},${pickupCoords.lng}`;
            const delivery = `${deliveryCoords.lat},${deliveryCoords.lng}`;

            // Create route: Driver -> Pickup -> Delivery
            const routeUrl = `${baseUrl}${origin}/${pickup}/${delivery}/`;

            console.log('Generated route URL:', routeUrl);

            // Open in new tab
            window.open(routeUrl, '_blank');
        } catch (error) {
            console.error('Error generating Google Maps route:', error);
            showToast({ message: "Failed to generate route. Please check location data.", type: "error" });
        }
    };

    return (
        <>
            <Navbar variant="driver" logoLink="/dashboard" />

            <section className={`delivery-status smooth-appear ${visible ? "show" : ""}`}>
                <Back />
                <h1>{t('dashboard.deliveryInfo')}</h1>

                <p className="delivery-status__parties-info__container-label">{t('dashboard.pickupTracking')}</p>
                <div className="delivery-status__tracker">
                    {DELIVERY_STATUS_STEPS.map((step, index) => {
                        const isCompleted = index < currentIndex;
                        const isActive = index === currentIndex;

                        return (
                            <div key={step} className="delivery-status__step">
                                <div className="delivery-status__dot-wrapper">
                                    <div className={`dot ${isCompleted ? "completed" : ""} ${isActive ? "active" : ""}`}>
                                        {step === "heading_to_pickup" ? (
                                            <HugeiconsIcon
                                                icon={isCompleted ? Tick02Icon : Pickup02Icon}
                                                color="currentColor"
                                                strokeWidth={isCompleted ? "3" : "1.75"}
                                                className="hugeicons-icon"
                                            />
                                        ) : step === "picked_up" ? (
                                            <HugeiconsIcon
                                                icon={isCompleted ? Tick02Icon : TruckDeliveryIcon}
                                                color="currentColor"
                                                strokeWidth={isCompleted ? "3" : "1.75"}
                                                className="hugeicons-icon"
                                            />
                                        ) : step === "delivered" ? (
                                            <HugeiconsIcon
                                                icon={isCompleted ? Tick02Icon : PackageDeliveredIcon}
                                                color="currentColor"
                                                strokeWidth={isCompleted ? "3" : "1.75"}
                                                className="hugeicons-icon"
                                            />
                                        ) : null}
                                    </div>
                                </div>

                                <span className={`label ${isActive ? "active" : ""}`}>
                                    {getDeliveryStatusLabels(t)[step]}
                                </span>

                                {index < DELIVERY_STATUS_STEPS.length - 1 && (
                                    <div className={`bar ${index < currentIndex ? "completed" : ""}`} />
                                )}
                            </div>
                        );
                    })}
                </div>

                {/* DRIVER ACTIONS */}
                {isAssignedDriver && (
                    <div className="delivery-status__controls">
                        {/* GOOGLE MAPS ROUTE BUTTON */}
                        <button
                            className="delivery-status__btn delivery-status__btn--secondary"
                            onClick={generateGoogleMapsRoute}
                        >
                            <HugeiconsIcon
                                icon={Location01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {getMapsRouteButtonLabel(t)}
                        </button>

                        {/* STATUS UPDATE BUTTON */}
                        {delivery.status !== "delivered" && (
                            <button
                                className="delivery-status__btn"
                                onClick={handleNextStatus}
                                disabled={updating}
                            >
                                {normalizeDeliveryStatus(delivery.status) === "heading_to_pickup" ? (
                                    <HugeiconsIcon
                                        icon={TruckDeliveryIcon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                ) : normalizeDeliveryStatus(delivery.status) === "picked_up" ? (
                                    <HugeiconsIcon
                                        icon={PackageDeliveredIcon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                ) : null}
                                {updating
                                    ? t("dashboard.updating")
                                    : getStatusAdvanceButtonLabel(delivery.status, t)}
                            </button>
                        )}
                    </div>
                )}

                <h1>{t("dashboard.listingInfo")}</h1>

                <div className="delivery-status__summary">
                    <img
                        src={listing?.images?.[0]?.image_url || "/placeholder.jpg"}
                        alt={listing?.title}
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
                                                {t('dashboard.generallyHazardous')}
                                            </>
                                        }>
                                            <p>
                                                {t('dashboard.protectiveGear')}
                                            </p>
                                        </Tippy>
                                    ) : (
                                        <Tippy content={
                                            <>
                                                <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                                {t('dashboard.canBeHazardous')}
                                            </>
                                        }>
                                            <p>
                                                {t('dashboard.handleWithCare')}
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
                            <p
                                className="delivery-status__summary-info__title"
                                onClick={() => navigate(`${USER_FRONTEND_URL}/listing/${listing?.listing_id}`)}
                                style={{ cursor: "pointer" }}
                            >
                                <p>{listing?.title}</p>
                                <Tippy content={"Open Listing Page"}>
                                    <a>
                                        <HugeiconsIcon icon={LinkCircle02Icon} color="currentColor" strokeWidth="2.25" className="hugeicons-icon" />
                                    </a>
                                </Tippy>
                            </p>
                            <p className="delivery-status__summary-info__meta">
                                <span className="delivery-status__summary-info__meta-price">Rs. {formatCurrency(listing?.price)}</span>
                                for
                                <span className="delivery-status__summary-info__meta-quantity">{listing?.quantity} {listing?.unit}</span>
                            </p>
                        </div>

                        {pricing && (
                            <div className="delivery-status__pricing">
                                <div className="delivery-status__pricing-row">
                                    <span>Subtotal</span>
                                    <strong>Rs. {formatCurrency(pricing.subtotal)}</strong>
                                </div>
                                <div className="delivery-status__pricing-row">
                                    <span>Delivery charge</span>
                                    <strong>Rs. {formatCurrency(pricing.deliveryCharge)}</strong>
                                </div>
                                <div className="delivery-status__pricing-row delivery-status__pricing-row--total">
                                    <span>Total</span>
                                    <strong>Rs. {formatCurrency(pricing.total)}</strong>
                                </div>
                            </div>
                        )}

                        <div className="delivery-status__parties">
                            {seller && (
                                <div
                                    className="delivery-status__parties-item"
                                >
                                    <img
                                        src={seller.profile_image || "/placeholder.jpg"}
                                        alt={seller.name}
                                    />
                                    <div className="delivery-status__parties-info__container">
                                        <p className="delivery-status__parties-info__container-label">Seller</p>
                                        <p className="delivery-status__parties-info__container-value">{seller.name}</p>
                                    </div>
                                </div>
                            )}

                            {buyer && (
                                <div
                                    className="delivery-status__parties-item"
                                >
                                    <img
                                        src={buyer.user?.profile_image || "/placeholder.jpg"}
                                        alt={buyer.org_name}
                                    />
                                    <div className="delivery-status__parties-info__container">
                                        <p className="delivery-status__parties-info__container-label">Buyer</p>
                                        <p className="delivery-status__parties-info__container-value">{buyer.org_name}</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* Bottom Navigation - Only for authenticated drivers */}
            {driver && (
                <BottomNav
                    isAuthenticated={!!driver}
                />
            )}
        </>
    );
}
