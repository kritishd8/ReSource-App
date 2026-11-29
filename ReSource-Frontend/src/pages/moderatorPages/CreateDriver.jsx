import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../../components/Navbar";

import Back from "../../components/Back";
import useMe from "../../hooks/useMe";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon } from '@hugeicons/core-free-icons';

import { useToast } from "../../contexts/ToastContext";
import api from "../../hooks/api";

const validators = {
    name: (v) => v.length >= 2 || "Name is required",
    phone: (v) =>
        /^[0-9]{10,15}$/.test(v) || "Phone must be 10–15 digits",
    password: (v) =>
        v.length >= 8 || "Password must be at least 8 characters",
    location: (v) => v.length > 0 || "Location is required",
    vehicle_type: (v) =>
        ["bike", "cycle", "scooter", "van"].includes(v) || "Select a vehicle type",
};

function CreateDriver() {
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { user, loading } = useMe();
    const [showPassword, setShowPassword] = useState(false);


    const [visible, setVisible] = useState(false);
    useEffect(() => {
        setVisible(true);
    }, []);

    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        password: "",
        location: "",
        vehicle_type: "",
        vehicle_name: "",
        vehicle_number: "",
        bio: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const hasError = (field) => touched[field] && errors[field];

    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;

        const result = rule(value);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData((prev) => ({ ...prev, [name]: value }));

        if (touched[name]) {
            setErrors((prev) => ({
                ...prev,
                [name]: validateField(name, value),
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
        formData.name &&
        formData.phone &&
        formData.password &&
        formData.location &&
        formData.vehicle_type;

    const renderError = (field) =>
        touched[field] && errors[field] ? (
            <span className="input-error">{errors[field]}</span>
        ) : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid || submitting) return;

        setSubmitting(true);

        try {
            await api.post("/admin/drivers", {
                name: formData.name,
                phone: formData.phone,
                password: formData.password,
                location: formData.location,
                vehicle_type: formData.vehicle_type,
                vehicle_name: formData.vehicle_name || undefined,
                vehicle_number: formData.vehicle_number || undefined,
                bio: formData.bio || undefined,
            });

            showToast({ message: "Driver account created successfully!", type: "success" });
            navigate("/moderator/dashboard");

        } catch (err) {
            showToast(
                err.response?.data?.message || "Failed to create driver",
                "error"
            );
        } finally {
            setSubmitting(false);
        }
    };

    /* Guards */
    if (!loading && !user) {
        navigate("/");
        return null;
    }

    if (user && !["admin", "moderator"].includes(user.role)) {
        navigate("/moderator/dashboard");
        return null;
    }

    if (loading) return null;

    return (
        <>
            <Navbar
                variant="Moderator"
                isAuthenticated={!!user}
                isVerified={user?.email_verified}
                logoLink="/moderator/dashboard"
            />

            <section className={`smooth-appear ${visible ? "show signup" : "signup"}`}>
                <Back />
                <div className="signup__container">
                    <div className="signup__left">
                        <h2 className="signup__title">Create Driver</h2>

                        <form className="signup__form" onSubmit={handleSubmit}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Name <span>*</span></label>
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
                                    <label>Phone <span>*</span></label>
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
                                    <label>Location <span>*</span></label>
                                    <input
                                        name="location"
                                        value={formData.location}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("location") ? "input error" : "input"}
                                    />
                                    {renderError("location")}
                                </div>
                                <div className="signup__row-input__group">
                                    <label>Vehicle Type <span>*</span></label>
                                    <select
                                        name="vehicle_type"
                                        value={formData.vehicle_type}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("vehicle_type") ? "input error" : "input"}
                                    >
                                        <option value="">Select vehicle</option>
                                        <option value="bike">Bike</option>
                                        <option value="cycle">Cycle</option>
                                        <option value="scooter">Scooter</option>
                                        <option value="van">Van</option>
                                    </select>
                                    {renderError("vehicle_type")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Vehicle Model</label>
                                    <input
                                        name="vehicle_name"
                                        value={formData.vehicle_name}
                                        onChange={handleChange}
                                        className="input"
                                    />
                                </div>
                                {formData.vehicle_type !== "cycle" && (
                                    <div className="signup__row-input__group">
                                        <label>Vehicle Number</label>
                                        <input
                                            name="vehicle_number"
                                            value={formData.vehicle_number}
                                            onChange={handleChange}
                                            className="input"
                                        />
                                    </div>
                                )}
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Password <span>*</span></label>
                                    <div className="password-wrapper">
                                        <input
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            value={formData.password}
                                            onChange={handleChange}
                                            onBlur={handleBlur}
                                            className={hasError("password") ? "input error" : "input"}
                                        />
                                        <button type="button" className="password-toggle" onClick={() => setShowPassword(v => !v)}>
                                            <HugeiconsIcon
                                                icon={showPassword ? ViewOffSlashIcon : ViewIcon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </button>
                                    </div>
                                    {renderError("password")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Bio</label>
                                    <textarea
                                        name="bio"
                                        value={formData.bio}
                                        onChange={handleChange}
                                        className="input"
                                        rows={3}
                                        maxLength={512}
                                    />
                                    <p className={`edit-profile__bio-counter ${formData.bio.length === 0 ? 'hidden' : formData.bio.length <= 512 ? 'success' : "error"}`}>
                                        {formData.bio.length} / 512
                                    </p>
                                </div>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={!isFormValid || submitting}
                                >
                                    {submitting ? "Creating..." : "Create Driver"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}

export default CreateDriver;