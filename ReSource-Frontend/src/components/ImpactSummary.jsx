import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { formatNumber } from "../utils/formatNumber";
import { HugeiconsIcon } from '@hugeicons/react';
import { LinkCircle02Icon, HelpCircleIcon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

const ImpactSummary = ({ summary }) => {
    const { t } = useTranslation();

    const monthName = new Date().toLocaleString("default", {
        month: "long",
        year: "numeric"
    });

    const monthNameShort = new Date().toLocaleString("default", {
        month: "short",
    });

    const navigate = useNavigate();

    return (
        <div className="impact__summary">
            <Tippy content={
                <>
                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                    {t('impactSummary.totalRecycledTooltip', { month: monthNameShort })}
                </>
            }>
                <div className="impact__card">
                    <h4>{t('impactSummary.totalRecycled')}</h4>
                    <p>{formatNumber(summary.totalWeightRecycled)}{t('impactSummary.kgUnit')}</p>
                </div>
            </Tippy>

            <Tippy content={
                <>
                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                    {t('impactSummary.carbonOffsetTooltip', { month: monthNameShort })}
                </>
            }>
                <div className="impact__card">
                    <h4>{t('impactSummary.carbonOffset')}</h4>
                    <p>{formatNumber(summary.totalCarbonOffset)}{t('impactSummary.co2Unit')}</p>
                </div>
            </Tippy>

            <Tippy content={
                <>
                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                    {t('impactSummary.wasteRecycledTooltip', { month: monthNameShort })}
                </>
            }>
                <div className="impact__card">
                    <h4>{t('impactSummary.wasteRecycled')}</h4>
                    <p>{formatNumber(summary.totalTransactions)}</p>
                </div>
            </Tippy>

            <Tippy content={
                <>
                    <HugeiconsIcon icon={HelpCircleIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
                    {t('impactSummary.rankTooltip', { month: monthNameShort })}
                </>
            }>
                <div className="impact__card impact__card--clickable" onClick={() => navigate('/leaderboard')}>
                    <h4>{t('impactSummary.monthRank', { month: monthName })}
                        <Tippy content={t('impactSummary.viewLeaderboard')}>
                            <HugeiconsIcon icon={LinkCircle02Icon} color="currentColor" strokeWidth="2.25" className="hugeicons-icon" />
                        </Tippy>
                    </h4>
                    <p>
                        {summary.monthlyRank
                            ? t('impactSummary.rankValue', { rank: formatNumber(summary.monthlyRank) })
                            : t('impactSummary.notRankedYet')}
                    </p>
                </div>
            </Tippy>
        </div>
    );
};

export default ImpactSummary;
