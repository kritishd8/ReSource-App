import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";
import {
    PieChart,
    Pie,
    Cell,
    Tooltip,
    ResponsiveContainer
} from "recharts";

const COLORS = [
    "hsla(142, 40%, 55%, 1.00)",
    "hsla(226, 40%, 55%, 1.00)",
    "hsla(296, 40%, 55%, 1.00)",
    "hsla(26, 40%, 55%, 1.00)",
    "hsla(176, 40%, 55%, 1.00)",
];

const CustomRechartsTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;

    return (
        <div className="custom-recharts-tooltip">
            <p className="tooltip-label">{label}</p>
            {payload.map((item, index) => (
                <p key={index} className="tooltip-item">
                    {item.name}: {item.value}
                </p>
            ))}
        </div>
    );
};

function ImpactCategoryChart({ data }) {
    const { t } = useTranslation();
    if (!data || !data.length) {
        return <p style={{ margin: "0" }}>No impact data yet.</p>;
    }

    const parsedData = data.map(d => ({
        ...d,
        carbonOffset: Number(d.carbonOffset),
    }));

    return (
        <ResponsiveContainer width="100%" height={250}>
            <PieChart>
                <Pie
                    data={parsedData}
                    dataKey="carbonOffset"
                    nameKey="category"
                    innerRadius={40}
                    outerRadius={90}
                    labelLine={false}
                    label={({ name, value }) => `${translateCategory(name, t)} (${value} ${t('impactSummary.co2Unit')})`}
                    paddingAngle={4}
                    cornerRadius={8}
                >
                    {parsedData.map((_, index) => (
                        <Cell
                            key={index}
                            fill={COLORS[index % COLORS.length]}
                        />
                    ))}
                </Pie>
                <Tooltip content={<CustomRechartsTooltip />} />
            </PieChart>
        </ResponsiveContainer>
    );
}

export default ImpactCategoryChart;
