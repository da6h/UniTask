/* ══════════════════════════════════════════
   tasks.js – Projects & Kanban logic
══════════════════════════════════════════ */

"use strict";

let draggedTaskId = null;

/* ── Escape HTML ── */
function escHtml(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/* ── Compute project progress ── */
function getProjectProgress(projectId) {
  const tasks = getTasks().filter(t => t.projectId === projectId);
  if (tasks.length === 0) return 0;
  const done = tasks.filter(t => t.status === "done").length;
  return Math.round((done / tasks.length) * 100);
}

/* ── Populate subject selects ── */
function populateSubjectSelects() {
  const subjects = getSubjects();
  const selects  = [
    document.getElementById("filterSubject"),
    document.getElementById("projectSubject")
  ];

  selects.forEach(sel => {
    if (!sel) return;
    const current = sel.value;
    // Keep first option only
    while (sel.options.length > 1) sel.remove(1);
    subjects.forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = `${s.icon || "📚"} ${s.name} (${s.code})`;
      sel.appendChild(opt);
    });
    sel.value = current;
  });
}

/* ── Populate Kanban project select ── */
function populateKanbanSelect() {
  const sel      = document.getElementById("kanbanProject");
  const projects = getProjects();
  if (!sel) return;
  const current = sel.value;
  while (sel.options.length > 1) sel.remove(1);
  projects.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    sel.appendChild(opt);
  });
  if (current && projects.find(p => p.id === current)) {
    sel.value = current;
  }
}

/* ── Populate task project select ── */
function populateTaskProjectSelect() {
  const sel      = document.getElementById("taskProject");
  const projects = getProjects();
  if (!sel) return;
  while (sel.options.length > 1) sel.remove(1);
  projects.forEach(p => {
    const opt = document.createElement("option");
    opt.value = p.id;
    opt.textContent = p.name;
    sel.appendChild(opt);
  });
}

/* ── Render project list ── */
function renderProjectList() {
  const projects  = getProjects();
  const container = document.getElementById("projectList");
  const empty     = document.getElementById("emptyProjects");
  if (!container) return;

  // Read filters
  const filterSubj   = document.getElementById("filterSubject")?.value  || "";
  const filterStatus = document.getElementById("filterStatus")?.value   || "";
  const searchVal    = (document.getElementById("searchProjects")?.value || "").toLowerCase();

  let filtered = projects.filter(p => {
    if (filterSubj && p.subjectId !== filterSubj) return false;
    if (searchVal  && !p.name.toLowerCase().includes(searchVal)) return false;
    if (filterStatus === "active")  return !isOverdue(p.deadline) && p.status !== "done";
    if (filterStatus === "overdue") return isOverdue(p.deadline) && p.status !== "done";
    if (filterStatus === "done")    return p.status === "done";
    return true;
  });

  if (filtered.length === 0) {
    if (empty) empty.style.display = "block";
    container.querySelectorAll(".project-item").forEach(c => c.remove());
    return;
  }

  if (empty) empty.style.display = "none";
  container.querySelectorAll(".project-item").forEach(c => c.remove());

  const subjects = getSubjects();

  filtered.forEach((proj, i) => {
    const pct      = getProjectProgress(proj.id);
    const overdue  = isOverdue(proj.deadline) && proj.status !== "done";
    const subj     = subjects.find(s => s.id === proj.subjectId);
    const days     = daysUntil(proj.deadline);
    let daysLabel  = "";
    if (days === null) {
      daysLabel = "";
    } else if (days < 0) {
      daysLabel = `${Math.abs(days)}d overdue`;
    } else if (days === 0) {
      daysLabel = "Due today!";
    } else {
      daysLabel = `${days}d left`;
    }

    const item = document.createElement("div");
    item.className = "project-item fade-in";
    item.style.animationDelay = `${i * 0.04}s`;
    item.setAttribute("aria-label", `Project: ${proj.name}`);
    item.innerHTML = `
      <div class="project-item-left">
        <div>
          <div class="project-name">${escHtml(proj.name)}</div>
          <div class="project-deadline ${overdue ? "overdue" : ""}">
            ${subj ? `<span class="task-subject-tag">${escHtml(subj.code)}</span>` : ""}
            &nbsp;${formatDate(proj.deadline)}
            ${daysLabel ? `<span style="margin-left:6px; font-size:0.72rem;">· ${daysLabel}</span>` : ""}
          </div>
        </div>
      </div>
      <div class="project-progress-mini">
        <div class="progress-pct">${pct}%</div>
        <div class="progress-wrap" role="progressbar"
             aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"
             aria-label="${pct}% complete">
          <div class="progress-bar" style="width:${pct}%"></div>
        </div>
      </div>
      <div class="project-actions">
        <button class="btn btn-sm btn-teal"
                onclick="selectProjectKanban('${proj.id}')"
                aria-label="Open kanban for ${escHtml(proj.name)}">
          Kanban
        </button>
        <button class="btn btn-sm btn-danger"
                onclick="deleteProject('${proj.id}')"
                aria-label="Delete project ${escHtml(proj.name)}">
          ✕
        </button>
      </div>
    `;
    container.appendChild(item);
  });
}

/* ── Select project for Kanban ── */
function selectProjectKanban(projectId) {
  const sel = document.getElementById("kanbanProject");
  if (sel) {
    sel.value = projectId;
    renderKanban(projectId);
    sel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

/* ── Delete project ── */
function deleteProject(id) {
  if (!confirm("Delete this project and all its tasks?")) return;
  let projects = getProjects().filter(p => p.id !== id);
  let tasks    = getTasks().filter(t => t.projectId !== id);
  saveProjects(projects);
  saveTasks(tasks);
  renderAll();
  showToast("Project deleted.", "info");
}

/* ── Render Kanban board ── */
function renderKanban(projectId) {
  const tasks     = getTasks().filter(t => t.projectId === projectId);
  const statuses  = ["todo", "doing", "done"];

  statuses.forEach(status => {
    const colTasks = tasks.filter(t => t.status === status);
    const list     = document.getElementById(`cards-${status}`);
    const count    = document.getElementById(`count-${status}`);

    if (!list) return;
    list.innerHTML = "";
    if (count) count.textContent = colTasks.length;

    if (colTasks.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.style.padding = "1.5rem 0.5rem";
      empty.innerHTML = `<div class="empty-state-icon" aria-hidden="true">✦</div><p>No tasks here</p>`;
      list.appendChild(empty);
      return;
    }

    colTasks.forEach(task => {
      const card    = document.createElement("div");
      card.className = "kanban-card fade-in";
      card.draggable = true;
      card.setAttribute("role", "listitem");
      card.setAttribute("aria-label", `Task: ${task.title}`);
      card.dataset.id = task.id;

      const days    = daysUntil(task.deadline);
      const overdue = task.deadline && isOverdue(task.deadline) && task.status !== "done";
      const daysStr = days !== null
        ? (days < 0 ? `${Math.abs(days)}d overdue` : days === 0 ? "Today" : `${days}d`)
        : "";

      const priorityColors = {
        high:   "var(--accent-rose)",
        medium: "var(--accent-gold)",
        low:    "var(--text-muted)"
      };

      card.innerHTML = `
        <div style="display:flex; align-items:flex-start; justify-content:space-between; gap:0.5rem; margin-bottom:0.4rem;">
          <div class="task-title">${escHtml(task.title)}</div>
          <button class="btn btn-sm btn-danger"
                  style="padding:1px 6px; font-size:0.7rem; flex-shrink:0;"
                  onclick="deleteTask('${task.id}')"
                  aria-label="Delete task ${escHtml(task.title)}">✕</button>
        </div>
        <div class="task-meta">
          <span style="display:flex; align-items:center; gap:4px;">
            <span style="width:6px;height:6px;border-radius:50%;background:${priorityColors[task.priority] || priorityColors.medium};flex-shrink:0;"></span>
            <span style="font-size:0.72rem; color:var(--text-muted);">${task.priority || "medium"}</span>
          </span>
          ${task.deadline ? `
            <span class="task-deadline ${overdue ? "overdue" : days !== null && days <= 2 ? "soon" : ""}"
                  aria-label="Due date: ${formatDate(task.deadline)}">
              📅 ${daysStr ? daysStr : formatDate(task.deadline)}
            </span>
          ` : ""}
        </div>
      `;

      /* Drag events */
      card.addEventListener("dragstart", (e) => {
        draggedTaskId = task.id;
        setTimeout(() => card.classList.add("dragging"), 0);
        e.dataTransfer.effectAllowed = "move";
      });

      card.addEventListener("dragend", () => {
        card.classList.remove("dragging");
        draggedTaskId = null;
        document.querySelectorAll(".kanban-col").forEach(c => c.classList.remove("drag-over"));
      });

      list.appendChild(card);
    });
  });
}

/* ── Drag & Drop handlers (on kanban columns) ── */
function handleDragOver(col) {
  col.classList.add("drag-over");
}

function handleDragLeave(col) {
  col.classList.remove("drag-over");
}

function handleDrop(event, newStatus) {
  event.preventDefault();
  document.querySelectorAll(".kanban-col").forEach(c => c.classList.remove("drag-over"));

  if (!draggedTaskId) return;

  const tasks = getTasks();
  const task  = tasks.find(t => t.id === draggedTaskId);
  if (!task || task.status === newStatus) return;

  task.status = newStatus;
  saveTasks(tasks);

  const projectId = document.getElementById("kanbanProject")?.value;
  if (projectId) renderKanban(projectId);
  renderProjectList();
  showToast(`Task moved to ${newStatus === "todo" ? "To Do" : newStatus === "doing" ? "In Progress" : "Done"}.`, "success");
}

/* ── Delete task ── */
function deleteTask(id) {
  let tasks = getTasks().filter(t => t.id !== id);
  saveTasks(tasks);
  const projectId = document.getElementById("kanbanProject")?.value;
  if (projectId) renderKanban(projectId);
  renderProjectList();
  showToast("Task deleted.", "info");
}

/* ── Open add task modal ── */
function openAddTaskModal(defaultStatus) {
  const projectId = document.getElementById("kanbanProject")?.value;
  document.getElementById("taskStatusHidden").value = defaultStatus || "todo";
  if (projectId) {
    const sel = document.getElementById("taskProject");
    if (sel) sel.value = projectId;
  }
  openModal("taskModal");
}

/* ── Validate project form ── */
function validateProjectForm() {
  let valid = true;

  const name = document.getElementById("projectName");
  const nameErr = document.getElementById("projectNameErr");
  if (!name.value.trim() || name.value.trim().length > 100) {
    name.classList.add("error"); name.classList.remove("valid");
    nameErr.classList.add("show"); valid = false;
  } else {
    name.classList.remove("error"); name.classList.add("valid");
    nameErr.classList.remove("show");
  }

  const subj = document.getElementById("projectSubject");
  const subjErr = document.getElementById("projectSubjectErr");
  if (!subj.value) {
    subj.classList.add("error"); subj.classList.remove("valid");
    subjErr.classList.add("show"); valid = false;
  } else {
    subj.classList.remove("error"); subj.classList.add("valid");
    subjErr.classList.remove("show");
  }

  const dl = document.getElementById("projectDeadline");
  const dlErr = document.getElementById("projectDeadlineErr");
  if (!dl.value) {
    dl.classList.add("error"); dl.classList.remove("valid");
    dlErr.classList.add("show"); valid = false;
  } else {
    dl.classList.remove("error"); dl.classList.add("valid");
    dlErr.classList.remove("show");
  }

  return valid;
}

/* ── Validate task form ── */
function validateTaskForm() {
  let valid = true;

  const title = document.getElementById("taskTitle");
  const titleErr = document.getElementById("taskTitleErr");
  if (!title.value.trim() || title.value.trim().length > 120) {
    title.classList.add("error"); title.classList.remove("valid");
    titleErr.classList.add("show"); valid = false;
  } else {
    title.classList.remove("error"); title.classList.add("valid");
    titleErr.classList.remove("show");
  }

  const proj = document.getElementById("taskProject");
  const projErr = document.getElementById("taskProjectErr");
  if (!proj.value) {
    proj.classList.add("error"); proj.classList.remove("valid");
    projErr.classList.add("show"); valid = false;
  } else {
    proj.classList.remove("error"); proj.classList.add("valid");
    projErr.classList.remove("show");
  }

  return valid;
}

/* ── Render all ── */
function renderAll() {
  populateSubjectSelects();
  populateKanbanSelect();
  populateTaskProjectSelect();
  renderProjectList();

  const kanbanSel = document.getElementById("kanbanProject");
  if (kanbanSel?.value) renderKanban(kanbanSel.value);
  else {
    // show empty state in each column
    ["todo", "doing", "done"].forEach(s => {
      const list = document.getElementById(`cards-${s}`);
      const count = document.getElementById(`count-${s}`);
      if (list) list.innerHTML = `<div class="empty-state" style="padding:1.5rem 0.5rem;"><div class="empty-state-icon" aria-hidden="true">✦</div><p>Select a project above</p></div>`;
      if (count) count.textContent = "0";
    });
  }
}

/* ── Init ── */
document.addEventListener("DOMContentLoaded", () => {
  renderAll();

  /* ─ Project modal ─ */
  const addProjBtn    = document.getElementById("addProjectBtn");
  const closeProjModal = document.getElementById("closeProjectModal");
  const cancelProjModal = document.getElementById("cancelProjectModal");
  const projForm      = document.getElementById("addProjectForm");

  if (addProjBtn)      addProjBtn.addEventListener("click", () => { populateSubjectSelects(); openModal("projectModal"); });
  if (closeProjModal)  closeProjModal.addEventListener("click",  () => closeModal("projectModal"));
  if (cancelProjModal) cancelProjModal.addEventListener("click", () => closeModal("projectModal"));

  ["projectName", "projectSubject", "projectDeadline"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", validateProjectForm);
    if (el) el.addEventListener("input",  validateProjectForm);
  });

  if (projForm) {
    projForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateProjectForm()) return;

      const projects = getProjects();
      const newProj = {
        id:        genId(),
        name:      document.getElementById("projectName").value.trim(),
        subjectId: document.getElementById("projectSubject").value,
        deadline:  document.getElementById("projectDeadline").value,
        weight:    Number(document.getElementById("projectWeight").value) || 20,
        desc:      document.getElementById("projectDesc").value.trim(),
        status:    "active",
        created:   new Date().toISOString()
      };

      projects.push(newProj);
      saveProjects(projects);
      projForm.reset();
      projForm.querySelectorAll(".form-input, .form-select").forEach(el => el.classList.remove("valid","error"));
      closeModal("projectModal");
      renderAll();
      showToast(`Project "${newProj.name}" created!`, "success");
    });
  }

  /* ─ Task modal ─ */
  const closeTaskModal  = document.getElementById("closeTaskModal");
  const cancelTaskModal = document.getElementById("cancelTaskModal");
  const taskForm        = document.getElementById("addTaskForm");

  if (closeTaskModal)  closeTaskModal.addEventListener("click",  () => closeModal("taskModal"));
  if (cancelTaskModal) cancelTaskModal.addEventListener("click", () => closeModal("taskModal"));

  ["taskTitle", "taskProject"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("input",  validateTaskForm);
    if (el) el.addEventListener("change", validateTaskForm);
  });

  if (taskForm) {
    taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!validateTaskForm()) return;

      const priority = document.querySelector("input[name='taskPriority']:checked")?.value || "medium";
      const tasks    = getTasks();
      const newTask  = {
        id:        genId(),
        title:     document.getElementById("taskTitle").value.trim(),
        projectId: document.getElementById("taskProject").value,
        deadline:  document.getElementById("taskDeadline").value || null,
        status:    document.getElementById("taskStatusHidden").value || "todo",
        priority,
        created:   new Date().toISOString()
      };

      tasks.push(newTask);
      saveTasks(tasks);
      taskForm.reset();
      taskForm.querySelectorAll(".form-input, .form-select").forEach(el => el.classList.remove("valid","error"));
      document.getElementById("taskStatusHidden").value = "todo";
      closeModal("taskModal");

      // Auto-select the project in Kanban
      const kanbanSel = document.getElementById("kanbanProject");
      if (kanbanSel) {
        kanbanSel.value = newTask.projectId;
      }

      renderAll();
      showToast(`Task "${newTask.title}" added!`, "success");
    });
  }

  /* ─ Kanban project selector ─ */
  const kanbanSel = document.getElementById("kanbanProject");
  if (kanbanSel) {
    kanbanSel.addEventListener("change", () => {
      renderKanban(kanbanSel.value);
      renderProjectList();
    });
  }

  /* ─ Filters ─ */
  ["filterSubject", "filterStatus"].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("change", renderProjectList);
  });

  const search = document.getElementById("searchProjects");
  if (search) search.addEventListener("input", renderProjectList);
});
