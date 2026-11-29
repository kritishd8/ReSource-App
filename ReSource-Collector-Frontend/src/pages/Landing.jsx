// DriverLanding.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import heroImage from "../assets/driver-hero-image.jpg";

import Navbar from "../components/Navbar";

import { useTranslation } from "react-i18next";
import useDriver from "../hooks/useDriver";
import { formatNumber } from "../utils/formatNumber";

import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight02Icon } from "@hugeicons/core-free-icons";

const Landing = () => {
    const { t } = useTranslation();
    const [phone, setPhone] = useState("");
    const navigate = useNavigate();
    const [visible, setVisible] = useState(false);
    const [cursorActive, setCursorActive] = useState(false);

    const { driver, driverLoading } = useDriver();

    useEffect(() => {
        setVisible(true);
    }, []);

    const getDashboardPath = () => {
        // Collector frontend only has one dashboard path
        return "/dashboard";
    };

    const handleSignUp = () => {
        navigate("/signup", { state: { phone } });
    };

    if (driver && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone)) {
        navigate(getDashboardPath());
    }

    return (
        <>
            <Navbar logoLink="/" variant="landing" />

            <section className={`smooth-appear ${visible ? "show landing" : "landing"}`}>
                <div className="landing__container">
                    <div className="landing__left">
                        <div className="landing__hero-container">
                            <p className="landing__subtitle-sm">{t('landing.hero.subtitle')}</p>
                            <h1 className="landing__hero">
                                {t('landing.hero.titlePart1')}<br />
                                {t('landing.hero.titlePart2')}<br />
                                {t('landing.hero.titlePart3')}
                            </h1>
                        </div>

                        <p className="landing__subtitle-xl">
                            {t('landing.hero.description')}
                        </p>

                        <div className={`landing__email ${cursorActive ? "active" : ""}`}>
                            <input
                                type="tel"
                                placeholder={t('landing.hero.placeholder')}
                                className="landing__email-input"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                onFocus={() => setCursorActive(true)}
                                onBlur={() => setCursorActive(false)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") handleSignUp();
                                }}
                            />
                            <button
                                className="landing__email-btn"
                                onClick={(e) => {
                                    if (driver && !driverLoading) {
                                        e.preventDefault();
                                        navigate(getDashboardPath());
                                    } else {
                                        handleSignUp();
                                    }
                                }}
                            >
                                <span className="mobile-only">{driver && !driverLoading ? t('landing.hero.openDashboard') : t('landing.hero.signUp')}</span>
                                <HugeiconsIcon
                                    icon={ArrowRight02Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                            </button>
                        </div>
                    </div>

                    <div className="landing__right">
                        <img src={heroImage} alt="Collector Hero" className="landing__image" />
                    </div>
                </div>
            </section>

            <br id="about-collectors" />
            <section className={`smooth-appear ${visible ? "show story collector" : "story collector"}`}>
                <div className="story__overlay">
                    <div className="story__content">
                        <div className="story__row">
                            <div className="story__left">
                                <p className="story__label">{t('landing.story.label')}</p>
                                <h3 className="story__headline">
                                    {t('landing.story.headline')}
                                </h3>
                            </div>

                            <div className="story__right">
                                <p>
                                    {t('landing.story.description1')}
                                </p>
                                <p>
                                    {t('landing.story.description2')}
                                </p>
                            </div>
                        </div>

                        <div className="story__stats">
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(2100)}+</p>
                                <p className="story__stat-label">{t('landing.story.pickupsCompleted')}</p>
                            </div>
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(320)}+</p>
                                <p className="story__stat-label">{t('landing.story.activeCollectors')}</p>
                            </div>
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(45)}+</p>
                                <p className="story__stat-label">{t('landing.story.recyclerHubs')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <br /><br id="collector-vision" />
            <section className={`smooth-appear ${visible ? "show vision collector" : "vision collector"}`}>
                <div className="vision__top">
                    <div className="vision__image collector" />
                    <div className="vision__text">
                        <p className="vision__label">{t('landing.vision.label')}</p>
                        <h2>{t('landing.vision.title')}</h2>
                        <br />
                        <p>
                            {t('landing.vision.description1')}
                        </p>
                        <p>
                            {t('landing.vision.description2')}
                        </p>
                        <p style={{ marginTop: "1.5rem", fontWeight: 600 }}>
                            {t('landing.vision.impact')}
                        </p>
                    </div>
                </div>
            </section>

            <br /><br />
            <footer className={`smooth-appear ${visible ? "show landing-footer" : "landing-footer"}`}>
                <div className="landing-footer__container">
                    <p className="landing-footer__brand">ReSource</p>
                    <p className="landing-footer__meta">
                        © {new Date().getFullYear()} ReSource. All rights reserved.
                    </p>
                </div>
            </footer>
        </>
    );
};

export default Landing;
