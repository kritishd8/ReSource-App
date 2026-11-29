import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowLeft02Icon } from '@hugeicons/core-free-icons';

const BackButton = () => {
    const { t } = useTranslation();
    const navigate = useNavigate();

    const handleGoBack = () => {
        navigate(-1);
    };

    return (
        <div className="back-btn__container">
            <button className="back-btn" onClick={handleGoBack}>
                <HugeiconsIcon
                    icon={ArrowLeft02Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                />
                {t('common.goBack')}
            </button>
        </div>
    );
};

export default BackButton;