'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/* ── PCC Subjects ── */
const SUBJECTS = [
  'SIA 303',
  'IAS 303',
  'SA 302',
  'IT Elec 4',
  'IT Elec 5',
  'Capstone 1',
];

/* ── PCC Grading Table ──
   Grade point → percentage equivalent
   1.0 = 95-100, 1.1=94, 1.2=93 ... 2.9=75, 3=Failed, 5=Failed, INC=Incomplete
*/
const PCC_GRADE_OPTIONS = [
  1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9,
  2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9,
  3.0, 5.0,
];

function pccEquivalent(gpa) {
  if (gpa === null || gpa === undefined) return '—';
  if (gpa <= 1.0)  return '95–100';
  if (gpa <= 1.1)  return '94';
  if (gpa <= 1.2)  return '93';
  if (gpa <= 1.3)  return '92';
  if (gpa <= 1.4)  return '91';
  if (gpa <= 1.5)  return '90';
  if (gpa <= 1.6)  return '89';
  if (gpa <= 1.7)  return '88';
  if (gpa <= 1.8)  return '87';
  if (gpa <= 1.9)  return '86';
  if (gpa <= 2.0)  return '85';
  if (gpa <= 2.1)  return '84';
  if (gpa <= 2.2)  return '83';
  if (gpa <= 2.3)  return '82';
  if (gpa <= 2.4)  return '81';
  if (gpa <= 2.5)  return '80';
  if (gpa <= 2.6)  return '79';
  if (gpa <= 2.7)  return '78';
  if (gpa <= 2.8)  return '77';
  if (gpa <= 2.9)  return '76';
  if (gpa <= 3.0)  return '75';
  return 'Failed';
}

function pccDescriptor(gpa) {
  if (gpa === null || gpa === undefined) return 'Incomplete';
  if (gpa <= 1.0)  return 'Superior';
  if (gpa <= 1.5)  return 'Excellent';
  if (gpa <= 1.75) return 'Very Good';
  if (gpa <= 2.0)  return 'Good';
  if (gpa <= 2.5)  return 'Satisfactory';
  if (gpa <= 3.0)  return 'Passing';
  return 'Failed';
}

function calcGPA(grades) {
  // grades is array of { subject, score } where score is float or null
  const scores = grades.map(g => g.score);
  if (scores.every(s => s === null || s === undefined || s === '')) return null; // all empty = INC
  const valid = scores.filter(s => s !== null && s !== undefined && s !== '');
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + Number(b), 0) / valid.length;
}

function remarkBadge(gpa) {
  if (gpa === null) return { cls: 'b-inc',  label: 'INC' };
  if (gpa > 3.0)   return { cls: 'b-fail', label: 'Failed' };
  return                  { cls: 'b-pass', label: 'Passed' };
}

function fmtGrade(score) {
  if (score === null || score === undefined || score === '') return <span style={{color:'#aaa'}}>—</span>;
  return Number(score).toFixed(2);
}

/* ── Toast hook ── */
function useToast() {
  const [toast, setToast] = useState({ msg: '', type: 'ok', visible: false });
  const timer = useRef(null);
  function show(msg, type = 'ok') {
    clearTimeout(timer.current);
    setToast({ msg, type, visible: true });
    timer.current = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2800);
  }
  return { toast, show };
}

/* ════════════════ MAIN ════════════════ */
export default function GradeApp() {
  const [students,  setStudents]  = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [dbError,   setDbError]   = useState(null);
  const [search,    setSearch]    = useState('');
  const [sortKey,   setSortKey]   = useState(null);
  const [sortDir,   setSortDir]   = useState(1);

  const [addOpen,   setAddOpen]   = useState(false);
  const [editOpen,  setEditOpen]  = useState(false);
  const [delOpen,   setDelOpen]   = useState(false);
  const [active,    setActive]    = useState(null);

  const { toast, show: showToast } = useToast();

  /* fetch */
  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      const res  = await fetch('/api/students');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load.');
      setStudents(data);
      setDbError(null);
    } catch (err) { setDbError(err.message); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchStudents(); }, [fetchStudents]);

  /* sort */
  function handleSort(key) {
    if (sortKey === key) setSortDir(d => d * -1);
    else { setSortKey(key); setSortDir(1); }
  }

  /* filtered + sorted */
  const q = search.toLowerCase();
  let rows = students.filter(s =>
    s.name.toLowerCase().includes(q) ||
    (s.section || '').toLowerCase().includes(q)
  );
  if (sortKey) {
    rows = [...rows].sort((a, b) => {
      let va, vb;
      if (sortKey === 'gpa') {
        va = calcGPA(a.grades) ?? 99;
        vb = calcGPA(b.grades) ?? 99;
      } else if (sortKey === 'name') {
        va = a.name.toLowerCase(); vb = b.name.toLowerCase();
      } else if (sortKey === 'section') {
        va = (a.section||'').toLowerCase(); vb = (b.section||'').toLowerCase();
      } else {
        const ai = a.grades.find(g => g.subject === sortKey);
        const bi = b.grades.find(g => g.subject === sortKey);
        va = ai?.score ?? 99; vb = bi?.score ?? 99;
      }
      return va < vb ? -sortDir : va > vb ? sortDir : 0;
    });
  }

  /* stats */
  const gpas    = students.map(s => calcGPA(s.grades));
  const passing = gpas.filter(g => g !== null && g <= 3.0).length;
  const avgGpa  = gpas.filter(Boolean).length
    ? (gpas.filter(Boolean).reduce((a,b)=>a+b,0) / gpas.filter(Boolean).length).toFixed(2)
    : '—';
  const bestGpa = gpas.filter(Boolean).length
    ? Math.min(...gpas.filter(Boolean)).toFixed(2)
    : '—';

  /* ── ADD MODAL ── */
  function AddModal() {
    const [name,    setName]    = useState('');
    const [code,    setCode]    = useState('');
    const [section, setSection] = useState('');
    const [scores,  setScores]  = useState(SUBJECTS.map(() => ''));
    const [saving,  setSaving]  = useState(false);
    const [errs,    setErrs]    = useState({});

    function validate() {
      const e = {};
      if (!name.trim())    e.name = true;
      if (!code.trim())    e.code = true;
      if (!section.trim()) e.sec  = true;
      // scores can be empty (INC) or valid PCC grade
      scores.forEach((v, i) => {
        if (v !== '' && !PCC_GRADE_OPTIONS.includes(Number(v))) e[`s${i}`] = true;
      });
      setErrs(e);
      return Object.keys(e).length === 0;
    }

    async function handleSave() {
      if (!validate()) { showToast('Please fix highlighted fields.', 'bad'); return; }
      setSaving(true);
      try {
        const grades = SUBJECTS.map((subj, i) => ({
          subject: subj,
          score: scores[i] === '' ? null : Number(scores[i]),
        }));
        const res  = await fetch('/api/students', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: name.trim(), student_code: code.trim(), section: section.trim(), grades }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setStudents(prev => [...prev, data]);
        setAddOpen(false);
        showToast(`${name.trim()} added!`);
      } catch (err) { showToast(err.message, 'bad'); }
      finally { setSaving(false); }
    }

    return (
      <div className={`overlay${addOpen ? ' active' : ''}`} onClick={e => e.target===e.currentTarget && setAddOpen(false)}>
        <div className="modal">
          <div className="modal-hd">
            <span className="modal-hd-title">➕ Add New Student</span>
            <button className="modal-hd-close" onClick={() => setAddOpen(false)}>×</button>
          </div>
          <div className="modal-bd">
            <div className="fg">
              <label className="form-label">Full Name</label>
              <input className={`form-input${errs.name?' err':''}`} value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Maria Santos" autoFocus />
            </div>
            <div className="fg">
              <label className="form-label">Student ID</label>
              <input className={`form-input${errs.code?' err':''}`} value={code} onChange={e=>setCode(e.target.value)} placeholder="e.g. 2024-00123" />
            </div>
            <div className="fg span2">
              <label className="form-label">Section</label>
              <input className={`form-input${errs.sec?' err':''}`} value={section} onChange={e=>setSection(e.target.value)} placeholder="e.g. BSIT 3-B" />
            </div>
            <div className="form-divider">Subject Grades — PCC Scale (leave blank = INC)</div>
            {SUBJECTS.map((subj, i) => (
              <div className="fg" key={subj}>
                <label className="form-label">{subj}</label>
                <select
                  className={`form-select${errs[`s${i}`]?' err':''}`}
                  value={scores[i]}
                  onChange={e => setScores(prev => { const c=[...prev]; c[i]=e.target.value; return c; })}
                >
                  <option value="">— INC —</option>
                  {PCC_GRADE_OPTIONS.map(g => (
                    <option key={g} value={g}>{g.toFixed(1)} ({pccEquivalent(g)}%)</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="modal-ft">
            <button className="btn-cancel" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn-save" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner"/>Saving…</> : 'Add Student'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── EDIT MODAL ── */
  function EditModal() {
    const s = active;
    const [scores, setScores] = useState(
      s ? SUBJECTS.map(subj => {
        const g = s.grades.find(g => g.subject === subj);
        return g?.score !== null && g?.score !== undefined ? String(g.score) : '';
      }) : []
    );
    const [saving, setSaving] = useState(false);

    async function handleSave() {
      if (!s) return;
      setSaving(true);
      try {
        const grades = SUBJECTS.map((subj, i) => {
          const g = s.grades.find(g => g.subject === subj);
          return { id: g?.id, subject: subj, score: scores[i] === '' ? null : Number(scores[i]) };
        });
        const res  = await fetch(`/api/students/${s.id}/grades`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ grades }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setStudents(prev => prev.map(st => st.id === s.id ? { ...st, grades: data.grades } : st));
        setEditOpen(false);
        showToast('Grades updated!');
      } catch (err) { showToast(err.message, 'bad'); }
      finally { setSaving(false); }
    }

    if (!s) return null;
    return (
      <div className={`overlay${editOpen ? ' active' : ''}`} onClick={e => e.target===e.currentTarget && setEditOpen(false)}>
        <div className="modal">
          <div className="modal-hd">
            <span className="modal-hd-title">✏️ Edit — {s.name}</span>
            <button className="modal-hd-close" onClick={() => setEditOpen(false)}>×</button>
          </div>
          <div className="modal-bd">
            <div className="fg span2" style={{fontSize:13,color:'var(--muted)',gridColumn:'span 2'}}>
              Student: <strong style={{color:'var(--text)'}}>{s.name}</strong> &nbsp;·&nbsp; {s.section} &nbsp;·&nbsp; {s.student_code}
            </div>
            <div className="form-divider">Subject Grades — PCC Scale (leave blank = INC)</div>
            {SUBJECTS.map((subj, i) => (
              <div className="fg" key={subj}>
                <label className="form-label">{subj}</label>
                <select
                  className="form-select"
                  value={scores[i]}
                  onChange={e => setScores(prev => { const c=[...prev]; c[i]=e.target.value; return c; })}
                >
                  <option value="">— INC —</option>
                  {PCC_GRADE_OPTIONS.map(g => (
                    <option key={g} value={g}>{g.toFixed(1)} ({pccEquivalent(g)}%)</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
          <div className="modal-ft">
            <button className="btn-cancel" onClick={() => setEditOpen(false)} disabled={saving}>Cancel</button>
            <button className="btn-save" onClick={handleSave} disabled={saving}>
              {saving ? <><span className="spinner"/>Saving…</> : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── DELETE MODAL ── */
  function DeleteModal() {
    const s = active;
    const [deleting, setDeleting] = useState(false);
    async function handleDelete() {
      if (!s) return;
      setDeleting(true);
      try {
        const res = await fetch(`/api/students/${s.id}`, { method: 'DELETE' });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setStudents(prev => prev.filter(st => st.id !== s.id));
        setDelOpen(false);
        showToast(`${s.name} removed.`);
      } catch (err) { showToast(err.message, 'bad'); }
      finally { setDeleting(false); }
    }
    if (!s) return null;
    return (
      <div className={`overlay${delOpen ? ' active' : ''}`} onClick={e => e.target===e.currentTarget && setDelOpen(false)}>
        <div className="modal">
          <div className="modal-hd">
            <span className="modal-hd-title">🗑️ Remove Student</span>
            <button className="modal-hd-close" onClick={() => setDelOpen(false)}>×</button>
          </div>
          <div className="modal-bd" style={{display:'block'}}>
            <p className="confirm-text">
              Are you sure you want to remove <strong>{s.name}</strong>?<br/>
              This will permanently delete all their grade records.
            </p>
          </div>
          <div className="modal-ft">
            <button className="btn-cancel" onClick={() => setDelOpen(false)} disabled={deleting}>Cancel</button>
            <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
              {deleting ? <><span className="spinner"/>Removing…</> : 'Yes, Remove'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ── SORT HEADER ── */
  function Th({ k, children, center }) {
    return (
      <th className={center ? 'c' : ''} onClick={() => handleSort(k)} style={{cursor:'pointer'}}>
        {children}{sortKey===k ? (sortDir===1?' ↑':' ↓') : ''}
      </th>
    );
  }

  /* ── RENDER ── */
  return (
    <>
      {/* NAVBAR */}
      <nav className="navbar">
        <div className="nav-left"> 
          <div className="nav-logo" >
            <img src="/logo.png" alt="Logo"/>
          </div>
          <div>
            <div className="nav-name">Gerzen Zachary Puniel</div>
            <div className="nav-dept">School of Information Communication Technology</div>
          </div>
        </div>
        <div className="nav-center">
          <div className="nav-title">Grading System</div>
          <div className="nav-pills">
            <span className="nav-pill">
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor"><rect x="1" y="1" width="4" height="4" rx="1"/><rect x="7" y="1" width="4" height="4" rx="1"/><rect x="1" y="7" width="4" height="4" rx="1"/><rect x="7" y="7" width="4" height="4" rx="1"/></svg>
              Information Technology
            </span>
            <span className="nav-pill">
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="4" r="2.2" stroke="currentColor" strokeWidth="1.3"/><path d="M2 10c0-2 1.8-3.5 4-3.5s4 1.5 4 3.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              BSIT 3-B
            </span>
          </div>
        </div>
        <div className="nav-right">
          <div className="nav-year-block">
            <div className="nav-year-label">Academic Year</div>
            <div className="nav-year">2025 – 2026</div>
          </div>
          <div className="nav-logo-r">
            <img src="/images.png" alt="PCC Logo"/>
          </div>
          <button className="btn-add-nav" onClick={() => setAddOpen(true)}>
            <svg width="13" height="13" viewBox="0 0 14 14" fill="none">
              <path d="M7 2v10M2 7h10" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"/>
            </svg>
            <span> Add Student</span>
          </button>
        </div>
      </nav>

      <div className="main">
        {/* STATS */}
        {!loading && !dbError && (
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon si-blue">
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="1.8" d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4" stroke="currentColor" strokeWidth="1.8"/><path stroke="currentColor" strokeWidth="1.8" d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>
              </div>
              <div><div className="stat-val">{students.length}</div><div className="stat-lbl">Total Students</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon si-teal">
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24"><polyline stroke="currentColor" strokeWidth="1.8" points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>
              </div>
              <div><div className="stat-val">{avgGpa}</div><div className="stat-lbl">Class GPA Avg</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon si-amber">
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24"><polygon stroke="currentColor" strokeWidth="1.8" points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>
              </div>
              <div><div className="stat-val">{bestGpa}</div><div className="stat-lbl">Best GPA</div></div>
            </div>
            <div className="stat-card">
              <div className="stat-icon si-green">
                <svg width="22" height="22" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="1.8" d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline stroke="currentColor" strokeWidth="1.8" points="22 4 12 14.01 9 11.01"/></svg>
              </div>
              <div><div className="stat-val">{passing}</div><div className="stat-lbl">Passing Students</div></div>
            </div>
          </div>
        )}

        {/* LOADING */}
        {loading && (
          <div className="state-box">
            <div className="s-icon">⏳</div>
            <h2>Loading students…</h2>
            <p>Fetching records from the database.</p>
          </div>
        )}

        {/* DB ERROR */}
        {!loading && dbError && (
          <div className="state-box">
            <div className="s-icon">⚠️</div>
            <h2>Database not connected</h2>
            <p>Make sure your <strong>.env.local</strong> has a valid Neon DATABASE_URL, then run:</p>
            <code>npm run db:setup</code>
          </div>
        )}

        {/* TABLE */}
        {!loading && !dbError && (
          <div className="table-card">
            <div className="table-toolbar">
              <div>
                <div className="table-title">Student Grade Records</div>
                <div className="table-subtitle">Academic Year 2025–2026 &nbsp;·&nbsp; PCC Grading System</div>
              </div>
              <div className="search-wrap">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none">
                  <circle cx="6.5" cy="6.5" r="4.5" stroke="currentColor" strokeWidth="1.5"/>
                  <path d="M10 10l3 3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                </svg>
                <input
                  className="search-input"
                  type="text"
                  placeholder="Search name or section…"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                />
              </div>
            </div>

            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th className="c">#</th>
                    <Th k="name">Student Name</Th>
                    <Th k="section">Section</Th>
                    {SUBJECTS.map(s => <Th key={s} k={s} center>{s}</Th>)}
                    <Th k="gpa" center>GPA Avg</Th>
                    <th className="c">Equivalent</th>
                    <th className="c">Remarks</th>
                    <th className="c">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={SUBJECTS.length + 7} style={{textAlign:'center',padding:'48px',color:'var(--muted)'}}>
                        {students.length === 0 ? 'No students yet. Click "+ Add Student" to begin.' : 'No results found.'}
                      </td>
                    </tr>
                  ) : rows.map((s, i) => {
                    const gpa = calcGPA(s.grades);
                    const gpaFmt = gpa !== null ? gpa.toFixed(2) : null;
                    const equiv = gpa !== null ? pccEquivalent(gpa) : '—';
                    const desc  = pccDescriptor(gpa);
                    const { cls, label } = remarkBadge(gpa);
                    const isInc = gpa === null;

                    return (
                      <tr key={s.id}>
                        <td className="num-cell">{i + 1}</td>
                        <td className="name-cell">{s.name}</td>
                        <td className="sec-cell">{s.section || '—'}</td>
                        {SUBJECTS.map(subj => {
                          const g = s.grades.find(g => g.subject === subj);
                          return (
                            <td className="grade-cell" key={subj}>
                              {g?.score !== null && g?.score !== undefined && g?.score !== ''
                                ? Number(g.score).toFixed(2)
                                : <span style={{color:'#bbb',fontSize:12}}>INC</span>
                              }
                            </td>
                          );
                        })}
                        <td className="gpa-cell" style={isInc ? {color:'#b45309'} : {}}>
                          {isInc ? 'INC' : gpaFmt}
                        </td>
                        <td className="eq-cell">
                          <span style={{fontSize:13}}>{isInc ? '—' : `${equiv}%`}</span>
                          <br/>
                          <span style={{fontSize:11,color:'var(--muted)',fontWeight:500}}>{desc}</span>
                        </td>
                        <td className="rem-cell">
                          <span className={`badge ${cls}`}>{label}</span>
                        </td>
                        <td className="act-cell">
                          <div className="action-btns">
                            <button className="btn-edit" onClick={() => { setActive(s); setEditOpen(true); }}>Edit</button>
                            <span className="act-sep">|</span>
                            <button className="btn-del"  onClick={() => { setActive(s); setDelOpen(true); }}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* MODALS */}
      <AddModal />
      <EditModal />
      <DeleteModal />

      {/* TOAST */}
      <div className={`toast${toast.visible ? ' show' : ''} ${toast.type}`}>
        {toast.type === 'ok' ? '✅' : '❌'}&nbsp; {toast.msg}
      </div>
    </>
  );
}
