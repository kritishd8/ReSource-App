import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { translateCategory } from "../utils/translateCategory";
import Navbar from "../components/Navbar";
import BottomNav from "../components/BottomNav";
import LocationInput from "../components/LocationInput";
import api from "../hooks/api";
import useMe from "../hooks/useMe";
import Back from "../components/Back";
import { useToast } from "../contexts/ToastContext";
import "../styles/pages/_create-listing.scss";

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
  quantity: (v, t) => Number(v) > 0 || (t ? t("listing.validators.quantity") : "Quantity must be greater than 0"),
  category_id: (v, t) => v !== "" || (t ? t("listing.validators.category") : "Category is required"),
  pickup_location: (v, t) => v.length > 0 || (t ? t("listing.validators.pickupLocation") : "Pickup location is required"),
};

function EditListing() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, loading } = useMe();
  const { showToast } = useToast();

  const [visible, setVisible] = useState(false);
  useEffect(() => setVisible(true), []);

  const [categories, setCategories] = useState([]);
  const [images, setImages] = useState([]); // new uploaded images
  const [existingImages, setExistingImages] = useState([]); // existing listing images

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
  const [backendErrors, setBackendErrors] = useState({});

  const [listingLoading, setListingLoading] = useState(true);

  const hasError = (field) =>
    (touched[field] && errors[field]) || backendErrors[field];

  // Auth redirect
  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [loading, user, navigate]);

  // Fetch categories
  useEffect(() => {
    api
      .get("/waste-categories")
      .then((res) => setCategories(res.data.categories))
      .catch(() =>
        showToast({ message: t("listing.failedCategories"), type: "error" }),
      );
  }, []);

  // Fetch listing
  useEffect(() => {
    if (!user) return;
    const fetchListing = async () => {
      try {
        const res = await api.get(`/listings/${id}`);
        const l = res.data.listing;

        if (l.user_id !== user.user_id) {
          navigate("/dashboard");
          return;
        }

        if (l?.status === "pending" || l?.status === "completed") {
          navigate(`/listing/${id}`);
        }

        setFormData({
          title: l.title || "",
          price: l.price || "",
          description: l.description || "",
          quantity: l.quantity || "",
          unit: l.unit || "",
          category_id: l.category_id || "",
          pickup_location: l.pickup_location || "",
        });

        setExistingImages(l.images || []);
      } catch {
        showToast({ message: t("listing.failedFetch"), type: "error" });
      } finally {
        setListingLoading(false);
      }
    };
    fetchListing();
  }, [user, id, navigate, showToast]);

  const validateField = (name, value) => {
    const rule = validators[name];
    if (!rule) return null;
    const result = rule(value, t);
    return result === true ? null : result;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (touched[name])
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    if (backendErrors[name])
      setBackendErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    setErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleCategoryChange = (e) => {
    const cat = categories.find((c) => c.category_id == e.target.value);
    setFormData((prev) => ({
      ...prev,
      category_id: e.target.value,
      unit: cat?.unit || "",
    }));
    setTouched((prev) => ({ ...prev, category_id: true }));
    if (backendErrors["category_id"])
      setBackendErrors((prev) => ({ ...prev, category_id: null }));
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    const totalImages = existingImages.length + images.length + files.length;
    if (totalImages > 5) {
      showToast({ message: t("listing.maxImagesError"), type: "error" });
      return;
    }
    setImages((prev) => [...prev, ...files]);
    e.target.value = "";
  };

  const removeExistingImage = (id) =>
    setExistingImages((prev) => prev.filter((img) => img.image_id !== id));
  const removeNewImage = (index) =>
    setImages((prev) => prev.filter((_, i) => i !== index));

  const selectedCategory = categories.find((c) => c.category_id == formData.category_id);
  const pricingSuggestion = calculateSuggestedPrice(
    formData.quantity,
    formData.unit,
    selectedCategory?.category_name,
  );

  const isFormValid =
    Object.keys(validators).every((k) => formData[k] && !errors[k]) &&
    images.length + existingImages.length >= 1;

  const renderError = (field) =>
    hasError(field) ? (
      <span className="input-error">{hasError(field)}</span>
    ) : null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!isFormValid) return;

    try {
      const payload = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        payload.append(k, v);
      });
      images.forEach((img) => payload.append("images", img));
      payload.append(
        "existingImages",
        JSON.stringify(existingImages.map((img) => img.image_id)),
      );

      await api.put(`/listings/${id}`, payload, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      showToast({ message: t("listing.updated"), type: "success" });
      navigate(`/listing/${id}`);
    } catch (err) {
      if (err.response?.data?.errors)
        setBackendErrors(err.response.data.errors);
      else
        showToast({
          message: err.response?.data?.message || t("listing.failedUpdate"),
          type: "error",
        });
    }
  };

  if (loading || listingLoading) return null;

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
        className={`smooth-appear ${visible ? "show create-listing edit-listing" : "create-listing edit-listing"}`}
      >
        <Back />
        <form className="create-listing__form" onSubmit={handleSubmit}>
          <h2>{t("listing.editTitle")}</h2>

          {/* Title + Price */}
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
            <label>{t("listing.description")}</label>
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
              />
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
                className="select"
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

          {/* Pickup Location / Times */}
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
            {[
              ...existingImages.map((img) => ({ ...img, type: "existing" })),
              ...images.map((file, i) => ({ file, type: "new", id: i })),
            ].map((img) => (
              <div
                key={img.type + (img.image_id || img.id)}
                className="image-box"
              >
                <img
                  src={
                    img.type === "existing"
                      ? img.image_url
                      : URL.createObjectURL(img.file)
                  }
                  alt="Listing"
                />
                <button
                  type="button"
                  className="remove-btn"
                  onClick={() =>
                    img.type === "existing"
                      ? removeExistingImage(img.image_id)
                      : removeNewImage(img.id)
                  }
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

            {existingImages.length + images.length < 5 && (
              <div className="image-box add-image">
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
                  style={{ display: "none" }}
                />
              </div>
            )}
          </div>
          {backendErrors["images"] && (
            <span className="input-error">{backendErrors["images"]}</span>
          )}

          <div className="create-listing__cta">
            <button type="submit" disabled={!isFormValid}>
              {t("listing.updateBtn")}
            </button>
          </div>
        </form>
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

export default EditListing;
