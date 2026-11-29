import { useTranslation } from "react-i18next";
import { formatNumber } from "../utils/formatNumber";
import { translateCategory } from "../utils/translateCategory";
import { HugeiconsIcon } from '@hugeicons/react';
import { ShoppingBag03Icon, NewsIcon, ElectricPlugsIcon, MagnetIcon, MilkBottleIcon } from '@hugeicons/core-free-icons';

function RecentImpactList({ records }) {
    const { t } = useTranslation();

    if (!records.length) {
        return <p>{t('impactSummary.noRecentActivity')}</p>;
    }

    return (
        <ul className="impact__recent">
            {records.map((r) => (
                <li key={r.impact_id}>
                    <strong>
                        {(() => {
                            switch (r.category.category_name) {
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
                        {translateCategory(r.category.category_name, t)} ( {new Date(r.record_date).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} )
                    </strong>
                    <span>
                        {formatNumber(r.weight)}{t('impactSummary.kgUnit')} · {formatNumber(r.carbon_offset)}{t('impactSummary.co2Unit')}
                    </span>
                </li>
            ))}
        </ul>
    );
}

export default RecentImpactList;
