import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import Back from "../components/Back";
import "../styles/pages/_signup.scss";
import { useToast } from "../contexts/ToastContext";
import { Link } from "react-router-dom";

import api from "../hooks/api";

function ForgotPassword() {
    const { t } = useTranslation();
    const { showToast } = useToast();
    const [visible, setVisible] = useState(false);

    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        setVisible(true);
    }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!email) return;

        setLoading(true);

        try {
            const { data } = await api.post("/auth/forgot-password", {
                email,
            });

            showToast({
                message: data.message,
                type: "success"
            })
        } catch (err) {
            showToast({
                message: err.response?.data?.message || t("auth.forgotPassword.somethingWentWrong"),
                type: "error"
            });
        } finally {
            setLoading(false);
        }
    };


    return (
        <>
            <Navbar variant="minimal" />

            <section className={`smooth-appear ${visible ? "show signup" : "signup"}`}>
                <Back />
                <div className="signup__container">
                    <div className="signup__left">
                        <h2 className="signup__title">{t("auth.forgotPassword.title")}</h2>

                        <form className="signup__form" onSubmit={handleSubmit}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t("auth.forgotPassword.email")} <span>*</span></label>
                                    <input
                                        type="email"
                                        className="input"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        required
                                    />
                                </div>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={loading}
                                >
                                    {loading ? t("auth.forgotPassword.sending") : t("auth.forgotPassword.sendResetLink")}
                                </button>

                                <p className="signup__login">
                                    {t("auth.forgotPassword.rememberedPassword")} <Link to="/login">{t("auth.forgotPassword.loginLink")}</Link>
                                </p>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}

export default ForgotPassword;