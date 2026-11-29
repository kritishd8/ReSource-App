import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import api from "../hooks/api";

import { useTranslation } from "react-i18next";
import getShortLocation from "../utils/getShortLocation";

import useDriver from "../hooks/useDriver";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";
import { formatNumber } from "../utils/formatNumber";
import { HugeiconsIcon } from '@hugeicons/react';
import { Location06Icon, Call02Icon, Clock01Icon, Edit03Icon, HelpCircleIcon, Scooter01Icon, Bicycle01Icon, Motorbike01Icon, VanIcon } from '@hugeicons/core-free-icons';
import defaultProfileImage from "../assets/default-profile.jpg";

function getTime(driver, t) {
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

function Profile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { setTitle } = useDocumentTitle();
    const { t } = useTranslation();

    const [driver, setDriver] = useState(null);
    const [visible, setVisible] = useState(false);

    const [impactStats, setImpactStats] = useState(null);

    const { driver: loggedinDriver } = useDriver();

    useEffect(() => setVisible(true), []);

    useEffect(() => {
        if (!id) return;
        api.get(`/driver/${id}`)
            .then(res => {
                setDriver(res.data.driver);
                setTitle(t('profile.docTitle'));
            })
            .catch(() => navigate("/"));
    }, [id, navigate, t]);

    useEffect(() => {
        if (!driver?.driver_id) return;

        api.get(`/driver/impact-stats/${driver.driver_id}`)
            .then(res => setImpactStats(res.data))
            .catch(() => {
                console.log("Failed to load driver impact stats");
            });
    }, [driver]);

    if (!driver) return null;

    return (
        <>
            <Navbar variant="driver" logoLink="/dashboard" />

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
                                {t('profile.joined', { time: getTime(driver, t) })}
                            </p>
                        </div>

                        <div className="profile__social-icons">
                            {driver.phone && (
                                <Tippy content={t('profile.driverPhoneNumber')}>
                                    <Link to={`tel:${driver.phone}`}>
                                        <HugeiconsIcon icon={Call02Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    </Link>
                                </Tippy>
                            )}
                        </div>

                        {loggedinDriver?.driver_id === driver?.driver_id && (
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
                    </div>
                </div>

                <div className="profile__section">
                    <h3 className="profile__section-title">{t('profile.aboutCollector')}</h3>
                    <p className="profile__bio">{driver.bio || t('profile.noBio')}</p>

                    <h4 className="profile__bio-h4">{t('profile.vehicleInformation')}</h4>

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
                            {t('profile.collectorsImpact')}
                        </h3>

                        <div className="collector-impact__summary impact__summary">

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.deliveriesCompleted')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.deliveriesCompleted')}</h4>
                                    <p>{formatNumber(impactStats.deliveriesCompleted)}</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.weightHandled')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.weightHandled')}</h4>
                                    <p>{formatNumber(impactStats.totalWeightHandled)} kg</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.carbonOffset')}
                                </>}>
                                <div className="impact__card">
                                    <h4>{t('profile.carbonOffset')}</h4>
                                    <p>{formatNumber(impactStats.totalCarbonOffset)} kg CO₂</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.avgCarbon')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.avgCarbon')}</h4>
                                    <p>{formatNumber(impactStats.averageCarbonPerDelivery)} kg CO₂</p>
                                </div>
                            </Tippy>

                            <Tippy content={
                                <>
                                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                                    {t('profile.tooltip.firstDelivery')}
                                </>
                            }>
                                <div className="impact__card">
                                    <h4>{t('profile.firstDelivery')}</h4>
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
                                    <h4>{t('profile.lastDelivery')}</h4>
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

            {/* Bottom Navigation - Only for authenticated drivers */}
            {driver && (
                <BottomNav
                    isAuthenticated={!!driver}
                />
            )}
        </>
    );
}

export default Profile;
