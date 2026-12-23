import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../axios";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const r = await api.post("login/", { username, password });

      localStorage.setItem("access", r.data.access);
      localStorage.setItem("refresh", r.data.refresh);

      navigate("/products", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Invalid username or password.");
    } finally {
      setLoading(false);
    }
  };

  return <main className="auth-page">
    <form className="auth-card" onSubmit={submit}>
      <h1>Welcome back</h1>
      <p className="muted">Log in to continue to MiniShop.</p>

      <label>Username</label>
      <input
        value={username}
        onChange={e => setUsername(e.target.value)}
        required
      />

      <label>Password</label>
      <input
        type="password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        required
      />

      {error && <p className="error">{error}</p>}

      <button className="button primary full" disabled={loading}>
        {loading ? "Logging in..." : "Login"}
      </button>

      <p className="switch">Don't have an account? <Link to="/signup">Sign up</Link></p>
    </form>
  </main>;
}