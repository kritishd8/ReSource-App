import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import api from "../hooks/api";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import DeliveryCard from "../components/DeliveryCard";
import { useToast } from "../contexts/ToastContext";
import { formatNumber } from "../utils/formatNumber";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import useDriver from "../hooks/useDriver";

function History() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const { driver, isLoading } = useDriver();

    const [completedDeliveries, setCompletedDeliveries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [visible, setVisible] = useState(false);

    const [completedPage, setCompletedPage] = useState(1);
    const [completedPagination, setCompletedPagination] = useState(null);

    useEffect(() => {
        setVisible(true);
        if (driver) {
            console.log('Driver found, fetching completed deliveries');
            fetchCompleted();
            setLoading(false);
        } else {
            console.log('No driver yet');
        }
    }, [driver]);

    useEffect(() => {
        console.log('isLoading changed:', isLoading);
        if (!isLoading) {
            console.log('Driver loading finished, setting loading to false');
            setLoading(false);
        }
    }, [isLoading]);

    const fetchCompleted = async (p = completedPage) => {
        if (!driver) return;
        try {
            console.log('Fetching completed deliveries for driver:', driver.driver_id);
            const res = await api.get(`/driver/deliveries/completed/${driver.driver_id}?page=${p}`);
            console.log('Completed deliveries response:', res.data);
            setCompletedDeliveries(res.data.deliveries || []);
            setCompletedPagination(res.data.pagination);
        } catch (err) {
            console.error('Error fetching completed deliveries:', err);
            showToast({ message: err.response?.data?.message || t("history.failedLoad"), type: "error" });
        }
    };

    useEffect(() => { fetchCompleted(); }, [driver, completedPage]);

    const goToCompletedPage = (newPage) => {
        setCompletedPage(newPage);
        setTimeout(() => {
            const completedHeader = document.querySelector('#completed-deliveries-section');
            if (completedHeader) {
                const navbarHeight = document.querySelector('.navbar')?.offsetHeight || 80;
                const scrollOffset = completedHeader.offsetTop - navbarHeight - 20;
                window.scrollTo({ top: scrollOffset, behavior: 'smooth' });
            }
        }, 150);
    };

    if (loading && !driver) {
        console.log('Still loading - no driver yet');
        return null;
    }

    console.log('Rendering History - completed:', completedDeliveries.length);

    return (
        <>
            <Navbar variant="driver" logoLink="/dashboard" />
            
            <section className={`smooth-appear ${visible ? "show dashboard__content" : "dashboard__content"}`}>
                <div className="dashboard__listings">
                    <h2 id="completed-deliveries-section" className="dashboard__heading">{t("history.title")}</h2>
                    {completedDeliveries.length === 0 && <p>{t("history.empty")}</p>}
                    <div className="dashboard__listing-grid">
                        {completedDeliveries.map((d) => (
                            <DeliveryCard key={d.delivery_id} delivery={d} />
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

export default History;
