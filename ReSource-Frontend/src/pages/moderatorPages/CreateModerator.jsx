import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../../components/Navbar";

import Back from "../../components/Back";
import useMe from "../../hooks/useMe";

import { useToast } from "../../contexts/ToastContext";
import api from "../../hooks/api";

const validators = {
    name: (v) => v.length >= 2 || "Name is required",
    email: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Enter a valid email address",
    phone: (v) =>
        !v || /^[0-9]{10,15}$/.test(v) || "Phone must be 10–15 digits"
};

function CreateModerator() {
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { user, loading } = useMe();

    const [visible, setVisible] = useState(false);
    useEffect(() => {
        setVisible(true);
    }, []);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: ""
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
        formData.name.length > 0 &&
        formData.email.length > 0;

    const renderError = (field) =>
        touched[field] && errors[field] ? (
            <span className="input-error">{errors[field]}</span>
        ) : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid || submitting) return;

        setSubmitting(true);

        try {
            await api.post("/admin/moderators", {
                name: formData.name,
                email: formData.email,
                phone: formData.phone || undefined
            });

            showToast({ message: "Moderator created and invitation email sent", type: "success" });
            navigate("/moderator/dashboard/");

        } catch (err) {
            showToast(
                err.response?.data?.message || "Failed to create moderator",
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

    if (
        user &&
        !["admin", "moderator"].includes(user.role)
    ) {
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
                        <h2 className="signup__title">Create Moderator</h2>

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
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Email <span>*</span></label>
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
                                <div className="signup__row-input__group">
                                    <label>Phone</label>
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

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={!isFormValid || submitting}
                                >
                                    {submitting ? "Creating..." : "Create Moderator"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}

export default CreateModerator;