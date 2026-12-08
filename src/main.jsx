import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { authClient, dataClient } from "./auth";

function PetDashboard({ user, onLogout }) {
  const [pets, setPets] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [supplies, setSupplies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [petForm, setPetForm] = useState({ name: "", species: "Dog", breed: "", birthday: "", notes: "" });
  const [taskForm, setTaskForm] = useState({ pet_id: "", title: "", task_type: "Feeding", due_at: "" });
  const [supplyForm, setSupplyForm] = useState({ pet_id: "", name: "", quantity: "1", unit: "items", low_at: "1" });
  const [aiQuestion, setAiQuestion] = useState("");
  const [aiAnswer, setAiAnswer] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");

  async function loadData() {
    if (!dataClient) { setMessage("The database connection is not configured yet."); setLoading(false); return; }
    setLoading(true);
    try {
      const [petResult, taskResult, supplyResult] = await Promise.all([
        dataClient.from("pets").select("*").order("created_at", { ascending: false }),
        dataClient.from("care_tasks").select("*").order("due_at", { ascending: true }),
        dataClient.from("supplies").select("*").order("created_at", { ascending: false })
      ]);
      const problem = petResult.error || taskResult.error || supplyResult.error;
      if (problem) throw problem;
      setPets(petResult.data || []);
      setTasks(taskResult.data || []);
      setSupplies(supplyResult.data || []);
      setMessage("");
    } catch (error) {
      setMessage(error?.message || "We couldn't load your pet information. Please refresh and try again.");
    } finally { setLoading(false); }
  }

  useEffect(() => { loadData(); }, []);

  async function addPet(event) {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const { error } = await dataClient.from("pets").insert({
        name: petForm.name.trim(), species: petForm.species, breed: petForm.breed.trim() || null,
        birthday: petForm.birthday || null, notes: petForm.notes.trim() || null
      });
      if (error) throw error;
      setPetForm({ name: "", species: "Dog", breed: "", birthday: "", notes: "" });
      await loadData(); setMessage("Your pet was added!");
    } catch (error) { setMessage(error?.message || "Couldn't add that pet."); }
    finally { setSaving(false); }
  }

  async function addTask(event) {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const { error } = await dataClient.from("care_tasks").insert({
        pet_id: taskForm.pet_id, title: taskForm.title.trim(), task_type: taskForm.task_type,
        due_at: taskForm.due_at ? new Date(taskForm.due_at).toISOString() : new Date().toISOString()
      });
      if (error) throw error;
      setTaskForm({ pet_id: "", title: "", task_type: "Feeding", due_at: "" });
      await loadData(); setMessage("Care task added!");
    } catch (error) { setMessage(error?.message || "Couldn't add that care task."); }
    finally { setSaving(false); }
  }

  async function addSupply(event) {
    event.preventDefault(); setSaving(true); setMessage("");
    try {
      const { error } = await dataClient.from("supplies").insert({
        pet_id: supplyForm.pet_id || null, name: supplyForm.name.trim(),
        quantity: Number(supplyForm.quantity), unit: supplyForm.unit.trim() || "items",
        low_at: Number(supplyForm.low_at)
      });
      if (error) throw error;
      setSupplyForm({ pet_id: "", name: "", quantity: "1", unit: "items", low_at: "1" });
      await loadData(); setMessage("Supply added!");
    } catch (error) { setMessage(error?.message || "Couldn't add that supply."); }
    finally { setSaving(false); }
  }

  async function toggleTask(task) {
    const { error } = await dataClient.from("care_tasks").update({ completed: !task.completed }).eq("id", task.id);
    if (error) setMessage(error.message || "Couldn't update that task.");
    else loadData();
  }

  async function deletePet(pet) {
    if (!window.confirm("Delete " + pet.name + " and its care tasks?")) return;
    const { error } = await dataClient.from("pets").delete().eq("id", pet.id);
    if (error) setMessage(error.message || "Couldn't delete that pet.");
    else { await loadData(); setMessage("Pet deleted."); }
  }

  async function askAssistant(event) {
    event.preventDefault();
    if (!aiQuestion.trim()) return;
    setAiBusy(true); setAiError(""); setAiAnswer("");
    try {
      const context = pets.map(p => `${p.name} (${p.species}${p.breed ? ", " + p.breed : ""})`).join("; ");
      const result = await fetch("/api/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: aiQuestion.trim(), petContext: context })
      });
      const payload = await result.json();
      if (!result.ok) throw new Error(payload.error || "The assistant couldn't answer right now.");
      setAiAnswer(payload.answer);
      setAiQuestion("");
    } catch (error) {
      setAiError(error.message || "The assistant couldn't answer right now.");
    } finally { setAiBusy(false); }
  }

  const petName = id => pets.find(p => p.id === id)?.name || "Pet";
  const pendingTasks = tasks.filter(task => !task.completed);

  return <section className="dashboard" id="dashboard">
    <div className="dashboard-heading">
      <div><p className="eyebrow">YOUR PET CARE SPACE</p><h2>Welcome, {user?.name || user?.email || "Pet Parent"}! 🐾</h2><p>Everything your pets need, all in one happy place.</p></div>
      <button className="outline-button" onClick={onLogout}>Log out</button>
    </div>
    <div className="dashboard-stats">
      <div className="stat-card"><span>🐾</span><strong>{pets.length}</strong><small>{pets.length === 1 ? "Pet profile" : "Pet profiles"}</small></div>
      <div className="stat-card"><span>🗓️</span><strong>{pendingTasks.length}</strong><small>Tasks to do</small></div>
      <div className="stat-card"><span>🦴</span><strong>{supplies.length}</strong><small>Supplies tracked</small></div>
    </div>
    {message && <p className="dashboard-message" role="status">{message}</p>}
    {loading ? <p className="dashboard-loading">Loading your pet care space...</p> : <>
      <div className="dashboard-grid">
        <section className="dash-panel"><div className="panel-title"><h3>🐶 My pets</h3><span>{pets.length} total</span></div>
          {pets.length ? <div className="pet-list">{pets.map(pet => <article className="pet-row" key={pet.id}><div className="pet-avatar">{pet.species?.toLowerCase() === "cat" ? "🐱" : pet.species?.toLowerCase() === "dog" ? "🐶" : "🐾"}</div><div className="pet-info"><strong>{pet.name}</strong><small>{[pet.breed, pet.species].filter(Boolean).join(" · ")}</small></div><button className="text-danger" onClick={() => deletePet(pet)} aria-label={"Delete " + pet.name}>Delete</button></article>)}</div> : <p className="empty-state">No pets yet. Add your first pet below!</p>}
          <form className="dash-form" onSubmit={addPet}><h4>Add a pet</h4><label>Pet's name<input required value={petForm.name} onChange={e => setPetForm({...petForm,name:e.target.value})} placeholder="e.g. Bailey" /></label><div className="form-two"><label>Type<select value={petForm.species} onChange={e => setPetForm({...petForm,species:e.target.value})}><option>Dog</option><option>Cat</option><option>Bird</option><option>Rabbit</option><option>Other</option></select></label><label>Breed (optional)<input value={petForm.breed} onChange={e => setPetForm({...petForm,breed:e.target.value})} placeholder="e.g. Golden Retriever" /></label></div><label>Birthday (optional)<input type="date" value={petForm.birthday} onChange={e => setPetForm({...petForm,birthday:e.target.value})} /></label><label>Notes (optional)<textarea rows="2" value={petForm.notes} onChange={e => setPetForm({...petForm,notes:e.target.value})} placeholder="Favorite things, care notes..." /></label><button className="button account-submit" disabled={saving}>Add pet</button></form>
        </section>
        <section className="dash-panel"><div className="panel-title"><h3>📅 Care schedule</h3><span>{pendingTasks.length} upcoming</span></div>
          {tasks.length ? <div className="task-list">{tasks.map(task => <label className={"task-row " + (task.completed ? "task-done" : "")} key={task.id}><input type="checkbox" checked={!!task.completed} onChange={() => toggleTask(task)} /><span><strong>{task.title}</strong><small>{petName(task.pet_id)} · {task.task_type || "Care"}</small></span></label>)}</div> : <p className="empty-state">Your schedule is clear. Add a care task below.</p>}
          <form className="dash-form" onSubmit={addTask}><h4>Add a care task</h4>{pets.length ? <><label>For which pet?<select required value={taskForm.pet_id} onChange={e => setTaskForm({...taskForm,pet_id:e.target.value})}><option value="">Choose a pet</option>{pets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Task<input required value={taskForm.title} onChange={e => setTaskForm({...taskForm,title:e.target.value})} placeholder="e.g. Evening walk" /></label><div className="form-two"><label>Type<select value={taskForm.task_type} onChange={e => setTaskForm({...taskForm,task_type:e.target.value})}><option>Feeding</option><option>Walking</option><option>Grooming</option><option>Medication</option><option>Vet visit</option><option>Playtime</option><option>Other</option></select></label><label>Date & time<input type="datetime-local" value={taskForm.due_at} onChange={e => setTaskForm({...taskForm,due_at:e.target.value})} /></label></div><button className="button account-submit" disabled={saving}>Add task</button></> : <p className="form-hint">Add a pet profile first to create care tasks.</p>}</form>
        </section>
        <section className="dash-panel supply-panel"><div className="panel-title"><h3>🦴 Supplies</h3><span>{supplies.length} tracked</span></div>
          {supplies.length ? <div className="supply-list">{supplies.map(item => <article className="supply-row" key={item.id}><span>📦</span><div><strong>{item.name}</strong><small>{item.pet_id ? petName(item.pet_id) : "Shared supply"}</small></div><b>{item.quantity} {item.unit}</b></article>)}</div> : <p className="empty-state">Keep track of food, treats, litter, and other essentials.</p>}
          <form className="dash-form" onSubmit={addSupply}><h4>Track a supply</h4><label>Supply name<input required value={supplyForm.name} onChange={e => setSupplyForm({...supplyForm,name:e.target.value})} placeholder="e.g. Dry food" /></label><label>For a pet (optional)<select value={supplyForm.pet_id} onChange={e => setSupplyForm({...supplyForm,pet_id:e.target.value})}><option value="">Shared / all pets</option>{pets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><div className="form-two"><label>Quantity<input type="number" min="0" step="any" required value={supplyForm.quantity} onChange={e => setSupplyForm({...supplyForm,quantity:e.target.value})} /></label><label>Unit<input value={supplyForm.unit} onChange={e => setSupplyForm({...supplyForm,unit:e.target.value})} placeholder="bags, cans..." /></label></div><label>Low-stock alert at<input type="number" min="0" step="any" value={supplyForm.low_at} onChange={e => setSupplyForm({...supplyForm,low_at:e.target.value})} /></label><button className="button account-submit" disabled={saving}>Add supply</button></form>
        </section>
      </div>
      <section className="dash-panel ai-panel">
        <div className="panel-title"><h3>💬 Ask the pet-care assistant</h3><span>General guidance</span></div>
        <p className="ai-intro">Have a question about routines, enrichment, grooming, or everyday pet care? Ask here.</p>
        <form className="ai-form" onSubmit={askAssistant}>
          <label htmlFor="ai-question">Your question</label>
          <textarea id="ai-question" rows="3" maxLength="1200" value={aiQuestion} onChange={e => setAiQuestion(e.target.value)} placeholder="e.g. What are some ways to keep my dog mentally stimulated indoors?" required />
          <button className="button account-submit" disabled={aiBusy || !aiQuestion.trim()}>{aiBusy ? "Thinking..." : "Ask assistant"}</button>
        </form>
        {aiError && <p className="ai-error" role="alert">{aiError}</p>}
        {aiAnswer && <div className="ai-answer"><strong>Assistant's answer</strong><p>{aiAnswer}</p></div>}
        <p className="ai-disclaimer">This assistant provides general information, not veterinary diagnosis or treatment. Contact a veterinarian for medical concerns and urgent symptoms.</p>
      </section>
      <p className="dashboard-footnote">Pet Parent Assistant provides general pet-care organization and guidance, not veterinary advice.</p>
    </>}
  </section>;
}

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
    <header className="nav"><a className="brand" href="#top">🐾 Pet Parent Assistant</a><nav className="nav-actions"><a className="nav-link" href="#features">Features</a>{user ? <a className="nav-link" href="#dashboard">My dashboard</a> : <a className="nav-link" href="#account" onClick={() => setMode("login")}>Log in</a>}</nav></header>
    <main id="top">
      {user ? <PetDashboard user={user} onLogout={logout} /> : <>
        <section className="hero"><div className="hero-text"><h1>Happy pets start with a little planning.</h1><p className="lead">Pet Parent Assistant is an AI-powered app that keeps feeding times, daily care, and supplies in one place, so you always know what your pet needs next.</p><a className="button" href="#account" onClick={() => setMode("signup")}>Get Started</a></div><div className="hero-art" aria-hidden="true"><div className="blob"></div><div className="pet dog">🐶</div><div className="pet cat">🐱</div><div className="chip chip-feed"><span className="dot mint"></span> Breakfast at 7:30 AM</div><div className="chip chip-supply"><span className="dot butter"></span> Kibble: 4 days left</div></div></section>
        <section className="features" id="features"><h2>Everything your pet needs, in one app</h2><p className="section-intro">Simple tools for the daily routine, plus an assistant for the questions that come up in between.</p><div className="feature-grid"><article className="feature mint"><div className="icon">🍽️</div><h3>Feeding schedules</h3><p>Set meal times and portions for each pet and get a gentle reminder when it's time to eat.</p></article><article className="feature butter"><div className="icon">🦮</div><h3>Daily care routines</h3><p>Plan walks, playtime, grooming, and medication times, then check them off as you go.</p></article><article className="feature blush"><div className="icon">🦴</div><h3>Supply tracking</h3><p>Keep an eye on food, treats, litter, and more, and see what's running low before it runs out.</p></article><article className="feature sky"><div className="icon">💬</div><h3>Pet-care guidance</h3><p>Ask the AI assistant general questions about feeding, behavior, and routines and get clear, friendly answers.</p></article></div><p className="note">Pet Parent Assistant gives general guidance only and is not a substitute for a veterinarian.</p></section>
        <section className="cta"><h2>Ready to make pet care easier?</h2><p>Start organizing your pet's day in a few minutes.</p><a className="button" href="#account" onClick={() => setMode("signup")}>Create your free account</a></section>
        <section className="account-section" id="account"><div className="account-card"><p className="eyebrow">WELCOME, PET PARENT</p><h2>{mode === "signup" ? "Create your account" : "Welcome back"}</h2><p className="account-intro">{mode === "signup" ? "Start keeping your pet's care routine in one happy place." : "Log in to continue caring for your best friend."}</p><div className="account-tabs"><button className={`account-tab ${mode === "signup" ? "active" : ""}`} type="button" onClick={() => {setMode("signup");setMessage("");}}>Sign up</button><button className={`account-tab ${mode === "login" ? "active" : ""}`} type="button" onClick={() => {setMode("login");setMessage("");}}>Log in</button></div><form onSubmit={submit}>{mode === "signup" && <><label htmlFor="account-name">Your name</label><input id="account-name" name="name" value={form.name} onChange={update} autoComplete="name" required /></>}<label htmlFor="account-email">Email address</label><input id="account-email" name="email" type="email" value={form.email} onChange={update} autoComplete="email" required /><label htmlFor="account-password">Password</label><input id="account-password" name="password" type="password" value={form.password} onChange={update} autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength="8" required /><button className="button account-submit" type="submit" disabled={busy}>{busy ? "Please wait..." : mode === "signup" ? "Create account" : "Log in"}</button></form><p className="form-message" role="status" aria-live="polite">{message || (!authClient ? "Neon Auth URL still needs to be added in Vercel." : "")}</p><p className="account-switch">{mode === "signup" ? "Already have an account?" : "New here?"} <button type="button" onClick={() => {setMode(mode === "signup" ? "login" : "signup");setMessage("");}}>{mode === "signup" ? "Log in" : "Create an account"}</button></p></div></section>
      </>}
    </main><footer className="footer"><p>Pet Parent Assistant &copy; 2026 · Created by <strong>Hilary Howell</strong></p></footer>
  </>;
}
createRoot(document.getElementById("root")).render(<App />);
