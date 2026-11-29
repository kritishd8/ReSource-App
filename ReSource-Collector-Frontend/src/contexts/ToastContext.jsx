import { createContext, useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import Toast from "../components/Toast";

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
    const navigate = useNavigate();
    const [toasts, setToasts] = useState([]);

    const showToast = ({
        message,
        type = "info",
        duration = 3000,
        redirectTo = null,
    }) => {
        const id = Date.now();

        setToasts((prev) => [
            ...prev,
            { id, message, type, redirectTo },
        ]);

        setTimeout(() => {
            setToasts((prev) => prev.filter(t => t.id !== id));

            if (redirectTo) {
                navigate(redirectTo);
            }
        }, duration);
    };

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}

            <div className="toast-container">
                {toasts.map((toast) => (
                    <Toast key={toast.id} {...toast} />
                ))}
            </div>
        </ToastContext.Provider>
    );
};

export const useToast = () => useContext(ToastContext);