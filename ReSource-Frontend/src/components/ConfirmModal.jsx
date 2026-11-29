import { useTranslation } from "react-i18next";

const ConfirmModal = ({
    title,
    message,
    onConfirm,
    onCancel,
    type = "normal",
    confirmLabel,
    cancelLabel,
}) => {
    const { t } = useTranslation();
    const finalConfirmLabel = confirmLabel || t("common.confirmLabel");
    const finalCancelLabel = cancelLabel || t("common.cancel");
    
    console.log(type);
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
                <div className="confirm-modal__content">
                    {typeof message === "string" ? <p>{message}</p> : message}
                </div>

                <div className="confirm-modal__actions">
                    <button className={cancel} onClick={onCancel}>
                        {finalCancelLabel}
                    </button>
                    <button className={continueButton} onClick={onConfirm}>
                        {finalConfirmLabel}
                    </button>
                </div>
            </div>
        </div>
    );
};


export default ConfirmModal;
