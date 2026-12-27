import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "").replace(/\/$/, "");

const api = async (url, options) => {
  if (!API_BASE_URL && window.location.hostname.endsWith(".github.io")) {
    throw new Error("Backend unavailable: set VITE_API_BASE_URL in GitHub Actions variables.");
  }
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${url}`, options);
  } catch {
    throw new Error("Cannot reach the assessment backend. Check the backend URL and availability.");
  }
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) {
    throw new Error(`Backend returned HTTP ${response.status}. Check VITE_API_BASE_URL.`);
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data;
};

function Icon({ name, size = 20 }) {
  const icons = {
    grid: "▦", plus: "+", upload: "⇧", spark: "✦", file: "▤", clock: "◷",
    download: "↓", more: "•••", arrow: "→", back: "←", check: "✓", eye: "◉",
    search: "⌕", settings: "⚙", close: "×"
  };
  return <span className="icon" style={{ fontSize: size }}>{icons[name] || ""}</span>;
}

function Shell({ page, setPage, children }) {
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => setPage("dashboard")}>
          <span className="brand-mark"><Icon name="check" size={18} /></span>
          <span>AssessAI</span>
        </button>
        <nav>
          <button className={page === "dashboard" ? "nav-item active" : "nav-item"} onClick={() => setPage("dashboard")}>
            <Icon name="grid" /> Dashboard
          </button>
          <button className={page === "create" ? "nav-item active" : "nav-item"} onClick={() => setPage("create")}>
            <Icon name="plus" /> Create assessment
          </button>
        </nav>
        <div className="sidebar-footer">
          <div className="avatar">AK</div>
          <div><strong>Alex Kim</strong><small>Educator</small></div>
          <Icon name="more" />
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}

function Dashboard({ setPage, setSelected }) {
  const [assessments, setAssessments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendError, setBackendError] = useState("");
  useEffect(() => {
    api("/api/assessments")
      .then(setAssessments)
      .catch((error) => setBackendError(error.message))
      .finally(() => setLoading(false));
  }, []);

  const open = (assessment) => { setSelected(assessment); setPage("editor"); };

  const deleteAssessment = async (event, assessment) => {
    event.stopPropagation();
    if (!window.confirm(`Delete "${assessment.title}"? This cannot be undone.`)) return;
    try {
      await api(`/api/assessments/${assessment.id}`, { method: "DELETE" });
      setAssessments((current) => current.filter((item) => item.id !== assessment.id));
    } catch (error) {
      window.alert(error.message);
    }
  };

  return (
    <div>
      <header className="topbar">
        <div><p className="eyebrow">Workspace</p><h1>Dashboard</h1></div>
        <button className="primary" onClick={() => setPage("create")}><Icon name="plus" /> Create assessment</button>
      </header>

      <section className="stats">
        <Stat label="Assessments" value={assessments.length} icon="file" />
        <Stat label="Published" value={assessments.filter((a) => a.status === "published").length} icon="check" />
        <Stat label="Drafts" value={assessments.filter((a) => a.status !== "published").length} icon="clock" />
      </section>

      <section>
        <div className="section-heading"><h2>Recent assessments</h2></div>
        {backendError && (
          <div className="error live-error">
            <strong>Live deployment configuration error</strong>
            <p>{backendError}</p>
          </div>
        )}
        {loading ? <div className="empty-card">Loading assessments…</div> :
          assessments.length === 0 ? (
            <div className="empty-card">
              <div className="empty-icon"><Icon name="file" size={28} /></div>
              <h3>Create your first assessment</h3>
              <p>Upload a source document or generate a paper from a topic.</p>
              <button className="primary" onClick={() => setPage("create")}>Get started <Icon name="arrow" /></button>
            </div>
          ) : (
            <div className="assessment-grid">
              {assessments.map((assessment) => (
                <div className="assessment-card" key={assessment.id} onClick={() => open(assessment)} role="button" tabIndex="0"
                  onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") open(assessment); }}>
                  <div className="card-top">
                    <span className={`status ${assessment.status}`}>{assessment.status}</span>
                    <button className="delete-button" type="button" title={`Delete ${assessment.title}`}
                      onClick={(event) => deleteAssessment(event, assessment)}>
                      <Icon name="close" />
                    </button>
                  </div>
                  <h3>{assessment.title}</h3>
                  <p>{assessment.questions.length} questions · {assessment.duration || 60} min</p>
                  <div className="card-footer">
                    <span>{new Date(assessment.updatedAt).toLocaleDateString()}</span>
                    <span>Open <Icon name="arrow" /></span>
                  </div>
                </div>
              ))}
            </div>
          )}
      </section>
    </div>
  );
}

function Stat({ label, value, icon }) {
  return <div className="stat-card"><span className="stat-icon"><Icon name={icon} /></span><div><strong>{value}</strong><p>{label}</p></div></div>;
}

function CreateAssessment({ setPage, setSelected }) {
  const [mode, setMode] = useState("topic");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    topic: "", grade: "Grade 1", language: "English", duration: 60,
    questionCount: 10, marksPerQuestion: 1
  });
  const inputRef = useRef();

  const update = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async () => {
    setError("");
    setLoading(true);
    try {
      let assessment;
      if (mode === "upload") {
        if (!files.length) throw new Error("Please select a PDF or image");
        const body = new FormData();
        files.forEach((file) => body.append("files", file));
        assessment = await api("/api/upload", { method: "POST", body });
      } else {
        if (!form.topic.trim()) throw new Error("Enter a topic");
        assessment = await api("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form)
        });
      }
      setSelected(assessment);
      setPage("editor");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <header className="topbar">
        <div><p className="eyebrow">Assessments</p><h1>Create assessment</h1></div>
        <button className="ghost" onClick={() => setPage("dashboard")}><Icon name="back" /> Back</button>
      </header>

      <div className="create-layout">
        <section className="create-main">
          <div className="mode-tabs">
            <button className={mode === "topic" ? "active" : ""} onClick={() => setMode("topic")}><Icon name="spark" /> Generate from topic</button>
            <button className={mode === "upload" ? "active" : ""} onClick={() => setMode("upload")}><Icon name="upload" /> Upload source</button>
          </div>

          {mode === "topic" ? (
            <div className="form-panel">
              <label>Topic or subject
                <input placeholder="e.g. Photosynthesis, World War II, Algebra" value={form.topic} onChange={(e) => update("topic", e.target.value)} />
              </label>
              <div className="form-grid">
                <label>Grade / level
                  <select value={form.grade} onChange={(e) => update("grade", e.target.value)}>
                    {Array.from({ length: 12 }, (_, index) => (
                      <option key={index + 1}>Grade {index + 1}</option>
                    ))}
                  </select>
                </label>
                <label>Language
                  <select value={form.language} onChange={(e) => update("language", e.target.value)}>
                    <option>English</option><option>Spanish</option><option>French</option><option>Hindi</option>
                  </select>
                </label>
                <label>Duration (minutes)
                  <input type="number" min="5" value={form.duration} onChange={(e) => update("duration", e.target.value)} />
                </label>
                <label>Question count
                  <input type="number" min="1" max="50" value={form.questionCount} onChange={(e) => update("questionCount", e.target.value)} />
                </label>
                <label>Marks per question
                  <input type="number" min="1" value={form.marksPerQuestion} onChange={(e) => update("marksPerQuestion", e.target.value)} />
                </label>
              </div>
            </div>
          ) : (
            <div className="form-panel">
              <input ref={inputRef} type="file" accept=".pdf,image/png,image/jpeg,image/webp" multiple hidden
                onChange={(e) => setFiles([...e.target.files])} />
              <button className="upload-zone" onClick={() => inputRef.current.click()}>
                <span className="upload-icon"><Icon name="upload" size={28} /></span>
                <strong>{files.length ? `${files.length} file(s) selected` : "Drop files here or browse"}</strong>
                <small>PDF, JPG, PNG or WEBP · up to 25 MB each</small>
              </button>
              {files.length > 0 && <div className="file-list">{files.map((file) => <span key={file.name}><Icon name="file" /> {file.name}</span>)}</div>}
              <p className="helper">The system will extract questions, answers, sections, marks, and the source layout for review.</p>
            </div>
          )}
          {error && <div className="error">{error}</div>}
        </section>

        <aside className="create-aside">
          <h3>Assessment settings</h3>
          <div className="summary-row"><span>Type</span><strong>{mode === "topic" ? "Topic-based" : "Source-based"}</strong></div>
          {mode === "topic" && <>
            <div className="summary-row"><span>Level</span><strong>{form.grade}</strong></div>
            <div className="summary-row"><span>Questions</span><strong>{form.questionCount}</strong></div>
          </>}
          <button className="primary full" disabled={loading} onClick={submit}>
            {loading ? "Generating…" : <>Generate assessment <Icon name="arrow" /></>}
          </button>
        </aside>
      </div>
    </div>
  );
}

function Editor({ assessment, setAssessment, setPage }) {
  const [active, setActive] = useState(0);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const saveFormat = async () => {
    setSaving(true);
    try {
      const template = await api("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          assessmentId: assessment.id,
          name: `${assessment.title} Format`,
          grade: assessment.grade || "Grade 4"
        })
      });
      setMessage(`Format saved: ${template.name}`);
      setTimeout(() => setMessage(""), 3000);
    } finally {
      setSaving(false);
    }
  };

  const updateQuestion = (index, key, value) => {
    setAssessment((current) => {
      const questions = current.questions.map((q, i) => i === index ? { ...q, [key]: value } : q);
      return { ...current, questions };
    });
  };

  const save = async (publish = false) => {
    setSaving(true);
    try {
      let updated = await api(`/api/assessments/${assessment.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(assessment)
      });
      if (publish) updated = await api(`/api/assessments/${assessment.id}/publish`, { method: "POST" });
      setAssessment(updated);
      setMessage(publish ? "Assessment published" : "Changes saved");
      setTimeout(() => setMessage(""), 2500);
    } finally { setSaving(false); }
  };

  const question = assessment.questions[active];
  const total = assessment.questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);

  return (
    <div>
      <header className="editor-header">
        <button className="icon-button" onClick={() => setPage("dashboard")}><Icon name="back" /></button>
        <input className="title-input" value={assessment.title} onChange={(e) => setAssessment({ ...assessment, title: e.target.value })} />
        <div className="header-actions">
          {message && <span className="saved-message"><Icon name="check" /> {message}</span>}
          <button className="ghost" onClick={() => save(false)} disabled={saving}>Save draft</button>
          <button className="primary" onClick={() => save(true)} disabled={saving}>Publish</button>
        </div>
      </header>

      <div className="editor-layout">
        <aside className="question-nav">
          <div className="nav-heading"><span>Questions</span><strong>{assessment.questions.length}</strong></div>
          {assessment.questions.map((q, i) => (
            <button key={q.id} className={active === i ? "question-tab active" : "question-tab"} onClick={() => setActive(i)}>
              <span>{i + 1}</span><div><strong>{q.type.replaceAll("_", " ")}</strong><small>{q.marks} mark{q.marks === 1 ? "" : "s"}</small></div>
            </button>
          ))}
        </aside>

        <section className="question-editor">
          {question && (
            <>
              <div className="question-meta">
                <label>Question type
                  <select value={question.type} onChange={(e) => updateQuestion(active, "type", e.target.value)}>
                    <option value="multiple_choice">Multiple choice</option>
                    <option value="short_answer">Short answer</option>
                    <option value="long_answer">Long answer</option>
                    <option value="true_false">True / false</option>
                    <option value="fill_blank">Fill in the blanks</option>
                    <option value="numeric_answer">Numeric answer</option>
                  </select>
                </label>
                <label>Marks
                  <input type="number" min="1" value={question.marks} onChange={(e) => updateQuestion(active, "marks", e.target.value)} />
                </label>
              </div>
              <label className="field-label">Question
                <textarea rows="4" value={question.text} onChange={(e) => updateQuestion(active, "text", e.target.value)} />
              </label>
              {question.type === "multiple_choice" && (
                <div className="options-editor">
                  <span className="field-label">Options</span>
                  {question.options.map((option, i) => (
                    <div className="option-row" key={i}>
                      <span>{String.fromCharCode(65 + i)}</span>
                      <input value={option} onChange={(e) => setAssessment((current) => ({
                        ...current, questions: current.questions.map((q, qi) => qi === active ? {
                          ...q, options: q.options.map((o, oi) => oi === i ? e.target.value : o)
                        } : q)
                      }))} />
                    </div>
                  ))}
                </div>
              )}
              <label className="field-label">Answer key
                <textarea rows="3" value={question.answer} onChange={(e) => updateQuestion(active, "answer", e.target.value)} />
              </label>
            </>
          )}
        </section>

        <aside className="preview-panel">
          <h3>Assessment details</h3>
          <div className="summary-row"><span>Total questions</span><strong>{assessment.questions.length}</strong></div>
          <div className="summary-row"><span>Total marks</span><strong>{total}</strong></div>
          <div className="summary-row"><span>Duration</span><strong>{assessment.duration || 60} min</strong></div>
          <button className="download-row format-button" onClick={saveFormat} disabled={saving}>
            <span><Icon name="check" /> Save as format</span><Icon name="arrow" />
          </button>
          <h3>Downloads</h3>
          <a className="download-row" href={`/api/assessments/${assessment.id}/pdf`} target="_blank"><span><Icon name="file" /> Question paper</span><Icon name="download" /></a>
          <a className="download-row" href={`/api/assessments/${assessment.id}/pdf?answers=true`} target="_blank"><span><Icon name="check" /> Answer key</span><Icon name="download" /></a>
          {assessment.sources?.length > 0 && <><h3>Sources</h3>{assessment.sources.slice(0, 5).map((source) => <a className="source-link" href={source.url} target="_blank" key={source.url}>{source.title}</a>)}</>}
        </aside>
      </div>
    </div>
  );
}

function App() {
  const [page, setPage] = useState("dashboard");
  const [selected, setSelected] = useState(null);
  return (
    <Shell page={page} setPage={setPage}>
      {page === "dashboard" && <Dashboard setPage={setPage} setSelected={setSelected} />}
      {page === "create" && <CreateAssessment setPage={setPage} setSelected={setSelected} />}
      {page === "editor" && selected && <Editor assessment={selected} setAssessment={setSelected} setPage={setPage} />}
    </Shell>
  );
}

createRoot(document.getElementById("root")).render(<App />);
