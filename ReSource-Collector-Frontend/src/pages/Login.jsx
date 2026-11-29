import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import api from "../hooks/api";
import Navbar from "../components/Navbar";
import loginImage from "../assets/login.jpg";
import "../styles/pages/_signup.scss";

import useDriver from "../hooks/useDriver";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';
import { useToast } from "../contexts/ToastContext";

const validators = {
    phone: (v) =>
        /^[0-9]{10,15}$/.test(v) || "Phone must be 10–15 digits",
    password: (v) => v.length > 0 || "Password is required",
};

function Login() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { driver, driverLoading } = useDriver();

    useEffect(() => {
        if (!driverLoading && driver) {
            navigate("/dashboard");
        }
    }, [driver, driverLoading, navigate]);

    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true);
    }, []);

    const [formData, setFormData] = useState({
        phone: "",
        password: "",
        remember: false,
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const hasError = (field) => touched[field] && errors[field];

    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;

        const result = rule(value, t);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        const val = type === "checkbox" ? checked : value;

        setFormData((prev) => ({ ...prev, [name]: val }));

        if (touched[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: validateField(name, val),
            }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;

        setTouched((prev) => ({ ...prev, [name]: true }));
        setErrors((prev) => ({
            ...prev,
            [name]: validateField(name, value),
        }));
    };

    const isFormValid =
        Object.values(errors).every((e) => !e) &&
        formData.phone &&
        formData.password;

    const handleLogin = async (e) => {
        e.preventDefault();
        if (!isFormValid) return;

        try {
            setLoading(true);

            const res = await api.post("/driver/login", {
                phone: formData.phone,
                password: formData.password,
                remember: formData.remember,
            });

            showToast({
                message: res.data.message || t("common.success"),
                type: "success",
                redirectTo: "/dashboard",
            });
        } catch (err) {
            setErrors({
                password:
                    err.response?.data?.message || t("auth.login.invalidCredentials"),
            });
        } finally {
            setLoading(false);
        }
    };

    const renderError = (field) =>
        touched[field] && errors[field] ? (
            <span className="input-error">{errors[field]}</span>
        ) : null;

    return (
        <>
            <Navbar variant="minimal" />

            <section className={`smooth-appear ${visible ? "show signup" : "signup"}`}>
                <div className="signup__container">
                    {/* Left */}
                    <div className="signup__left">
                        <h2 className="signup__title">{t('auth.login.title')}</h2>

                        <form className="signup__form" onSubmit={handleLogin}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.phone')} <span>*</span></label>
                                    <input
                                        name="phone"
                                        value={formData.phone}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("phone") ? "input error" : "input"}
                                    />
                                    {renderError("phone")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group password-group">
                                    <label>{t('auth.signup.password')} <span>*</span></label>

                                    <div className="password-wrapper">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            className={hasError("password") ? "input error" : "input"}
                                        />

                                        <button
                                            type="button"
                                            className="password-toggle"
                                            onClick={() =>
                                                setShowPassword((v) => !v)
                                            }
                                            aria-label={t('auth.login.togglePasswordVisibility')}
                                        >
                                            {showPassword ? (
                                                <HugeiconsIcon
                                                    icon={ViewOffSlashIcon}
                                                    color="currentColor"
                                                    strokeWidth="2"
                                                    className="hugeicons-icon"
                                                />
                                            ) : (
                                                <HugeiconsIcon
                                                    icon={ViewIcon}
                                                    color="currentColor"
                                                    strokeWidth="2"
                                                    className="hugeicons-icon"
                                                />
                                            )}
                                        </button>
                                    </div>

                                    {renderError("password")}
                                </div>
                            </div>

                            {/* Remember me */}
                            <div className="signup__row remember-row">
                                <label className="remember-me">
                                    <input
                                        type="checkbox"
                                        name="remember"
                                        checked={formData.remember}
                                        onChange={handleChange}
                                    />
                                    {t('auth.login.rememberMe')}
                                </label>
                                <Link className="forgot" to="/forgot-password">{t('auth.login.forgotPassword')}</Link>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={!isFormValid || loading}
                                >
                                    {loading ? t('common.loading') : t('auth.login.button')}
                                </button>

                                <p className="signup__login">
                                    {t('auth.login.signupPrompt')}{" "}
                                    <Link to="/signup">{t('auth.login.signupLink')}</Link>
                                </p>
                            </div>
                        </form>
                    </div>

                    {/* Right */}
                    <div className="signup__right">
                        <img
                            src={loginImage}
                            alt="Login"
                            className="signup__image"
                        />
                    </div>
                </div>
            </section>
        </>
    );
}

export default Login;
