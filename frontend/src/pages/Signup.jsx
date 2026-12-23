import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../axios";

export default function Signup() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      await api.post("register/", { username, email, password });

      setMessage("Account created! Redirecting to login...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      const d = err.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Unable to create account.");
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-page">
    <form className="auth-card" onSubmit={submit}>
      <h1>Create account</h1>
      <p className="muted">Join MiniShop.</p>

      <label>Username</label>
      <input
        value={username}
        onChange={e => setUsername(e.target.value)}
        required
      />

      <label>Email</label>
      <input
        type="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        required
      />

      <label>Password (minimum 8 characters)</label>
      <input
        type="password"
        minLength="8"
        value={password}
        onChange={e => setPassword(e.target.value)}
        required
      />

      {message && <p className="success">{message}</p>}

      {error && <p className="error">{error}</p>}

      <button className="button primary full" disabled={loading}>
        {loading ? "Creating account..." : "Sign up"}
      </button>

      <p className="switch">Already have an account? <Link to="/login">Login</Link></p>
    </form>
  </main>;
}