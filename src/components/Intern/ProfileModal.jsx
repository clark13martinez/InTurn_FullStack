import { useState, useEffect } from "react";
import { authAPI } from "../../services/api";
import "../../styles/profile-modal.css";

export default function ProfileModal({ onClose }) {
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [profile, setProfile] = useState({
    name: "",
    gender: "",
    university: "",
    department: "",
    start_date: "",
    email: "",
    phone: "",
    emergencyPhone: "",
    emergencyName: "",
    address: "",
  });

  useEffect(() => {
    document.body.style.overflow = "hidden";
    fetchProfile();
    return () => {
      document.body.style.overflow = "auto";
    };
  }, []);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const response = await authAPI.getProfile();
      const user = response.data;
      const intern = user.Intern || {};
      
      setProfile({
        name: user.name || "",
        gender: user.gender || "",
        university: intern.university || "",
        department: intern.department || "",
        start_date: intern.start_date || "",
        email: user.email || "",
        phone: intern.phone_number || "",
        emergencyPhone: intern.emergency_contact || "",
        emergencyName: intern.emergency_contact_name || "",
        address: intern.address || "",
      });
    } catch (error) {
      console.error("Error fetching profile:", error);
      showToast("error", "Failed to load profile data.");
    } finally {
      setLoading(false);
    }
  };

  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState(null);

  function showToast(type, message) {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3000);
  }

  function validateEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
  }

  function handleChange(e) {
    const { name, value } = e.target;

    if (name === "phone" || name === "emergencyPhone") {
      let numericValue = value.replace(/\D/g, "").slice(0, 11);
      setProfile(prev => ({ ...prev, [name]: numericValue }));
      return;
    }

    setProfile(prev => ({ ...prev, [name]: value }));
  }

  async function handleSave() {
    try {
      await authAPI.updateProfile({
        name: profile.name,
        email: profile.email,
        gender: profile.gender,
        phone_number: profile.phone,
        emergency_contact: profile.emergencyPhone,
        emergency_contact_name: profile.emergencyName,
        address: profile.address,
      });
      
      setIsEditing(false);
      showToast("success", "Profile updated successfully.");
      fetchProfile();
    } catch (error) {
      console.error("Error updating profile:", error);
      showToast("error", "Failed to update profile.");
    }
  }

  if (loading) {
    return (
      <div className="modal-overlay">
        <div className="profile-modal">
          <div className="profile-header">
            <h3>Loading Profile...</h3>
            <button className="close-btn" onClick={onClose}>✕</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay">
      <div className="profile-modal">
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}

        <div className="profile-header">
          <div className="profile-user">
            <div className="avatar">👤</div>
            <div>
              <h3>{profile.name}</h3>
              <p>Intern</p>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        <div className="profile-body">
          <div className="profile-column">
            <div className="section-title">
              <h4>Personal Details</h4>
              <span className="view-only">View Only</span>
            </div>

            <label>Full Name</label>
            <input value={profile.name} disabled />

            <label>Gender</label>
            <input value={profile.gender} disabled />

            <label>University / College</label>
            <input value={profile.university} disabled />

            <label>Intern Role / Department</label>
            <input value={profile.department} disabled />

            <label>Internship Start Date</label>
            <input value={profile.start_date} disabled />
          </div>

          <div className="divider" />

          <div className="profile-column">
            <div className="section-title">
              <h4>Contact Details</h4>
              <span className="edit" onClick={() => setIsEditing(!isEditing)}>
                {isEditing ? "Cancel" : "Edit"}
              </span>
            </div>

            <label>Personal Email</label>
            <input
              name="email"
              value={profile.email}
              onChange={handleChange}
              disabled={!isEditing}
            />

            <label>Phone Number</label>
            <input
              name="phone"
              value={profile.phone}
              onChange={handleChange}
              disabled={!isEditing}
            />

            <label>Emergency Contact</label>
            <input
              name="emergencyPhone"
              value={profile.emergencyPhone}
              onChange={handleChange}
              disabled={!isEditing}
            />

            <label>Emergency Contact (Name)</label>
            <input
              name="emergencyName"
              value={profile.emergencyName}
              onChange={handleChange}
              disabled={!isEditing}
            />

            <label>Address</label>
            <textarea
              name="address"
              value={profile.address}
              onChange={handleChange}
              disabled={!isEditing}
            />
          </div>
        </div>

        <div className="profile-footer">
          <button className="save-btn" disabled={!isEditing} onClick={handleSave}>
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
