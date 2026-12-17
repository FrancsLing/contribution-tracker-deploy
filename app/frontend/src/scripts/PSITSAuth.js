import React, { useMemo, useState } from "react";
import "./PSITSAuth.css";

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { label: "A number", test: (p) => /\d/.test(p) },
];

function titleCaseName(value) {
  // Preserve spaces, hyphens, and apostrophes while capitalizing each name segment.
  return value.toLowerCase().replace(/(^|[\s'-])([a-z])/g, (_, separator, letter) => separator + letter.toUpperCase());
}

export default function PSITSAuth() {
  const [view, setView] = useState("signup");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  const [policy, setPolicy] = useState(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("info");

  const [signup, setSignup] = useState({
    firstName: "", lastName: "", email: "", studentId: "", yearSection: "",
    password: "", confirmPassword: "", acceptedTerms: false,
  });
  const [signin, setSignin] = useState({ email: "", password: "" });

  const passwordChecks = useMemo(() => PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(signup.password) })), [signup.password]);
  const strength = passwordChecks.filter((rule) => rule.passed).length;
  const passwordsMatch = signup.password.length > 0 && signup.password === signup.confirmPassword;

  const updateSignup = (field, value) => {
    setSignup((current) => ({ ...current, [field]: value }));
    setMessage("");
  };
  const updateSignin = (field, value) => {
    setSignin((current) => ({ ...current, [field]: value }));
    setMessage("");
  };
  const notify = (type, text) => { setMessageType(type); setMessage(text); };

  const handleSignup = (event) => {
    event.preventDefault();
    const email = signup.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) return notify("error", "Enter a valid email address.");
    if (!passwordChecks.every((rule) => rule.passed)) return notify("error", "Your password does not meet all the requirements.");
    if (!passwordsMatch) return notify("error", "Your passwords do not match.");
    if (!signup.acceptedTerms) return notify("error", "Please agree to the Terms of Service and Privacy Policy to continue.");
    if (!signup.firstName.trim() || !signup.lastName.trim() || !signup.studentId.trim() || !signup.yearSection.trim()) return notify("error", "Complete all required fields.");
    // Frontend-only mock: replace this with your team's API call when backend integration is ready.
    notify("success", "Form validated successfully. Demo mode: no account was created or saved.");
  };

  const handleSignin = (event) => {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(signin.email.trim())) return notify("error", "Enter a valid email address.");
    if (!signin.password) return notify("error", "Enter your password.");
    // Frontend-only mock: replace with the actual sign-in/authentication API.
    notify("success", "Sign-in form submitted. Demo mode: credentials were not authenticated.");
  };

  const switchView = (next) => { setView(next); setMessage(""); };

  return (
    <main className="psits-auth-shell">
      <section className="psits-auth-card" aria-labelledby="auth-heading">
        <header className="psits-auth-header">
          <div className="psits-brand-mark" aria-hidden="true">P</div>
          <p className="psits-eyebrow">PSITS</p>
          <h1 id="auth-heading">{view === "signup" ? "Create your account" : "Sign in to PSITS"}</h1>
          <p className="psits-subtitle">{view === "signup" ? "Welcome to your department. Register to get started." : "Welcome back. Sign in to continue."}</p>
          <button className="psits-view-link" type="button" onClick={() => switchView(view === "signup" ? "signin" : "signup")}>
            {view === "signup" ? "Sign in →" : "Create an account →"}
          </button>
        </header>

        {message && <div className={`psits-message ${messageType}`} role={messageType === "error" ? "alert" : "status"}>{message}</div>}

        {view === "signup" ? (
          <form className="psits-form" onSubmit={handleSignup} noValidate>
            <div className="psits-two-column">
              <label className="psits-field">First Name
                <input autoComplete="given-name" value={signup.firstName} onChange={(e) => updateSignup("firstName", titleCaseName(e.target.value))} placeholder="First Name" required />
              </label>
              <label className="psits-field">Last Name
                <input autoComplete="family-name" value={signup.lastName} onChange={(e) => updateSignup("lastName", titleCaseName(e.target.value))} placeholder="Last Name" required />
              </label>
            </div>
            <label className="psits-field">Email Address
              <input type="email" autoComplete="email" value={signup.email} onChange={(e) => updateSignup("email", e.target.value)} placeholder="you@example.com" required />
              <small>Use an email address you can access (Gmail or other valid email).</small>
            </label>
            <label className="psits-field">Student ID
              <input value={signup.studentId} onChange={(e) => updateSignup("studentId", e.target.value)} placeholder="Enter your Student ID" autoComplete="off" required />
            </label>
            <label className="psits-field">Year &amp; Section
              <input value={signup.yearSection} onChange={(e) => updateSignup("yearSection", e.target.value)} placeholder="e.g., 2nd Year - BSIT 2A" required />
              <small>Enter your year and section as assigned by your school.</small>
            </label>
            <label className="psits-field">Password
              <span className="psits-password-wrap">
                <input type={showPassword ? "text" : "password"} autoComplete="new-password" value={signup.password} onChange={(e) => updateSignup("password", e.target.value)} placeholder="Create a password" required />
                <button className="psits-toggle" type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
              </span>
            </label>
            <div className="psits-password-guidance" aria-live="polite">
              <div className="psits-strength-label"><span>Password requirements</span><span>{signup.password ? `${strength}/4` : ""}</span></div>
              <div className="psits-strength-track" aria-label={`Password strength ${strength} of 4`}><span className={`psits-strength-fill strength-${strength}`} /></div>
              <ul className="psits-rules">
                {passwordChecks.map((rule) => <li key={rule.label} className={rule.passed ? "passed" : ""}><span aria-hidden="true">{rule.passed ? "✓" : "○"}</span>{rule.label}</li>)}
              </ul>
            </div>
            <label className="psits-field">Confirm Password
              <span className="psits-password-wrap">
                <input type={showConfirm ? "text" : "password"} autoComplete="new-password" value={signup.confirmPassword} onChange={(e) => updateSignup("confirmPassword", e.target.value)} placeholder="Re-enter your password" required />
                <button className="psits-toggle" type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? "Hide confirmation password" : "Show confirmation password"}>{showConfirm ? "Hide" : "Show"}</button>
              </span>
              {signup.confirmPassword && <small className={passwordsMatch ? "psits-match" : "psits-mismatch"}>{passwordsMatch ? "Passwords match." : "Passwords do not match."}</small>}
            </label>
            <div className="psits-terms-row">
              <input id="psits-terms" type="checkbox" checked={signup.acceptedTerms} onChange={(e) => updateSignup("acceptedTerms", e.target.checked)} />
              <label htmlFor="psits-terms">I agree to the <button type="button" className="psits-inline-link" onClick={() => setPolicy("terms")}>Terms of Service</button> and <button type="button" className="psits-inline-link" onClick={() => setPolicy("privacy")}>Privacy Policy</button>.</label>
            </div>
            <button className="psits-submit" type="submit">Create Account</button>
          </form>
        ) : (
          <form className="psits-form" onSubmit={handleSignin} noValidate>
            <label className="psits-field">Email Address
              <input type="email" autoComplete="email" value={signin.email} onChange={(e) => updateSignin("email", e.target.value)} placeholder="you@example.com" required />
            </label>
            <label className="psits-field">Password
              <span className="psits-password-wrap">
                <input type={showSignInPassword ? "text" : "password"} autoComplete="current-password" value={signin.password} onChange={(e) => updateSignin("password", e.target.value)} placeholder="Enter your password" required />
                <button className="psits-toggle" type="button" onClick={() => setShowSignInPassword((v) => !v)} aria-label={showSignInPassword ? "Hide password" : "Show password"}>{showSignInPassword ? "Hide" : "Show"}</button>
              </span>
            </label>
            <button className="psits-submit" type="submit">Sign In</button>
          </form>
        )}
      </section>

      {policy && <div className="psits-modal-backdrop" role="presentation" onClick={() => setPolicy(null)}>
        <section className="psits-modal" role="dialog" aria-modal="true" aria-labelledby="policy-heading" onClick={(e) => e.stopPropagation()}>
          <button className="psits-modal-close" type="button" onClick={() => setPolicy(null)} aria-label="Close">×</button>
          <h2 id="policy-heading">{policy === "terms" ? "Terms of Service" : "Privacy Policy"}</h2>
          <p>{policy === "terms" ? "Demo policy content: insert the approved PSITS Terms of Service here before deployment." : "Demo policy content: insert the approved PSITS Privacy Policy here before deployment."}</p>
          <button className="psits-submit psits-modal-action" type="button" onClick={() => setPolicy(null)}>Close</button>
        </section>
      </div>}
    </main>
  );
}
