import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import LocationInput from "../components/LocationInput";
import signupImage from "../assets/signup.jpg";

import useMe from "../hooks/useMe";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';

const validators = {
    firstName: (v) => v.length >= 2 || "First name is required",
    lastName: (v) => v.length >= 2 || "Last name is required",
    email: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Enter a valid email",
    phone: (v) =>
        /^[0-9]{10,15}$/.test(v) || "Phone must be 10–15 digits",
    address: (v) => v.length > 0 || "Address is required",
    password: (v) =>
        /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(v) ||
        "Password must contain 1 capital letter, 1 number & 1 symbol"
};

function Signup() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const location = useLocation();

    const [visible, setVisible] = useState(false);

    useEffect(() => {
        setVisible(true); // triggers animation on mount
    }, []);

    const { user, loading } = useMe();

    // redirect if logged in
    useEffect(() => {
        if (!loading && user) {
            navigate("/dashboard");
        }
    }, [user, loading, navigate]);

    const [formData, setFormData] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        address: "",
        password: ""
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const hasError = (field) => touched[field] && errors[field];

    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        if (location.state?.email) {
            setFormData((prev) => ({ ...prev, email: location.state.email }));
        }
    }, [location.state]);

    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;

        const result = rule(value, t);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({ ...prev, [name]: value }));

        if (touched[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: validateField(name, value)
            }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;

        setTouched((prev) => ({ ...prev, [name]: true }));
        setErrors((prev) => ({
            ...prev,
            [name]: validateField(name, value)
        }));
    };

    const isFormValid =
        Object.values(errors).every((e) => !e) &&
        Object.keys(validators).every(
            (key) => formData[key]?.length > 0
        );

    const nextStep = (e) => {
        e.preventDefault();

        if (!isFormValid) return;

        const name = `${formData.firstName} ${formData.lastName}`.trim();
        navigate("/signup/role", { state: { ...formData, name } });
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
                    <div className="signup__left">
                        <h2 className="signup__title">{t('auth.signup.title')}</h2>

                        <form className="signup__form" onSubmit={nextStep}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.firstName')} <span>*</span></label>
                                    <input
                                        name="firstName"
                                        value={formData.firstName}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("firstName") ? "input error" : "input"}
                                    />
                                    {renderError("firstName")}
                                </div>

                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.lastName')} <span>*</span></label>
                                    <input
                                        name="lastName"
                                        value={formData.lastName}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("lastName") ? "input error" : "input"}
                                    />
                                    {renderError("lastName")}
                                </div>
                            </div>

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

                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.address')} <span>*</span></label>
                                    <LocationInput
                                        value={formData.address}
                                        onChange={(val) => setFormData(prev => ({ ...prev, address: val }))}
                                        error={hasError("address") ? errors.address : null}
                                    />
                                    {renderError("address")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.email')} <span>*</span></label>
                                    <input
                                        type="email"
                                        name="email"
                                        value={formData.email}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("email") ? "input error" : "input"}
                                    />
                                    {renderError("email")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group password-group">
                                    <label>{t('auth.signup.password')}</label>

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
                                            onClick={() => setShowPassword((v) => !v)}
                                            aria-label="Toggle password visibility"
                                        >
                                            {showPassword ?
                                                <HugeiconsIcon
                                                    icon={ViewOffSlashIcon}
                                                    color="currentColor"
                                                    strokeWidth="2"
                                                    className="hugeicons-icon"
                                                /> :
                                                <HugeiconsIcon
                                                    icon={ViewIcon}
                                                    color="currentColor"
                                                    strokeWidth="2"
                                                    className="hugeicons-icon"
                                                />}
                                        </button>
                                    </div>

                                    {renderError("password")}
                                </div>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={!isFormValid}
                                >
                                    {t('auth.signup.next')}
                                </button>

                                <p className="signup__login">
                                    {t('auth.signup.loginPrompt')} <Link to="/login">{t('auth.signup.loginLink')}</Link>
                                </p>
                            </div>
                        </form>
                    </div>

                    <div className="signup__right">
                        <img src={signupImage} alt="Signup" className="signup__image" />
                    </div>
                </div>
            </section>
        </>
    );
}

export default Signup;
