import { useState } from "react";
import Footer from "../components/Footer.jsx";
import { api } from "../api.js";

function AccountSettings({ setPage, user, onUserUpdate }) {
  const [profile, setProfile] = useState({ name: user.name, email: user.email });
  const [emailNotifications, setEmailNotifications] = useState(
    user.notificationPreferences?.email !== false
  );
  const [profileError, setProfileError] = useState("");
  const [profileMessage, setProfileMessage] = useState("");
  const [notificationError, setNotificationError] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingNotifications, setSavingNotifications] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileChange = (event) => {
    setProfile({ ...profile, [event.target.name]: event.target.value });
  };

  const handleProfileSubmit = async (event) => {
    event.preventDefault();
    setProfileError("");
    setProfileMessage("");
    setSavingProfile(true);
    try {
      const { user: updatedUser } = await api.put("/auth/me", profile);
      onUserUpdate(updatedUser);
      setProfile({ name: updatedUser.name, email: updatedUser.email });
      setProfileMessage("Profile updated.");
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleNotificationSubmit = async (event) => {
    event.preventDefault();
    setNotificationError("");
    setNotificationMessage("");
    setSavingNotifications(true);
    try {
      const { user: updatedUser } = await api.put("/auth/me/notifications", {
        email: emailNotifications,
      });
      onUserUpdate(updatedUser);
      setNotificationMessage("Notification preferences saved.");
    } catch (err) {
      setNotificationError(err.message);
    } finally {
      setSavingNotifications(false);
    }
  };

  const handlePasswordChange = (event) => {
    setPasswords({ ...passwords, [event.target.name]: event.target.value });
  };

  const handlePasswordSubmit = async (event) => {
    event.preventDefault();
    setPasswordError("");
    setPasswordMessage("");
    if (passwords.next.length < 6) {
      setPasswordError("New password should be at least 6 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      setPasswordError("New passwords don't match.");
      return;
    }

    setSavingPassword(true);
    try {
      const result = await api.put("/auth/password", {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setPasswordMessage(result.message);
      setPasswords({ current: "", next: "", confirm: "" });
    } catch (err) {
      setPasswordError(err.message);
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="settings-page">
      <section className="settings-section">
        <div className="settings-heading">
          <span className="eyebrow">YOUR ACCOUNT</span>
          <h1>Settings</h1>
          <p>Update your profile and account preferences.</p>
        </div>

        <div className="settings-grid">
          <form className="settings-card" onSubmit={handleProfileSubmit}>
            <h2>Profile</h2>
            <p>Manage the name and email on your account.</p>
            {profileError && <div className="form-error">{profileError}</div>}
            {profileMessage && <div className="form-success">{profileMessage}</div>}
            <div className="form-field">
              <label htmlFor="settings-name">Full name</label>
              <input
                id="settings-name"
                name="name"
                value={profile.name}
                onChange={handleProfileChange}
                required
                maxLength={80}
              />
            </div>
            <div className="form-field">
              <label htmlFor="settings-email">Email</label>
              <input
                id="settings-email"
                name="email"
                type="email"
                value={profile.email}
                onChange={handleProfileChange}
                required
              />
            </div>
            <button className="settings-save-btn" type="submit" disabled={savingProfile}>
              {savingProfile ? "Saving..." : "Save profile"}
            </button>
          </form>

          <form className="settings-card" onSubmit={handleNotificationSubmit}>
            <h2>Notifications</h2>
            <p>Choose whether to receive order updates by email.</p>
            {notificationError && <div className="form-error">{notificationError}</div>}
            {notificationMessage && <div className="form-success">{notificationMessage}</div>}
            <label className="settings-checkbox">
              <input
                type="checkbox"
                checked={emailNotifications}
                onChange={(event) => setEmailNotifications(event.target.checked)}
              />
              <span>Email me order and payment updates</span>
            </label>
            <p className="settings-note">
              This preference controls customer email updates. SMS and WhatsApp are controlled by the store.
            </p>
            <button className="settings-save-btn" type="submit" disabled={savingNotifications}>
              {savingNotifications ? "Saving..." : "Save preferences"}
            </button>
          </form>

          <section className="settings-card">
            <h2>Password</h2>
            {user.authProvider === "google" ? (
              <>
                <p>This account uses Google sign-in. Manage its password through your Google Account.</p>
                <a
                  className="settings-google-link"
                  href="https://myaccount.google.com/security"
                  target="_blank"
                  rel="noreferrer"
                >
                  Google Account security →
                </a>
              </>
            ) : (
              <form onSubmit={handlePasswordSubmit}>
                <p>Use your current password to choose a new one.</p>
                {passwordError && <div className="form-error">{passwordError}</div>}
                {passwordMessage && <div className="form-success">{passwordMessage}</div>}
                <div className="form-field">
                  <label htmlFor="current-password">Current password</label>
                  <input
                    id="current-password"
                    name="current"
                    type="password"
                    autoComplete="current-password"
                    value={passwords.current}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="new-password">New password</label>
                  <input
                    id="new-password"
                    name="next"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.next}
                    onChange={handlePasswordChange}
                    minLength={6}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="confirm-new-password">Confirm new password</label>
                  <input
                    id="confirm-new-password"
                    name="confirm"
                    type="password"
                    autoComplete="new-password"
                    value={passwords.confirm}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
                <button className="settings-save-btn" type="submit" disabled={savingPassword}>
                  {savingPassword ? "Updating..." : "Change password"}
                </button>
              </form>
            )}
          </section>
        </div>

        <button className="settings-back-btn" onClick={() => setPage("dashboard")}>
          ← Back to dashboard
        </button>
      </section>

      <Footer setPage={setPage} />
    </div>
  );
}

export default AccountSettings;
