import { useState, useRef, useEffect } from "react";
import { FaBell, FaUserCircle, FaBars, FaSun, FaMoon } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import ProfileModal from "./ProfileModal";
import { useTheme } from "../../context/ThemeContext";
import "../../styles/layout.css";

export default function Header({ toggleSidebar }) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const { theme, toggleTheme } = useTheme();

  const navigate = useNavigate();
  const dropdownRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside); 
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <header className="header">
        <div className="header-left">
          <FaBars
            className="header-icon menu-icon"
            onClick={toggleSidebar}
          />
          <img
            src={theme === "dark" ? "/logo-dark.png" : "/logo-light.png"}
            alt="Logo"
            className="logo"
            onClick={() => navigate("/intern")}
          />
        </div>

        <div className="header-right">
          <button 
            className="theme-toggle" 
            onClick={toggleTheme}
            aria-label="Toggle Theme"
            style={{ fontSize: '24px', marginRight: '10px' }}
          >
            {theme === "dark" ? <FaSun /> : <FaMoon />}
          </button>

          <FaBell
            className="header-icon"
            onClick={() => navigate("/intern/notifications")}   
          />

          <div className="profile-wrapper" ref={dropdownRef}>   
            <FaUserCircle
              className="header-icon"
              onClick={() => setShowDropdown(prev => !prev)}    
            />

            {showDropdown && (
              <div className="profile-dropdown">
                <button
                  onClick={() => {
                    setShowDropdown(false);
                    setShowProfileModal(true);
                  }}
                >
                  Profile
                </button>

                <button
                  onClick={() => {
                    setShowDropdown(false);
                    // Clear both token and auth data
                    localStorage.removeItem("token");
                    localStorage.removeItem("auth");
                    // Force a full reload to clear application state
                    window.location.href = "/login";
                  }}
                >
                  Logout
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {showProfileModal && (
        <ProfileModal onClose={() => setShowProfileModal(false)} />
      )}
    </>
  );
}