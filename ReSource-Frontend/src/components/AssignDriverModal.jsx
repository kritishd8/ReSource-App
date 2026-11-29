import { useState, useEffect } from "react";
import api from "../hooks/api";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Cancel01Icon,
} from "@hugeicons/core-free-icons";
import defaultProfileImage from "../assets/default-profile.jpg";

export default function AssignDriverModal({ listingId, onClose, onAssign }) {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [assigningId, setAssigningId] = useState(null);

  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        const res = await api.get(`/admin/nearby-drivers/${listingId}`);
        setDrivers(res.data.drivers || []);
      } catch (err) {
        setError(err?.response?.data?.message || "Failed to load drivers");
      } finally {
        setLoading(false);
      }
    };
    fetchDrivers();
  }, [listingId]);

  const handleAssign = async (driverId) => {
    setAssigningId(driverId);
    try {
      await onAssign(driverId);
    } finally {
      setAssigningId(null);
    }
  };

  const vehicleLabel = (type) => {
    const labels = { bike: "Bike", cycle: "Cycle", scooter: "Scooter", van: "Van" };
    return labels[type] || type;
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="assign-driver-modal" onClick={(e) => e.stopPropagation()}>
        <div className="assign-driver-modal__header">
          <h3>Assign Driver Manually</h3>
          <button className="assign-driver-modal__close" onClick={onClose}>
            <HugeiconsIcon icon={Cancel01Icon} color="currentColor" strokeWidth="2" className="hugeicons-icon" />
          </button>
        </div>

        {loading && <p className="assign-driver-modal__status">Loading available drivers...</p>}
        {error && <p className="assign-driver-modal__status assign-driver-modal__status--error">{error}</p>}
        {!loading && !error && drivers.length === 0 && (
          <p className="assign-driver-modal__status">No available drivers found nearby.</p>
        )}

        {!loading && drivers.length > 0 && (
          <div className="assign-driver-modal__list">
            {drivers.map((driver) => (
              <div key={driver.driver_id} className="assign-driver-modal__driver">
                <img
                  src={driver.profile_image || defaultProfileImage}
                  alt={driver.name}
                  className="assign-driver-modal__driver-avatar"
                />
                <div className="assign-driver-modal__driver-info">
                  <span className="assign-driver-modal__driver-name">{driver.name}</span>
                  <div className="assign-driver-modal__driver-meta">
                    <span>{vehicleLabel(driver.vehicle_type)}</span>
                    {driver.vehicle_name && <span> — {driver.vehicle_name}</span>}
                  </div>

                </div>
                <button
                  className="assign-driver-modal__assign-btn"
                  onClick={() => handleAssign(driver.driver_id)}
                  disabled={assigningId === driver.driver_id}
                >
                  {assigningId === driver.driver_id ? "Assigning..." : "Assign"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
