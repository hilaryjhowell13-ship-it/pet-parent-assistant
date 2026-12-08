import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { authClient } from "./auth";

function App() {
  const [mode, setMode] = useState("signup");
  const [session, setSession] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  useEffect(() => {
    if (!authClient) return;
    authClient.getSession().then(r => setSession(r?.data ?? null)).catch(() => setMessage("Could not check your login session."));
  }, []);
  const update = e => setForm(s => ({ ...s, [e.target.name]: e.target.value }));
  async function submit(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    if (!authClient) { setMessage("Neon Auth URL has not been added to Vercel yet."); setBusy(false); return; }
    try {
      if (mode === "signup") {
        await authClient.signUp.email({ name: form.name.trim(), email: form.email.trim(), password: form.password });
        setMode("login"); setMessage("Account created. Please log in.");
      } else {
        await authClient.signIn.email({ email: form.email.trim(), password: form.password });
        const r = await authClient.getSession(); setSession(r?.data ?? null); setMessage("You're logged in!");
      }
    } catch (err) { setMessage(err?.message || "Unable to complete that request. Check your details and try again."); }
    finally { setBusy(false); }
  }
  async function logout() { await authClient.signOut(); setSession(null); setMode("login"); setMessage("You have logged out."); }
  const user = session?.user;
  return <>
    <header className="nav"><a className="brand" href="#top">🐾 Pet Parent Assistant</a><nav className="nav-actions"><a className="nav-link" href="#features">Features</a>{user ? <button className="nav-link nav-button" onClick={logout}>Log out</button> : <a className="nav-link" href="#account" onClick={() => setMode("login")}>Log in</a>}</nav></header>
    <main id="top">
      <section className="hero"><div className="hero-text"><h1>Happy pets start with a little planning.</h1><p className="lead">Pet Parent Assistant is an AI-powered app that keeps feeding times, daily care, and supplies in one place, so you always know what your pet needs next.</p><a className="button" href="#account" onClick={() => setMode("signup")}>Get Started</a></div><div className="hero-art" aria-hidden="true"><div className="blob"></div><div className="pet dog">🐶</div><div className="pet cat">🐱</div><div className="chip chip-feed"><span className="dot mint"></span> Breakfast at 7:30 AM</div><div className="chip chip-supply"><span className="dot butter"></span> Kibble: 4 days left</div></div></section>
      <section className="features" id="features"><h2>Everything your pet needs, in one app</h2><p className="section-intro">Simple tools for the daily routine, plus an assistant for the questions that come up in between.</p><div className="feature-grid"><article className="feature mint"><div className="icon">🍽️</div><h3>Feeding schedules</h3><p>Set meal times and portions for each pet and get a gentle reminder when it's time to eat.</p></article><article className="feature butter"><div className="icon">🦮</div><h3>Daily care routines</h3><p>Plan walks, playtime, grooming, and medication times, then check them off as you go.</p></article><article className="feature blush"><div className="icon">🦴</div><h3>Supply tracking</h3><p>Keep an eye on food, treats, litter, and more, and see what's running low before it runs out.</p></article><article className="feature sky"><div className="icon">💬</div><h3>Pet-care guidance</h3><p>Ask the AI assistant general questions about feeding, behavior, and routines and get clear, friendly answers.</p></article></div><p className="note">Pet Parent Assistant gives general guidance only and is not a substitute for a veterinarian.</p></section>
      <section className="cta"><h2>Ready to make pet care easier?</h2><p>Start organizing your pet's day in a few minutes.</p><a className="button" href="#account" onClick={() => setMode("signup")}>Create your free account</a></section>
      <section className="account-section" id="account"><div className="account-card"><p className="eyebrow">WELCOME, PET PARENT</p>{user ? <><h2>Welcome, {user.name || user.email}!</h2><p className="account-intro">You're signed in to Pet Parent Assistant.</p><button className="button account-submit" onClick={logout}>Log out</button></> : <><h2>{mode === "signup" ? "Create your account" : "Welcome back"}</h2><p className="account-intro">{mode === "signup" ? "Start keeping your pet's care routine in one happy place." : "Log in to continue caring for your best friend."}</p><div className="account-tabs"><button className={`account-tab ${mode === "signup" ? "active" : ""}`} type="button" onClick={() => {setMode("signup");setMessage("");}}>Sign up</button><button className={`account-tab ${mode === "login" ? "active" : ""}`} type="button" onClick={() => {setMode("login");setMessage("");}}>Log in</button></div><form onSubmit={submit}>{mode === "signup" && <><label htmlFor="account-name">Your name</label><input id="account-name" name="name" value={form.name} onChange={update} autoComplete="name" required /></>}<label htmlFor="account-email">Email address</label><input id="account-email" name="email" type="email" value={form.email} onChange={update} autoComplete="email" required /><label htmlFor="account-password">Password</label><input id="account-password" name="password" type="password" value={form.password} onChange={update} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength="8" required /><button className="button account-submit" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}</button></form><p className="form-message" role="status" aria-live="polite">{message || (!authClient ? "Neon Auth URL still needs to be added in Vercel." : "")}</p><p className="account-switch">{mode === "signup" ? "Already have an account?" : "New here?"} <button type="button" onClick={() => {setMode(mode === "signup" ? "login" : "signup");setMessage("");}}>{mode === "signup" ? "Log in" : "Create an account"}</button></p></>}</div></section>
    </main><footer className="footer"><p>Pet Parent Assistant &copy; 2026 · Created by <strong>Hilary Howell</strong></p></footer>
  </>;
}
createRoot(document.getElementById("root")).render(<App />);