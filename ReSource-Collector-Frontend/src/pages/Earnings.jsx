import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import api from "../hooks/api";
import useDriver from "../hooks/useDriver";
import { useToast } from "../contexts/ToastContext";
import { useDocumentTitle } from "../contexts/DocumentTitleContext";
import { formatCurrency } from "../utils/pricing";

function formatWeekRange(start, end) {
  const startDate = new Date(start);
  const endDate = new Date(end);
  const inclusiveEnd = new Date(endDate.getTime() - 1);

  return `${startDate.toLocaleDateString("en-NP", {
    month: "short",
    day: "numeric",
  })} - ${inclusiveEnd.toLocaleDateString("en-NP", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })}`;
}

export default function Earnings() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { driver, isLoading } = useDriver();
  const { showToast } = useToast();
  const { setTitle } = useDocumentTitle();

  const [visible, setVisible] = useState(false);
  const [earnings, setEarnings] = useState(null);
  const [pageLoading, setPageLoading] = useState(true);

  useEffect(() => {
    setVisible(true);
    setTitle(t("earnings.docTitle"));
  }, []);

  useEffect(() => {
    if (!driver && !isLoading) {
      navigate("/login");
      return;
    }

    const fetchEarnings = async () => {
      try {
        const res = await api.get("/driver/earnings/weekly");
        setEarnings(res.data);
      } catch (err) {
        showToast({
          message:
            err.response?.data?.message || t("earnings.failedLoad"),
          type: "error",
        });
      } finally {
        setPageLoading(false);
      }
    };

    if (driver) {
      fetchEarnings();
    }
  }, [driver, isLoading]);

  if (pageLoading || !driver) return null;

  const totals = earnings?.totals || {
    grossDeliveryCharges: 0,
    resourceCut: 0,
    driverEarnings: 0,
  };

  return (
    <>
      <Navbar variant="driver" logoLink="/dashboard" />

      <section className={`earnings smooth-appear ${visible ? "show" : ""}`}>
        <Back />

        <div className="earnings__hero">
          <p className="earnings__eyebrow">{t("earnings.eyebrow")}</p>
          <h1>{t("earnings.title")}</h1>
          <p className="earnings__subtitle">
            {t("earnings.subtitle")}
          </p>
          <p className="earnings__range">
            {earnings?.weekStart && earnings?.weekEnd
              ? formatWeekRange(earnings.weekStart, earnings.weekEnd)
              : t("earnings.currentWeek")}
          </p>
        </div>

        <div className="earnings__summary-grid">
          <div className="earnings__summary-card earnings__summary-card--net">
            <p className="earnings__summary-label">{t("earnings.youReceive")}</p>
            <h2>Rs. {formatCurrency(totals.driverEarnings)}</h2>
            <span className="earnings__summary-note">
              {t("earnings.netPayoutNote")}
            </span>
          </div>

          <div className="earnings__summary-card">
            <p className="earnings__summary-label">{t("earnings.deliveryFeesCharged")}</p>
            <h2>Rs. {formatCurrency(totals.grossDeliveryCharges)}</h2>
            <span className="earnings__summary-note">
              {t("earnings.totalChargesNote")}
            </span>
          </div>

          <div className="earnings__summary-card earnings__summary-card--cut">
            <p className="earnings__summary-label">{t("earnings.resourceCut")}</p>
            <h2>Rs. {formatCurrency(totals.resourceCut)}</h2>
            <span className="earnings__summary-note">
              {t("earnings.platformFeeNote")}
            </span>
          </div>

          <div className="earnings__summary-card">
            <p className="earnings__summary-label">{t("earnings.completedDeliveries")}</p>
            <h2>{earnings?.deliveriesCompleted || 0}</h2>
            <span className="earnings__summary-note">
              {t("earnings.deliveredThisWeek")}
            </span>
          </div>
        </div>

        <div className="earnings__formula">
          <p>
            {t("earnings.payoutFormula")}
            <strong> {t("earnings.payoutFormulaDesc")}</strong>
          </p>
        </div>

        {earnings?.deliveriesCompleted === 0 && (
          <div className="earnings__empty">
            <h3>{t("earnings.noEarningsTitle")}</h3>
            <p>
              {t("earnings.noEarningsDesc")}
            </p>
          </div>
        )}
      </section>

      {driver && <BottomNav isAuthenticated={!!driver} />}
    </>
  );
}
