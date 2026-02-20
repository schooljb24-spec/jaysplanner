import { useState, useEffect, useRef } from "react";

/* ─────────────────────────────────────────────
   UTILITIES
───────────────────────────────────────────── */
const pad = (n) => String(n).padStart(2, "0");
const uid = () => Math.random().toString(36).slice(2, 10);

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const formatLongDate = (d) => {
  const DAYS   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const MONTHS = ["January","February","March","April","May","June","July","August",
                  "September","October","November","December"];
  return { weekday: DAYS[d.getDay()], month: MONTHS[d.getMonth()], day: d.getDate() };
};

const formatShort = (key) => {
  const [, m, d] = key.split("-").map(Number);
  const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${MONTHS[m - 1]} ${d}`;
};

const formatFull = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  const DAYS   = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
  const MONTHS = ["January","February","March","April","May","June","July","August",
                  "September","October","November","December"];
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]}, ${MONTHS[m - 1]} ${d}`;
};

const getTomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const parseQuickTask = (raw) => {
  let text = raw.trim(), priority = "", dueDate = "";
  if      (/!high/i.test(text)) { priority = "high"; text = text.replace(/!high/i, "").trim(); }
  else if (/!med/i.test(text))  { priority = "med";  text = text.replace(/!med/i,  "").trim(); }
  else if (/!low/i.test(text))  { priority = "low";  text = text.replace(/!low/i,  "").trim(); }
  if      (/#tomorrow/i.test(text)) { dueDate = getTomorrow(); text = text.replace(/#tomorrow/i, "").trim(); }
  else if (/#today/i.test(text))    { dueDate = todayKey();    text = text.replace(/#today/i,    "").trim(); }
  return { text, priority, dueDate };
};

/* ─────────────────────────────────────────────
   PERSISTENCE
───────────────────────────────────────────── */
const load = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const save = (k, v)  => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/* ─────────────────────────────────────────────
   ICONS
───────────────────────────────────────────── */
const PATHS = {
  check:     <polyline points="20 6 9 16 4 11"/>,
  trash:     (<><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M10 11v6M14 11v6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></>),
  undo:      (<><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.85"/></>),
  chevDown:  <polyline points="6 9 12 15 18 9"/>,
  chevLeft:  <polyline points="15 18 9 12 15 6"/>,
  chevRight: <polyline points="9 18 15 12 9 6"/>,
  chevUp:    <polyline points="18 15 12 9 6 15"/>,
  flame:     <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>,
  calendar:  (<><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></>),
  plus:      (<><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>),
  x:         (<><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></>),
  home:      (<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>),
  tasks:     (<><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></>),
  repeat:    (<><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></>),
  clock:     (<><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>),
  note:      (<><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></>),
  pin:       (<><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></>),
  edit:      (<><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>),
};

const Icon = ({ n, size = 16, color = "currentColor", sw = 1.75 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round"
    style={{ display: "block", flexShrink: 0 }}>
    {PATHS[n]}
  </svg>
);

/* ─────────────────────────────────────────────
   SHARED STYLES
───────────────────────────────────────────── */
const iconBtnStyle = {
  background: "none", border: "none", cursor: "pointer", padding: "3px",
  borderRadius: "5px", display: "flex", alignItems: "center", justifyContent: "center",
  opacity: 0.55, transition: "opacity 0.15s",
};
const inlineInput = {
  width: "100%", border: "1px solid var(--border)", borderRadius: 8,
  padding: "0.55rem 0.75rem", fontSize: "0.875rem", color: "var(--text)",
  background: "var(--surface-2)", outline: "none", fontFamily: "inherit",
  boxSizing: "border-box", transition: "border-color 0.15s",
};
const inlineSelect = {
  border: "1px solid var(--border)", borderRadius: 8,
  padding: "0.55rem 0.75rem", fontSize: "0.875rem", color: "var(--text)",
  background: "var(--surface-2)", outline: "none", fontFamily: "inherit", cursor: "pointer",
};
const primaryBtn = {
  background: "var(--text)", color: "var(--bg)", border: "none", borderRadius: 8,
  padding: "0.5rem 1rem", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer",
  fontFamily: "inherit", flexShrink: 0, transition: "opacity 0.15s",
};
const ghostBtn = {
  background: "transparent", color: "var(--text-muted)",
  border: "1px solid var(--border)", borderRadius: 8,
  padding: "0.5rem 0.875rem", fontSize: "0.8rem",
  cursor: "pointer", fontFamily: "inherit", flexShrink: 0,
};
const navBtnStyle = {
  background: "none", border: "none", cursor: "pointer",
  color: "var(--text-faint)", padding: "5px",
  display: "flex", alignItems: "center", borderRadius: 6, transition: "color 0.15s",
};
const eyebrow = {
  fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em",
  textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.3rem",
};
const heading = {
  fontFamily: "'Lora', serif", fontSize: "1.9rem", fontWeight: 700,
  color: "var(--text)", margin: 0, lineHeight: 1.1,
};

/* ─────────────────────────────────────────────
   PRIORITY DOT
───────────────────────────────────────────── */
const PRIORITY_COLOR = { high: "#e05c5c", med: "#e0974a", low: "#52b47a" };
const PriorityDot = ({ p }) => {
  if (!p) return null;
  return <span title={p} style={{ width: 6, height: 6, borderRadius: "50%", background: PRIORITY_COLOR[p], display: "inline-block", flexShrink: 0 }} />;
};

/* ─────────────────────────────────────────────
   ANIMATED TASK ROW
───────────────────────────────────────────── */
const TaskRow = ({ task, onToggle, onDelete, onRestore, completed }) => {
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  useEffect(() => { const t = setTimeout(() => setVisible(true), 10); return () => clearTimeout(t); }, []);
  const leave = (fn) => { setLeaving(true); setTimeout(() => fn(task.id), 260); };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: "0.75rem",
      padding: "0.7rem 0", borderBottom: "1px solid var(--line)",
      opacity: leaving ? 0 : visible ? 1 : 0,
      transform: leaving ? "translateX(10px)" : visible ? "translateX(0)" : "translateX(-6px)",
      transition: "opacity 0.25s ease, transform 0.25s ease",
      maxHeight: leaving ? 0 : 80, overflow: "hidden",
    }}>
      <button onClick={() => leave(onToggle)} style={{
        width: 20, height: 20, borderRadius: "50%",
        border: "1.5px solid " + (completed ? "#b0d4bc" : "var(--border-strong)"),
        background: completed ? "#b0d4bc" : "transparent",
        flexShrink: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
        transition: "all 0.2s", padding: 0,
      }}>
        {completed && <Icon n="check" size={11} color="#fff" sw={2.5} />}
      </button>
      <span style={{
        flex: 1, fontSize: "0.9rem", lineHeight: 1.45,
        color: completed ? "var(--text-faint)" : "var(--text)",
        textDecoration: completed ? "line-through" : "none",
        textDecorationColor: "var(--text-faint)", transition: "color 0.2s", wordBreak: "break-word",
      }}>{task.text}</span>
      <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
        <PriorityDot p={task.priority} />
        {task.dueDate && !completed && (
          <span style={{ fontSize: "0.7rem", color: "var(--text-faint)", fontWeight: 500 }}>{formatShort(task.dueDate)}</span>
        )}
        {completed && (
          <button onClick={() => onRestore(task.id)} title="Restore" style={iconBtnStyle}>
            <Icon n="undo" size={13} color="var(--text-faint)" />
          </button>
        )}
        <button onClick={() => leave(onDelete)} title="Delete" style={iconBtnStyle}>
          <Icon n="trash" size={13} color="var(--text-faint)" />
        </button>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   HABIT STATUS
───────────────────────────────────────────── */
const HABIT_STATUSES = [
  { value: "",           label: "No status",  color: "var(--text-faint)", bg: "var(--surface-2)" },
  { value: "on-track",   label: "On track",   color: "#2e7d52",           bg: "#eaf5ee"          },
  { value: "struggling", label: "Struggling", color: "#b45309",           bg: "#fdf3e3"          },
  { value: "skipped",    label: "Skipped",    color: "#9b2335",           bg: "#fdecea"          },
  { value: "improving",  label: "Improving",  color: "#1565a8",           bg: "#e8f1fb"          },
];
const statusConfig = (val) => HABIT_STATUSES.find((s) => s.value === val) || HABIT_STATUSES[0];

/* ─────────────────────────────────────────────
   HABIT ROW
───────────────────────────────────────────── */
const HabitRow = ({ habit, onToggle, onDelete, onUpdateNote, onUpdateStatus }) => {
  const [expanded, setExpanded] = useState(false);
  const [noteVal,  setNoteVal ] = useState(habit.note || "");
  const sc = statusConfig(habit.status);
  const saveNote = () => onUpdateNote(habit.id, noteVal);

  return (
    <div style={{ borderBottom: "1px solid var(--line)" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.75rem 0" }}>
        <button onClick={() => onToggle(habit.id)} style={{
          width: 20, height: 20, borderRadius: 5,
          border: "1.5px solid " + (habit.done ? "#b0d4bc" : "var(--border-strong)"),
          background: habit.done ? "#b0d4bc" : "transparent",
          flexShrink: 0, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.2s", padding: 0,
        }}>
          {habit.done && <Icon n="check" size={11} color="#fff" sw={2.5} />}
        </button>
        <span style={{
          flex: 1, fontSize: "0.9rem",
          color: habit.done ? "var(--text-faint)" : "var(--text)",
          textDecoration: habit.done ? "line-through" : "none",
          textDecorationColor: "var(--text-faint)", transition: "color 0.2s",
        }}>{habit.title}</span>
        {habit.status && (
          <span style={{ fontSize: "0.67rem", fontWeight: 700, color: sc.color, background: sc.bg, padding: "2px 8px", borderRadius: 99, flexShrink: 0 }}>{sc.label}</span>
        )}
        {habit.streak > 1 && (
          <span style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.72rem", fontWeight: 700, color: "#e0974a", flexShrink: 0 }}>
            <Icon n="flame" size={12} color="#e0974a" />{habit.streak}
          </span>
        )}
        <button onClick={() => setExpanded((e) => !e)} style={{ ...iconBtnStyle, opacity: expanded ? 0.9 : 0.45 }}>
          <Icon n={expanded ? "chevUp" : "chevDown"} size={13} color="var(--text-faint)" />
        </button>
        <button onClick={() => onDelete(habit.id)} style={iconBtnStyle}>
          <Icon n="trash" size={13} color="var(--text-faint)" />
        </button>
      </div>
      <div style={{ overflow: "hidden", maxHeight: expanded ? 320 : 0, opacity: expanded ? 1 : 0, transition: "max-height 0.28s ease, opacity 0.2s ease" }}>
        <div style={{ padding: "0.75rem 1rem 1rem", background: "var(--surface-2)", borderRadius: 10, marginBottom: "0.75rem", marginLeft: "1.75rem" }}>
          <div style={{ marginBottom: "0.75rem" }}>
            <div style={{ fontSize: "0.67rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.5rem" }}>Status</div>
            <div style={{ display: "flex", gap: "0.375rem", flexWrap: "wrap" }}>
              {HABIT_STATUSES.filter((s) => s.value).map((s) => (
                <button key={s.value} onClick={() => onUpdateStatus(habit.id, habit.status === s.value ? "" : s.value)} style={{
                  fontSize: "0.72rem", fontWeight: 700, padding: "3px 10px", borderRadius: 99,
                  border: "1.5px solid " + (habit.status === s.value ? s.color : "transparent"),
                  background: habit.status === s.value ? s.bg : "var(--surface)",
                  color: habit.status === s.value ? s.color : "var(--text-muted)",
                  cursor: "pointer", transition: "all 0.15s", fontFamily: "inherit",
                }}>{s.label}</button>
              ))}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.67rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.5rem" }}>Notes</div>
            <textarea value={noteVal} onChange={(e) => setNoteVal(e.target.value)} onBlur={saveNote}
              placeholder="How is this going? Any observations, blockers, or reflections…"
              rows={3} style={{ ...inlineInput, resize: "vertical", minHeight: 70, fontSize: "0.83rem", lineHeight: 1.55 }} />
            {habit.note !== noteVal && (
              <button onClick={saveNote} style={{ ...primaryBtn, marginTop: "0.5rem", fontSize: "0.75rem", padding: "0.375rem 0.875rem" }}>Save note</button>
            )}
            {habit.note && habit.note === noteVal && (
              <div style={{ fontSize: "0.7rem", color: "var(--text-faint)", marginTop: "0.375rem" }}>Last note saved ✓</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   EVENT ROW
───────────────────────────────────────────── */
const EventRow = ({ event, onDelete, showDate }) => (
  <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem", padding: "0.7rem 0", borderBottom: "1px solid var(--line)" }}>
    <span style={{ color: "var(--accent)", marginTop: 2 }}><Icon n="clock" size={14} /></span>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: "0.9rem", color: "var(--text)", fontWeight: 500 }}>{event.title}</div>
      <div style={{ fontSize: "0.73rem", color: "var(--text-faint)", marginTop: 2 }}>
        {showDate && <span style={{ fontWeight: 600, marginRight: 4 }}>{formatShort(event.date)}</span>}
        {event.time}{event.time && event.notes ? " · " : ""}{event.notes}
      </div>
    </div>
    <button onClick={() => onDelete(event.id)} style={iconBtnStyle}>
      <Icon n="trash" size={13} color="var(--text-faint)" />
    </button>
  </div>
);

/* ─────────────────────────────────────────────
   COLLAPSIBLE SECTION
───────────────────────────────────────────── */
const Section = ({ label, badge, accent, defaultOpen = true, children }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ marginBottom: "1.75rem" }}>
      <button onClick={() => setOpen((o) => !o)} style={{
        display: "flex", alignItems: "center", gap: "0.5rem",
        width: "100%", background: "none", border: "none",
        cursor: "pointer", padding: "0.3rem 0", marginBottom: open ? "0.125rem" : 0,
      }}>
        <span style={{ fontSize: "0.67rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: accent || "var(--text-faint)" }}>{label}</span>
        {badge !== undefined && (
          <span style={{ fontSize: "0.63rem", fontWeight: 600, color: "var(--text-faint)", background: "var(--surface-2)", borderRadius: 99, padding: "1px 7px", lineHeight: 1.7 }}>{badge}</span>
        )}
        <span style={{ marginLeft: "auto", color: "var(--text-faint)", transition: "transform 0.2s", transform: open ? "none" : "rotate(-90deg)" }}>
          <Icon n="chevDown" size={12} />
        </span>
      </button>
      <div style={{ overflow: "hidden", maxHeight: open ? 9999 : 0, opacity: open ? 1 : 0, transition: "max-height 0.3s ease, opacity 0.2s ease" }}>
        {children}
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   TIME + DATE OPTIONS
───────────────────────────────────────────── */
const TIME_OPTIONS = [
  "6:00 AM","6:30 AM","7:00 AM","7:30 AM","8:00 AM","8:30 AM",
  "9:00 AM","9:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM",
  "12:00 PM","12:30 PM","1:00 PM","1:30 PM","2:00 PM","2:30 PM",
  "3:00 PM","3:30 PM","4:00 PM","4:30 PM","5:00 PM","5:30 PM",
  "6:00 PM","6:30 PM","7:00 PM","7:30 PM","8:00 PM","8:30 PM",
  "9:00 PM","10:00 PM","11:00 PM",
];
const buildDateOptions = () => {
  const opts = [], d = new Date();
  for (let i = 0; i < 60; i++) {
    const key   = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const label = i === 0 ? "Today" : i === 1 ? "Tomorrow"
      : d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
    opts.push({ key, label });
    d.setDate(d.getDate() + 1);
  }
  return opts;
};
const DATE_OPTIONS = buildDateOptions();

/* ─────────────────────────────────────────────
   INLINE EVENT FORM
───────────────────────────────────────────── */
const InlineEventForm = ({ selectedDate, onSave, onCancel }) => {
  const [title, setTitle] = useState("");
  const [time,  setTime ] = useState("");
  const [notes, setNotes] = useState("");
  const [date,  setDate ] = useState(selectedDate);
  const ref = useRef();
  useEffect(() => ref.current?.focus(), []);
  const commit = () => { if (title.trim()) onSave({ title: title.trim(), date, time, notes }); };
  return (
    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 10, padding: "1rem", marginTop: "0.5rem", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
      <input ref={ref} value={title} onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") onCancel(); }}
        placeholder="Event title…" style={{ ...inlineInput, marginBottom: "0.75rem" }} />
      <div style={{ display: "flex", gap: "0.75rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
        <select value={date} onChange={(e) => setDate(e.target.value)} style={{ ...inlineSelect, flex: "1 1 140px" }}>
          {DATE_OPTIONS.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
        <select value={time} onChange={(e) => setTime(e.target.value)} style={{ ...inlineSelect, flex: "1 1 120px" }}>
          <option value="">No time</option>
          {TIME_OPTIONS.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <input value={notes} onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes (optional)…" style={{ ...inlineInput, marginBottom: "1rem" }} />
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button onClick={commit} style={primaryBtn}>Save event</button>
        <button onClick={onCancel} style={ghostBtn}>Cancel</button>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   INLINE HABIT INPUT
───────────────────────────────────────────── */
const InlineHabitInput = ({ onAdd, onCancel }) => {
  const [val, setVal] = useState("");
  const ref = useRef();
  useEffect(() => ref.current?.focus(), []);
  const commit = () => { if (val.trim()) onAdd(val.trim()); };
  return (
    <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem", alignItems: "center" }}>
      <input ref={ref} value={val} onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") onCancel(); }}
        placeholder="New habit…" style={{ ...inlineInput, flex: 1 }} />
      <button onClick={commit} style={primaryBtn}>Add</button>
      <button onClick={onCancel} style={ghostBtn}>✕</button>
    </div>
  );
};

/* ─────────────────────────────────────────────
   QUICK-ADD
───────────────────────────────────────────── */
const QuickAdd = ({ onAdd, autoFocus }) => {
  const [val, setVal] = useState("");
  const ref = useRef();
  const commit = () => {
    if (!val.trim()) return;
    const { text, priority, dueDate } = parseQuickTask(val);
    if (!text) return;
    onAdd({ text, priority, dueDate });
    setVal("");
    ref.current?.focus();
  };
  return (
    <div style={{ marginBottom: "0.375rem" }}>
      <input ref={ref} autoFocus={autoFocus} value={val}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        placeholder="Type a task and press Enter…"
        style={{
          width: "100%", border: "none", borderBottom: "2px solid var(--accent-muted)",
          padding: "0.625rem 0", fontSize: "1rem", color: "var(--text)",
          background: "transparent", outline: "none", fontFamily: "inherit",
          boxSizing: "border-box", transition: "border-color 0.2s", caretColor: "var(--accent)",
        }}
        onFocus={(e) => (e.target.style.borderBottomColor = "var(--accent)")}
        onBlur={(e)  => (e.target.style.borderBottomColor = "var(--accent-muted)")}
      />
    </div>
  );
};

const SyntaxHints = () => (
  <div style={{ fontSize: "0.68rem", color: "var(--text-faint)", marginTop: "0.5rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
    {["!high", "!med", "!low", "#today", "#tomorrow"].map((t) => (
      <code key={t} style={{ background: "var(--surface-2)", padding: "1px 6px", borderRadius: 4, fontSize: "0.67rem", color: "var(--text-muted)", fontFamily: "monospace" }}>{t}</code>
    ))}
  </div>
);

/* ─────────────────────────────────────────────
   LIVE CLOCK
───────────────────────────────────────────── */
const LiveClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const h    = time.getHours();
  const m    = pad(time.getMinutes());
  const s    = pad(time.getSeconds());
  const ampm = h >= 12 ? "PM" : "AM";
  const h12  = h % 12 || 12;
  return (
    <div style={{ textAlign: "right" }}>
      <div style={{ fontFamily: "'Lora', serif", fontSize: "2rem", fontWeight: 700, color: "var(--text)", lineHeight: 1, letterSpacing: "-0.02em" }}>
        {h12}:{m}
        <span style={{ fontSize: "1.1rem", opacity: 0.5, marginLeft: 2 }}>{s}</span>
      </div>
      <div style={{ fontSize: "0.65rem", fontWeight: 700, color: "var(--text-faint)", letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>{ampm}</div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   DASHBOARD
───────────────────────────────────────────── */
const Dashboard = ({
  tasks, habits, events,
  onToggleTask, onDeleteTask, onAddTask, onRestoreTask,
  onToggleHabit, onDeleteHabit, onAddHabit, onUpdateHabitNote, onUpdateHabitStatus,
  onDeleteEvent,
}) => {
  const [showHabitInput, setShowHabitInput] = useState(false);

  const activeTasks = tasks.filter((t) => !t.done);
  const doneTasks   = tasks.filter((t) =>  t.done);
  const doneHabits  = habits.filter((h) => h.done);
  // Progress: denominator = all tasks ever added + all habits.
  // Numerator = done tasks + done habits.
  // Never divides by zero. Shows 0% until something is actually completed.
  const totalAll = tasks.length + habits.length;
  const doneAll  = doneTasks.length + doneHabits.length;
  const pct      = totalAll === 0 ? 0 : Math.round((doneAll / totalAll) * 100);

  const { weekday, month, day } = formatLongDate(new Date());

  // Month events
  const now        = new Date();
  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const monthStart = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-01`;
  const lastDay    = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthEnd   = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(lastDay)}`;
  const monthEvents = events
    .filter((e) => e.date >= monthStart && e.date <= monthEnd)
    .sort((a, b) => a.date !== b.date ? a.date.localeCompare(b.date) : a.time.localeCompare(b.time));

  return (
    <div>
      {/* Date + Clock */}
      <div style={{ marginBottom: "2.25rem" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.3rem" }}>{weekday}</div>
            <h1 style={{ fontFamily: "'Lora', serif", fontSize: "2.2rem", fontWeight: 700, color: "var(--text)", margin: 0, lineHeight: 1.05 }}>{month} {day}</h1>
          </div>
          <LiveClock />
        </div>

        {/* Progress — only shown when tasks or habits exist */}
        {totalAll > 0 && (
          <div style={{ marginTop: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <span style={{ fontSize: "0.67rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--text-faint)" }}>
                {doneAll} of {totalAll} done
              </span>
              <span style={{ fontSize: "0.82rem", fontWeight: 700, fontFamily: "'Lora', serif", color: pct === 100 ? "#52b47a" : "var(--accent)" }}>
                {pct}%
              </span>
            </div>
            <div style={{ height: 4, background: "var(--line)", borderRadius: 99, overflow: "hidden" }}>
              <div style={{ height: "100%", width: pct + "%", background: pct === 100 ? "#52b47a" : "var(--accent)", borderRadius: 99, transition: "width 0.5s ease" }} />
            </div>
          </div>
        )}
      </div>

      {/* Quick Add */}
      <div style={{ marginBottom: "2.25rem" }}>
        <QuickAdd onAdd={onAddTask} autoFocus />
        <SyntaxHints />
      </div>

      {/* Tasks */}
      <Section label="Tasks" badge={activeTasks.length} defaultOpen>
        {activeTasks.length === 0
          ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0 0.25rem", margin: 0 }}>Nothing active — type above to add a task.</p>
          : activeTasks.map((t) => <TaskRow key={t.id} task={t} onToggle={onToggleTask} onDelete={onDeleteTask} onRestore={onRestoreTask} completed={false} />)
        }
      </Section>

      {doneTasks.length > 0 && (
        <Section label="Completed" badge={doneTasks.length} defaultOpen={false}>
          {doneTasks.map((t) => <TaskRow key={t.id} task={t} onToggle={onToggleTask} onDelete={onDeleteTask} onRestore={onRestoreTask} completed />)}
        </Section>
      )}

      {/* This month's events */}
      <Section label={MONTH_NAMES[now.getMonth()] + " Events"} badge={monthEvents.length} accent="var(--accent)" defaultOpen>
        {monthEvents.length === 0
          ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0 0.25rem", margin: 0 }}>No events this month — add them in Calendar.</p>
          : monthEvents.map((e) => <EventRow key={e.id} event={e} onDelete={onDeleteEvent} showDate />)
        }
      </Section>

      {/* Habits */}
      <Section label="Daily Habits" badge={doneHabits.length + "/" + habits.length} defaultOpen>
        {habits.map((h) => (
          <HabitRow key={h.id} habit={h}
            onToggle={onToggleHabit} onDelete={onDeleteHabit}
            onUpdateNote={onUpdateHabitNote} onUpdateStatus={onUpdateHabitStatus}
          />
        ))}
        {habits.length === 0 && !showHabitInput && (
          <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0 0.25rem", margin: 0 }}>
            No habits yet.{" "}
            <button onClick={() => setShowHabitInput(true)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 600, fontSize: "0.875rem", padding: 0 }}>
              Add your first one
            </button>
          </p>
        )}
        {!showHabitInput && habits.length > 0 && (
          <button onClick={() => setShowHabitInput(true)} style={{ ...ghostBtn, marginTop: "0.625rem", fontSize: "0.78rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <Icon n="plus" size={12} /> Add habit
          </button>
        )}
        {showHabitInput && (
          <InlineHabitInput onAdd={(t) => { onAddHabit(t); setShowHabitInput(false); }} onCancel={() => setShowHabitInput(false)} />
        )}
      </Section>
    </div>
  );
};

/* ─────────────────────────────────────────────
   TASKS VIEW
───────────────────────────────────────────── */
const TasksView = ({ tasks, onToggle, onDelete, onRestore, onAdd }) => {
  const active = tasks.filter((t) => !t.done);
  const done   = tasks.filter((t) => t.done);
  return (
    <div>
      <div style={{ marginBottom: "2rem" }}>
        <div style={eyebrow}>All tasks</div>
        <h1 style={heading}>Tasks</h1>
      </div>
      <div style={{ marginBottom: "2.25rem" }}>
        <QuickAdd onAdd={onAdd} autoFocus />
        <SyntaxHints />
      </div>
      <Section label="Active" badge={active.length} defaultOpen>
        {active.length === 0
          ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0", margin: 0 }}>All clear.</p>
          : active.map((t) => <TaskRow key={t.id} task={t} onToggle={onToggle} onDelete={onDelete} onRestore={onRestore} completed={false} />)
        }
      </Section>
      <Section label="Completed" badge={done.length} defaultOpen={false}>
        {done.length === 0
          ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0", margin: 0 }}>Nothing here yet.</p>
          : done.map((t) => <TaskRow key={t.id} task={t} onToggle={onToggle} onDelete={onDelete} onRestore={onRestore} completed />)
        }
      </Section>
    </div>
  );
};

/* ─────────────────────────────────────────────
   HABITS VIEW
───────────────────────────────────────────── */
const HabitsView = ({ habits, onToggle, onDelete, onAdd, onUpdateNote, onUpdateStatus }) => {
  const [showInput, setShowInput] = useState(false);
  const doneCount = habits.filter((h) => h.done).length;
  const pct       = habits.length === 0 ? 0 : Math.round((doneCount / habits.length) * 100);
  const byStatus  = HABIT_STATUSES.filter((s) => s.value)
    .map((s) => ({ ...s, items: habits.filter((h) => h.status === s.value) }))
    .filter((g) => g.items.length > 0);

  return (
    <div>
      <div style={{ marginBottom: "2rem" }}>
        <div style={eyebrow}>Recurring</div>
        <h1 style={heading}>Daily Habits</h1>
      </div>

      {habits.length > 0 && (
        <div style={{ background: "var(--surface)", borderRadius: 12, border: "1px solid var(--border)", padding: "1.25rem 1.5rem", marginBottom: "2rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "0.75rem" }}>
            <div>
              <div style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.25rem" }}>Today's progress</div>
              <div style={{ fontFamily: "'Lora', serif", fontSize: "1.5rem", fontWeight: 700, color: pct === 100 ? "#52b47a" : "var(--text)", lineHeight: 1 }}>{doneCount} / {habits.length}</div>
            </div>
            <div style={{ fontSize: "1.75rem", fontWeight: 700, fontFamily: "'Lora', serif", color: pct === 100 ? "#52b47a" : "var(--accent)" }}>{pct}%</div>
          </div>
          <div style={{ height: 4, background: "var(--line)", borderRadius: 99, overflow: "hidden" }}>
            <div style={{ height: "100%", width: pct + "%", background: pct === 100 ? "#52b47a" : "var(--accent)", borderRadius: 99, transition: "width 0.6s ease" }} />
          </div>
          {byStatus.length > 0 && (
            <div style={{ marginTop: "1rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              {byStatus.map((g) => (
                <span key={g.value} style={{ fontSize: "0.7rem", fontWeight: 700, color: g.color, background: g.bg, padding: "3px 10px", borderRadius: 99 }}>
                  {g.items.length} {g.label}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <Section label="All Habits" badge={habits.length} defaultOpen>
        {habits.length === 0 && !showInput && (
          <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", padding: "0.75rem 0", margin: 0 }}>
            No habits yet.{" "}
            <button onClick={() => setShowInput(true)} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--accent)", fontWeight: 600, fontSize: "0.875rem", padding: 0 }}>
              Add your first one
            </button>
          </p>
        )}
        {habits.map((h) => (
          <HabitRow key={h.id} habit={h} onToggle={onToggle} onDelete={onDelete} onUpdateNote={onUpdateNote} onUpdateStatus={onUpdateStatus} />
        ))}
        {!showInput && habits.length > 0 && (
          <button onClick={() => setShowInput(true)} style={{ ...ghostBtn, marginTop: "0.75rem", fontSize: "0.78rem", display: "flex", alignItems: "center", gap: "0.35rem" }}>
            <Icon n="plus" size={12} /> Add habit
          </button>
        )}
        {showInput && (
          <InlineHabitInput onAdd={(t) => { onAdd(t); setShowInput(false); }} onCancel={() => setShowInput(false)} />
        )}
      </Section>

      {habits.some((h) => h.note) && (
        <Section label="Notes & Reflections" defaultOpen={false}>
          {habits.filter((h) => h.note).map((h) => {
            const sc = statusConfig(h.status);
            return (
              <div key={h.id} style={{ padding: "0.875rem 0", borderBottom: "1px solid var(--line)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.375rem" }}>
                  <span style={{ fontSize: "0.875rem", fontWeight: 600, color: "var(--text)" }}>{h.title}</span>
                  {h.status && <span style={{ fontSize: "0.65rem", fontWeight: 700, color: sc.color, background: sc.bg, padding: "1px 7px", borderRadius: 99 }}>{sc.label}</span>}
                  {h.streak > 1 && (
                    <span style={{ display: "flex", alignItems: "center", gap: 2, fontSize: "0.7rem", fontWeight: 700, color: "#e0974a" }}>
                      <Icon n="flame" size={11} color="#e0974a" />{h.streak}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: "0.83rem", color: "var(--text-muted)", lineHeight: 1.6, margin: 0, fontStyle: "italic" }}>"{h.note}"</p>
              </div>
            );
          })}
        </Section>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   CALENDAR VIEW
───────────────────────────────────────────── */
const CalendarView = ({ events, onAdd, onDelete }) => {
  const now = new Date();
  const [year,     setYear    ] = useState(now.getFullYear());
  const [month,    setMonth   ] = useState(now.getMonth());
  const [sel,      setSel     ] = useState(todayKey());
  const [showForm, setShowForm] = useState(false);

  const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  const DAY_LABELS  = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const firstDay    = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cellKey     = (d) => `${year}-${pad(month + 1)}-${pad(d)}`;
  const monthStart  = `${year}-${pad(month + 1)}-01`;
  const monthEnd    = `${year}-${pad(month + 1)}-${pad(daysInMonth)}`;
  const monthEvents = events.filter((e) => e.date >= monthStart && e.date <= monthEnd)
    .sort((a, b) => a.date !== b.date ? a.date.localeCompare(b.date) : a.time.localeCompare(b.time));
  const selEvents   = events.filter((e) => e.date === sel).sort((a, b) => a.time.localeCompare(b.time));
  const eventsByDate = monthEvents.reduce((acc, ev) => { if (!acc[ev.date]) acc[ev.date] = []; acc[ev.date].push(ev); return acc; }, {});

  const prevM = () => { if (month === 0) { setMonth(11); setYear((y) => y - 1); } else setMonth((m) => m - 1); };
  const nextM = () => { if (month === 11) { setMonth(0); setYear((y) => y + 1); } else setMonth((m) => m + 1); };

  return (
    <div>
      <div style={{ marginBottom: "2rem" }}>
        <div style={eyebrow}>Schedule</div>
        <h1 style={heading}>Calendar</h1>
      </div>

      {/* Grid */}
      <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", borderBottom: "1px solid var(--line)" }}>
          <button onClick={prevM} style={navBtnStyle}><Icon n="chevLeft" size={18} /></button>
          <span style={{ fontFamily: "'Lora', serif", fontSize: "1rem", fontWeight: 600, color: "var(--text)" }}>{MONTH_NAMES[month]} {year}</span>
          <button onClick={nextM} style={navBtnStyle}><Icon n="chevRight" size={18} /></button>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", borderBottom: "1px solid var(--line)" }}>
          {DAY_LABELS.map((d) => (
            <div key={d} style={{ textAlign: "center", padding: "0.5rem 0", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--text-faint)" }}>{d}</div>
          ))}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)" }}>
          {Array(firstDay).fill(null).map((_, i) => <div key={"e" + i} />)}
          {Array(daysInMonth).fill(null).map((_, i) => {
            const d = i + 1, key = cellKey(d);
            const isToday = key === todayKey(), isSel = key === sel;
            const dayEvs  = events.filter((e) => e.date === key).sort((a, b) => a.time.localeCompare(b.time));
            return (
              <div key={d} onClick={() => { setSel(key); setShowForm(false); }} style={{
                display: "flex", flexDirection: "column", alignItems: "stretch",
                padding: "0.5rem 0.3rem 0.4rem", cursor: "pointer", minHeight: 68,
                background: isSel ? "var(--text)" : isToday ? "#fdf8f3" : "transparent",
                borderRight: "1px solid var(--line)", borderBottom: "1px solid var(--line)",
                transition: "background 0.15s", boxSizing: "border-box",
              }}>
                <span style={{ display: "block", textAlign: "center", fontSize: "0.82rem", fontWeight: isToday || isSel ? 700 : 400, color: isSel ? "var(--bg)" : isToday ? "var(--accent)" : "var(--text)", marginBottom: "0.3rem" }}>{d}</span>
                {dayEvs.slice(0, 2).map((ev) => (
                  <div key={ev.id} style={{ fontSize: "0.6rem", fontWeight: 600, lineHeight: 1.3, background: isSel ? "rgba(255,255,255,0.18)" : "var(--accent-muted)", color: isSel ? "rgba(255,255,255,0.9)" : "var(--accent)", borderRadius: 4, padding: "1px 4px", marginBottom: 2, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                    {ev.time ? ev.time + " " : ""}{ev.title}
                  </div>
                ))}
                {dayEvs.length > 2 && <div style={{ fontSize: "0.58rem", color: isSel ? "rgba(255,255,255,0.6)" : "var(--text-faint)", textAlign: "center", marginTop: 1 }}>+{dayEvs.length - 2} more</div>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day */}
      <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden", marginBottom: "1.5rem" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", borderBottom: "1px solid var(--line)" }}>
          <div>
            <span style={{ fontFamily: "'Lora', serif", fontSize: "0.95rem", fontWeight: 600, color: "var(--text)" }}>{formatFull(sel)}</span>
            {sel === todayKey() && <span style={{ marginLeft: "0.5rem", fontSize: "0.65rem", fontWeight: 700, color: "var(--accent)", background: "#fdf3e8", padding: "2px 7px", borderRadius: 99 }}>Today</span>}
          </div>
          <button onClick={() => setShowForm((f) => !f)} style={{ ...navBtnStyle, color: "var(--accent)" }}>
            <Icon n={showForm ? "x" : "plus"} size={18} />
          </button>
        </div>
        <div style={{ padding: "0.75rem 1.25rem" }}>
          {showForm && <InlineEventForm selectedDate={sel} onSave={(ev) => { onAdd(ev); setShowForm(false); }} onCancel={() => setShowForm(false)} />}
          {selEvents.length === 0 && !showForm
            ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", textAlign: "center", padding: "1rem 0", margin: 0 }}>No events — click + to add one.</p>
            : selEvents.map((e) => <EventRow key={e.id} event={e} onDelete={onDelete} />)
          }
        </div>
      </div>

      {/* Full month list */}
      <div style={{ background: "var(--surface)", borderRadius: 14, border: "1px solid var(--border)", overflow: "hidden" }}>
        <div style={{ padding: "1rem 1.25rem", borderBottom: "1px solid var(--line)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <span style={{ fontFamily: "'Lora', serif", fontSize: "0.95rem", fontWeight: 600, color: "var(--text)" }}>All events in {MONTH_NAMES[month]}</span>
          <span style={{ fontSize: "0.72rem", color: "var(--text-faint)", fontWeight: 600 }}>{monthEvents.length} event{monthEvents.length !== 1 ? "s" : ""}</span>
        </div>
        {monthEvents.length === 0
          ? <p style={{ color: "var(--text-faint)", fontSize: "0.875rem", textAlign: "center", padding: "1.5rem", margin: 0 }}>No events this month. Click a date to add one.</p>
          : (
            <div style={{ padding: "0.5rem 0" }}>
              {Object.entries(eventsByDate).sort(([a], [b]) => a.localeCompare(b)).map(([date, evs]) => {
                const isPast = date < todayKey(), isToday = date === todayKey(), isSel = date === sel;
                const [dy, dm, dd] = date.split("-").map(Number);
                const DOW = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][new Date(dy, dm - 1, dd).getDay()];
                return (
                  <div key={date} onClick={() => setSel(date)} style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.6rem 1.25rem", background: isSel ? "var(--surface-2)" : "transparent", cursor: "pointer", transition: "background 0.15s", borderTop: "1px solid var(--line)" }}>
                    <div style={{ width: 36, height: 36, borderRadius: 9, flexShrink: 0, background: isToday ? "var(--accent)" : isSel ? "var(--text)" : "var(--surface-2)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ fontSize: "0.58rem", fontWeight: 700, textTransform: "uppercase", color: isToday || isSel ? "rgba(255,255,255,0.7)" : "var(--text-faint)", lineHeight: 1.2 }}>{DOW}</span>
                      <span style={{ fontSize: "0.85rem", fontWeight: 700, color: isToday || isSel ? "#fff" : "var(--text)", lineHeight: 1.1 }}>{dd}</span>
                    </div>
                    <div style={{ flex: 1 }}>
                      {evs.map((ev, idx) => (
                        <div key={ev.id} style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: idx < evs.length - 1 ? "0.375rem" : 0 }}>
                          <div style={{ width: 3, height: 3, borderRadius: "50%", flexShrink: 0, background: isPast ? "var(--border-strong)" : "var(--accent)" }} />
                          <span style={{ fontSize: "0.875rem", fontWeight: 500, color: isPast ? "var(--text-faint)" : "var(--text)" }}>{ev.title}</span>
                          {ev.time && <span style={{ fontSize: "0.72rem", color: "var(--text-faint)", marginLeft: "auto", flexShrink: 0 }}>{ev.time}</span>}
                          <button onClick={(e) => { e.stopPropagation(); onDelete(ev.id); }} style={{ ...iconBtnStyle, marginLeft: ev.time ? 0 : "auto" }}>
                            <Icon n="trash" size={12} color="var(--text-faint)" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        }
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   NOTE CARD
───────────────────────────────────────────── */
const NOTE_COLORS = [
  { bg: "#ffffff", label: "White"  },
  { bg: "#fdf8f0", label: "Warm"   },
  { bg: "#f0f7ee", label: "Mint"   },
  { bg: "#eef3fb", label: "Sky"    },
  { bg: "#fdf0f5", label: "Rose"   },
  { bg: "#f5f0fd", label: "Lavender" },
];

const NoteCard = ({ note, editing, onEdit, onClose, onUpdate, onDelete, onPin }) => {
  const [titleVal, setTitleVal] = useState(note.title);
  const [bodyVal,  setBodyVal ] = useState(note.body || "");
  const titleRef = useRef();

  useEffect(() => { if (editing) titleRef.current?.focus(); }, [editing]);
  useEffect(() => { setTitleVal(note.title); }, [note.title]);
  useEffect(() => { setBodyVal(note.body || ""); }, [note.body]);

  const save = () => {
    if (!titleVal.trim()) return;
    onUpdate(note.id, { title: titleVal.trim(), body: bodyVal });
    onClose();
  };

  if (editing) {
    return (
      <div style={{ background: note.color || "#fff", border: "1.5px solid var(--accent)", borderRadius: 14, padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.75rem", boxShadow: "0 4px 24px rgba(0,0,0,0.1)", gridColumn: "span 1" }}>
        <input ref={titleRef} value={titleVal} onChange={(e) => setTitleVal(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") { save(); } }}
          style={{ ...inlineInput, fontWeight: 600, fontSize: "0.95rem", background: "transparent", border: "none", borderBottom: "1px solid var(--border)", borderRadius: 0, padding: "0.25rem 0" }} />
        <textarea value={bodyVal} onChange={(e) => setBodyVal(e.target.value)}
          placeholder="Write your note…" rows={6}
          style={{ ...inlineInput, background: "transparent", resize: "vertical", minHeight: 120, lineHeight: 1.65, fontSize: "0.875rem" }} />
        <div style={{ display: "flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.67rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--text-faint)", marginRight: "0.25rem" }}>Color</span>
          {NOTE_COLORS.map((c) => (
            <button key={c.bg} onClick={() => onUpdate(note.id, { color: c.bg })} title={c.label} style={{
              width: 18, height: 18, borderRadius: "50%",
              border: (note.color || "#ffffff") === c.bg ? "2.5px solid var(--accent)" : "1.5px solid var(--border)",
              background: c.bg, cursor: "pointer", padding: 0, flexShrink: 0,
            }} />
          ))}
        </div>
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <button onClick={save} style={primaryBtn}>Save</button>
          <button onClick={onClose} style={ghostBtn}>Cancel</button>
        </div>
      </div>
    );
  }

  const preview = (bodyVal).split("\n").filter(Boolean).slice(0, 5).join("\n");

  return (
    <div onClick={onEdit} style={{
      background: note.color || "#fff", border: "1px solid var(--border)", borderRadius: 14,
      padding: "1.25rem", cursor: "pointer", position: "relative",
      transition: "box-shadow 0.15s, transform 0.15s",
      boxShadow: note.pinned ? "0 0 0 2px var(--accent)" : "0 1px 4px rgba(0,0,0,0.05)",
    }}>
      {note.pinned && (
        <span style={{ position: "absolute", top: "0.75rem", right: "0.75rem" }}>
          <Icon n="pin" size={12} color="var(--accent)" />
        </span>
      )}
      <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "var(--text)", marginBottom: preview ? "0.5rem" : 0, paddingRight: note.pinned ? "1.5rem" : 0, lineHeight: 1.4 }}>
        {note.title}
      </div>
      {preview && (
        <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", lineHeight: 1.6, whiteSpace: "pre-wrap", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical" }}>
          {preview}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", marginTop: "0.875rem" }} onClick={(e) => e.stopPropagation()}>
        <span style={{ fontSize: "0.65rem", color: "var(--text-faint)", flex: 1 }}>
          {new Date(note.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
        </span>
        <button onClick={() => onPin(note.id)} title={note.pinned ? "Unpin" : "Pin"} style={{ ...iconBtnStyle, opacity: note.pinned ? 0.85 : 0.4 }}>
          <Icon n="pin" size={13} color="var(--accent)" />
        </button>
        <button onClick={() => onDelete(note.id)} style={iconBtnStyle}>
          <Icon n="trash" size={13} color="var(--text-faint)" />
        </button>
      </div>
    </div>
  );
};

/* ─────────────────────────────────────────────
   NOTES VIEW
───────────────────────────────────────────── */
const NotesView = ({ notes, onAdd, onUpdate, onDelete, onPin }) => {
  const [newTitle,  setNewTitle ] = useState("");
  const [showNew,   setShowNew  ] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const newRef = useRef();

  useEffect(() => { if (showNew) newRef.current?.focus(); }, [showNew]);

  const createNote = () => {
    if (!newTitle.trim()) return;
    onAdd({ title: newTitle.trim(), body: "", color: "#ffffff", pinned: false, createdAt: Date.now() });
    setNewTitle("");
    setShowNew(false);
  };

  const pinned   = notes.filter((n) => n.pinned).sort((a, b) => b.createdAt - a.createdAt);
  const unpinned = notes.filter((n) => !n.pinned).sort((a, b) => b.createdAt - a.createdAt);
  const sorted   = [...pinned, ...unpinned];

  return (
    <div>
      <div style={{ marginBottom: "2rem", display: "flex", alignItems: "flex-end", justifyContent: "space-between", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <div style={eyebrow}>Personal</div>
          <h1 style={heading}>Notes</h1>
        </div>
        <button onClick={() => { setShowNew((s) => !s); }} style={{ ...primaryBtn, display: "flex", alignItems: "center", gap: "0.4rem" }}>
          <Icon n={showNew ? "x" : "plus"} size={13} color="var(--bg)" />
          {showNew ? "Cancel" : "New note"}
        </button>
      </div>

      {showNew && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12, padding: "1.25rem", marginBottom: "1.5rem", boxShadow: "0 4px 20px rgba(0,0,0,0.06)" }}>
          <input ref={newRef} value={newTitle} onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") createNote(); if (e.key === "Escape") setShowNew(false); }}
            placeholder="Note title…"
            style={{ ...inlineInput, marginBottom: "0.75rem", fontSize: "1rem", fontWeight: 500 }} />
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button onClick={createNote} style={primaryBtn}>Create</button>
            <button onClick={() => setShowNew(false)} style={ghostBtn}>Cancel</button>
          </div>
        </div>
      )}

      {sorted.length === 0 && !showNew && (
        <div style={{ textAlign: "center", padding: "4rem 1rem" }}>
          <div style={{ fontSize: "3rem", marginBottom: "0.75rem", opacity: 0.25 }}>📝</div>
          <div style={{ fontSize: "0.9rem", color: "var(--text-faint)", marginBottom: "1.25rem" }}>No notes yet.</div>
          <button onClick={() => setShowNew(true)} style={{ ...ghostBtn, display: "inline-flex", alignItems: "center", gap: "0.4rem" }}>
            <Icon n="plus" size={13} /> Create your first note
          </button>
        </div>
      )}

      {pinned.length > 0 && (
        <div style={{ marginBottom: "0.5rem" }}>
          <div style={{ fontSize: "0.63rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
            <Icon n="pin" size={10} color="var(--text-faint)" /> Pinned
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem", marginBottom: "1.5rem" }}>
            {pinned.map((note) => (
              <NoteCard key={note.id} note={note} editing={editingId === note.id}
                onEdit={() => setEditingId(note.id)} onClose={() => setEditingId(null)}
                onUpdate={onUpdate} onDelete={onDelete} onPin={onPin} />
            ))}
          </div>
        </div>
      )}

      {unpinned.length > 0 && (
        <div>
          {pinned.length > 0 && (
            <div style={{ fontSize: "0.63rem", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--text-faint)", marginBottom: "0.75rem" }}>All notes</div>
          )}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "1rem" }}>
            {unpinned.map((note) => (
              <NoteCard key={note.id} note={note} editing={editingId === note.id}
                onEdit={() => setEditingId(note.id)} onClose={() => setEditingId(null)}
                onUpdate={onUpdate} onDelete={onDelete} onPin={onPin} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   NAVIGATION
───────────────────────────────────────────── */
const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "home"     },
  { id: "tasks",     label: "Tasks",     icon: "tasks"    },
  { id: "habits",    label: "Habits",    icon: "repeat"   },
  { id: "calendar",  label: "Calendar",  icon: "calendar" },
  { id: "notes",     label: "Notes",     icon: "note"     },
];

/* ─────────────────────────────────────────────
   ROOT APP
───────────────────────────────────────────── */
export default function App() {
  const [tasks,     setTasks    ] = useState(() => load("dp4_tasks",   []));
  const [habits,    setHabits   ] = useState(() => load("dp4_habits",  []));
  const [events,    setEvents   ] = useState(() => load("dp4_events",  []));
  const [notes,     setNotes    ] = useState(() => load("dp4_notes",   []));
  const [habitDate, setHabitDate] = useState(() => load("dp4_hdate",   todayKey()));
  const [view,      setView     ] = useState("dashboard");

  useEffect(() => save("dp4_tasks",  tasks),  [tasks]);
  useEffect(() => save("dp4_events", events), [events]);
  useEffect(() => save("dp4_notes",  notes),  [notes]);
  useEffect(() => { save("dp4_habits", habits); save("dp4_hdate", habitDate); }, [habits, habitDate]);

  useEffect(() => {
    const today = todayKey();
    if (habitDate !== today) {
      setHabits((hs) => hs.map((h) => ({ ...h, streak: h.done ? (h.streak || 0) + 1 : 0, done: false })));
      setHabitDate(today);
    }
  }, [habitDate]);

  const addTask     = (f)  => setTasks((ts) => [{ ...f, id: uid(), done: false, createdAt: Date.now() }, ...ts]);
  const toggleTask  = (id) => setTasks((ts) => ts.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const deleteTask  = (id) => setTasks((ts) => ts.filter((t) => t.id !== id));
  const restoreTask = (id) => setTasks((ts) => ts.map((t) => t.id === id ? { ...t, done: false } : t));

  const addHabit          = (title)      => setHabits((hs) => [...hs, { id: uid(), title, done: false, streak: 0, note: "", status: "" }]);
  const toggleHabit       = (id)         => setHabits((hs) => hs.map((h) => h.id === id ? { ...h, done: !h.done } : h));
  const deleteHabit       = (id)         => setHabits((hs) => hs.filter((h) => h.id !== id));
  const updateHabitNote   = (id, note)   => setHabits((hs) => hs.map((h) => h.id === id ? { ...h, note } : h));
  const updateHabitStatus = (id, status) => setHabits((hs) => hs.map((h) => h.id === id ? { ...h, status } : h));

  const addEvent    = (f)  => setEvents((es) => [...es, { ...f, id: uid() }]);
  const deleteEvent = (id) => setEvents((es) => es.filter((e) => e.id !== id));

  const addNote    = (f)           => setNotes((ns) => [{ ...f, id: uid() }, ...ns]);
  const updateNote = (id, changes) => setNotes((ns) => ns.map((n) => n.id === id ? { ...n, ...changes } : n));
  const deleteNote = (id)          => setNotes((ns) => ns.filter((n) => n.id !== id));
  const pinNote    = (id)          => setNotes((ns) => ns.map((n) => n.id === id ? { ...n, pinned: !n.pinned } : n));

  const habitProps = {
    onToggleHabit: toggleHabit, onDeleteHabit: deleteHabit, onAddHabit: addHabit,
    onUpdateHabitNote: updateHabitNote, onUpdateHabitStatus: updateHabitStatus,
  };

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)", fontFamily: "'DM Sans', system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Lora:wght@600;700&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
        :root {
          --bg:            #f8f6f2;
          --surface:       #ffffff;
          --surface-2:     #f3f0eb;
          --border:        #e8e3dc;
          --line:          #f0ece6;
          --border-strong: #c8c2b8;
          --text:          #1c1916;
          --text-muted:    #7a756e;
          --text-faint:    #b0aa9f;
          --accent:        #8b6f47;
          --accent-muted:  #e8d5bb;
        }
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--bg); }
        input::placeholder, textarea::placeholder { color: var(--text-faint); }
        button:hover { opacity: 0.75; }
        button { font-family: inherit; }
        textarea { font-family: inherit; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 99px; }
        .sidebar { display: flex; }
        .mob-bar { display: none; }
        .main    { margin-left: 210px; padding: 3rem 2.75rem; }
        @media (max-width: 680px) {
          .sidebar { display: none !important; }
          .mob-bar { display: flex !important; }
          .main    { margin-left: 0 !important; padding: 1.5rem 1rem !important; padding-top: 4.75rem !important; }
        }
      `}</style>

      {/* Sidebar */}
      <div className="sidebar" style={{
        position: "fixed", left: 0, top: 0, bottom: 0, width: 210,
        background: "var(--surface)", borderRight: "1px solid var(--border)",
        flexDirection: "column", padding: "1.75rem 1rem", zIndex: 50,
      }}>
        <div style={{ paddingLeft: "0.5rem", marginBottom: "2.5rem" }}>
          <div style={{ fontFamily: "'Lora', serif", fontSize: "1.2rem", fontWeight: 700, color: "var(--text)" }}>Planner</div>
          <div style={{ fontSize: "0.67rem", color: "var(--text-faint)", marginTop: 3, letterSpacing: "0.03em" }}>
            {new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </div>
        </div>
        <nav style={{ flex: 1 }}>
          {NAV.map(({ id, label, icon }) => (
            <button key={id} onClick={() => setView(id)} style={{
              display: "flex", alignItems: "center", gap: "0.625rem",
              width: "100%", padding: "0.6rem 0.75rem", borderRadius: 9, border: "none", cursor: "pointer",
              background: view === id ? "var(--text)" : "transparent",
              color: view === id ? "var(--bg)" : "var(--text-muted)",
              marginBottom: "0.15rem", fontSize: "0.85rem", fontWeight: 600,
              transition: "background 0.15s, color 0.15s", textAlign: "left",
            }}>
              <Icon n={icon} size={15} color={view === id ? "var(--bg)" : "var(--text-faint)"} />
              {label}
            </button>
          ))}
        </nav>
        <div style={{ padding: "0.75rem 0.875rem", background: "var(--surface-2)", borderRadius: 10 }}>
          <div style={{ fontSize: "0.72rem", lineHeight: 1.9 }}>
            <div style={{ fontWeight: 700, color: "var(--text-muted)" }}>{tasks.filter((t) => !t.done).length} active tasks</div>
            <div style={{ color: "var(--text-faint)" }}>{habits.filter((h) => h.done).length}/{habits.length} habits done</div>
            <div style={{ color: "var(--text-faint)" }}>{notes.length} note{notes.length !== 1 ? "s" : ""}</div>
          </div>
        </div>
      </div>

      {/* Mobile bar */}
      <div className="mob-bar" style={{
        position: "fixed", top: 0, left: 0, right: 0,
        background: "var(--surface)", borderBottom: "1px solid var(--border)",
        padding: "0.875rem 1.25rem", alignItems: "center", justifyContent: "space-between", zIndex: 50,
      }}>
        <span style={{ fontFamily: "'Lora', serif", fontSize: "1.05rem", fontWeight: 700, color: "var(--text)" }}>Planner</span>
        <div style={{ display: "flex", gap: "0.25rem" }}>
          {NAV.map(({ id, icon }) => (
            <button key={id} onClick={() => setView(id)} style={{
              padding: "8px", borderRadius: 8, border: "none", cursor: "pointer",
              background: view === id ? "var(--text)" : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <Icon n={icon} size={17} color={view === id ? "var(--bg)" : "var(--text-faint)"} />
            </button>
          ))}
        </div>
      </div>

      {/* Main */}
      <div className="main" style={{ maxWidth: 780, minHeight: "100vh" }}>
        {view === "dashboard" && (
          <Dashboard tasks={tasks} habits={habits} events={events}
            onToggleTask={toggleTask} onDeleteTask={deleteTask} onAddTask={addTask} onRestoreTask={restoreTask}
            onDeleteEvent={deleteEvent} {...habitProps} />
        )}
        {view === "tasks" && (
          <TasksView tasks={tasks} onToggle={toggleTask} onDelete={deleteTask} onRestore={restoreTask} onAdd={addTask} />
        )}
        {view === "habits" && (
          <HabitsView habits={habits} onToggle={toggleHabit} onDelete={deleteHabit} onAdd={addHabit}
            onUpdateNote={updateHabitNote} onUpdateStatus={updateHabitStatus} />
        )}
        {view === "calendar" && (
          <CalendarView events={events} onAdd={addEvent} onDelete={deleteEvent} />
        )}
        {view === "notes" && (
          <NotesView notes={notes} onAdd={addNote} onUpdate={updateNote} onDelete={deleteNote} onPin={pinNote} />
        )}
      </div>
    </div>
  );
}
