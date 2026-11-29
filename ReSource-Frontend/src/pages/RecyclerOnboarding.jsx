import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";
import api from "../hooks/api";
import useMe from "../hooks/useMe";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import { useToast } from "../contexts/ToastContext";

import { HugeiconsIcon } from '@hugeicons/react';
import { Delete01Icon, Add01Icon, File02Icon } from '@hugeicons/core-free-icons';

import Select from "react-select";

// import "../styles/pages/_recycler-onboarding.scss";

const validators = {
    orgName: (v) => v.length >= 3 || "Organization name is required",
    acceptedCategories: (v) => v.length > 0 || "At least one category is required",
    establishedDate: (v) => v.length > 0 || "Established date is required",
    contactEmail: (v) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || "Valid contact email is required",
    documents: (v) => v.length > 0 || "At least one document is required",
};

function RecyclerOnboarding() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const { user, loading } = useMe();
    const { showToast } = useToast();

    const [visible, setVisible] = useState(false);
    useEffect(() => setVisible(true), []);

    const [verifiedStatus, setVerifiedStatus] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const [formData, setFormData] = useState({
        orgName: "",
        acceptedCategories: [], // will store category IDs
        establishedDate: "",
        website: "",
        contactEmail: "",
        contactPhone: "",
    });

    const [documents, setDocuments] = useState([]);
    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});

    const [categories, setCategories] = useState([]);
    const hasError = (field) => touched[field] && errors[field];

    // Redirect non-recyclers or unverified users
    useEffect(() => {
        if (!loading && user) {
            if (user?.role !== "recycler" || !user.email_verified) {
                navigate("/dashboard");
            }
        }
    }, [user, loading, navigate]);

    // Check recycler verification status
    useEffect(() => {
        api.get("/recycler/me")
            .then((res) => setVerifiedStatus(res.data?.verified_status))
            .catch(() => { });
    }, []);

    // Fetch categories
    useEffect(() => {
        api.get("/waste-categories")
            .then(res => setCategories(res.data.categories))
            .catch(() => showToast({ message: "Failed to load categories", type: "error" }));
    }, []);

    // Validation functions
    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;
        const result = rule(value);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData((p) => ({ ...p, [name]: value }));
        if (touched[name]) setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched((p) => ({ ...p, [name]: true }));
        setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
    };

    const handleDocumentUpload = (e) => {
        const files = Array.from(e.target.files);
        setDocuments((prev) => [...prev, ...files]);
        e.target.value = "";
    };

    const removeDocument = (index) =>
        setDocuments((prev) => prev.filter((_, i) => i !== index));

    const isFormValid =
        Object.keys(validators).every((k) => {
            if (k === "documents") return documents.length > 0;
            if (k === "acceptedCategories") return formData.acceptedCategories.length > 0;
            return formData[k] && !errors[k];
        });

    // Submit form
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isFormValid) return;

        try {
            setSubmitting(true);
            const payload = new FormData();
            payload.append("org_name", formData.orgName);
            payload.append(
                "accepted_categories",
                formData.acceptedCategories.join(",")
            );
            payload.append("established_date", formData.establishedDate);
            payload.append("website", formData.website);
            payload.append("contact_email", formData.contactEmail);
            payload.append("contact_phone", formData.contactPhone);
            documents.forEach((d) => payload.append("documents", d));

            await api.post("/recycler/onboarding", payload, {
                headers: { "Content-Type": "multipart/form-data" },
            });

            setVerifiedStatus(false);
            showToast({ message: "Submitted successfully", type: "success" });
        } catch {
            showToast({ message: "Submission failed", type: "error" });
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return null;

    if (verifiedStatus === true) {
        navigate("/recycler/dashboard");
        return null;
    }

    return (
        <>
            <Navbar variant="User" isAuthenticated={!!user} logoLink="/" />
            <section className={`smooth-appear ${visible ? "show recycler-onboarding" : "recycler-onboarding"}`}>
                <form className="recycler-onboarding__form" onSubmit={handleSubmit}>
                    <h2>Recycler Verification</h2>

                    {verifiedStatus === false && (
                        <div className="recycler-onboarding__pending">
                            <p>Your recycler status is under review. You'll be notified via email when your recycler status is verified.</p>
                        </div>
                    )}

                    {verifiedStatus !== false && (
                        <>
                            <div className="recycler-onboarding__row">
                                <div className="input-group">
                                    <label>Organization Name <span>*</span></label>
                                    <input
                                        name="orgName"
                                        value={formData.orgName}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("orgName") ? "error" : ""}
                                    />
                                    {hasError("orgName") && <span className="input-error">{errors.orgName}</span>}
                                </div>

                                <div className="input-group">
                                    <label>Accepted Waste Categories <span>*</span></label>
                                    <Select
                                        isMulti
                                        options={categories.map(c => ({ value: c.category_id, label: translateCategory(c.category_name, t) }))}
                                        value={categories
                                            .filter(c => formData.acceptedCategories.includes(c.category_id))
                                            .map(c => ({ value: c.category_id, label: translateCategory(c.category_name, t) }))}
                                        onChange={(selected) =>
                                            setFormData(prev => ({
                                                ...prev,
                                                acceptedCategories: selected ? selected.map(s => s.value) : []
                                            }))
                                        }
                                        placeholder="Select categories..."
                                        menuPortalTarget={document.body}
                                        styles={{
                                            menuPortal: base => ({ ...base, zIndex: 9999 }) // ensures it appears above everything
                                        }}
                                        className="custom-select"
                                        classNamePrefix="custom-select"
                                    />
                                    {hasError("acceptedCategories") && (
                                        <span className="input-error">{errors.acceptedCategories}</span>
                                    )}
                                </div>
                            </div>

                            <div className="recycler-onboarding__row">
                                <div className="input-group">
                                    <label>Established Date <span>*</span></label>
                                    <input
                                        type="date"
                                        name="establishedDate"
                                        value={formData.establishedDate}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("establishedDate") ? "error" : ""}
                                    />
                                    {hasError("establishedDate") && <span className="input-error">{errors.establishedDate}</span>}
                                </div>

                                <div className="input-group">
                                    <label>Website</label>
                                    <input
                                        type="url"
                                        name="website"
                                        value={formData.website}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            <div className="recycler-onboarding__row">
                                <div className="input-group">
                                    <label>Contact Email <span>*</span></label>
                                    <input
                                        type="email"
                                        name="contactEmail"
                                        value={formData.contactEmail}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("contactEmail") ? "error" : ""}
                                    />
                                    {hasError("contactEmail") && <span className="input-error">{errors.contactEmail}</span>}
                                </div>

                                <div className="input-group">
                                    <label>Contact Phone</label>
                                    <input
                                        type="tel"
                                        name="contactPhone"
                                        value={formData.contactPhone}
                                        onChange={handleChange}
                                    />
                                </div>
                            </div>

                            {/* Documents */}
                            <div className="input-group">
                                <label>Documents <span>*</span></label>
                                <span className="small-text">Upload up to 5 documents.</span>
                                <div className="image-grid">
                                    {documents.map((file, i) => {
                                        const isImage = file.type.startsWith("image/");
                                        return (
                                            <div key={i} className="image-box">
                                                {isImage ? (
                                                    <img src={URL.createObjectURL(file)} alt={file.name} />
                                                ) : (
                                                    <HugeiconsIcon
                                                        icon={File02Icon}
                                                        color="currentColor"
                                                        strokeWidth="2"
                                                        className="hugeicons-icon"
                                                    />
                                                )}
                                                <button
                                                    type="button"
                                                    className="remove-btn"
                                                    onClick={() => removeDocument(i)}
                                                >
                                                    <HugeiconsIcon
                                                        icon={Delete01Icon}
                                                        color="currentColor"
                                                        strokeWidth="2"
                                                        className="hugeicons-icon"
                                                    />
                                                </button>
                                            </div>
                                        );
                                    })}

                                    <div className="image-box add-image">
                                        <label htmlFor="documents-input">
                                            <HugeiconsIcon
                                                icon={Add01Icon}
                                                color="currentColor"
                                                strokeWidth="2"
                                                className="hugeicons-icon"
                                            />
                                        </label>
                                        <input
                                            id="documents-input"
                                            type="file"
                                            multiple
                                            onChange={handleDocumentUpload}
                                            hidden
                                        />
                                    </div>
                                </div>
                                {touched.documents && documents.length === 0 && (
                                    <span className="input-error">At least one document is required</span>
                                )}
                            </div>

                            <div className="recycler-onboarding__cta">
                                <button type="submit" disabled={!isFormValid || submitting}>
                                    {submitting ? "Submitting..." : "Submit for Review"}
                                </button>
                            </div>
                        </>
                    )}
                </form>
            </section>

            {/* Bottom Navigation - Only for authenticated users */}
            {user && user.role === "recycler" && (
                <BottomNav
                    variant="User"
                    isAuthenticated={!!user}
                    isVerified={user?.email_verified}
                />
            )}
        </>
    );
}

export default RecyclerOnboarding;
