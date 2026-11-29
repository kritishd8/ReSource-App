import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import LocationInput from "../components/LocationInput";
import ProgressBar from "../components/ProgressBar";
import useMe from "../hooks/useMe";
import api from "../hooks/api";
import { useToast } from "../contexts/ToastContext";
import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";

import defaultProfileImage from "../assets/default-profile.jpg";

import "../styles/pages/_edit-profile.scss";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon, Upload06Icon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

import Select from "react-select";

function EditProfile() {
    const navigate = useNavigate();
    const { user, loading, refetch } = useMe();

    const [visible, setVisible] = useState(false);
    useEffect(() => setVisible(true), []);

    const { showToast } = useToast();
    const { t } = useTranslation();

    const buildValidators = (t) => ({
        name: (v) => v.length >= 2 || t('editProfile.validators.nameRequired'),
        email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || t('editProfile.validators.emailInvalid'),
        phone: (v) => /^[0-9]{10,15}$/.test(v) || t('editProfile.validators.phoneInvalid'),
        address: (v) => v.length > 0 || t('editProfile.validators.addressRequired'),
        bio: (v) => v.length <= 512 || t('editProfile.validators.bioTooLong'),
        org_name: (v) => v.length >= 3 || t('editProfile.validators.orgNameRequired'),
        accepted_categories: (v) => v.length > 0 || t('editProfile.validators.categoriesRequired'),
        contact_email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || t('editProfile.validators.contactEmailInvalid'),
    });
    const validators = buildValidators(t);

    const [formData, setFormData] = useState({
        name: "",
        email: "",
        phone: "",
        address: "",
        bio: "",
        currentPassword: "",
        newPassword: ""
    });

    const [recyclerData, setRecyclerData] = useState({
        org_name: "",
        accepted_categories: [],
        website: "",
        contact_email: "",
        contact_phone: "",
    });

    const [categories, setCategories] = useState([]);

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const hasError = (field) => touched[field] && errors[field];

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const fileInputRef = useRef();

    // Fetch user and recycler data
    useEffect(() => {
        if (!loading && !user) navigate("/login");
        if (user) {
            setFormData({
                name: user.name || "",
                email: user.email || "",
                phone: user.phone || "",
                address: user.address || "",
                bio: user.bio || "",
                currentPassword: "",
                newPassword: "",
            });
        }

    }, [user, loading, navigate]);

    useEffect(() => {
        if (user?.role === "recycler") {
            api.get("/recycler/me").then(res => {
                if (res.data) {
                    const acceptedCategoriesArray = res.data.accepted_categories.map(c => c.category_id);

                    setRecyclerData({
                        org_name: res.data.org_name || "",
                        accepted_categories: acceptedCategoriesArray,
                        website: res.data.website || "",
                        contact_email: res.data.contact_email || "",
                        contact_phone: res.data.contact_phone || "",
                    });
                }
            });
        }
    }, [user]);

    // Fetch categories
    useEffect(() => {
        api.get("/waste-categories")
            .then(res => setCategories(res.data.categories || []))
            .catch(() => showToast({ message: t('editProfile.toast.failedCategories'), type: "error" }));
    }, []);

    // Validation helpers
    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;
        const result = rule(value);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData(prev => ({ ...prev, [name]: value }));

        if (touched[name]) {
            setErrors(prev => ({
                ...prev,
                [name]: validateField(name, value)
            }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    };

    const handleRecyclerChange = (name, value) => {
        setRecyclerData(prev => ({ ...prev, [name]: value }));
        if (touched[name]) {
            setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
        }
    };

    const isFormValid = () => {
        const newErrors = {};

        Object.keys(validators).forEach((key) => {
            // Skip recycler-only fields if user is not a recycler
            if (
                user?.role !== "recycler" &&
                ["org_name", "accepted_categories", "contact_email", "contact_phone", "website"].includes(key)
            ) {
                return;
            }

            if (key in formData) {
                newErrors[key] = validateField(key, formData[key]);
            } else if (key in recyclerData) {
                const val =
                    key === "accepted_categories" ? recyclerData.accepted_categories : recyclerData[key];
                newErrors[key] = validateField(key, val);
            }
        });

        setErrors(newErrors);
        setTouched(
            Object.keys(newErrors).reduce((acc, k) => ({ ...acc, [k]: true }), {})
        );

        return Object.values(newErrors).every((err) => !err);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        console.log("handleSave called");
        console.log("validation result:", isFormValid());
        if (!isFormValid()) return;

        setSaving(true);
        try {
            await api.put("/profile", {
                name: formData.name,
                email: formData.email,
                phone: formData.phone,
                address: formData.address,
                bio: formData.bio,
            });

            if (user?.role === "recycler") {
                await api.put("/recycler/profile", {
                    ...recyclerData,
                    accepted_categories: recyclerData.accepted_categories.join(","),
                });
            }

            if (formData.currentPassword && formData.newPassword) {
                await api.put("/auth/change-password", {
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword,
                });
            }

            showToast({
                message: t('editProfile.toast.updated'),
                type: "success",
                redirectTo: `/profile/${user.user_id}`,
            });

            refetch();
        } catch {
            showToast({
                message: t('editProfile.toast.updateFailed'),
                type: "error",
            });
        } finally {
            setSaving(false);
        }
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const data = new FormData();
        data.append("profile_image", file);

        try {
            setUploading(true);
            setUploadProgress(0);
            
            // Simulate upload progress
            const progressInterval = setInterval(() => {
                setUploadProgress(prev => {
                    if (prev < 90) {
                        return prev + 10;
                    }
                    return prev;
                });
            }, 100);

            await api.post("/profile/image", data, {
                headers: { "Content-Type": "multipart/form-data" }
            });
            
            clearInterval(progressInterval);
            setUploadProgress(100);
            
            showToast({ message: t('editProfile.toast.imageUpdated'), type: "success" });
            refetch();
            
            // Clear progress after a delay
            setTimeout(() => {
                setUploadProgress(0);
                setUploading(false);
            }, 500);
            
        } catch {
            showToast({ message: t('editProfile.toast.imageUpdateFailed'), type: "error" });
            setUploadProgress(0);
            setUploading(false);
        }
    };

    if (loading || !user) return null;

    return (
        <>
            <Navbar variant="User" isAuthenticated={!!user} isVerified={user.email_verified} logoLink="/dashboard" hideCreateBtn={true} />

            <section className={`smooth-appear ${visible ? "show edit-profile" : "edit-profile"}`}>
                <Back />

                <div className="edit-profile__container">
                    <div className="edit-profile__left">
                        <Tippy content={t('editProfile.updateAvatar')}>
                            <div className="edit-profile__avatar-wrapper" onClick={() => fileInputRef.current.click()}>
                                <img
                                    src={user.profile_image || defaultProfileImage}
                                    alt={user.name}
                                    className={uploading ? "uploading" : ""}
                                />
                                <span className="edit-profile__avatar-overlay">
                                    <HugeiconsIcon
                                        icon={Upload06Icon}
                                        color="currentColor"
                                        strokeWidth="2"
                                        className="hugeicons-icon"
                                    />
                                </span>
                            </div>
                        </Tippy>
                        <input
                            type="file"
                            accept="image/*"
                            ref={fileInputRef}
                            style={{ display: "none" }}
                            onChange={handleImageUpload}
                            disabled={uploading}
                        />
                        
                        {uploading && (
                            <div className="upload-progress-container">
                                <ProgressBar 
                                    progress={uploadProgress}
                                    size="small"
                                    label={t('editProfile.uploading')}
                                    showPercentage={true}
                                />
                            </div>
                        )}
                    </div>

                    <form className="edit-profile__form" onSubmit={handleSave}>
                        <div className="edit-profile__group">
                            <div className="edit-profile__row">
                                <label>{t('editProfile.name')} <span>*</span></label>
                                <input
                                    type="text"
                                    name="name"
                                    value={formData.name}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={hasError("name") ? "error" : ""}
                                />
                                {hasError("name") && <span className="input-error">{errors.name}</span>}
                            </div>

                            <div className="edit-profile__row">
                                <label>{t('editProfile.email')} <span>*</span></label>
                                <input
                                    type="email"
                                    name="email"
                                    value={formData.email}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={hasError("email") ? "error" : ""}
                                />
                                {hasError("email") && <span className="input-error">{errors.email}</span>}
                            </div>
                        </div>

                        <div className="edit-profile__group">
                            <div className="edit-profile__row">
                                <label>{t('editProfile.phone')} <span>*</span></label>
                                <input
                                    type="text"
                                    name="phone"
                                    value={formData.phone}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={hasError("phone") ? "error" : ""}
                                />
                                {hasError("phone") && <span className="input-error">{errors.phone}</span>}
                            </div>

                            <div className="edit-profile__row">
                                <label>{t('editProfile.address')} <span>*</span></label>
                                {/* <input
                                    type="text"
                                    name="address"
                                    value={formData.address}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                    className={hasError("address") ? "error" : ""}
                                /> */}
                                <LocationInput
                                    value={formData.address}
                                    onChange={(val) => setFormData(prev => ({ ...prev, address: val }))}
                                    error={hasError("address") ? errors.address : null}
                                />
                                {hasError("address") && <span className="input-error">{errors.address}</span>}
                            </div>
                        </div>

                        <div className="edit-profile__row">
                            <label>{t('editProfile.bio')}</label>
                            <textarea
                                name="bio"
                                value={formData.bio}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                maxLength={512}
                                className={hasError("bio") ? "error" : ""}
                            />
                            {hasError("bio") && <span className="input-error">{errors.bio}</span>}
                            <p className={`edit-profile__bio-counter ${formData.bio.length === 0 ? 'hidden' : formData.bio.length <= 512 ? 'success' : "error"}`}>
                                {formData.bio.length} / 512
                            </p>
                        </div>

                        {user?.role === "recycler" && (
                            <>
                                <div className="edit-profile__group">
                                    <div className="edit-profile__row">
                                        <label>{t('editProfile.orgName')} <span>*</span></label>
                                        <input
                                            type="text"
                                            name="org_name"
                                            value={recyclerData.org_name}
                                            onChange={e => handleRecyclerChange("org_name", e.target.value)}
                                            onBlur={e => {
                                                setTouched(prev => ({ ...prev, org_name: true }));
                                                setErrors(prev => ({ ...prev, org_name: validateField("org_name", e.target.value) }));
                                            }}
                                            className={hasError("org_name") ? "error" : ""}
                                        />
                                        {hasError("org_name") && <span className="input-error">{errors.org_name}</span>}
                                    </div>

                                    <div className="edit-profile__row">
                                        <label>{t('editProfile.acceptedCategories')} <span>*</span></label>
                                        <Select
                                            isMulti
                                            options={categories.map(c => ({ value: c.category_id, label: translateCategory(c.category_name, t) }))}
                                            value={categories
                                                .filter(c => recyclerData.accepted_categories.includes(c.category_id))
                                                .map(c => ({ value: c.category_id, label: translateCategory(c.category_name, t) }))
                                            }
                                            onChange={(selected) => handleRecyclerChange(
                                                "accepted_categories",
                                                selected ? selected.map(s => s.value) : []
                                            )}
                                            onBlur={() => {
                                                setTouched(prev => ({ ...prev, accepted_categories: true }));
                                                setErrors(prev => ({ ...prev, accepted_categories: validateField("accepted_categories", recyclerData.accepted_categories) }));
                                            }}
                                            placeholder={t('editProfile.selectCategories')}
                                            menuPortalTarget={document.body}
                                            styles={{ menuPortal: base => ({ ...base, zIndex: 9999 }) }}
                                            className="custom-select"
                                            classNamePrefix="custom-select"
                                        />
                                        {hasError("accepted_categories") && <span className="input-error">{errors.accepted_categories}</span>}
                                    </div>
                                </div>

                                <div className="edit-profile__group">
                                    <div className="edit-profile__row">
                                        <label>{t('editProfile.website')}</label>
                                        <input
                                            type="url"
                                            name="website"
                                            value={recyclerData.website}
                                            onChange={e => handleRecyclerChange("website", e.target.value)}
                                        />
                                        <span className="small-text">{t('editProfile.publicDisplayHint')}</span>
                                    </div>

                                    <div className="edit-profile__row">
                                        <label>{t('editProfile.contactEmail')} <span>*</span></label>
                                        <input
                                            type="email"
                                            name="contact_email"
                                            value={recyclerData.contact_email}
                                            onChange={e => handleRecyclerChange("contact_email", e.target.value)}
                                            onBlur={e => {
                                                setTouched(prev => ({ ...prev, contact_email: true }));
                                                setErrors(prev => ({ ...prev, contact_email: validateField("contact_email", e.target.value) }));
                                            }}
                                            className={hasError("contact_email") ? "error" : ""}
                                        />
                                        <span className="small-text">{t('editProfile.publicDisplayHint')}</span>
                                        {hasError("contact_email") && <span className="input-error">{errors.contact_email}</span>}
                                    </div>
                                </div>

                                <div className="edit-profile__row">
                                    <label>{t('editProfile.contactPhone')}</label>
                                    <input
                                        type="text"
                                        name="contact_phone"
                                        value={recyclerData.contact_phone}
                                        onChange={e => handleRecyclerChange("contact_phone", e.target.value)}
                                    />
                                    <span className="small-text">{t('editProfile.publicDisplayHint')}</span>
                                </div>
                            </>
                        )}

                        <div className="edit-profile__group">
                            <div className="edit-profile__row password-group">
                                <label>{t('editProfile.currentPassword')}</label>
                                <div className="password-wrapper">
                                    <input
                                        type={showCurrentPassword ? "text" : "password"}
                                        name="currentPassword"
                                        value={formData.currentPassword}
                                        onChange={handleChange}
                                    />
                                    <button type="button" className="password-toggle" onClick={() => setShowCurrentPassword(v => !v)}>
                                        <HugeiconsIcon
                                            icon={showCurrentPassword ? ViewOffSlashIcon : ViewIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                    </button>
                                </div>
                            </div>

                            <div className="edit-profile__row password-group">
                                <label>{t('editProfile.newPassword')}</label>
                                <div className="password-wrapper">
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        name="newPassword"
                                        value={formData.newPassword}
                                        onChange={handleChange}
                                    />
                                    <button type="button" className="password-toggle" onClick={() => setShowNewPassword(v => !v)}>
                                        <HugeiconsIcon
                                            icon={showNewPassword ? ViewOffSlashIcon : ViewIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="edit-profile__actions">
                            <button type="submit" className="edit-profile__save" disabled={saving}>
                                {saving ? t('editProfile.saving') : t('editProfile.saveChanges')}
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            {/* Bottom Navigation - Only for authenticated users */}
            {user && user.role !== "moderator" && user.role !== "admin" && (
                <BottomNav
                    variant="User"
                    isAuthenticated={!!user}
                    isVerified={user?.email_verified}
                />
            )}
        </>
    );
}

export default EditProfile;
