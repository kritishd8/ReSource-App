import { useState, useEffect } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Navbar from "../components/Navbar";
import LocationInput from "../components/LocationInput";
import signupImage from "../assets/signup.jpg";

import api from "../hooks/api";

import useDriver from "../hooks/useDriver";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';
import { useToast } from "../contexts/ToastContext";

const validators = {
    name: (v, t) => v.trim().length >= 2 || t("auth.signupFields.nameRequired"),
    phone: (v, t) =>
        /^[0-9]{10,15}$/.test(v) || t("auth.signupFields.phoneInvalid"),
    location: (v, t) => v.trim().length > 0 || t("auth.signupFields.locationRequired"),
    vehicle_type: (v, t) => ["bike", "cycle", "scooter", "van"].includes(v) || t("auth.signupFields.vehicleTypeRequired"),
    vehicle_name: (v, t) => v.trim().length > 0 || t("auth.signupFields.vehicleNameRequired"),
    vehicle_number: (v, formData, t) => {
        if (formData.vehicle_type === "cycle") return true; // optional for cycle
        return v.trim().length > 0 || t("auth.signupFields.vehicleNumberRequired");
    },
    password: (v, t) =>
        /^(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(v) ||
        t("auth.signupFields.passwordInvalid")
};

function Signup() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { driver, driverLoading } = useDriver();

    const location = useLocation();
    const prefilledPhone = location.state?.phone || "";

    useEffect(() => {
        if (!driverLoading && driver) {
            navigate("/dashboard");
        }
    }, [driver, driverLoading, navigate]);

    const [visible, setVisible] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        phone: prefilledPhone,
        location: "",
        vehicle_type: "",
        vehicle_name: "",
        vehicle_number: "",
        password: ""
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const hasError = (field) => touched[field] && errors[field];

    const [showPassword, setShowPassword] = useState(false);

    useEffect(() => {
        setVisible(true);
    }, []);

    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;

        const result = name === "vehicle_number"
            ? rule(value, formData, t)
            : rule(value, t);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({ ...prev, [name]: value }));

        // Reset vehicle number if vehicle_type changes
        if (name === "vehicle_type" && value === "cycle") {
            setFormData((prev) => ({ ...prev, vehicle_number: "" }));
            setErrors((prev) => ({ ...prev, vehicle_number: null }));
            setTouched((prev) => ({ ...prev, vehicle_number: false }));
        }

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
            (key) =>
                (key !== "vehicle_number" || formData.vehicle_type !== "cycle") // only required if not cycle
                    ? formData[key]?.length > 0
                    : true
        );

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid) return;

        try {
            await api.post("/driver/register", formData);

            showToast(t("common.success"), "success");
            navigate("/login");
        } catch (err) {
            console.error(err);
            showToast(err.response?.data?.message || t("common.error"), "error");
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
                    <div className="signup__left">
                        <div className="signup__heading">
                            <h2 className="signup__title">{t('auth.signup.title')}</h2>
                            <p className="signup__subtitle">{t('auth.signup.subtitle')}</p>
                        </div>

                        <form className="signup__form" onSubmit={handleSubmit}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.name')} <span>*</span></label>
                                    <input
                                        name="name"
                                        value={formData.name}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("name") ? "input error" : "input"}
                                    />
                                    {renderError("name")}
                                </div>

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
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.location')} <span>*</span></label>
                                    <LocationInput
                                        value={formData.location}
                                        onChange={(val) => setFormData(prev => ({ ...prev, location: val }))}
                                        error={hasError("location") ? errors.location : null}
                                    />
                                    {renderError("location")}
                                </div>

                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.vehicleType')} <span>*</span></label>
                                    <select
                                        name="vehicle_type"
                                        value={formData.vehicle_type}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("vehicle_type") ? "input error" : "input"}
                                    >
                                        <option value="">{t('auth.signupFields.vehicleTypePlaceholder')}</option>
                                        <option value="bike">{t('auth.signupFields.vehicleBike')}</option>
                                        <option value="cycle">{t('auth.signupFields.vehicleCycle')}</option>
                                        <option value="scooter">{t('auth.signupFields.vehicleScooter')}</option>
                                        <option value="van">{t('auth.signupFields.vehicleVan')}</option>
                                    </select>
                                    {renderError("vehicle_type")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>{t('auth.signup.vehicleName')} <span>*</span></label>
                                    <input
                                        name="vehicle_name"
                                        value={formData.vehicle_name}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("vehicle_name") ? "input error" : "input"}
                                    />
                                    {renderError("vehicle_name")}
                                </div>

                                {formData.vehicle_type !== "cycle" && (
                                    <div className="signup__row-input__group">
                                        <label>{t('auth.signup.vehicleNumber')} <span>*</span></label>
                                        <input
                                            name="vehicle_number"
                                            value={formData.vehicle_number}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            className={hasError("vehicle_number") ? "input error" : "input"}
                                        />
                                        {renderError("vehicle_number")}
                                    </div>
                                )}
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
                                            onClick={() => setShowPassword((v) => !v)}
                                            aria-label="Toggle password visibility"
                                        >
                                            {showPassword ?
                                                <HugeiconsIcon icon={ViewOffSlashIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" /> :
                                                <HugeiconsIcon icon={ViewIcon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />}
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
                                    {t('auth.signup.button')}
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
