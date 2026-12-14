import { useState } from "react";
import Footer from "../components/Footer.jsx";
import PasswordField from "../components/PasswordField.jsx";
import { api } from "../api.js";

function Login({ setPage, onAuth, redirectTo = "home", authPrompt = "" }) {

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const data = await api.post("/auth/login", { email, password });
      setMessage("Login successful!");
      onAuth(data);
      setTimeout(() => setPage(redirectTo), 700);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">


      <section className="login-section">

        <div className="login-card">


          <div className="login-heading">

            <span className="login-icon">
              📚
            </span>

            <span className="eyebrow">
              WELCOME BACK
            </span>

            <h1>
              Login to Book Haven
            </h1>

            <p>
              Continue your journey and discover
              your next favorite book.
            </p>

          </div>

          {authPrompt && <div className="auth-prompt">{authPrompt}</div>}

          {error && (
            <div className="form-error">
              {error}
            </div>
          )}


          {message && (
            <div className="login-success">
              {message}
            </div>
          )}


          <form onSubmit={handleSubmit}>

            <div className="form-field">

              <label htmlFor="email">
                Email
              </label>

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

            </div>


            <div className="form-field">
              <PasswordField
                id="password"
                label="Password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>



            <button
              type="submit"
              className="login-btn"
              disabled={loading}
            >
              Login →
            </button>

          </form>


          <div className="login-register">

            <p>
              Don't have an account?
            </p>

            <button
              onClick={() => setPage("register")}
            >
              Create an account
            </button>

          </div>


          <button
            className="login-back"
            onClick={() => setPage("home")}
          >
            ← Back to Home
          </button>

        </div>

      </section>



      <Footer setPage={setPage} />

    </div>
  );
}

export default Login;