import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import Back from "../components/Back";
import api from "../hooks/api";
import getShortLocation from "../utils/getShortLocation";

import useMe from "../hooks/useMe";

import { useToast } from "../contexts/ToastContext";
import { useConfirm } from "../contexts/ConfirmContext";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";
import { HugeiconsIcon } from '@hugeicons/react';
import { Location06Icon, Call02Icon, Clock01Icon, HelpCircleIcon, Scooter01Icon, Bicycle01Icon, Motorbike01Icon, VanIcon, UnavailableIcon, Tick02Icon } from '@hugeicons/core-free-icons';
import defaultProfileImage from "../assets/default-profile.jpg";

function getTime(t, driver) {
    const timeDiff = new Date().getTime() - new Date(driver.created_at).getTime();
    const daysDiff = Math.floor(timeDiff / 86400000);
    if (daysDiff === 0) return t('profile.timeAgo.today');
    if (daysDiff === 1) return t('profile.timeAgo.yesterday');
    if (daysDiff <= 7) return t('profile.timeAgo.days', { count: daysDiff });
    const monthsDiff = Math.floor(daysDiff / 30);
    if (monthsDiff <= 11) return t('profile.timeAgo.months', { count: monthsDiff });
    const yearsDiff = Math.floor(daysDiff / 365);
    return t('profile.timeAgo.years', { count: yearsDiff });
}

function DriverProfile() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [driver, setDriver] = useState(null);
    const [visible, setVisible] = useState(false);

    const [impactStats, setImpactStats] = useState(null);

    const { user } = useMe();

    const [deactivating, setDeactivating] = useState(false);
    const [reactivating, setReactivating] = useState(false);

    const { showToast } = useToast();
    const { confirm } = useConfirm();

    const { t } = useTranslation();

    useEffect(() => setVisible(true), []);

    useEffect(() => {
        if (!id) return;
        api.get(`/driver/${id}`)
            .then(res => setDriver(res.data.driver))
            .catch(() => navigate("/"));
    }, [id, navigate]);

    useEffect(() => {
        if (!driver?.driver_id) return;

        api.get(`/driver/impact-stats/${driver.driver_id}`)
            .then(res => setImpactStats(res.data))
            .catch(() => {
                console.log("Failed to load driver impact stats");
            });
    }, [driver]);

    const isAdminOrModerator = user?.role === "admin" || user?.role === "moderator";

    const deactivateDriver = async () => {
        if (!driver?.driver_id) return;

        const confirmed = await confirm({
            title: t('profile.confirm.deactivateTitle'),
            message: t('profile.confirm.deactivateMessage'),
            type: "danger",
        });
        if (!confirmed) return;

        try {
            setDeactivating(true);
            await api.put(`/admin/driver/deactivate/${driver.driver_id}`);

            setDriver(prev => ({ ...prev, active: false }));

            showToast({ message: t('profile.toast.deactivated'), type: "success" });
        } catch (err) {
            showToast({ message: err.response?.data?.message || t('profile.toast.deactivateFailed'), type: "error" });
        } finally {
            setDeactivating(false);
        }
    };

    const reactivateDriver = async () => {
        if (!driver?.driver_id) return;

        const confirmed = await confirm({
            title: t('profile.confirm.reactivateTitle'),
            message: t('profile.confirm.reactivateMessage'),
            type: "danger",
        });
        if (!confirmed) return;

        try {
            setReactivating(true);
            await api.put(`/admin/driver/reactivate/${driver.driver_id}`);

            setDriver(prev => ({ ...prev, active: true }));

            showToast({ message: t('profile.toast.reactivated'), type: "success" });
        } catch (err) {
            showToast({ message: err.response?.data?.message || t('profile.toast.reactivateFailed'), type: "error" });
        } finally {
            setReactivating(false);
        }
    };

    if (!driver) return null;

    return (
        <>
            {!!user && (
                <Navbar
                    variant={user?.role === "moderator" || user?.role === "admin" ? "Moderator" : "User"}
                    isAuthenticated={!!user}
                    isVerified={user?.email_verified}
                    logoLink="/dashboard"
                    hideCreateBtn={true}
                />
            )}

            <section className={`smooth-appear ${visible ? "show profile" : "profile"}`}>
                <Back />

                <div className="profile__header">
                    <div className="profile__avatar">
                        <img src={driver.photo || defaultProfileImage} alt={driver.name} />
                    </div>

                    <div className="profile__info">
                        <h2 className="profile__name has-icon">{driver.name}</h2>
                        <div className="profile__joined">
                            <p className="profile__info-location has-icon">
                                <HugeiconsIcon icon={Location06Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                {driver.location ? getShortLocation(driver.location) : t('profile.unknownLocation')}
                            </p>
                            <span className="profile__meta-bullet">&#9679;</span>
                            <p className="profile__info-joined-date has-icon">
                                <HugeiconsIcon icon={Clock01Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                {t('profile.joined', { time: getTime(t, driver) })}
                            </p>
                        </div>

                        <div className="profile__social-icons">
                            {driver.phone && (
                                <Tippy content={t('profile.phoneTooltip')}>
                                    <Link to={`tel:${driver.phone}`}>
                                        <HugeiconsIcon icon={Call02Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    </Link>
                                </Tippy>
                            )}
                        </div>

                        {isAdminOrModerator && driver.active && (
                            <button
                                className="has-icon btn-danger"
                                onClick={deactivateDriver}
                                disabled={deactivating}
                            >
                                <HugeiconsIcon
                                    icon={UnavailableIcon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                {deactivating ? t('profile.deactivating') : t('profile.deactivate')}
                            </button>
                        )}

                        {isAdminOrModerator && !driver.active && (
                            <button
                                className="has-icon btn-success"
                                onClick={reactivateDriver}
                                disabled={reactivating}
                            >
                                <HugeiconsIcon
                                    icon={Tick02Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                                {reactivating ? t('profile.reactivating') : t('profile.reactivate')}
                            </button>
                        )}
                    </div>
                </div>

                <div className="profile__section">
                    <h3 className="profile__section-title">{t('profile.about')}</h3>
                    <p className="profile__bio">{driver.bio || t('profile.noBio')}</p>

                    <h4 className="profile__bio-h4">{t('profile.vehicleInfo')}</h4>

                    <p className="profile__bio-extend">
                        {driver.vehicle_type === "scooter" && (
                            <HugeiconsIcon
                                icon={Scooter01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        )}
                        {driver.vehicle_type === "bike" && (
                            <HugeiconsIcon
                                icon={Bicycle01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        )}
                        {driver.vehicle_type === "van" && (
                            <HugeiconsIcon
                                icon={VanIcon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        )}
                        {driver.vehicle_type === "cycle" && (
                            <HugeiconsIcon
                                icon={Motorbike01Icon}
                                color="currentColor"
                                strokeWidth="2"
                                className="hugeicons-icon"
                            />
                        )}
                        {driver.vehicle_type} &mdash; {driver.vehicle_name ?? driver.vehicle_type}
                        {driver.vehicle_number && driver.vehicle_type !== "cycle" && (` (${driver.vehicle_number})`)}
                    </p>
                </div>

                {impactStats && (
                    <div className="profile__section">
                        <h3 className="profile__section-title">
                            {t('profile.impactSectionTitle')}
                        </h3>

                        <div className="collector-impact__summary impact__summary">

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.totalDeliveries')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.deliveriesCompleted')}</h4>
                                    <p>{impactStats.deliveriesCompleted}</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.weightHandled')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.weightHandled')}</h4>
                                    <p>{impactStats.totalWeightHandled} {t('profile.unit.kg')}</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.carbonOffset')}
                                </>}>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.carbonOffset')}</h4>
                                    <p>{impactStats.totalCarbonOffset} {t('profile.unit.kgCo2')}</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.avgCarbonPerDelivery')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.avgCarbonPerDelivery')}</h4>
                                    <p>{impactStats.averageCarbonPerDelivery} {t('profile.unit.kgCo2')}</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.firstDelivery')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.firstDelivery')}</h4>
                                    <p>
                                        {impactStats.firstDelivery
                                            ? new Date(impactStats.firstDelivery).toLocaleDateString()
                                            : "—"}
                                    </p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.lastDelivery')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.impact.lastDelivery')}</h4>
                                    <p>
                                        {impactStats.lastDelivery
                                            ? new Date(impactStats.lastDelivery).toLocaleDateString()
                                            : "—"}
                                    </p>
                                </div>
                            </Tippy>

                        </div>
                    </div>
                )}
            </section>
        </>
    );
}

export default DriverProfile;
