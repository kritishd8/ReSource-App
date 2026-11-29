import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import LocationInput from "../components/LocationInput";
import ProgressBar from "../components/ProgressBar";
import api from "../hooks/api";
import useMe from "../hooks/useMe";
import { useToast } from "../contexts/ToastContext";
import "../styles/pages/_create-listing.scss";
import Back from "../components/Back";

import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Delete01Icon } from "@hugeicons/core-free-icons";

const CATEGORY_PRICE_PER_KG = {
  plastic: 20,
  paper: 12,
  metal: 40,
  glass: 8,
  "e-waste": 60,
  "e waste": 60,
  ewaste: 60,
};
const DEFAULT_PRICE_PER_KG = 15;

function normalizeWeightToKg(quantity, unit) {
  const amount = Number(quantity || 0);
  const normalizedUnit = String(unit || "").trim().toLowerCase();

  if (!Number.isFinite(amount) || amount <= 0) return 0;

  if (["g", "gram", "grams"].includes(normalizedUnit)) return amount / 1000;
  if (["mg", "milligram", "milligrams"].includes(normalizedUnit)) return amount / 1000000;
  if (["ton", "tons", "tonne", "tonnes"].includes(normalizedUnit)) return amount * 1000;
  if (["lb", "lbs", "pound", "pounds"].includes(normalizedUnit)) return amount * 0.453592;

  return amount;
}

function calculateSuggestedPrice(quantity, unit, categoryName) {
  const weightKg = normalizeWeightToKg(quantity, unit);
  if (weightKg <= 0) return null;

  const key = String(categoryName || "").trim().toLowerCase();
  const ratePerKg = CATEGORY_PRICE_PER_KG[key] ?? DEFAULT_PRICE_PER_KG;
  const suggestedPrice = weightKg * ratePerKg;

  return {
    suggestedPrice: Math.round(suggestedPrice),
    weightKg: Number(weightKg.toFixed(2)),
    ratePerKg,
    categoryName: categoryName || null,
  };
}

const validators = {
  title: (v, t) => v.length >= 3 || (t ? t("listing.validators.title") : "Title must be at least 3 characters"),
  price: (v, t) => Number(v) >= 0 || (t ? t("listing.validators.price") : "Price must be valid"),
  description: (v, t) => v.length >= 10 || (t ? t("listing.validators.description") : "Description is too short"),
  quantity: (v, t) => Number(v) > 0 || (t ? t("listing.validators.quantity") : "Quantity must be greater than 0"),
  category_id: (v, t) => v !== "" || (t ? t("listing.validators.category") : "Category is required"),
  pickup_location: (v, t) => v.length > 0 || (t ? t("listing.validators.pickupLocation") : "Pickup location is required"),
};

function CreateListing() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();

  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(true), []);

  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]); // new uploaded images
  const [imageUploadProgress, setImageUploadProgress] = useState({});
  const [isUploadingImages, setIsUploadingImages] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    price: "",
    description: "",
    quantity: "",
    unit: "",
    category_id: "",
    pickup_location: "",
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [backendErrors, setBackendErrors] = useState({}); // store backend errors
  const [creating, setCreating] = useState(false);

  const hasError = (field) =>
    (touched[field] && errors[field]) || backendErrors[field];

  // redirect if not logged in
  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [user, loading, navigate]);

  // fetch categories
  useEffect(() => {
    api
      .get("/waste-categories")
      .then((res) => setCategories(res.data.categories))
      .catch(() =>
        showToast({ message: t("listing.failedCategories"), type: "error" }),
      );
  }, []);

  // prefill pickup location with user's default address
  useEffect(() => {
    if (user?.address && !formData.pickup_location) {
      setFormData((prev) => ({ ...prev, pickup_location: user.address }));
    }
  }, [user, formData.pickup_location]);

  const validateField = (name, value) => {
    const rule = validators[name];
    if (!rule) return null;
    const result = rule(value, t);
    return result === true ? null : result;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((p) => ({ ...p, [name]: value }));
    if (touched[name])
      setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
    if (backendErrors[name]) setBackendErrors((p) => ({ ...p, [name]: null }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((p) => ({ ...p, [name]: true }));
    setErrors((p) => ({ ...p, [name]: validateField(name, value) }));
  };

  const handleCategoryChange = (e) => {
    const selected = categories.find((c) => c.category_id == e.target.value);
    setFormData((p) => ({
      ...p,
      category_id: e.target.value,
      unit: selected?.unit || "",
    }));
    setTouched((p) => ({ ...p, category_id: true }));
    if (backendErrors["category_id"])
      setBackendErrors((p) => ({ ...p, category_id: null }));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length + images.length > 5) {
      showToast({ message: t("listing.maxImagesError"), type: "error" });
      return;
    }

    setIsUploadingImages(true);
    
    try {
      const uploadPromises = files.map(async (file, index) => {
        const imageId = Date.now() + index;
        
        // Simulate upload progress
        const progressInterval = setInterval(() => {
          setImageUploadProgress(prev => {
            const currentProgress = prev[imageId] || 0;
            if (currentProgress < 90) {
              return { ...prev, [imageId]: currentProgress + 10 };
            }
            return prev;
          });
        }, 100);

        // Simulate upload completion
        await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
        
        clearInterval(progressInterval);
        setImageUploadProgress(prev => ({ ...prev, [imageId]: 100 }));
        
        return { file, imageId };
      });

      const uploadedImages = await Promise.all(uploadPromises);
      
      setImages(prev => [...prev, ...uploadedImages.map(img => img.file)]);
      
      // Clear progress after a delay
      setTimeout(() => {
        setImageUploadProgress({});
        setIsUploadingImages(false);
      }, 500);
      
    } catch {
      showToast({ message: t("listing.failedImages"), type: "error" });
      setImageUploadProgress({});
      setIsUploadingImages(false);
    }
    
    e.target.value = "";
  };

  const removeImage = (index) =>
    setImages((prev) => prev.filter((_, i) => i !== index));

  const selectedCategory = categories.find((c) => c.category_id == formData.category_id);
  const pricingSuggestion = calculateSuggestedPrice(
    formData.quantity,
    formData.unit,
    selectedCategory?.category_name,
  );

  const isFormValid =
    Object.keys(validators).every((k) => formData[k] && !errors[k]) &&
    images.length >= 1 &&
    !isUploadingImages;

  const renderError = (field) =>
    hasError(field) ? (
      <span className="input-error">{hasError(field)}</span>
    ) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    try {
      setCreating(true);
      const payload = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        payload.append(k, v);
      });
      images.forEach((img) => payload.append("images", img));

      await api.post("/listings", payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showToast({ message: t("listing.created"), type: "success" });
      navigate("/dashboard");
    } catch (err) {
      if (err.response?.data?.errors) {
        setBackendErrors(err.response.data.errors);
      } else {
        showToast({
          message: err.response?.data?.message || t("listing.failedCreate"),
          type: "error",
        });
      }
    } finally {
      setCreating(false);
    }
  };

  if (loading) return null;

  return (
    <>
      <Navbar
        variant="User"
        isAuthenticated={!!user}
        isVerified={user?.email_verified}
        logoLink="/dashboard"
        hideCreateBtn={true}
      />

      <section
        className={`smooth-appear ${visible ? "show create-listing" : "create-listing"}`}
      >
        <Back />
        <form className="create-listing__form" onSubmit={handleSubmit}>
          <h2>{t("listing.createTitle")}</h2>

          {/* Row: Title + Price */}
          <div className="create-listing__row">
            <div className="input-group">
              <label>
                {t("listing.title")} <span>*</span>
              </label>
              <input
                name="title"
                value={formData.title}
                onChange={handleChange}
                onBlur={handleBlur}
                className={hasError("title") ? "error" : ""}
              />
              {renderError("title")}
            </div>

            <div className="input-group">
              <label>
                {t("listing.price")} <span>*</span>
              </label>
              <input
                type="number"
                name="price"
                value={formData.price}
                onChange={handleChange}
                onBlur={handleBlur}
                className={hasError("price") ? "error" : ""}
              />
              {pricingSuggestion && (
                <span className="suggested-price">
                  {t("listing.smartSuggestion")} <strong>Rs. {pricingSuggestion.suggestedPrice}</strong> ({pricingSuggestion.weightKg} {formData.unit} × Rs. {pricingSuggestion.ratePerKg}/{formData.unit})
                </span>
              )}
              {renderError("price")}
            </div>
          </div>

          {/* Description */}
          <div className="input-group">
            <label>
              {t("listing.description")} <span>*</span>
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              onBlur={handleBlur}
              maxLength={1024}
            />
            <p
              className={`create-listing__desc-counter ${
                formData.description.length === 0
                  ? "hidden"
                  : formData.description.length < 10
                    ? "error"
                    : formData.description.length <= 1024
                      ? "success"
                      : "error"
              }`}
            >
              {formData.description.length} / 1024
            </p>
            {renderError("description")}
          </div>

          {/* Quantity / Unit / Category */}
          <div className="create-listing__row">
            <div className="input-group">
              <label>
                {t("listing.weight")} <span>*</span>
              </label>
              <input
                type="number"
                name="quantity"
                value={formData.quantity}
                onChange={handleChange}
                onBlur={handleBlur}
                className={hasError("quantity") ? "error" : ""}
                placeholder={t("listing.weightPlaceholder")}
              />
              <span className="small-text">
                {t("listing.weightHint")}
              </span>
              {renderError("quantity")}
            </div>

            <div className="input-group">
              <label>{t("listing.unit")}</label>
              <input value={formData.unit} disabled />
            </div>

            <div className="input-group">
              <label>
                {t("listing.category")} <span>*</span>
              </label>
              <select
                value={formData.category_id}
                onChange={handleCategoryChange}
              >
                <option value="">{t("listing.selectOption")}</option>
                {categories.map((c) => (
                  <option key={c.category_id} value={c.category_id}>
                    {translateCategory(c.category_name, t)}
                  </option>
                ))}
              </select>
              {renderError("category_id")}
            </div>
          </div>

          {/* Location + Times */}
          <div className="create-listing__row">
            <div className="input-group">
              <label>
                {t("listing.pickupLocation")} <span>*</span>
              </label>
              {/* <input
                                name="pickup_location"
                                value={formData.pickup_location}
                                onChange={handleChange}
                                onBlur={handleBlur}
                                className={hasError("pickup_location") ? "error" : ""}
                            /> */}
              <LocationInput
                value={formData.pickup_location}
                onChange={(val) =>
                  setFormData((prev) => ({ ...prev, pickup_location: val }))
                }
                error={
                  hasError("pickup_location") ? errors.pickup_location : null
                }
              />
              {renderError("pickup_location")}
            </div>
          </div>

          {/* Images */}
          <div className="image-grid">
            <div className="input-group">
              <label>
                {t("listing.images")} <span>*</span>
              </label>
              <span className="small-text">{t("listing.uploadHint")}</span>
              {isUploadingImages && (
                <div className="upload-progress-container">
                  <ProgressBar 
                    progress={Object.values(imageUploadProgress).reduce((a, b) => a + b, 0) / (Object.keys(imageUploadProgress).length || 1)}
                    size="small"
                    label={t("listing.uploading")}
                    showPercentage={true}
                  />
                </div>
              )}
            </div>
            {images.map((file, i) => (
              <div key={i} className="image-box">
                <img src={URL.createObjectURL(file)} alt="Listing" />
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() => removeImage(i)}
                >
                  <HugeiconsIcon
                    icon={Delete01Icon}
                    color="currentColor"
                    strokeWidth="2"
                    className="hugeicons-icon"
                  />
                </button>
              </div>
            ))}

            {images.length < 5 && (
              <div className={`image-box add-image ${isUploadingImages ? 'disabled' : ''}`}>
                {!isUploadingImages ? (
                  <>
                    <label htmlFor="add-images-input">
                      <HugeiconsIcon
                        icon={Add01Icon}
                        color="currentColor"
                        strokeWidth="2"
                        className="hugeicons-icon"
                      />
                    </label>
                    <input
                      id="add-images-input"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={isUploadingImages}
                      style={{ display: "none" }}
                    />
                  </>
                ) : (
                  <div className="uploading-indicator">
                    <div className="spinner"></div>
                  </div>
                )}
              </div>
            )}
          </div>
          {backendErrors["images"] && (
            <span className="input-error">{backendErrors["images"]}</span>
          )}

          <div className="create-listing__cta">
            <button type="submit" disabled={!isFormValid || creating}>
              {creating ? t("listing.creating") : t("listing.createBtn")}
            </button>
          </div>
        </form>
      </section>

      {/* Bottom Navigation - Only for authenticated users */}
      {user && (
        <BottomNav
          variant="User"
          isAuthenticated={!!user}
          isVerified={user?.email_verified}
        />
      )}
    </>
  );
}

export default CreateListing;
