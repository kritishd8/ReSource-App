import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../hooks/api";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import getShortLocation from "../utils/getShortLocation";
import useMe from "../hooks/useMe";
import { useToast } from "../contexts/ToastContext";
import Back from "../components/Back";
import { useConfirm } from "../contexts/ConfirmContext";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";
import { formatNumber } from "../utils/formatNumber";
import { formatCurrency } from "../utils/pricing";
import { translateCategory } from "../utils/translateCategory";

import { PhotoProvider, PhotoView } from "react-photo-view";
import "react-photo-view/dist/react-photo-view.css";

import { HugeiconsIcon } from '@hugeicons/react';
import { Tag02Icon, Edit03Icon, Delete01Icon, DeliveryTruck01Icon, UserIcon, Clock01Icon, CheckmarkSquare03Icon, DeliveryDelay02Icon, Zoom } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

function timeAgo(date, t) {
    const seconds = Math.floor((new Date() - date) / 1000);
    let interval = seconds / 31536000;
    if (interval > 1) return t("listing.timeAgo.years", { count: Math.floor(interval) });
    interval = seconds / 2592000;
    if (interval > 1) return t("listing.timeAgo.months", { count: Math.floor(interval) });
    interval = seconds / 86400;
    if (interval > 1) return t("listing.timeAgo.days", { count: Math.floor(interval) });
    interval = seconds / 3600;
    if (interval > 1) return t("listing.timeAgo.hours", { count: Math.floor(interval) });
    interval = seconds / 60;
    if (interval > 1) return t("listing.timeAgo.minutes", { count: Math.floor(interval) });
    return t("listing.timeAgo.justNow");
}

function WasteListingView() {
    const { t } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useMe();
    const { showToast } = useToast();
    const [visible, setVisible] = useState(false);
    const { confirm } = useConfirm();
    const { setListingTitle } = useDocumentTitle();

    const [listing, setListing] = useState(null);
    const [activeImage, setActiveImage] = useState(null);
    const [buyer, setBuyer] = useState(null);
    const [deliveryId, setDeliveryId] = useState(null);
    const [pricing, setPricing] = useState(null);

    useEffect(() => {
        setVisible(true);
    }, []);

    useEffect(() => {
        const fetchListing = async () => {
            try {
                const res = await api.get(`/listings/${id}`);
                if (!res.data.listing) {
                    navigate("/dashboard");
                    return;
                }
                setListing(res.data.listing);
                setActiveImage(res.data.listing.images?.[0]?.image_url || null);
                setBuyer(res.data.buyer);
                setDeliveryId(res.data.listing.pickupRequests?.[0]?.delivery?.delivery_id || null);
                setPricing(res.data.pricing || null);

                // Update document title with listing name
                setListingTitle(res.data.listing);
            } catch {
                showToast({ message: t("listing.failedLoad"), type: "error" });
            }
        };
        fetchListing();
    }, [id]);

    const deleteListing = async () => {
        const confirmed = await confirm({
            title: t("listing.confirmDeleteTitle"),
            message: t("listing.confirmDeleteMessage"),
            type: "danger",
        });

        if (!confirmed) return;

        try {
            await api.delete(`/listings/${id}`);
            showToast({ message: t("listing.deleted"), type: "success" });
            navigate("/dashboard");
        } catch {
            showToast({ message: t("listing.failedDelete"), type: "error" });
        }
    };

    const deleteListingAdmin = async () => {
        const confirmed = await confirm({
            title: t("listing.confirmDeleteTitle"),
            message: t("listing.confirmDeleteMessage"),
            type: "danger",
        });
        if (!confirmed) return;

        try {
            await api.delete(`/admin/listings/${id}`);
            showToast({ message: t("listing.deleted"), type: "success" });
            navigate("/moderator/dashboard/listings");
        } catch {
            showToast({ message: t("listing.failedDelete"), type: "error" });
        }
    }

    const requestPickup = async () => {
        const confirmed = await confirm({
            title: t("listing.requestPickup"),
            message: (
                <div className="confirm-modal__pricing">
                    <div className="confirm-modal__pricing-row">
                        <span>{t("listing.subtotal")}</span>
                        <strong>Rs. {formatCurrency(pricing?.subtotal)}</strong>
                    </div>
                    <div className="confirm-modal__pricing-row">
                        <span>{t("listing.deliveryCharge")}</span>
                        <strong>Rs. {formatCurrency(pricing?.deliveryCharge)}</strong>
                    </div>
                    <div className="confirm-modal__pricing-row confirm-modal__pricing-row--total">
                        <span>{t("listing.total")}</span>
                        <strong>Rs. {formatCurrency(pricing?.total)}</strong>
                    </div>
                    <p className="confirm-modal__pricing-meta">
                        {t("listing.pickupAutoCalcMeta")}
                    </p>
                </div>
            ),
            type: "normal",
            confirmLabel: t("listing.confirmPickup"),
        });

        if (!confirmed) return;

        try {
            await api.post(`/pickup/request/${id}`);
            showToast({
                message: t("listing.pickupRequested"),
                type: "success",
            });
            // refetch listing to get updated status
            setListing((prev) => ({ ...prev, status: "pending", buyer_id: user.user_id }));
            window.location.reload();
        } catch (err) {
            console.error(err);
            showToast({
                message: err?.response?.data?.message || t("listing.failedPickupRequest"),
                type: "error",
            });
        }
    };

    if (!listing) return null;

    const isBuyer = user?.user_id === listing.buyer_id;
    const isOwner = user?.user_id === listing.user_id;
    const isPendingOrCompleted = listing.status === "pending" || listing.status === "completed";

    let bannerMessage = null;
    let bannerClass = "";
    let showPickupButton = false;

    if (isPendingOrCompleted) {
        if (listing.status === "pending") {
            bannerClass = "alert__banner--pending";

            if (isBuyer) {
                bannerMessage = t("listing.banner.pickupInProgressByYou");
            } else if (isOwner) {
                bannerMessage = (
                    <>
                        {t("listing.banner.pickupInProgressBy")}{" "}
                        <Link
                            to={`/profile/${listing.buyer_id}`}
                            className="alert__banner-link"
                        >
                            {buyer?.name || t("listing.unknown")}
                        </Link>
                    </>
                );
            } else {
                bannerMessage = (
                    <>
                        {t("listing.banner.alreadyBoughtBy")}{" "}
                        <Link
                            to={`/profile/${listing.buyer_id}`}
                            className="alert__banner-link"
                        >
                            {buyer?.name || t("listing.unknown")}
                        </Link>
                    </>
                );
            }
        } else if (listing.status === "completed") {
            bannerClass = "alert__banner--completed";

            if (isBuyer) {
                bannerMessage = t("listing.banner.pickedUpByYou");
            } else if (isOwner) {
                bannerMessage = (
                    <>
                        {t("listing.banner.pickedUpBy")}{" "}
                        <Link
                            to={`/profile/${listing.buyer_id}`}
                            className="alert__banner-link"
                        >
                            {buyer?.name || t("listing.unknown")}
                        </Link>
                    </>
                );
            } else {
                bannerMessage = (
                    <>
                        {t("listing.banner.alreadyBoughtBy")}{" "}
                        <Link
                            to={`/profile/${listing.buyer_id}`}
                            className="alert__banner-link"
                        >
                            {buyer?.name || t("listing.unknown")}
                        </Link>
                    </>
                );
            }
        }
    } else {
        // listing is still active
        showPickupButton = user?.role === "recycler";
    }

    return (
        <>
            <Navbar
                variant={user?.role === "moderator" || user?.role === "admin" ? "Moderator" : "User"}
                isAuthenticated={!!user}
                isVerified={user?.email_verified}
                logoLink="/dashboard"
                hideCreateBtn={true}
            />

            <section className={`smooth-appear ${visible ? "show listing-view" : "listing-view"}`}>
                <Back />
                <div className="listing-view__container">
                    <div className="listing-view__left">
                        <PhotoProvider loop maskOpacity={0.85}>
                            {listing.images.map((img) => (
                                <PhotoView key={img.image_id} src={img.image_url}>
                                    {img.image_url === activeImage && (
                                        <div className="listing-view__main-image">
                                            <img
                                                src={img.image_url}
                                                alt={listing.title}
                                                className="listing-view__main-img"
                                                style={{ objectFit: "cover", cursor: "zoom-in" }}
                                            />
                                        </div>
                                    )}
                                </PhotoView>
                            ))}

                            {/* Carousel thumbnails */}
                            <div className="listing-view__carousel">
                                {listing.images.map((img) => (
                                    <img
                                        key={img.image_id}
                                        src={img.image_url}
                                        className={`listing-view__thumb ${img.image_url === activeImage ? "active" : ""
                                            }`}
                                        onClick={() => setActiveImage(img.image_url)}
                                    />
                                ))}
                            </div>
                        </PhotoProvider>
                    </div>

                    {/* RIGHT */}
                    <div className="listing-view__right">
                        {bannerMessage && (
                            <div className={`alert__banner ${bannerClass}`}>
                                <HugeiconsIcon
                                    icon={listing.status === "completed" ? CheckmarkSquare03Icon : DeliveryTruck01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                <p>{bannerMessage}</p>
                            </div>
                        )}

                        <p className="listing-view__category">
                            <HugeiconsIcon
                                icon={Tag02Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            /> {translateCategory(listing.category?.category_name, t)}
                        </p>

                        <h1>{listing.title}</h1>

                        <p className="listing-view__meta">
                            <Tippy content={t("listing.clickProfile")}>
                                <Link to={`/profile/${listing.user_id}`}>
                                    <HugeiconsIcon
                                        icon={UserIcon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {listing.user?.name || t("listing.unknown")}
                                </Link>
                            </Tippy>
                            <span className="listing-view__meta-bullet">&#9679;</span>
                            <HugeiconsIcon
                                icon={Clock01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                            {t("listing.added")} {timeAgo(new Date(listing.created_at), t)}
                        </p>

                        <p className="listing-view__price">
                            Rs. {formatCurrency(listing.price)}/-
                            <span className="listing-view__price-unit">
                                <span className="for">{t("listing.for")}</span>
                                {formatNumber(listing.quantity)} {listing.unit}
                            </span>
                        </p>

                        {user?.role === "recycler" && pricing && (
                            <div className="listing-view__pricing-card">
                                <div className="listing-view__pricing-row">
                                    <span>{t("listing.subtotal")}</span>
                                    <strong>Rs. {formatCurrency(pricing.subtotal)}</strong>
                                </div>
                                <div className="listing-view__pricing-row">
                                    <span>{t("listing.deliveryCharge")}</span>
                                    <strong>Rs. {formatCurrency(pricing.deliveryCharge)}</strong>
                                </div>
                                <div className="listing-view__pricing-row listing-view__pricing-row--total">
                                    <span>{t("listing.totalPayable")}</span>
                                    <strong>Rs. {formatCurrency(pricing.total)}</strong>
                                </div>
                            </div>
                        )}

                        <p className="listing-view__description">{listing.description}</p>

                        <div className="listing-view__section">
                            <h4>{t("listing.pickupLocation")}</h4>
                            <p>{getShortLocation(listing.pickup_location)}</p>
                        </div>

                        {listing?.user_id === user?.user_id && listing.status !== "completed" && listing.status !== "pending" && (
                            <div className="listing-view__actions">
                                <button className="btn-danger" onClick={deleteListing}>
                                    <HugeiconsIcon
                                        icon={Delete01Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t("listing.removeListing")}
                                </button>

                                <button className="btn-primary" onClick={() => navigate(`/listing/${id}/edit`)}>
                                    <HugeiconsIcon
                                        icon={Edit03Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t("listing.editListing")}
                                </button>
                            </div>
                        )}

                        {(user?.role === "admin" || user?.role === "moderator") && listing.status !== "completed" && listing.status !== "pending" && (
                            <div className="listing-view__actions">
                                <button className="btn-danger" onClick={deleteListingAdmin}>
                                    <HugeiconsIcon
                                        icon={Delete01Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t("listing.removeListing")}
                                </button>
                            </div>
                        )}

                        {showPickupButton && (
                            <div className="listing-view__actions">
                                <button className="btn-primary" onClick={requestPickup}>
                                    <HugeiconsIcon
                                        icon={DeliveryTruck01Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t("listing.requestPickup")}
                                </button>
                            </div>
                        )}

                        {isPendingOrCompleted && (isBuyer || isOwner || user?.role === "admin" || user?.role === "moderator") && (
                            <div className="listing-view__actions">
                                <button className="btn-primary" onClick={() => navigate(`/delivery/${deliveryId}`)}>
                                    <HugeiconsIcon
                                        icon={DeliveryDelay02Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t("listing.viewPickupInfo")}
                                </button>
                            </div>
                        )}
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

export default WasteListingView;
