import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import api from "../hooks/api";
import Back from "../components/Back";
import { useToast } from "../contexts/ToastContext";
import useMe from "../hooks/useMe";
import defaultProfileImage from "../assets/default-profile.jpg";
import { useTranslation } from "react-i18next";

import "../styles/pages/_impact-leaderboard.scss";

function ImpactLeaderboard() {
    const navigate = useNavigate();
    const { showToast } = useToast();
    const { t } = useTranslation();

    const { user } = useMe(); // use the hook

    const userId = user?.user_id;
    const userRole = user?.role;

    const [userLeaderboard, setUserLeaderboard] = useState([]);
    const [recyclerLeaderboard, setRecyclerLeaderboard] = useState([]);
    const [loading, setLoading] = useState(true);
    const [myRank, setMyRank] = useState(null);

    useEffect(() => {
        const fetchLeaderboards = async () => {
            try {
                setLoading(true);

                // Users leaderboard (monthly)
                const userRes = await api.get("/impact/user/leaderboard", {
                    params: { type: "month", year: new Date().getFullYear(), month: new Date().getMonth() + 1 }
                });

                // Recyclers leaderboard (monthly)
                const recyclerRes = await api.get("/impact/recycler/leaderboard", {
                    params: { type: "month", year: new Date().getFullYear(), month: new Date().getMonth() + 1 }
                });

                setUserLeaderboard(userRes.data.leaderboard || []);
                setRecyclerLeaderboard(recyclerRes.data.leaderboard || []);
            } catch (err) {
                console.error(err);
                showToast({ message: t("leaderboard.toast.loadFailed"), type: "error" });
            } finally {
                setLoading(false);
            }
        };

        fetchLeaderboards();
    }, [showToast]);

    useEffect(() => {
        const fetchMyRank = async () => {
            try {
                const myRank = await api.get(`/impact/${userRole}/${userId}/rank`, {
                    params: { type: "month", year: new Date().getFullYear(), month: new Date().getMonth() + 1 }
                });

                setMyRank(myRank.data.rank);
            } catch (err) {
                console.error(err);
            }
        }

        fetchMyRank();
    }, [userRole, navigate]);

    const handleUserClick = (user_id) => navigate(`/profile/${user_id}`);
    const handleRecyclerClick = (recycler_id) => navigate(`/profile/${recycler_id}`);

    return (
        <>
            <Navbar variant="User" isAuthenticated={!!user} isVerified={user?.email_verified} logoLink="/dashboard" hideCreateBtn={true} />

            <section className="impact-leaderboard smooth-appear show">
                <Back />

                <h1 className="impact-leaderboard__title">{t('leaderboard.title')}</h1>

                {loading ? (
                    <p className="impact-leaderboard__loading">{t('leaderboard.loading')}</p>
                ) : (
                    <div className="impact-leaderboard__grid">
                        {/* User Leaderboard */}
                        <div className="impact-leaderboard__column">
                            <div className="impact-leaderboard__heading-container">
                                <h2 className="impact-leaderboard__column-title">{t('leaderboard.topUsers')}</h2>
                                {userRole === "user" && (
                                    <h2 className="impact-leaderboard__column-title-myrank">
                                        {myRank && <>{t('leaderboard.yourRank')}</>} <span className="impact-leaderboard__column-title-myrank-value">{myRank && `#${myRank}`}</span>
                                    </h2>
                                )}
                            </div>
                            <ul className="impact-leaderboard__list">
                                {userLeaderboard.map(user => (
                                    <li
                                        key={user.user_id}
                                        className={`${user.user_id === userId ? "impact-leaderboard__item--active" : ""} impact-leaderboard__item`}
                                        onClick={() => handleUserClick(user.user_id)}
                                    >
                                        <span className="impact-leaderboard__rank">{user.rank}</span>
                                        <img
                                            src={user.profile_image || defaultProfileImage}
                                            alt={user.name}
                                            className="impact-leaderboard__avatar"
                                        />
                                        <span className="impact-leaderboard__name">
                                            {user.name}
                                            <span className="impact-leaderboard__name-tag">{userId === user.user_id ? t('leaderboard.you') : ""}</span>
                                        </span>
                                        <span className="impact-leaderboard__value">
                                            {user.totalCarbonOffset} kg CO₂
                                        </span>
                                    </li>
                                ))}
                                {!userLeaderboard.length && <p>{t('leaderboard.noUsersData')}</p>}
                            </ul>
                        </div>

                        {/* Recycler Leaderboard */}
                        <div className="impact-leaderboard__column">
                            <div className="impact-leaderboard__heading-container">
                                <h2 className="impact-leaderboard__column-title">{t('leaderboard.topRecyclers')}</h2>
                                {userRole === "recycler" && (
                                    <h2 className="impact-leaderboard__column-title-myrank">
                                        {t('leaderboard.yourRank')} <span className="impact-leaderboard__column-title-myrank-value">{myRank && `#${myRank}`}</span>
                                    </h2>
                                )}
                            </div>
                            <ul className="impact-leaderboard__list">
                                {recyclerLeaderboard.map(recycler => (
                                    <li
                                        key={recycler.recycler_id}
                                        className={`${recycler.user_id === userId ? "impact-leaderboard__item--active" : ""} impact-leaderboard__item`}
                                        onClick={() => handleRecyclerClick(recycler.user_id)}
                                    >
                                        {console.log(recycler)}
                                        <span className="impact-leaderboard__rank">{recycler.rank}</span>
                                        <img
                                            src={recycler.profile_image || defaultProfileImage}
                                            alt={recycler.org_name}
                                            className="impact-leaderboard__avatar"
                                        />
                                        <span className="impact-leaderboard__name">
                                            {recycler.org_name}
                                            <span className="impact-leaderboard__name-tag">{userId === recycler?.user_id ? t('leaderboard.you') : ""}</span>
                                        </span>
                                        <span className="impact-leaderboard__value">
                                            {recycler.totalCarbonOffset} kg CO₂
                                        </span>
                                    </li>
                                ))}
                                {!recyclerLeaderboard.length && <p>{t('leaderboard.noRecyclersData')}</p>}
                            </ul>
                        </div>
                    </div>
                )}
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

export default ImpactLeaderboard;