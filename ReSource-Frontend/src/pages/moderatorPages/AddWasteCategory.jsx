import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";

import Navbar from "../../components/Navbar";

import Back from "../../components/Back";
import useMe from "../../hooks/useMe";

import { useToast } from "../../contexts/ToastContext";
import api from "../../hooks/api";

function AddWasteCategory() {
    const navigate = useNavigate();
    const { showToast } = useToast();

    const { user, loading } = useMe();

    const [visible, setVisible] = useState(false);
    useEffect(() => {
        setVisible(true);
    }, []);

    const [formData, setFormData] = useState({
        category_name: "",
        description: "",
        unit: ""
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const [submitting, setSubmitting] = useState(false);

    const hasError = (field) => touched[field] && errors[field];

    const validateField = (name, value) => {
        if (name === "category_name") {
            return value.trim().length >= 2 || "Category name must be at least 2 characters";
        }
        if (name === "unit") {
            return value.trim().length > 0 || "Unit is required";
        }
        return null;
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
        formData.category_name.trim().length > 0 &&
        formData.unit.trim().length > 0;

    const renderError = (field) =>
        touched[field] && errors[field] ? (
            <span className="input-error">{errors[field]}</span>
        ) : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid || submitting) return;

        setSubmitting(true);

        try {
            await api.post("/waste-categories", {
                category_name: formData.category_name.trim(),
                description: formData.description.trim() || undefined,
                unit: formData.unit.trim()
            });

            showToast({ message: "Waste category added successfully", type: "success" });
            navigate("/moderator/dashboard/");

        } catch (err) {
            showToast(
                err.response?.data?.message || "Failed to add category",
                "error"
            );
        } finally {
            setSubmitting(false);
        }
    };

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
                        <h2 className="signup__title">Add Waste Category</h2>

                        <form className="signup__form" onSubmit={handleSubmit}>
                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Category Name <span>*</span></label>
                                    <input
                                        name="category_name"
                                        value={formData.category_name}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("category_name") ? "input error" : "input"}
                                    />
                                    {renderError("category_name")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Unit <span>*</span></label>
                                    <input
                                        name="unit"
                                        value={formData.unit}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        placeholder="e.g. kg, litres, pieces"
                                        className={hasError("unit") ? "input error" : "input"}
                                    />
                                    {renderError("unit")}
                                </div>
                            </div>

                            <div className="signup__row">
                                <div className="signup__row-input__group">
                                    <label>Description</label>
                                    <textarea
                                        name="description"
                                        value={formData.description}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        placeholder="Brief description of this waste category"
                                        className={hasError("description") ? "input error" : "input"}
                                    />
                                    {renderError("description")}
                                </div>
                            </div>

                            <div className="cta-group">
                                <button
                                    type="submit"
                                    className="signup__btn"
                                    disabled={!isFormValid || submitting}
                                >
                                    {submitting ? "Adding..." : "Add Category"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </section>
        </>
    );
}

export default AddWasteCategory;
