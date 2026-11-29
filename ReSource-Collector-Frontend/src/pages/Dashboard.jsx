import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../hooks/api";
import usePushNotifications from "../hooks/usePushNotifications";
import Navbar from "../components/Navbar";
import { useToast } from "../contexts/ToastContext";
import { HugeiconsIcon } from "@hugeicons/react";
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
    Location01Icon,
    ArrowRight01Icon,
    ArrowLeft01Icon
} from "@hugeicons/core-free-icons";
import DeliveryCard from "../components/DeliveryCard";
import PickupRequest from "../components/PickupRequest";
import BottomNav from "../components/BottomNav";
import { io } from "socket.io-client";
import { useConfirm } from "../contexts/ConfirmContext";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";
import {
    DELIVERY_STATUS_STEPS,
    getDeliveryStatusLabels,
    normalizeDeliveryStatus,
    getDeliveryStepIndex,
    getStatusAdvanceButtonLabel,
    getStatusAdvanceSuccessMessage,
    getMapsRouteButtonLabel,
} from "../utils/deliveryStatus";
import { formatNumber } from "../utils/formatNumber";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";

const PICKUP_TIMEOUT = 30000;

const USER_FRONTEND_URL = import.meta.env.VITE_USER_FRONTEND_URL;



function Dashboard() {
    const { t } = useTranslation();

    const navigate = useNavigate();

    const { showToast } = useToast();

    const socketRef = useRef(null);



    const [driver, setDriver] = useState(null);
    const [currentOffer, setCurrentOffer] = useState(null);
    const [completedDeliveries, setCompletedDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeDelivery, setActiveDelivery] = useState(null);
    const [activeListing, setActiveListing] = useState(null);
    const [activeBuyer, setActiveBuyer] = useState(null);
    const [activeSeller, setActiveSeller] = useState(null);
    const [activePricing, setActivePricing] = useState(null);
    const [updating, setUpdating] = useState(false);

    const [completedPage, setCompletedPage] = useState(1);
    const [completedPagination, setCompletedPagination] = useState(null);

    const [visible, setVisible] = useState(false);

    const { confirm } = useConfirm();

    usePushNotifications(driver, "collector");

    useEffect(() => {
        setVisible(true);
        fetchDriver();
    }, []);

    const fetchDriver = async () => {
        try {
            const res = await api.get("/driver/me");
            setDriver(res.data.driver);
        } catch {
            navigate("/login");
        } finally {
            setLoading(false);
        }
    };

    const fetchAssigned = async () => {
        if (!driver) return;
        try {
            const res = await api.get(`/driver/deliveries/assigned/${driver.driver_id}?page=1`);

            if (res.data.deliveries && res.data.deliveries.length > 0) {
                const firstDelivery = res.data.deliveries[0];
                const detailRes = await api.get(`/driver/deliveries/${firstDelivery.delivery_id}`);
                setActiveDelivery(detailRes.data.delivery);
                setActiveListing(detailRes.data.delivery.pickup.listing);
                setActiveBuyer(detailRes.data.delivery.pickup.recycler);
                setActiveSeller(detailRes.data.delivery.pickup.listing.user);
                setActivePricing(detailRes.data.pricing || null);
            } else {
                setActiveDelivery(null);
                setActiveListing(null);
                setActiveBuyer(null);
                setActiveSeller(null);
                setActivePricing(null);
            }
        } catch (err) {
            console.error("fetchAssigned error:", err);
            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedAssigned"), type: "error" });
        }
    };

    const fetchCompleted = async (p = completedPage) => {
        if (!driver) return;
        try {
            const res = await api.get(`/driver/deliveries/completed/${driver.driver_id}?page=${p}`);
            setCompletedDeliveries(res.data.deliveries);
            setCompletedPagination(res.data.pagination);
        } catch (err) {
            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedCompleted"), type: "error" });
        }
    };

    useEffect(() => { fetchAssigned(); }, [driver]);
    useEffect(() => { fetchCompleted(); }, [driver, completedPage]);

    const currentIndex = activeDelivery
        ? getDeliveryStepIndex(activeDelivery.status)
        : -1;
    const isAssignedDriver = activeDelivery ? activeDelivery.driver_id === driver.driver_id : false;

    const handleNextStatus = async () => {
        if (!activeDelivery || !isAssignedDriver) return;

        const nextIndex = currentIndex + 1;
        if (nextIndex >= DELIVERY_STATUS_STEPS.length) return;

        const newStatus = DELIVERY_STATUS_STEPS[nextIndex];
        setUpdating(true);

        try {
            const res = await api.put(`/driver/deliveries/${activeDelivery?.delivery_id}/status`, {
                status: newStatus,
            });
            if (newStatus === "delivered") {
                showToast({ message: t("dashboard.toast.deliveryCompleted"), type: "success" });
                setActiveDelivery(null);
                setActiveListing(null);
                setActiveBuyer(null);
                setActiveSeller(null);
                setActivePricing(null);
                fetchAssigned(1);
                fetchCompleted(1);
            } else {
                setActiveDelivery(res.data.delivery);
                showToast({ message: getStatusAdvanceSuccessMessage(newStatus, t), type: "success" });
                fetchAssigned();
            }
        } catch (err) {
            console.error(err);
            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedUpdateStatus"), type: "error" });
        } finally {
            setUpdating(false);
        }
    };

    const generateGoogleMapsRoute = () => {
        if (!activeDelivery || !activeListing || !activeBuyer) return;
        try {
            const driverLocation = typeof driver.location === 'string'
                ? JSON.parse(driver.location)
                : driver.location;

            const pickupLocation = typeof activeListing.pickup_location === 'string'
                ? JSON.parse(activeListing.pickup_location)
                : activeListing.pickup_location;

            const deliveryLocation = typeof activeBuyer.user.address === 'string'
                ? JSON.parse(activeBuyer.user.address)
                : activeBuyer.user.address;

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

            if (!driverCoords?.lat || !driverCoords?.lng ||
                !pickupCoords?.lat || !pickupCoords?.lng ||
                !deliveryCoords?.lat || !deliveryCoords?.lng) {
                throw new Error(t('dashboard.toast.invalidCoords'));
            }

            const baseUrl = "https://www.google.com/maps/dir/";
            const origin = `${driverCoords.lat},${driverCoords.lng}`;
            const pickup = `${pickupCoords.lat},${pickupCoords.lng}`;
            const delivery = `${deliveryCoords.lat},${deliveryCoords.lng}`;

            const routeUrl = `${baseUrl}${origin}/${pickup}/${delivery}/`;
            window.open(routeUrl, '_blank');
        } catch (error) {
            console.error('Error generating Google Maps route:', error);
            showToast({ message: t("dashboard.toast.failedRoute"), type: "error" });
        }
    };



    // SOCKET SETUP

    useEffect(() => {

        if (!driver) return;



        const socket = io(import.meta.env.VITE_BACKEND_URI);

        socketRef.current = socket;



        socket.emit("joinDriverRoom", driver.driver_id);



        // New offer (only one at a time now)

        socket.on("pickup_offer", (pickup) => {

            setCurrentOffer(pickup);

            showToast({ message: t("dashboard.toast.newPickupRequest", { name: pickup.recycler_name }), type: "info" });

        });



        // Auto-rejected by server (timeout)

        socket.on("pickup_offer_expired", () => {

            showToast({ message: t("dashboard.toast.pickupOfferExpired"), type: "info" });

            setCurrentOffer(null);

        });



        // Auto-assigned by server

        socket.on("pickup_assigned", () => {

            showToast({ message: t("dashboard.toast.pickupAssigned"), type: "success" });

            setCurrentOffer(null);

            fetchAssigned();

        });



        return () => {

            socket.disconnect();

        };

    }, [driver]);



    const acceptPickup = async (pickup_id) => {

        try {

            await api.post(`/pickup/accept/${pickup_id}`);

            setCurrentOffer(null);

            fetchAssigned();

            showToast({ message: t("dashboard.toast.pickupAccepted"), type: "success" });

        } catch (err) {

            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedAccept"), type: "error" });

        }

    };



    const rejectPickup = async (pickup_id) => {

        const confirmed = await confirm({

            title: t("dashboard.confirmRejectTitle"),

            message: t("dashboard.confirmRejectMessage"),

            type: "danger",

        });



        if (!confirmed) return;



        try {

            await api.post(`/pickup/reject/${pickup_id}`);

            setCurrentOffer(null);

        } catch (err) {

            showToast({ message: err.response?.data?.message || t("dashboard.toast.failedReject"), type: "error" });

        }

    };



    const handleAutoTimeout = () => {

        showToast({ message: t("dashboard.toast.pickupOfferExpired"), type: "info" });

        setCurrentOffer(null);

    };







    const goToCompletedPage = (newPage) => {

        setCompletedPage(newPage);

        // Scroll to Completed Deliveries section after navigation with navbar offset

        setTimeout(() => {

            const completedHeader = document.querySelector('#completed-deliveries-section');

            if (completedHeader) {

                const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;

                const scrollOffset = completedHeader.offsetTop - navbarHeight - 20;

                window.scrollTo({ top: scrollOffset, behavior: 'smooth' });

            }

        }, 150);

    };



    if (loading) return null;



    return (

        <>

            <Navbar variant="driver" logoLink="/dashboard" />



            <section className={`smooth-appear ${visible ? "show dashboard__content dashboard-page" : "dashboard__content dashboard-page"}`}>

                <div className="dashboard__listings">

                    {/* Incoming Offer Section */}

                    {currentOffer && (

                        <>

                            <h2 className="dashboard__heading">{t("dashboard.incomingOffer")}</h2>

                            <div className="dashboard__listing-grid">

                                <PickupRequest

                                    pickup={currentOffer}

                                    timeout={PICKUP_TIMEOUT}

                                    onReject={rejectPickup}

                                    onAccept={acceptPickup}

                                    onTimeout={handleAutoTimeout}

                                />

                            </div>

                        </>

                    )}



                    {/* Active/Assigned Section (embedded delivery status) */}
                    {activeDelivery ? (
                        <>
                            <h2 className="dashboard__heading">{t("dashboard.activeDelivery")}</h2>
                            <div className="delivery-status inline-delivery-status">
                                <p className="delivery-status__parties-info__container-label">{t("dashboard.pickupTracking")}</p>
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
                                        {activeDelivery.status !== "delivered" && (
                                            <button
                                                className="delivery-status__btn"
                                                onClick={handleNextStatus}
                                                disabled={updating}
                                            >
                                                {normalizeDeliveryStatus(activeDelivery.status) === "heading_to_pickup" ? (
                                                    <HugeiconsIcon
                                                        icon={TruckDeliveryIcon}
                                                        color="currentColor"
                                                        strokeWidth="2"
                                                        className="hugeicons-icon"
                                                    />
                                                ) : normalizeDeliveryStatus(activeDelivery.status) === "picked_up" ? (
                                                    <HugeiconsIcon
                                                        icon={PackageDeliveredIcon}
                                                        color="currentColor"
                                                        strokeWidth="2"
                                                        className="hugeicons-icon"
                                                    />
                                                ) : null}
                                                {updating
                                                    ? t("dashboard.updating")
                                                    : getStatusAdvanceButtonLabel(activeDelivery.status, t)}
                                            </button>
                                        )}
                                    </div>
                                )}

                                <h3 style={{ fontSize: "1.25rem", fontWeight: "600", color: "#1b4332", marginBottom: "1rem" }}>{t("dashboard.listingInfo")}</h3>

                                <div className="delivery-status__summary">
                                    <img
                                        src={activeListing?.images?.[0]?.image_url || "/placeholder.jpg"}
                                        alt={activeListing?.title}
                                    />

                                    <div className="delivery-status__summary-info">
                                        <div>
                                            {activeListing?.category?.category_name === "E-waste"
                                                || activeListing?.category?.category_name === "Metal"
                                                || activeListing?.category?.category_name === "Plastic" ? (
                                                <div className={`delivery-status__listing-alert ${activeListing?.category?.category_name === "E-waste" ? "delivery-status__listing-alert__danger" : "delivery-status__listing-alert__warning"}`} >
                                                    <HugeiconsIcon
                                                        icon={Alert02Icon}
                                                        color="currentColor"
                                                        strokeWidth="2.5"
                                                        className="hugeicons-icon"
                                                    />
                                                    {activeListing?.category?.category_name === "E-waste" ? (
                                                        <Tippy content={
                                                            <>
                                                                <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                                                {t("dashboard.generallyHazardous")}
                                                            </>
                                                        }>
                                                            <p style={{ margin: 0 }}>
                                                                {t("dashboard.protectiveGear")}
                                                            </p>
                                                        </Tippy>
                                                    ) : (
                                                        <Tippy content={
                                                            <>
                                                                <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                                                {t("dashboard.canBeHazardous")}
                                                            </>
                                                        }>
                                                            <p style={{ margin: 0 }}>
                                                                {t("dashboard.handleWithCare")}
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
                                                {translateCategory(activeListing?.category?.category_name, t)}
                                            </p>
                                            <div
                                                className="delivery-status__summary-info__title"
                                                onClick={() => navigate(`${USER_FRONTEND_URL}/listing/${activeListing?.listing_id}`)}
                                                style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: "0.25rem" }}
                                            >
                                                <p style={{ margin: 0 }}>{activeListing?.title}</p>
                                                <Tippy content={t("dashboard.openListingPage")}>
                                                    <span style={{ display: "inline-flex", alignItems: "center" }}>
                                                        <HugeiconsIcon icon={LinkCircle02Icon} color="currentColor" strokeWidth="2.25" className="hugeicons-icon" />
                                                    </span>
                                                </Tippy>
                                            </div>
                                            <p className="delivery-status__summary-info__meta">
                                                <span className="delivery-status__summary-info__meta-price">Rs. {formatCurrency(activeListing?.price)}</span>
                                                {" for "}
                                                <span className="delivery-status__summary-info__meta-quantity">{activeListing?.quantity} {activeListing?.unit}</span>
                                            </p>
                                        </div>

                                        {activePricing && (
                                            <div className="delivery-status__pricing">
                                                <div className="delivery-status__pricing-row">
                                                    <span>{t("dashboard.subtotal")}</span>
                                                    <strong>Rs. {formatCurrency(activePricing.subtotal)}</strong>
                                                </div>
                                                <div className="delivery-status__pricing-row">
                                                    <span>{t("dashboard.deliveryCharge")}</span>
                                                    <strong>Rs. {formatCurrency(activePricing.deliveryCharge)}</strong>
                                                </div>
                                                <div className="delivery-status__pricing-row delivery-status__pricing-row--total">
                                                    <span>{t("dashboard.total")}</span>
                                                    <strong>Rs. {formatCurrency(activePricing.total)}</strong>
                                                </div>
                                            </div>
                                        )}

                                        <div className="delivery-status__parties">
                                            {activeSeller && (
                                                <div
                                                    className="delivery-status__parties-item"
                                                >
                                                    <img
                                                        src={activeSeller.profile_image || "/placeholder.jpg"}
                                                        alt={activeSeller.name}
                                                    />
                                                    <div className="delivery-status__parties-info__container">
                                                        <p className="delivery-status__parties-info__container-label">{t("dashboard.seller")}</p>
                                                        <p className="delivery-status__parties-info__container-value">{activeSeller.name}</p>
                                                    </div>
                                                </div>
                                            )}

                                            {activeBuyer && (
                                                <div
                                                    className="delivery-status__parties-item"
                                                >
                                                    <img
                                                        src={activeBuyer.user?.profile_image || "/placeholder.jpg"}
                                                        alt={activeBuyer.org_name}
                                                    />
                                                    <div className="delivery-status__parties-info__container">
                                                        <p className="delivery-status__parties-info__container-label">{t("dashboard.buyer")}</p>
                                                        <p className="delivery-status__parties-info__container-value">{activeBuyer.org_name}</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        /* Empty State if there's no active delivery and no incoming offer */
                        !currentOffer && (
                            <p style={{ color: "#777", fontStyle: "italic", fontSize: "1.1rem", padding: "1.5rem 0" }}>
                                {t("dashboard.emptyState")}
                            </p>
                        )
                    )}



                    <div className="dashboard__feature-card">
                        <div>
                            <h2>{t("dashboard.weeklyEarnings")}</h2>
                            <p>
                                {t("dashboard.weeklyEarningsDesc")}
                            </p>
                        </div>

                        <button
                            className="btn-secondary"
                            onClick={() => navigate("/earnings")}
                        >
                            <HugeiconsIcon
                                icon={Tag02Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {t("dashboard.viewEarnings")}
                        </button>
                    </div>

                    <h2 id="completed-deliveries-section" className="dashboard__heading">{t("dashboard.completedDeliveries")}</h2>

                    {completedDeliveries.length === 0 && <p>{t("dashboard.noCompletedDeliveries")}</p>}

                    <div className="dashboard__listing-grid">

                        {completedDeliveries.map((d) => (

                            <DeliveryCard key={d.delivery_id} delivery={d} fetchAssigned={fetchAssigned} />

                        ))}

                    </div>



                    {completedPagination && completedPagination.totalPages > 1 && (

                        <div className="pagination">

                            <button

                                className="pagination-btn pagination__prev"

                                disabled={!completedPagination.hasPrev}

                                onClick={() => goToCompletedPage(completedPagination.page - 1)}

                            >

                                <HugeiconsIcon

                                    icon={ArrowLeft01Icon}

                                    color="currentColor"

                                    strokeWidth="2"

                                    className="hugeicons-icon"

                                />

                            </button>



                            <span className="pagination__page">

                                <span className="pagination__page-active">

                                    {formatNumber(completedPagination.page)}

                                </span>{" "}

                                /{" "}

                                <span className="pagination__page-total">

                                    {formatNumber(completedPagination.totalPages)}

                                </span>

                            </span>



                            <button

                                className="pagination-btn pagination__next"

                                disabled={!completedPagination.hasNext}

                                onClick={() => goToCompletedPage(completedPagination.page + 1)}

                            >

                                <HugeiconsIcon

                                    icon={ArrowRight01Icon}

                                    color="currentColor"

                                    strokeWidth="2"

                                    className="hugeicons-icon"

                                />

                            </button>

                        </div>

                    )}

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



export default Dashboard;

