import { useCallback, useEffect, useRef, useState } from "react";
import Footer from "../components/Footer.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { api } from "../api.js";

function Register({ setPage, onAuth, redirectTo = "home", authPrompt = "" }) {
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || "";

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: ""
  });

  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const googleButtonRef = useRef(null);
  const googleAuthHandler = useRef(null);

  const handleGoogleCredential = useCallback(async ({ credential }) => {
    setError("");
    setSuccessMessage("");
    if (!credential) {
      setError("Google sign-in failed. Please try again.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.post("/auth/google", { credential });
      setSuccessMessage("Google sign-in successful!");
      onAuth(data);
      setTimeout(() => setPage(redirectTo), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [onAuth, redirectTo, setPage]);

  useEffect(() => {
    googleAuthHandler.current = handleGoogleCredential;
  }, [handleGoogleCredential]);

  useEffect(() => {
    if (!googleClientId) return undefined;

    let active = true;
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (!active || !window.google?.accounts?.id || !googleButtonRef.current) {
        if (active) setError("Google sign-in couldn't be loaded. Please try again.");
        return;
      }

      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: (response) => googleAuthHandler.current(response),
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 350,
      });
    };
    script.onerror = () => {
      if (active) setError("Google sign-in couldn't be loaded. Check your connection.");
    };
    document.head.appendChild(script);

    return () => {
      active = false;
      script.onload = null;
      script.onerror = null;
      script.remove();
    };
  }, [googleClientId]);


  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    });
  };


  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");
    setSuccessMessage("");

    if (form.password.length < 6) {
      setError("Password should be at least 6 characters.");
      return;
    }

    if (form.password !== form.confirm) {
      setError("Passwords don't match.");
      return;
    }

    setLoading(true);
    try {
      const data = await api.post("/auth/register", {
        name: form.name,
        email: form.email,
        password: form.password
      });

      setSuccessMessage("Account created successfully!");
      onAuth(data);

      setForm({
        name: "",
        email: "",
        password: "",
        confirm: ""
      });

      setTimeout(() => setPage(redirectTo), 900);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  return (

    <div className="register-page">

 
      <div className="register-card">

        <div className="spine-row">
          <span className="spine-green"></span>
          <span className="spine-gold"></span>
          <span className="spine-red"></span>
          <span className="spine-dark"></span>
        </div>


        <span className="eyebrow">
          JOIN THE SHELF
        </span>

        <h2>
          Create Your Account
        </h2>

        {authPrompt && <div className="auth-prompt">{authPrompt}</div>}

        {error && (
          <div className="form-error">
            {error}
          </div>
        )}


        {successMessage && (
          <div className="form-success">
            {successMessage}
          </div>
        )}


        <form onSubmit={handleSubmit}>

          <div className="form-field">

            <label htmlFor="name">
              Full Name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="Your name"
            />

          </div>


          <div className="form-field">

            <label htmlFor="email">
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              required
              value={form.email}
              onChange={handleChange}
              placeholder="you@example.com"
            />

          </div>


          <div className="form-field">
            <PasswordField
              id="password"
              label="Password"
              autoComplete="new-password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="At least 6 characters"
            />
          </div>


          <div className="form-field">
            <PasswordField
              id="confirm"
              label="Confirm Password"
              autoComplete="new-password"
              required
              value={form.confirm}
              onChange={(e) => setForm({ ...form, confirm: e.target.value })}
              placeholder="••••••••"
            />
          </div>


          <button
            type="submit"
            className="register-btn"
            disabled={loading}
          >
            {loading ? "Please wait..." : "Create Account"}
          </button>

        </form>

        <div className="register-divider">
          <span>OR</span>
        </div>

        {googleClientId ? (
          <div className="google-signup-container" ref={googleButtonRef} />
        ) : (
          <button
            type="button"
            className="google-signup-btn"
            onClick={() => setError("Google sign-in isn't configured yet. Set VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID.")}
          >
            <span className="google-signup-icon" aria-hidden="true">G</span>
            Continue with Google
          </button>
        )}


        <p className="auth-switch">

          Already have an account?

          <button
            onClick={() => setPage("login")}
          >
            Log in
          </button>

        </p>


        <button
          className="register-home"
          onClick={() => setPage("home")}
        >
          ← Back to Home
        </button>

      </div>



      <Footer setPage={setPage} />

    </div>
  );
}

export default Register;