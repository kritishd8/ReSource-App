import { useTranslation } from "react-i18next";

const ConfirmModal = ({ title, message, onConfirm, onCancel, type = "normal" }) => {
    const { t } = useTranslation();
    const getButtonType = () => {
        switch (type) {
            case "normal":
                return { cancel: "btn-danger", continue: "btn-primary" };
            default:
                return { cancel: "btn-primary", continue: "btn-danger" };
        }
    };

    const { cancel, continue: continueButton } = getButtonType();

    return (
        <div className="confirm-modal__backdrop">
            <div className="confirm-modal">
                <h3>{title}</h3>
                <p>{message}</p>

                <div className="confirm-modal__actions">
                    <button className={cancel} onClick={onCancel}>
                        {t("common.cancel")}
                    </button>
                    <button className={continueButton} onClick={onConfirm}>
                        {t("common.confirmLabel")}
                    </button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmModal;
