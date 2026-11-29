import React, { useEffect } from "react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import heroImage from "../assets/hero-image.jpg"; // replace with your actual image
import "../styles/pages/_landing.scss";
import Navbar from "../components/Navbar"

import { useTranslation } from "react-i18next";
import useMe from "../hooks/useMe";
import { formatNumber } from "../utils/formatNumber";

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight02Icon } from '@hugeicons/core-free-icons';

const Landing = () => {
    const { t } = useTranslation();
    const [email, setEmail] = useState("");
    const navigate = useNavigate();

    const [visible, setVisible] = useState(false);

    const { user, userLoading } = useMe();

    useEffect(() => {
        setVisible(true); // triggers animation on mount
    }, []);

    const [cursorActive, setCursorActive] = useState(false);

    const getDashboardPath = () => {
        if (!user) return "/dashboard";
        
        switch (user.role) {
            case "recycler":
                return "/recycler/dashboard";
            case "admin":
            case "moderator":
                return "/moderator/dashboard/";
            default:
                return "/dashboard";
        }
    };

    const handleSignUp = () => {
        navigate("/signup", { state: { email } });
    };

    if (user && (window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone)) {
        navigate(getDashboardPath());
    }

    return (
        <>
            <Navbar />

            <section className={`smooth-appear ${visible ? "show landing" : "landing"}`}>
                <div className="landing__container">
                    {/* Left Frame */}
                    <div className="landing__left">
                        <div className="landing__hero-container">
                            <p className="landing__subtitle-sm">{t('landing.hero.subtitle')}</p>
                            <h1 className="landing__hero">{t('landing.hero.titlePart1')}<br />{t('landing.hero.titlePart2')}<br />{t('landing.hero.titlePart3')}</h1>
                        </div>
                        <p className="landing__subtitle-xl">{t('landing.hero.description')}</p>

                        <div className={`landing__email ${cursorActive ? "active" : ""}`}>
                            <input
                                type="email"
                                placeholder={t('landing.hero.placeholder')}
                                className="landing__email-input"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onFocus={() => setCursorActive(true)}
                                onBlur={() => setCursorActive(false)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleSignUp();
                                    }
                                }}
                            />
                            <button
                                className="landing__email-btn"
                                onClick={(e) => {
                                    if (user && !userLoading) {
                                        e.preventDefault();
                                        navigate(getDashboardPath());
                                    } else {
                                        handleSignUp();
                                    }
                                }}
                            >
                                <span className="mobile-only">{user && !userLoading ? t('landing.hero.openDashboard') : t('landing.hero.signUp')}</span>
                                <HugeiconsIcon
                                    icon={ArrowRight02Icon}
                                    color="currentColor"
                                    strokeWidth="2"
                                    className="hugeicons-icon"
                                />
                            </button>
                        </div>
                    </div>

                    {/* Right Frame */}
                    <div className="landing__right">
                        <img src={heroImage} alt="Hero" className="landing__image" />
                    </div>
                </div>
            </section>

            {/* OUR STORY */}
            <br id="our-story" />
            <section className={`smooth-appear ${visible ? "show story" : "story"}`}>
                <div className="story__overlay">
                    <div className="story__content">
                        {/* Text Row */}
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

                        {/* Stats Row */}
                        <div className="story__stats">
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(12480)} kg</p>
                                <p className="story__stat-label">{t('landing.story.carbonOffset')}</p>
                            </div>
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(3200)}+</p>
                                <p className="story__stat-label">{t('landing.story.listingsProcessed')}</p>
                            </div>
                            <div className="story__stat">
                                <p className="story__stat-value">{formatNumber(45)}+</p>
                                <p className="story__stat-label">{t('landing.story.recyclingPartners')}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* OUR VISION */}
            <br id="our-vision" />
            <br /><br />
            <section className={`smooth-appear ${visible ? "show vision" : "vision"}`}>
                <div className="vision__top">
                    <div className="vision__image" />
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

                        {/* Transition paragraph to Partners */}
                        <p style={{ marginTop: "1.5rem", fontWeight: 600 }}>
                            {t('landing.vision.partnerTransition')}
                        </p>
                    </div>
                </div>
            </section>

            {/* OUR PARTNERS */}
            <br id="our-partners" />
            <br /><br />
            <section className={`smooth-appear ${visible ? "show partners" : "partners"}`}>
                <div className="partners__header">
                    <p className="partners__label">{t('landing.partners.label')}</p>
                    <h2 className="partners__title">{t('landing.partners.title')}</h2>
                    <p className="partners__subtitle">
                        {t('landing.partners.subtitle')}
                    </p>
                </div>

                <div className="partners__bento">
                    {/* Left Big Card */}
                    <div className="partner-card partner-card--large">
                        <div className="partner-card__image" id="doko-recyclers" />
                        <h3>Doko Recyclers</h3>
                        <p>
                            A leading recycling organization focused on responsible material recovery and reuse.
                        </p>
                        <button>{t('landing.partners.visitRecycler')}</button>
                    </div>

                    {/* Right Grid */}
                    <div className="partners__grid">
                        <div className="partner-card">
                            <div className="partner-card__image" id="blue-waste-nepal" />
                            <h3>Blue Waste Nepal</h3>
                            <p>Specialized in urban waste collection and segregation.</p>
                            <button>{t('landing.partners.visitRecycler')}</button>
                        </div>

                        <div className="partner-card">
                            <div className="partner-card__image" id="ecocycle" />
                            <h3>EcoCycle Pvt. Ltd.</h3>
                            <p>Focused on circular economy initiatives.</p>
                            <button>{t('landing.partners.visitRecycler')}</button>
                        </div>

                        <div className="partner-card partner-card--horizontal">
                            <div className="partner-card__image" id="green-loop" />
                            <div>
                                <h3>Green Loop</h3>
                                <p>
                                    Enabling sustainable waste loops through community partnerships.
                                </p>
                                <button>{t('landing.partners.visitRecycler')}</button>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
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
