/* ══════════════════════════════════════════
   index.js – Dashboard page logic
══════════════════════════════════════════ */

"use strict";

/* ── Validation helpers ── */
function validateSubjectForm() {
  let valid = true;

  const name = document.getElementById("subjectName");
  const nameErr = document.getElementById("subjectNameErr");
  const nameVal = name.value.trim();
  if (!nameVal || nameVal.length < 2 || nameVal.length > 80) {
    name.classList.add("error"); name.classList.remove("valid");
    nameErr.classList.add("show"); valid = false;
  } else {
    name.classList.remove("error"); name.classList.add("valid");
    nameErr.classList.remove("show");
  }

  const code = document.getElementById("subjectCode");
  const codeErr = document.getElementById("subjectCodeErr");
  const codeVal = code.value.trim();
  const codePattern = /^[A-Za-z0-9]{3,12}$/;
  if (!codeVal || !codePattern.test(codeVal)) {
    code.classList.add("error"); code.classList.remove("valid");
    codeErr.classList.add("show"); valid = false;
  } else {
    code.classList.remove("error"); code.classList.add("valid");
    codeErr.classList.remove("show");
  }

  return valid;
}

/* ── Render stats ── */
function renderStats() {
  const subjects = getSubjects();
  const projects = getProjects();
  const tasks    = getTasks();

  const overdueCount = projects.filter(p => isOverdue(p.deadline) && p.status !== "done").length;
  const doneCount    = tasks.filter(t => t.status === "done").length;

  animateCount("statSubjects", subjects.length);
  animateCount("statProjects", projects.length);
  animateCount("statOverdue",  overdueCount);
  animateCount("statDone",     doneCount);
}

function animateCount(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.ceil(target / 20);
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 40);
}

/* ── Render overdue alerts ── */
function renderOverdueAlerts() {
  const projects = getProjects();
  const container = document.getElementById("overdueList");
  const section   = document.getElementById("overdueSection");
  if (!container || !section) return;

  const overdue = projects.filter(p => isOverdue(p.deadline) && p.status !== "done");

  if (overdue.length === 0) {
    section.style.display = "none";
    return;
  }

  section.style.display = "block";
  container.innerHTML = overdue.map(p => `
    <div class="alert alert-danger" role="alert">
      <span class="alert-icon" aria-hidden="true">⚠</span>
      <div>
        <strong>${escHtml(p.name)}</strong>
        — was due <strong>${formatDate(p.deadline)}</strong>.
        <span style="color:var(--text-secondary); font-size:0.82rem; margin-left:4px;">
          (${escHtml(getSubjectName(p.subjectId))})
        </span>
      </div>
    </div>
  `).join("");
}

/* ── Render upcoming deadlines ── */
function renderUpcoming() {
  const projects  = getProjects();
  const container = document.getElementById("upcomingList");
  if (!container) return;

  const upcoming = projects
    .filter(p => {
      const d = daysUntil(p.deadline);
      return d !== null && d >= 0 && d <= 14 && p.status !== "done";
    })
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

  if (upcoming.length === 0) {
    container.innerHTML = `<p style="color:var(--text-muted); font-size:0.88rem;">
      No deadlines in the next 14 days. Keep it up! 🎉
    </p>`;
    return;
  }

  container.innerHTML = upcoming.map(p => {
    const d = daysUntil(p.deadline);
    const label = d === 0 ? "Today!" : d === 1 ? "Tomorrow" : `In ${d} days`;
    const cls   = d <= 2 ? "alert-danger" : "alert-warning";
    return `
      <div class="alert ${cls}" role="alert">
        <span class="alert-icon" aria-hidden="true">${d <= 2 ? "🔴" : "📅"}</span>
        <div>
          <strong>${escHtml(p.name)}</strong> — ${label}
          <span style="color:var(--text-secondary); font-size:0.8rem; margin-left:6px;">
            Due: ${formatDate(p.deadline)} &middot; ${escHtml(getSubjectName(p.subjectId))}
          </span>
        </div>
      </div>
    `;
  }).join("");
}

/* ── Render subjects grid ── */
function renderSubjectsGrid() {
  const subjects  = getSubjects();
  const projects  = getProjects();
  const tasks     = getTasks();
  const container = document.getElementById("subjectsGrid");
  const empty     = document.getElementById("emptySubjects");
  if (!container) return;

  if (subjects.length === 0) {
    if (empty) empty.style.display = "block";
    container.querySelectorAll(".subject-card").forEach(c => c.remove());
    return;
  }

  if (empty) empty.style.display = "none";

  // Remove old cards
  container.querySelectorAll(".subject-card").forEach(c => c.remove());

  subjects.forEach((subj, i) => {
    const subjProjects = projects.filter(p => p.subjectId === subj.id);
    const subjTasks    = tasks.filter(t => {
      const proj = projects.find(p => p.id === t.projectId);
      return proj && proj.subjectId === subj.id;
    });
    const doneTasks  = subjTasks.filter(t => t.status === "done").length;
    const totalTasks = subjTasks.length;
    const pct        = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const card = document.createElement("article");
    card.className = "subject-card fade-in";
    card.setAttribute("aria-label", `${subj.name} subject card`);
    card.style.animationDelay = `${i * 0.06}s`;
    card.innerHTML = `
      <div class="subject-icon" aria-hidden="true">${subj.icon || "📚"}</div>
      <div class="subject-name">${escHtml(subj.name)}</div>
      <div class="subject-code">${escHtml(subj.code)}</div>
      <div class="subject-meta">
        <span>${subjProjects.length} project${subjProjects.length !== 1 ? "s" : ""}</span>
        <span>${subjTasks.length} task${subjTasks.length !== 1 ? "s" : ""}</span>
      </div>
      <div class="progress-wrap" role="progressbar"
           aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"
           aria-label="${pct}% complete">
        <div class="progress-bar" style="width:${pct}%"></div>
      </div>
      <div style="font-size:0.75rem; color:var(--text-muted); margin-top:0.4rem; text-align:right;">
        ${pct}% complete
      </div>
      <div style="margin-top:1rem; display:flex; gap:0.5rem; justify-content:flex-end;">
        <button class="btn btn-sm btn-teal" onclick="window.location.href='tasks.html'"
                aria-label="View projects for ${escHtml(subj.name)}">
          View Projects
        </button>
        <button class="btn btn-sm btn-danger" onclick="deleteSubject('${subj.id}')"
                aria-label="Delete subject ${escHtml(subj.name)}">
          ✕
        </button>
      </div>
    `;
    container.appendChild(card);
  });
}

/* ── Delete subject ── */
function deleteSubject(id) {
  if (!confirm("Delete this subject? All its projects and tasks will also be deleted.")) return;

  let subjects = getSubjects().filter(s => s.id !== id);
  let projects = getProjects();
  const projIds = projects.filter(p => p.subjectId === id).map(p => p.id);
  projects = projects.filter(p => p.subjectId !== id);
  let tasks = getTasks().filter(t => !projIds.includes(t.projectId));

  saveSubjects(subjects);
  saveProjects(projects);
  saveTasks(tasks);

  renderAll();
  showToast("Subject deleted.", "info");
}

/* ── Helper: get subject name ── */
function getSubjectName(id) {
  const s = getSubjects().find(s => s.id === id);
  return s ? s.name : "Unknown";
}

/* ── HTML escape ── */
function escHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ── Render all ── */
function renderAll() {
  renderStats();
  renderOverdueAlerts();
  renderSubjectsGrid();
  renderUpcoming();
}

/* ── Init ── */
document.addEventListener("DOMContentLoaded", () => {
  renderAll();

  /* Add Subject Modal */
  const addBtn    = document.getElementById("addSubjectBtn");
  const closeBtn  = document.getElementById("closeSubjectModal");
  const cancelBtn = document.getElementById("cancelSubjectModal");
  const form      = document.getElementById("addSubjectForm");

  if (addBtn)    addBtn.addEventListener("click",    () => openModal("subjectModal"));
  if (closeBtn)  closeBtn.addEventListener("click",  () => closeModal("subjectModal"));
  if (cancelBtn) cancelBtn.addEventListener("click", () => closeModal("subjectModal"));

  /* Form live validation */
  ["subjectName", "subjectCode"].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener("input", () => validateSubjectForm());
  });

  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateSubjectForm()) return;

      const subjects = getSubjects();
      const newSubject = {
        id:      genId(),
        name:    document.getElementById("subjectName").value.trim(),
        code:    document.getElementById("subjectCode").value.trim().toUpperCase(),
        icon:    document.getElementById("subjectIcon").value.trim() || "📚",
        credits: Number(document.getElementById("subjectCredits").value) || 3,
        created: new Date().toISOString()
      };

      subjects.push(newSubject);
      saveSubjects(subjects);

      form.reset();
      // Remove validation classes
      form.querySelectorAll(".form-input").forEach(i => {
        i.classList.remove("valid", "error");
      });

      closeModal("subjectModal");
      renderAll();
      showToast(`Subject "${newSubject.name}" added!`, "success");
    });
  }
});
