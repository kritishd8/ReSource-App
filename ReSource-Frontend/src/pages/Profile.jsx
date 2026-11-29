import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import useMe from "../hooks/useMe";
import { useToast } from "../contexts/ToastContext";
import api from "../hooks/api";
import ListingCard from "../components/ListingCard";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";
import defaultProfileImage from "../assets/default-profile.jpg";
import { useConfirm } from "../contexts/ConfirmContext";

import { formatNumber } from "../utils/formatNumber";
import { translateCategory } from "../utils/translateCategory";
import ImpactSummary from "../components/ImpactSummary";
import ImpactCategoryChart from "../components/ImpactCategoryChart";
import RecentImpactList from "../components/RecentImpactList";

import { HugeiconsIcon } from '@hugeicons/react';
import { Location06Icon, Mail01Icon, Edit03Icon, CheckmarkBadge02Icon, Call02Icon, Globe02Icon, Clock01Icon, UnavailableIcon, ShoppingBag03Icon, NewsIcon, ElectricPlugsIcon, MagnetIcon, MilkBottleIcon, HelpCircleIcon, GoogleDocIcon, ArrowRight01Icon, ArrowLeft01Icon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import getShortLocation from "../utils/getShortLocation";

function getTime(profile, t) {
    const timeDiff = new Date().getTime() - new Date(profile.created_at).getTime();
    const daysDiff = Math.floor(timeDiff / 86400000);
    const weeksDiff = Math.floor(daysDiff / 7);
    const monthsDiff = Math.floor(daysDiff / 30);
    const yearsDiff = Math.floor(daysDiff / 365);

    if (daysDiff === 0) {
        return t('profile.timeAgo.today');
    } else if (daysDiff === 1) {
        return t('profile.timeAgo.yesterday');
    } else if (daysDiff <= 7 && weeksDiff === 1) {
        return t('profile.timeAgo.lastWeek');
    } else if (daysDiff > 7 && daysDiff <= 28) {
        return t('profile.timeAgo.days', { count: daysDiff });
    } else if (daysDiff > 28 && daysDiff <= 30 * 4 && monthsDiff === 1) {
        return t('profile.timeAgo.lastMonth');
    } else if (daysDiff > 30 * 4 && monthsDiff <= 11) {
        return t('profile.timeAgo.months', { count: monthsDiff });
    } else if (daysDiff > 365 * 11 && yearsDiff === 1) {
        return t('profile.timeAgo.lastYear');
    } else {
        return t('profile.timeAgo.years', { count: yearsDiff });
    }
}

function Profile() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user, loading } = useMe();
    let { id } = useParams();
    const { setProfileTitle } = useDocumentTitle();

    if (!id) {
        id = user?.user_id;
        if (id !== undefined) {
            navigate(`/profile/${id}`);
        }
    }

    const [profile, setProfile] = useState(null);
    const [visible, setVisible] = useState(false);

    const [listings, setListings] = useState([]);
    const [listingsPagination, setListingsPagination] = useState(null);
    const [loadingListings, setLoadingListings] = useState(true);

    const [boughtListings, setBoughtListings] = useState([]);
    const [boughtPagination, setBoughtPagination] = useState(null);
    const [boughtLoading, setBoughtLoading] = useState(false);

    const [params] = useSearchParams();
    const listingsPage = params.get("listingsPage") ? parseInt(params.get("listingsPage")) : 1;
    const boughtPage = params.get("boughtPage") ? parseInt(params.get("boughtPage")) : 1;

    const goToListingsPage = (newPage) => {
        navigate(`/profile/${id}?listingsPage=${newPage}&boughtPage=${boughtPage}`, { replace: true });
        setTimeout(() => {
            const listingsSection = document.getElementById('recent-listings-section');
            if (listingsSection) {
                const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
                const scrollOffset = listingsSection.offsetTop - navbarHeight - 20;
                window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
            }
        }, 150);
    };

    const goToBoughtPage = (newPage) => {
        navigate(`/profile/${id}?listingsPage=${listingsPage}&boughtPage=${newPage}`, { replace: true });
        setTimeout(() => {
            const boughtSection = document.getElementById('recent-purchases-section');
            if (boughtSection) {
                const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
                const scrollOffset = boughtSection.offsetTop - navbarHeight - 20;
                window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
            }
        }, 150);
    };

    const [approving, setApproving] = useState(false);
    const [suspending, setSuspending] = useState(false);
    const { confirm } = useConfirm();

    const { showToast } = useToast();

    const [impactSummary, setImpactSummary] = useState(null);
    const [impactCategories, setImpactCategories] = useState([]);
    const [recentImpact, setRecentImpact] = useState([]);
    const [documents, setDocuments] = useState([]);

    useEffect(() => {
        setVisible(true);
    }, []);

    useEffect(() => {
        if (!id) return;
        api.get(`/profile/${id}`)
            .then(res => {
                setProfile(res.data.user);
                setProfileTitle(res.data.user);
            })
            .catch(() => {
                navigate("/dashboard");
            });
    }, [id, navigate]);

    useEffect(() => {
        if (!loading && !user) {
            navigate("/login");
        }
    }, [user, loading, navigate]);

    useEffect(() => {
        const fetchListings = async () => {
            try {
                setLoadingListings(true);
                const res = await api.get(`/listings/user/${id}?page=${listingsPage}`);
                setListings(res.data.listings || []);
                setListingsPagination(res.data.pagination);
            } catch {
                showToast({ message: t('profile.toast.failedListings'), type: "error" });
            } finally {
                setLoadingListings(false);
            }
        };

        if (user?.email_verified && profile?.role !== "recycler") {
            fetchListings();
        }
    }, [user, profile, listingsPage]);

    useEffect(() => {
        const fetchBought = async () => {
            try {
                setBoughtLoading(true);
                const route = user?.user_id === profile?.user_id
                    ? `/listings/bought?page=${boughtPage}`
                    : `/listings/bought/${profile?.user_id}?page=${boughtPage}`;

                const res = await api.get(route);
                setBoughtListings(res.data.listings || []);
                setBoughtPagination(res.data.pagination);
            } catch {
                console.log(t('profile.toast.failedBoughtListings'));
            } finally {
                setBoughtLoading(false);
            }
        };

        fetchBought();
    }, [profile, boughtPage]);

    useEffect(() => {
        if (!profile) return;
        if (profile.role !== "user" && profile.role !== "recycler") return;

        const role = profile.role;
        const id =
            role === "user"
                ? profile.user_id
                : profile.recyclerProfile?.recycler_id;

        if (!id) return;

        Promise.all([
            api.get(`/impact/${role}/${id}/summary`),
            api.get(`/impact/${role}/${id}/categories`),
            api.get(`/impact/${role}/${id}/recent?page=1`)
        ])
            .then(([summaryRes, categoryRes, recentRes]) => {
                setImpactSummary(summaryRes.data);
                setImpactCategories(categoryRes.data);
                setRecentImpact(recentRes.data.records);
            })
            .catch(() => {
                console.log("Failed to load impact data");
            });
    }, [profile]);

    useEffect(() => {
        if (!profile) return;
        if (profile.role !== "recycler") return;

        const fetchProfileDocuments = async () => {
            const id = profile.user_id;

            const res = await api.get(`/profile/recycler/documents/${id}`);

            const raw = res.data.document_path;

            const parsedDocuments = raw
                ? JSON.parse(raw)
                : [];

            setDocuments(parsedDocuments);
        }

        fetchProfileDocuments();
    }, [profile]);

    if (loading || !user || !profile || boughtLoading) return null;
    const isRecycler = profile.role === "recycler";
    const isUser = profile.role === "user";
    const isAdminOrModerator = user.role === "admin" || user.role === "moderator";
    const canApproveRecycler = isRecycler && isAdminOrModerator && profile.recyclerProfile?.verified_status === false;
    const canSuspendUser =
        ((profile.role === "user" || (profile.role === "recycler" && profile.recyclerProfile?.verified_status === true)) && profile.is_suspended === false && isAdminOrModerator) || (profile.role === "moderator" && user?.role === "admin");

    const approveRecycler = async () => {
        if (!profile.recyclerProfile?.recycler_id) return;

        try {
            setApproving(true);
            await api.put(
                `/admin/recyclers/${profile.recyclerProfile.recycler_id}/approve`
            );

            setProfile(prev => ({
                ...prev,
                recyclerProfile: {
                    ...prev.recyclerProfile,
                    verified_status: true
                }
            }));

            showToast({
                message: t('profile.toast.approvedRecycler'),
                type: "success"
            });
        } catch (err) {
            showToast({
                message:
                    err.response?.data?.message ||
                    t('profile.toast.failedApproveRecycler'),
                type: "error"
            });
        } finally {
            setApproving(false);
        }
    };

    const suspendUser = async () => {
        if (!profile.user_id) return;

        const reason = prompt(t('profile.suspendPrompt'));
        if (!reason) {
            showToast({
                message: t('profile.toast.suspensionReasonRequired'),
                type: "error",
            });
            return;
        }

        try {
            setSuspending(true);
            await api.put(`/admin/users/${profile.user_id}/suspend`, {
                suspension_reason: reason
            });

            showToast({
                message: t('profile.toast.suspendedSuccess'),
                type: "success",
            });

            setProfile(prev => ({
                ...prev,
                is_suspended: true,
                suspended_reason: reason
            }));
        } catch (err) {
            showToast({
                message: err.response?.data?.message || t('profile.toast.failedSuspend'),
                type: "error",
            });
        } finally {
            setSuspending(false);
        }
    };

    const cancelSuspension = async () => {
        if (!profile.user_id) return;

        const confirmed = await confirm({
            title: t('profile.confirm.cancelSuspensionTitle'),
            message: t('profile.confirm.cancelSuspensionMessage'),
            type: "normal",
        });

        if (!confirmed) return;

        try {
            await api.put(`/admin/users/${profile.user_id}/cancel-suspension`);

            showToast({
                message: t('profile.toast.suspensionCancelled'),
                type: "success",
            });

            setProfile(prev => ({
                ...prev,
                is_suspended: false,
                suspended_reason: null
            }));
        } catch (err) {
            showToast({
                message: err.response?.data?.message || t('profile.toast.failedCancelSuspension'),
                type: "error",
            });
        }
    }

    return (
        <>
            <Navbar
                variant={user?.role === "moderator" || user?.role === "admin" ? "Moderator" : "User"}
                isAuthenticated={!!user}
                isVerified={user.email_verified}
                logoLink="/dashboard"
                hideCreateBtn={true}
            />

            <section className={`smooth-appear ${visible ? "show profile" : "profile"}`}>
                <Back />

                {profile?.is_suspended && (
                    <div className="dashboard__alert danger">
                        <p>
                            {t('profile.suspendedFor', { reason: profile?.suspension_reason || t('profile.unknownReason') })}.
                            {isAdminOrModerator && (
                                <>
                                    <button onClick={cancelSuspension}>
                                        {t('profile.cancelSuspension')}
                                    </button>
                                </>
                            )}
                        </p>
                    </div>
                )}

                <div className="profile__header">
                    <div className="profile__avatar">
                        <img
                            src={profile.profile_image ? profile.profile_image : defaultProfileImage}
                            alt={profile.name}
                        />
                    </div>

                    <div className="profile__info">
                        <h2 className="profile__name has-icon">
                            {isRecycler ? profile.recyclerProfile?.org_name || profile.name : profile.name}
                            {isRecycler && profile.recyclerProfile?.verified_status === true ?
                                <Tippy content={t('profile.verifiedRecycler')}>
                                    <HugeiconsIcon
                                        icon={CheckmarkBadge02Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                </Tippy> : ""}
                        </h2>
                        <div className="profile__joined">
                            {isRecycler || (user.user_id === profile.user_id) ? (
                                <>
                                    <p className="profile__info-location has-icon">
                                        <HugeiconsIcon
                                            icon={Location06Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                        {profile?.address ? getShortLocation(profile?.address) : t('profile.unknownLocation')}
                                    </p>
                                    <span className="profile__meta-bullet">&#9679;</span>
                                </>
                            ): <></>}
                            <p className="profile__info-joined-date has-icon">
                                <HugeiconsIcon
                                    icon={Clock01Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                {t('profile.joined', { time: getTime(profile, t) })}
                            </p>
                        </div>
                        {isRecycler && (
                            <div className="profile__social-icons">
                                {profile.recyclerProfile?.website && (
                                    <Tippy content={t('profile.recyclerWebsite')}>
                                        <Link to={`${profile.recyclerProfile?.website}`} target="_blank" rel="noopener noreferrer">
                                            <HugeiconsIcon
                                                icon={Globe02Icon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </Link>
                                    </Tippy>
                                )}
                                {profile.recyclerProfile?.contact_phone && (
                                    <Tippy content={t('profile.recyclerPhone')}>
                                        <Link to={`tel:${profile.recyclerProfile?.contact_phone}`}>
                                            <HugeiconsIcon
                                                icon={Call02Icon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </Link>
                                    </Tippy>
                                )}
                                <Tippy content={t('profile.recyclerEmail')}>
                                    <Link to={`mailto:${profile.recyclerProfile?.contact_email}`}>
                                        <HugeiconsIcon
                                            icon={Mail01Icon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                    </Link>
                                </Tippy>
                            </div>
                        )}
                        <div className="profile__btns">
                            {user.user_id === profile.user_id && (
                                <button className="profile__edit-btn has-icon" onClick={() => navigate("/profile/edit")}>
                                    <HugeiconsIcon
                                        icon={Edit03Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {t('profile.editProfile')}
                                </button>
                            )}
                            {canApproveRecycler && (
                                <button
                                    className="profile__edit-btn has-icon"
                                    onClick={approveRecycler}
                                    disabled={approving}
                                >
                                    <HugeiconsIcon
                                        icon={CheckmarkBadge02Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {approving
                                        ? t('profile.approving')
                                        : t('profile.verifyRecycler')}
                                </button>
                            )}
                            {canSuspendUser && (
                                <button
                                    className="has-icon btn-danger"
                                    onClick={suspendUser}
                                    disabled={suspending}
                                >
                                    <HugeiconsIcon
                                        icon={UnavailableIcon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                    {suspending ? t('profile.suspending') : t('profile.suspendUser')}
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {isAdminOrModerator && isRecycler && (
                    <div className="profile__section">
                        <h3 className="profile__section-title">{t('profile.submittedDocuments')}</h3>
                        <p className="profile__documents">
                            {documents.map((doc, index) => (
                                <Tippy content={t('profile.clickToOpen')}>
                                    <Link className="profile__documents-item" key={index} to={doc} target="_blank" rel="noreferrer">
                                        <HugeiconsIcon icon={GoogleDocIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                        <span>{doc.split("/").pop().split("_").shift() + "." + doc.split("/").pop().split("_").pop().split(".").pop()}</span>
                                    </Link>
                                </Tippy>
                            ))}
                        </p>
                    </div>
                )}

                <div className="profile__section">
                    <h3 className="profile__section-title">{isRecycler ? t('profile.aboutRecycler') : t('profile.aboutUser')}</h3>
                    <p className="profile__bio">{profile.bio || t('profile.noBio')}</p>
                </div>

                {isRecycler && (
                    <div className="profile__section">
                        <h3 className="profile__section-title">{t('profile.acceptedWasteTypes')}</h3>
                        <p className="profile__waste-categories">
                            {profile.recyclerProfile?.accepted_categories?.map((category, index) => (
                                <Tippy content={
                                    <>
                                        <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                        {category.description}
                                    </>
                                } className="icon">
                                    <span key={category.category_id} className={`category--pill ${index < profile.recyclerProfile?.accepted_categories?.length - 1 ? "mr-2" : ""}`}>
                                        {(() => {
                                            switch (category.category_name) {
                                                case "Plastic":
                                                    return <HugeiconsIcon icon={ShoppingBag03Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />;
                                                case "Paper":
                                                    return <HugeiconsIcon icon={NewsIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />;
                                                case "E-waste":
                                                    return <HugeiconsIcon icon={ElectricPlugsIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />;
                                                case "Metal":
                                                    return <HugeiconsIcon icon={MagnetIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />;
                                                case "Glass":
                                                    return <HugeiconsIcon icon={MilkBottleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />;
                                                default:
                                                    return null;
                                            }
                                        })()}
                                        {translateCategory(category.category_name, t)}
                                    </span>
                                </Tippy>
                            ))}
                        </p>
                    </div>
                )}

                {(isUser || isRecycler) && (
                    <div className="profile__section">
                        <h3 className="profile__section-title">
                            {isRecycler ? t('profile.recyclerImpact') : t('profile.userImpact')} on ReSource
                        </h3>

                        {impactSummary && (
                            <div className="impact__layout">

                                <div>
                                    <ImpactSummary summary={impactSummary} />
                                </div>

                                <div>
                                    <h4 className="impact__subtitle">{t('profile.recentImpactByCategory')}</h4>
                                    <RecentImpactList records={recentImpact} />
                                </div>

                                <div>
                                    <div className="impact__chart">
                                        <ImpactCategoryChart data={impactCategories} />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {isUser && (
                    <div id="recent-listings-section" className="profile__section">
                        <h3 className="profile__section-title">{t('profile.recentListings')}</h3>
                        {loadingListings ? (
                            <p>{t('profile.loadingListings')}</p>
                        ) : (
                            <>
                                <div className="dashboard__listing-grid">
                                    {listings.map((listing) => (
                                        <ListingCard key={listing.listing_id} listing={listing} />
                                    ))}
                                </div>
                                {!listings.length && (
                                    <p>{t('profile.noListings')}</p>
                                )}
                                {listingsPagination && listingsPagination.totalPages > 1 && (
                                    <div className="pagination">
                                        <button
                                            className="pagination-btn pagination__prev"
                                            disabled={!listingsPagination.hasPrev}
                                            onClick={() => goToListingsPage(listingsPagination.page - 1)}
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
                                                {formatNumber(listingsPagination.page)}
                                            </span>{" "}
                                            /{" "}
                                            <span className="pagination__page-total">
                                                {formatNumber(listingsPagination.totalPages)}
                                            </span>
                                        </span>

                                        <button
                                            className="pagination-btn pagination__next"
                                            disabled={!listingsPagination.hasNext}
                                            onClick={() => goToListingsPage(listingsPagination.page + 1)}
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
                            </>
                        )}
                    </div>
                )}

                {isRecycler && (
                    <div id="recent-purchases-section" className="profile__section">
                        <h3 className="profile__section-title">{t('profile.recentPurchases')}</h3>
                        {boughtLoading ? (
                            <p>{t('profile.loadingPurchases')}</p>
                        ) : (
                            <>
                                <div className="dashboard__listing-grid">
                                    {boughtListings.map((listing) => (
                                        <ListingCard key={listing.listing_id} listing={listing} />
                                    ))}
                                </div>
                                {!boughtListings.length && (
                                    <p>{t('profile.noPurchases')}</p>
                                )}
                                {boughtPagination && boughtPagination.totalPages > 1 && (
                                    <div className="pagination">
                                        <button
                                            className="pagination-btn pagination__prev"
                                            disabled={!boughtPagination.hasPrev}
                                            onClick={() => goToBoughtPage(boughtPagination.page - 1)}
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
                                                {formatNumber(boughtPagination.page)}
                                            </span>{" "}
                                            /{" "}
                                            <span className="pagination__page-total">
                                                {formatNumber(boughtPagination.totalPages)}
                                            </span>
                                        </span>

                                        <button
                                            className="pagination-btn pagination__next"
                                            disabled={!boughtPagination.hasNext}
                                            onClick={() => goToBoughtPage(boughtPagination.page + 1)}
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
                            </>
                        )}
                    </div>
                )}
            </section>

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

export default Profile;
