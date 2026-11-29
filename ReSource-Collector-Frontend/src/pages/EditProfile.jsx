import { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import Back from "../components/Back";
import LocationInput from "../components/LocationInput";
import ProgressBar from "../components/ProgressBar";
import useDriver from "../hooks/useDriver";
import api from "../hooks/api";
import { useToast } from "../contexts/ToastContext";

import { useConfirm } from "../contexts/ConfirmContext";

import { useTranslation } from "react-i18next";

import defaultProfileImage from "../assets/default-profile.jpg";

import "../styles/pages/_edit-profile.scss";

import { HugeiconsIcon } from '@hugeicons/react';
import { ViewIcon, ViewOffSlashIcon, Upload06Icon } from '@hugeicons/core-free-icons';

import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

function EditProfile() {
    const navigate = useNavigate();
    const { driver, isLoading, refetch } = useDriver();
    const { showToast } = useToast();
    const { confirm } = useConfirm();
    const { t } = useTranslation();

    const [visible, setVisible] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        phone: "",
        bio: "",
        location: "",
        vehicle_type: "",
        vehicle_name: "",
        vehicle_number: "",
        currentPassword: "",
        newPassword: "",
    });

    const [errors, setErrors] = useState({});
    const [touched, setTouched] = useState({});
    const hasError = (field) => touched[field] && errors[field];

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);

    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [deactivating, setDeactivating] = useState(false);
    const [reactivating, setReactivating] = useState(false);

    const fileInputRef = useRef();

    const buildValidators = (t) => ({
        name: (v) => v.length >= 2 || t('editProfile.validators.nameRequired'),
        phone: (v) => /^[0-9]{10,15}$/.test(v) || t('editProfile.validators.phoneInvalid'),
        location: (v) => v.length > 0 || t('editProfile.validators.locationRequired'),
        bio: (v) => v.length <= 512 || t('editProfile.validators.bioTooLong'),
        vehicle_name: (v) => v.length >= 2 || t('editProfile.validators.vehicleNameRequired'),
        vehicle_number: (v, formData) => {
            if (formData.vehicle_type === "cycle") return true;
            return v.length > 0 || t('editProfile.validators.vehicleNumberRequired');
        },
        newPassword: (v, formData) => {
            if (!formData.currentPassword && !v) return null;
            if (!v) return t('editProfile.validators.newPasswordRequired');
            if (v === formData.currentPassword) return t('editProfile.validators.passwordMustDiffer');
            return null;
        },
        currentPassword: (v, formData) => {
            if (!formData.newPassword && !v) return null;
            if (!v) return t('editProfile.validators.currentPasswordRequired');
            return null;
        }
    });

    const validators = buildValidators(t);

    useEffect(() => {
        setVisible(true);
    }, []);

    // Populate form
    useEffect(() => {
        if (!isLoading && !driver) navigate("/login");
        if (driver) {
            setFormData({
                name: driver.name || "",
                phone: driver.phone || "",
                bio: driver.bio || "",
                location: driver.location || "",
                vehicle_type: driver.vehicle_type || "",
                vehicle_name: driver.vehicle_name || "",
                vehicle_number: driver.vehicle_number || "",
            });
        }
    }, [driver, isLoading, navigate]);

    const validateField = (name, value) => {
        const rule = validators[name];
        if (!rule) return null;

        const result = ["vehicle_number", "currentPassword", "newPassword"].includes(name)
            ? rule(value, formData)
            : rule(value);
        return result === true ? null : result;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        // Reset vehicle number if vehicle_type changes to cycle
        if (name === "vehicle_type" && value === "cycle") {
            setFormData(prev => ({ ...prev, vehicle_number: "" }));
            setErrors(prev => ({ ...prev, vehicle_number: null }));
            setTouched(prev => ({ ...prev, vehicle_number: false }));
        }

        if (touched[name] || ["currentPassword", "newPassword"].includes(name)) {
            setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
        }
    };

    const handleBlur = (e) => {
        const { name, value } = e.target;
        setTouched(prev => ({ ...prev, [name]: true }));
        setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    };

    const isFormValid = () => {
        const newErrors = {};
        Object.keys(validators).forEach(key => {
            // Skip password validation if no password fields are filled
            if (key === 'currentPassword' || key === 'newPassword') {
                if (!formData.currentPassword && !formData.newPassword) {
                    return; // Skip password validation entirely
                }
            }
            newErrors[key] = validateField(key, formData[key]);
        });
        setErrors(newErrors);
        setTouched(Object.keys(newErrors).reduce((acc, k) => ({ ...acc, [k]: true }), {}));
        return Object.values(newErrors).every(err => !err);
    };

    const handleSave = async (e) => {
        e.preventDefault();
        if (!isFormValid()) return;

        setSaving(true);
        try {
            // Update driver profile
            await api.put("/driver/me", formData);

            // Change password if provided
            if (formData.currentPassword && formData.newPassword) {
                await api.put("/driver/me/change-password", {
                    currentPassword: formData.currentPassword,
                    newPassword: formData.newPassword,
                });
            }

            showToast({
                message: t('editProfile.toast.updated'),
                type: "success",
                redirectTo: `/profile/${driver.driver_id}`,
                duration: 1500
            });

            refetch();
        } catch (err) {
            console.error(err);
            showToast({ message: t('editProfile.toast.updateFailed'), type: "error" });
        } finally {
            setSaving(false);
        }
    };

    const handleFileChange = async (e) => {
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

            await api.post("/driver/profile/photo", data, {
                headers: { "Content-Type": "multipart/form-data" },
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

    const handleDeactivate = async () => {
        const confirmed = await confirm({
            title: t('editProfile.confirm.deactivateTitle'),
            message: t('editProfile.confirm.deactivateMessage'),
            type: "danger",
        });
        if (!confirmed) return;

        try {
            setDeactivating(true);
            await api.delete(`/driver/me`);

            showToast({ message: t('editProfile.toast.deactivated'), type: "success", redirectTo: `/profile/${driver.driver_id}` });
        } catch (err) {
            showToast({ message: err.response?.data?.message || t('editProfile.toast.deactivateFailed'), type: "error" });
        } finally {
            setDeactivating(false);
        }
    }

    const handleReactivate = async () => {
        const confirmed = await confirm({
            title: t('editProfile.confirm.reactivateTitle'),
            message: t('editProfile.confirm.reactivateMessage'),
        });
        if (!confirmed) return;

        try {
            setReactivating(true);
            await api.put(`/driver/me/reactivate`);

            showToast({ message: t('editProfile.toast.reactivated'), type: "success", redirectTo: `/profile/${driver.driver_id}` });
        } catch (err) {
            showToast({ message: err.response?.data?.message || t('editProfile.toast.reactivateFailed'), type: "error" });
        } finally {
            setReactivating(false);
        }
    }

    if (isLoading || !driver) return null;

    return (
        <>
            <Navbar variant="driver" logoLink="/dashboard" />

            <section className={`smooth-appear ${visible ? "show edit-profile" : "edit-profile"}`}>
                <Back />

                <div className="edit-profile__container">
                    <div className="edit-profile__left">
                        <Tippy content={t('editProfile.updateAvatar')}>
                            <div className="edit-profile__avatar-wrapper" onClick={() => fileInputRef.current.click()}>
                                <img
                                    src={driver.photo || defaultProfileImage}
                                    alt={driver.name}
                                    className={uploading ? "uploading" : ""}
                                />
                                <span className="edit-profile__avatar-overlay">
                                    <HugeiconsIcon icon={Upload06Icon} color="currentColor" strokeWidth="2" />
                                </span>
                            </div>
                        </Tippy>
                        <input 
                            type="file" 
                            accept="image/*" 
                            ref={fileInputRef} 
                            style={{ display: "none" }} 
                            onChange={handleFileChange}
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
                                <input type="text" name="name" value={formData.name} onChange={handleChange} onBlur={handleBlur} className={hasError("name") ? "error" : ""} />
                                {hasError("name") && <span className="input-error">{errors.name}</span>}
                            </div>

                            <div className="edit-profile__row">
                                <label>{t('editProfile.phone')} <span>*</span></label>
                                <input type="text" name="phone" value={formData.phone} onChange={handleChange} onBlur={handleBlur} className={hasError("phone") ? "error" : ""} />
                                {hasError("phone") && <span className="input-error">{errors.phone}</span>}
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
                            <p className={`edit-profile__bio-counter ${formData.bio.length === 0 ? "hidden" : formData.bio.length <= 512 ? "success" : "error"}`}>
                                {formData.bio.length} / 512
                            </p>
                        </div>

                        <div className="edit-profile__group">
                            <div className="edit-profile__row" style={{"zIndex": "1"}}>
                                <label>{t('editProfile.location')} <span>*</span></label>
                                {/* <input type="text" name="location" value={formData.location} onChange={handleChange} onBlur={handleBlur} className={hasError("location") ? "error" : ""} /> */}
                                <LocationInput
                                    value={formData.location}
                                    onChange={(val) => setFormData(prev => ({ ...prev, location: val }))}
                                    error={hasError("location") ? errors.location : null}
                                />
                                {hasError("location") && <span className="input-error">{errors.location}</span>}
                            </div>

                            <div className="edit-profile__row">
                                <label>{t('editProfile.vehicleType')} <span>*</span></label>
                                <select
                                    name="vehicle_type"
                                    value={formData.vehicle_type}
                                    onChange={handleChange}
                                    onBlur={handleBlur}
                                >
                                    <option value="bike">{t('editProfile.vehicleBike')}</option>
                                    <option value="cycle">{t('editProfile.vehicleCycle')}</option>
                                    <option value="scooter">{t('editProfile.vehicleScooter')}</option>
                                    <option value="van">{t('editProfile.vehicleVan')}</option>
                                </select>
                            </div>
                        </div>
                        <div className="edit-profile__group">
                            <div className="edit-profile__row">
                                <label>{t('editProfile.vehicleName')}</label>
                                <input type="text" name="vehicle_name" value={formData.vehicle_name} onChange={handleChange} onBlur={handleBlur} className={hasError("vehicle_name") ? "error" : ""} />
                                {hasError("vehicle_name") && <span className="input-error">{errors.vehicle_name}</span>}
                            </div>

                            {formData.vehicle_type !== "cycle" && (
                                <div className="edit-profile__row">
                                    <label>{t('editProfile.vehicleNumber')} <span>*</span></label>
                                    <input
                                        type="text"
                                        name="vehicle_number"
                                        value={formData.vehicle_number}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                        className={hasError("vehicle_number") ? "error" : ""}
                                    />
                                    {hasError("vehicle_number") && <span className="input-error">{errors.vehicle_number}</span>}
                                </div>
                            )}
                        </div>

                        <div className="edit-profile__group">
                            <div className="edit-profile__row password-group">
                                <label>{t('editProfile.currentPassword')}</label>
                                <div className="password-wrapper">
                                    <input
                                        type={showCurrentPassword ? "text" : "password"}
                                        name="currentPassword"
                                        value={formData.currentPassword || ""}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowCurrentPassword(v => !v)}
                                    >
                                        <HugeiconsIcon
                                            icon={showCurrentPassword ? ViewOffSlashIcon : ViewIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                    </button>
                                </div>
                                {hasError("currentPassword") && <span className="input-error">{errors.currentPassword}</span>}
                            </div>

                            <div className="edit-profile__row password-group">
                                <label>{t('editProfile.newPassword')}</label>
                                <div className="password-wrapper">
                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        name="newPassword"
                                        value={formData.newPassword || ""}
                                        onChange={handleChange}
                                        onBlur={handleBlur}
                                    />
                                    <button
                                        type="button"
                                        className="password-toggle"
                                        onClick={() => setShowNewPassword(v => !v)}
                                    >
                                        <HugeiconsIcon
                                            icon={showNewPassword ? ViewOffSlashIcon : ViewIcon}
                                            color="currentColor"
                                            strokeWidth="2"
                                            className="hugeicons-icon"
                                        />
                                    </button>
                                </div>
                                {hasError("newPassword") && <span className="input-error">{errors.newPassword}</span>}
                            </div>
                        </div>

                        <div className="edit-profile__actions">
                            {driver?.active && (
                                <button type="button" className="btn-danger" onClick={handleDeactivate}>
                                    {deactivating ? t('editProfile.deactivating') : t('editProfile.deactivate')}
                                </button>
                            )}

                            {!driver?.active && (
                                <button type="button" className="btn-danger" onClick={handleReactivate}>
                                    {reactivating ? t('editProfile.reactivating') : t('editProfile.reactivate')}
                                </button>
                            )}

                            <button type="submit" className="edit-profile__save" disabled={saving}>
                                {saving ? t('editProfile.saving') : t('editProfile.saveChanges')}
                            </button>
                        </div>
                    </form>
                </div>
            </section>

            {/* Bottom Navigation - Only for authenticated drivers */}
            {driver && (
                <BottomNav
                    isAuthenticated={!!driver}
                />
            )}
        </>
    );
}

export default EditProfile;
