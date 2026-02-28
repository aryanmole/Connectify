import React from "react";
import { AuthContext } from "../contexts/AuthContext.jsx";
import "../App.css";
import "./auth.css";

export default function Authentication() {
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [name, setName] = React.useState("");
  const [error, setError] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [formState, setFormState] = React.useState(0); // 0 = Sign In, 1 = Sign Up
  const [open, setOpen] = React.useState(false);

  const { handleLogin, handleRegister } = React.useContext(AuthContext);

  const handleAuth = async () => {
    try {
      if (formState === 0) {
        await handleLogin(username, password);
      } else {
        let res = await handleRegister(name, username, password);
        setMessage(res);
        setOpen(true);
        setError("");
        setFormState(0);
        setPassword("");
        setUsername("");
        setName("");
      }
    } catch (err) {
      let msg = err?.response?.data?.message || "Something went wrong.";
      setError(msg);
      setOpen(true);
    }
  };

  const handleClose = () => {
    setOpen(false);
    setError("");
    setMessage("");
  };

  return (
    <div className="auth-page">
      <div className="auth-card nb-card">
        <h1 className="auth-title">Connectify</h1>

        <div className="auth-tabs">
          <button
            type="button"
            className={`auth-tab ${formState === 0 ? "auth-tab-active" : ""}`}
            onClick={() => setFormState(0)}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`auth-tab ${formState === 1 ? "auth-tab-active" : ""}`}
            onClick={() => setFormState(1)}
          >
            Sign Up
          </button>
        </div>

        {formState === 1 && (
          <div className="auth-field">
            <label htmlFor="fullName">Full Name</label>
            <input
              id="fullName"
              type="text"
              className="nb-input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full Name"
            />
          </div>
        )}

        <div className="auth-field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            type="text"
            className="nb-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            autoFocus={formState !== 1}
          />
        </div>

        <div className="auth-field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            className="nb-input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button type="button" className="auth-submit nb-btn" onClick={handleAuth}>
          {formState === 0 ? "Login" : "Register"}
        </button>
      </div>

      {open && (
        <div className="auth-snackbar nb-card" role="alert">
          <p>{error || message}</p>
          <button type="button" className="auth-snackbar-close nb-btn" onClick={handleClose}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}
