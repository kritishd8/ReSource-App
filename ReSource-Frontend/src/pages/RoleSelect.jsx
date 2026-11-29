import { useTranslation } from "react-i18next";
import { useLocation, useNavigate} from "react-router-dom";
import { useState, useEffect } from "react";
import api from "../hooks/api";
import "../styles/pages/_signup.scss";
import userRoleImage from "../assets/disposing-waste.jpg";
import recyclerRoleImage from "../assets/recycler.jpg";
import { useToast } from "../contexts/ToastContext";

import Navbar from "../components/Navbar";

function RoleSelect() {
    const { t } = useTranslation();
    const { state } = useLocation();
    const navigate = useNavigate();
    const [selectedRole, setSelectedRole] = useState(null);

    const { showToast } = useToast();

    const [visible, setVisible] = useState(false);

    const [signingUp, setSigningUp] = useState(false);

    useEffect(() => {
        setVisible(true); // triggers animation on mount
    }, []);

    if (!state) {
        navigate("/signup");
        return null;
    }

    const registerUser = async () => {
        if (!selectedRole) return;
        setSigningUp(true);

        try {
            await api.post("/auth/register", {
                ...state,
                role: selectedRole,
            });

            showToast({
                message: t("auth.roleSelect.successMessage"),
                type: "success",
                redirectTo: "/login"
            })
        } catch (err) {
            showToast({
                message: err.response?.data?.message || t("auth.roleSelect.errorMessage"),
                type: "error",
                redirectTo: "/signup"
            })
        } finally {
            setSigningUp(false);
        }
    };

    return (
        <>
            <Navbar variant="minimal" />

            <section className={`smooth-appear ${visible ? "show signup role-select_container" : "signup role-select_container"}`}>
                <div className="signup__container role-select">

                    {/* Heading */}
                    <div className="role-select__heading">
                        <h2>{t('auth.roleSelect.title')}</h2>
                    </div>

                    {/* Role sections */}
                    <div className="role-select__options">
                        <div
                            className={`role-select__section ${selectedRole === "user" ? "active" : ""
                                }`}
                            onClick={() => setSelectedRole("user")}
                        >
                            <img src={userRoleImage} alt="Disposing waste" />
                            <div className="role-select__overlay">
                                <p>{t('auth.roleSelect.userOption')}</p>
                            </div>
                        </div>

                        <div
                            className={`role-select__section ${selectedRole === "recycler" ? "active" : ""
                                }`}
                            onClick={() => setSelectedRole("recycler")}
                        >
                            <img src={recyclerRoleImage} alt="Collecting waste" />
                            <div className="role-select__overlay">
                                <p>{t('auth.roleSelect.recyclerOption')}</p>
                            </div>
                        </div>
                    </div>

                    {/* CTA */}
                    <div className="role-select__cta">
                        <button
                            className="signup__btn"
                            disabled={!selectedRole || signingUp}
                            onClick={registerUser}
                        >
                            {signingUp ? t('common.loading') : t('auth.roleSelect.continue')}
                        </button>
                    </div>

                </div>
            </section>
        </>
    );
}

export default RoleSelect;
