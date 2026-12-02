import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Wallet,
  Eye,
  EyeOff,
  ArrowRight,
  User,
  Mail,
  Lock,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";

function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      await register(name, email, password);
      navigate("/login", {
        replace: true,
        state: { message: "Account created successfully! Please sign in." },
      });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to create your account. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const styles = {
    page: {
      minHeight: "100vh",
      boxSizing: "border-box",
      background: "#111210",
      color: "#F3EFE6",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      padding: "32px 20px",
      fontFamily: "'DM Sans', sans-serif",
    },
    brand: {
      display: "flex",
      alignItems: "center",
      gap: "12px",
      marginBottom: "30px",
    },
    brandIcon: {
      width: "46px",
      height: "46px",
      borderRadius: "13px",
      background: "#C5A46D",
      color: "#171612",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    brandName: {
      margin: 0,
      fontSize: "21px",
      fontWeight: 700,
      letterSpacing: "-0.5px",
      color: "#F3EFE6",
    },
    brandTagline: {
      display: "block",
      marginTop: "4px",
      fontSize: "10px",
      fontWeight: 600,
      letterSpacing: "1.8px",
      color: "#A99A7E",
    },
    card: {
      width: "100%",
      maxWidth: "460px",
      boxSizing: "border-box",
      padding: "34px 38px",
      background: "#191A17",
      border: "1px solid #30312B",
      borderRadius: "18px",
      boxShadow: "0 24px 70px rgba(0, 0, 0, 0.22)",
    },
    heading: {
      textAlign: "center",
      marginBottom: "26px",
    },
    symbol: {
      width: "52px",
      height: "52px",
      margin: "0 auto 18px",
      borderRadius: "15px",
      border: "1px solid #4A4030",
      background: "#25231D",
      color: "#C5A46D",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    title: {
      margin: 0,
      fontSize: "26px",
      lineHeight: 1.25,
      fontWeight: 700,
      letterSpacing: "-0.7px",
      color: "#F3EFE6",
    },
    subtitle: {
      margin: "9px 0 0",
      fontSize: "13px",
      lineHeight: 1.6,
      color: "#96958B",
    },
    error: {
      padding: "12px 14px",
      marginBottom: "20px",
      border: "1px solid #68433B",
      borderRadius: "9px",
      background: "#2A1D1A",
      color: "#DDA193",
      fontSize: "13px",
      lineHeight: 1.5,
    },
    form: {
      display: "flex",
      flexDirection: "column",
      gap: "17px",
    },
    field: {
      display: "flex",
      flexDirection: "column",
      gap: "8px",
    },
    label: {
      fontSize: "13px",
      fontWeight: 600,
      color: "#D8D3C8",
    },
    inputWrapper: {
      position: "relative",
    },
    fieldIcon: {
      position: "absolute",
      left: "13px",
      top: "50%",
      transform: "translateY(-50%)",
      color: "#85847A",
      pointerEvents: "none",
    },
    input: {
      width: "100%",
      height: "47px",
      boxSizing: "border-box",
      padding: "0 14px 0 42px",
      borderRadius: "9px",
      border: "1px solid #393A33",
      background: "#131411",
      color: "#F3EFE6",
      fontSize: "14px",
      outline: "none",
      transition: "border-color 160ms ease",
    },
    passwordInput: {
      width: "100%",
      height: "47px",
      boxSizing: "border-box",
      padding: "0 45px 0 42px",
      borderRadius: "9px",
      border: "1px solid #393A33",
      background: "#131411",
      color: "#F3EFE6",
      fontSize: "14px",
      outline: "none",
      transition: "border-color 160ms ease",
    },
    passwordToggle: {
      position: "absolute",
      top: 0,
      right: "4px",
      width: "40px",
      height: "47px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      border: "none",
      background: "transparent",
      color: "#96958B",
      cursor: "pointer",
    },
    submit: {
      height: "49px",
      marginTop: "5px",
      padding: "0 18px",
      border: "1px solid #C5A46D",
      borderRadius: "9px",
      background: "#C5A46D",
      color: "#171612",
      fontSize: "14px",
      fontWeight: 700,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      cursor: loading ? "wait" : "pointer",
      opacity: loading ? 0.7 : 1,
    },
    switch: {
      margin: "24px 0 0",
      textAlign: "center",
      fontSize: "13px",
      color: "#96958B",
    },
    link: {
      color: "#D8BC8B",
      fontWeight: 600,
      textDecoration: "none",
      marginLeft: "4px",
    },
    footer: {
      margin: "25px 0 0",
      color: "#6F7068",
      fontSize: "11px",
      letterSpacing: "0.3px",
      textAlign: "center",
    },
  };

  const handleInputFocus = (e) => {
    e.currentTarget.style.borderColor = "#9B8055";
  };

  const handleInputBlur = (e) => {
    e.currentTarget.style.borderColor = "#393A33";
  };

  return (
    <div style={styles.page}>
      <div style={styles.brand}>
        <div style={styles.brandIcon}>
          <Wallet size={24} />
        </div>
        <div>
          <h2 style={styles.brandName}>TrackMySpend</h2>
          <span style={styles.brandTagline}>THE WISDOM OF ATHENA</span>
        </div>
      </div>

      <main style={styles.card}>
        <div style={styles.heading}>
          <div style={styles.symbol}>
            <Wallet size={24} />
          </div>
          <h1 style={styles.title}>Create your account</h1>
          <p style={styles.subtitle}>
            Start building smarter financial habits with Athena.
          </p>
        </div>

        {error && <div style={styles.error}>{error}</div>}

        <form onSubmit={handleSubmit} style={styles.form}>
          <div style={styles.field}>
            <label htmlFor="name" style={styles.label}>
              Full name
            </label>
            <div style={styles.inputWrapper}>
              <User size={17} style={styles.fieldIcon} />
              <input
                id="name"
                type="text"
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                minLength={2}
                required
                autoComplete="name"
                style={styles.input}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>
          </div>

          <div style={styles.field}>
            <label htmlFor="register-email" style={styles.label}>
              Email address
            </label>
            <div style={styles.inputWrapper}>
              <Mail size={17} style={styles.fieldIcon} />
              <input
                id="register-email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                style={styles.input}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>
          </div>

          <div style={styles.field}>
            <label htmlFor="register-password" style={styles.label}>
              Password
            </label>
            <div style={styles.inputWrapper}>
              <Lock size={17} style={styles.fieldIcon} />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                placeholder="At least 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                autoComplete="new-password"
                style={styles.passwordInput}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
              <button
                type="button"
                style={styles.passwordToggle}
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <div style={styles.field}>
            <label htmlFor="confirm-password" style={styles.label}>
              Confirm password
            </label>
            <div style={styles.inputWrapper}>
              <Lock size={17} style={styles.fieldIcon} />
              <input
                id="confirm-password"
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
                style={styles.input}
                onFocus={handleInputFocus}
                onBlur={handleInputBlur}
              />
            </div>
          </div>

          <button type="submit" style={styles.submit} disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <p style={styles.switch}>
          Already have an account?
          <Link to="/login" style={styles.link}>
            Sign in
          </Link>
        </p>
      </main>

      <p style={styles.footer}>TrackMySpend · The Wisdom of Athena</p>
    </div>
  );
}

export default Register;