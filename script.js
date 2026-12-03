/* ==========================================================================
   learnOS — Student Learning Dashboard Script
   Handles state management, LocalStorage persistence, UI rendering,
   search filtering, CRUD for tasks & study planner, and charts.
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "learnos_dashboard_state_v1";

  /* -------------------- Helper: Relative Date Strings -------------------- */
  // Builds YYYY-MM-DD strings offset from today so sample data always feels current.
  function getOffsetDate(daysOffset) {
    const date = new Date();
    date.setDate(date.getDate() + daysOffset);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  // Safely escapes user-provided text before inserting into HTML templates.
  function escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Formats YYYY-MM-DD into a readable short date (e.g., "Dec 5").
  function formatShortDate(dateStr) {
    if (!dateStr) return "No date";
    const [y, m, d] = dateStr.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }

  // Formats 24h "HH:MM" into 12h "h:mm AM/PM".
  function formatTime(timeStr) {
    if (!timeStr) return "";
    const [hoursStr, minutes] = timeStr.split(":");
    let hours = Number(hoursStr);
    const suffix = hours >= 12 ? "PM" : "AM";
    hours = hours % 12 || 12;
    return `${hours}:${minutes} ${suffix}`;
  }

  /* -------------------- Default Sample Student Data -------------------- */
  function createDefaultState() {
    return {
      preferences: {
        name: "Student",
        program: "B.S. Computer Science",
        weeklyGoal: 20,
        theme: "light",
      },
      courses: [
        {
          id: "course-java",
          name: "Java Programming",
          code: "CS 201",
          instructor: "Prof. Elena Vance",
          progress: 68,
          completedModules: 11,
          totalModules: 16,
          nextTopic: "Collections & Generics",
          accentBg: "rgba(37, 99, 235, 0.12)",
          accentColor: "#2563eb",
          iconType: "java",
        },
        {
          id: "course-web",
          name: "Web Development",
          code: "CS 214",
          instructor: "Prof. Marcus Lee",
          progress: 82,
          completedModules: 14,
          totalModules: 17,
          nextTopic: "Responsive CSS Grid & Accessibility",
          accentBg: "rgba(139, 92, 246, 0.14)",
          accentColor: "#8b5cf6",
          iconType: "web",
        },
        {
          id: "course-python",
          name: "Python Programming",
          code: "CS 105",
          instructor: "Dr. Priya Nair",
          progress: 54,
          completedModules: 8,
          totalModules: 15,
          nextTopic: "File Handling & Decorators",
          accentBg: "rgba(16, 185, 129, 0.12)",
          accentColor: "#10b981",
          iconType: "python",
        },
        {
          id: "course-dsa",
          name: "Data Structures",
          code: "CS 302",
          instructor: "Dr. Alan Brooks",
          progress: 40,
          completedModules: 6,
          totalModules: 15,
          nextTopic: "Binary Search Trees & AVL Rotations",
          accentBg: "rgba(245, 158, 11, 0.14)",
          accentColor: "#f59e0b",
          iconType: "dsa",
        },
      ],
      tasks: [
        {
          id: "task-1",
          title: "Implement Binary Search Tree in Java",
          dueDate: getOffsetDate(1),
          priority: "High",
          course: "Data Structures",
          completed: false,
        },
        {
          id: "task-2",
          title: "Build Responsive Portfolio Grid Layout",
          dueDate: getOffsetDate(2),
          priority: "Medium",
          course: "Web Development",
          completed: false,
        },
        {
          id: "task-3",
          title: "Complete Python List Comprehensions Lab",
          dueDate: getOffsetDate(-1),
          priority: "Low",
          course: "Python Programming",
          completed: true,
        },
        {
          id: "task-4",
          title: "Review Java Interfaces & Polymorphism Quiz",
          dueDate: getOffsetDate(3),
          priority: "High",
          course: "Java Programming",
          completed: false,
        },
        {
          id: "task-5",
          title: "Submit Semantic HTML5 Accessibility Checklist",
          dueDate: getOffsetDate(0),
          priority: "Medium",
          course: "Web Development",
          completed: true,
        },
      ],
      sessions: [
        {
          id: "sess-1",
          title: "Java OOP & Generics Practice",
          course: "Java Programming",
          date: getOffsetDate(0),
          time: "17:00",
          duration: 1.5,
        },
        {
          id: "sess-2",
          title: "DOM Events & LocalStorage Workshop",
          course: "Web Development",
          date: getOffsetDate(1),
          time: "19:00",
          duration: 2,
        },
        {
          id: "sess-3",
          title: "Recursion & Tree Traversal Drills",
          course: "Data Structures",
          date: getOffsetDate(2),
          time: "16:30",
          duration: 1.5,
        },
        {
          id: "sess-4",
          title: "Python Data Analysis Mini-Project",
          course: "Python Programming",
          date: getOffsetDate(4),
          time: "10:00",
          duration: 2,
        },
      ],
      // Weekly hours ordered Mon -> Sun
      weeklyHours: [2.5, 3.0, 2.0, 3.5, 2.5, 1.5, 1.0],
      notifications: [
        {
          id: "notif-1",
          title: "Assignment Due Tomorrow",
          detail: "Implement Binary Search Tree in Java",
          unread: true,
        },
        {
          id: "notif-2",
          title: "Study Session Today at 5:00 PM",
          detail: "Java OOP & Generics Practice",
          unread: true,
        },
        {
          id: "notif-3",
          title: "Milestone Reached",
          detail: "You passed 80% in Web Development!",
          unread: false,
        },
      ],
    };
  }

  /* -------------------- State Load & Save -------------------- */
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createDefaultState();
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      return {
        ...createDefaultState(),
        ...parsed,
        preferences: { ...createDefaultState().preferences, ...(parsed.preferences || {}) },
      };
    } catch (err) {
      console.warn("Unable to read LocalStorage, using default state:", err);
      return createDefaultState();
    }
  }

  function saveState(nextState = state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextState));
    } catch (err) {
      console.warn("Unable to write LocalStorage:", err);
    }
  }

  let state = loadState();

  // Ephemeral UI state (current tab, search text, filters)
  const ui = {
    activeView: "dashboard",
    searchQuery: "",
    taskFilter: "all",
    plannerSelectedDate: null, // null means show whole week
  };

  /* -------------------- DOM References -------------------- */
  const dom = {
    sidebar: document.getElementById("sidebar"),
    sidebarOverlay: document.getElementById("sidebarOverlay"),
    openSidebarBtn: document.getElementById("openSidebarBtn"),
    closeSidebarBtn: document.getElementById("closeSidebarBtn"),
    navItems: document.querySelectorAll(".nav-item[data-section]"),
    sidebarTaskBadge: document.getElementById("sidebarTaskBadge"),
    logoutBtn: document.getElementById("logoutBtn"),

    welcomeHeading: document.getElementById("welcomeHeading"),
    currentDateText: document.getElementById("currentDateText"),
    profileName: document.getElementById("profileName"),
    profileProgram: document.getElementById("profileProgram"),
    profileTriggerBtn: document.getElementById("profileTriggerBtn"),

    globalSearchInput: document.getElementById("globalSearchInput"),
    clearSearchBtn: document.getElementById("clearSearchBtn"),
    searchBanner: document.getElementById("searchBanner"),
    searchQueryLabel: document.getElementById("searchQueryLabel"),
    resetSearchBannerBtn: document.getElementById("resetSearchBannerBtn"),

    themeToggleBtn: document.getElementById("themeToggleBtn"),
    sunIcon: document.getElementById("sunIcon"),
    moonIcon: document.getElementById("moonIcon"),

    notificationBtn: document.getElementById("notificationBtn"),
    notificationDropdown: document.getElementById("notificationDropdown"),
    notificationDot: document.getElementById("notificationDot"),
    notificationList: document.getElementById("notificationList"),
    markAllReadBtn: document.getElementById("markAllReadBtn"),

    viewSections: document.querySelectorAll(".view-section"),
    tasksPlannerSplit: document.getElementById("tasksPlannerSplit"),
    viewAllCoursesBtn: document.querySelector(".view-all-btn"),

    statTotalCourses: document.getElementById("statTotalCourses"),
    statCompletedTasks: document.getElementById("statCompletedTasks"),
    statPendingTasks: document.getElementById("statPendingTasks"),
    statLearningHours: document.getElementById("statLearningHours"),

    coursesGrid: document.getElementById("coursesGrid"),
    taskList: document.getElementById("taskList"),
    taskCounterLabel: document.getElementById("taskCounterLabel"),
    taskFilterTabs: document.querySelectorAll(".filter-tab"),
    openAddTaskBtn: document.getElementById("openAddTaskBtn"),

    weekStrip: document.getElementById("weekStrip"),
    plannerList: document.getElementById("plannerList"),
    plannerFilterLabel: document.getElementById("plannerFilterLabel"),
    showAllSessionsBtn: document.getElementById("showAllSessionsBtn"),
    openAddSessionBtn: document.getElementById("openAddSessionBtn"),

    weeklyGoalBadge: document.getElementById("weeklyGoalBadge"),
    chartTotalLabel: document.getElementById("chartTotalLabel"),
    weeklyChart: document.getElementById("weeklyChart"),
    avgCourseProgressText: document.getElementById("avgCourseProgressText"),
    avgCourseProgressBar: document.getElementById("avgCourseProgressBar"),
    courseProgressBreakdown: document.getElementById("courseProgressBreakdown"),
    progressCompletedCount: document.getElementById("progressCompletedCount"),
    taskCompletionRate: document.getElementById("taskCompletionRate"),
    progressWeeklyHours: document.getElementById("progressWeeklyHours"),
    weeklyGoalStatus: document.getElementById("weeklyGoalStatus"),

    settingsForm: document.getElementById("settingsForm"),
    settingStudentName: document.getElementById("settingStudentName"),
    settingProgram: document.getElementById("settingProgram"),
    settingWeeklyGoal: document.getElementById("settingWeeklyGoal"),
    settingTheme: document.getElementById("settingTheme"),
    resetDemoDataBtn: document.getElementById("resetDemoDataBtn"),

    taskModal: document.getElementById("taskModal"),
    taskModalTitle: document.getElementById("taskModalTitle"),
    taskForm: document.getElementById("taskForm"),
    taskIdInput: document.getElementById("taskIdInput"),
    taskTitleInput: document.getElementById("taskTitleInput"),
    taskDueDateInput: document.getElementById("taskDueDateInput"),
    taskPriorityInput: document.getElementById("taskPriorityInput"),
    taskCourseInput: document.getElementById("taskCourseInput"),

    plannerModal: document.getElementById("plannerModal"),
    plannerModalTitle: document.getElementById("plannerModalTitle"),
    plannerForm: document.getElementById("plannerForm"),
    sessionIdInput: document.getElementById("sessionIdInput"),
    sessionTitleInput: document.getElementById("sessionTitleInput"),
    sessionCourseInput: document.getElementById("sessionCourseInput"),
    sessionDateInput: document.getElementById("sessionDateInput"),
    sessionTimeInput: document.getElementById("sessionTimeInput"),
    sessionDurationInput: document.getElementById("sessionDurationInput"),

    courseModal: document.getElementById("courseModal"),
    courseModalTitle: document.getElementById("courseModalTitle"),
    courseModalBody: document.getElementById("courseModalBody"),

    logoutModal: document.getElementById("logoutModal"),
    resumeSessionBtn: document.getElementById("resumeSessionBtn"),

    toastContainer: document.getElementById("toastContainer"),
  };

  /* -------------------- Course Icon SVG Library -------------------- */
  function getCourseIconSVG(iconType) {
    const icons = {
      java: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg>`,
      web: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/></svg>`,
      python: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
      dsa: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4m0 0H6v4m6-4h6v4"/></svg>`,
    };
    return icons[iconType] || icons.web;
  }

  /* -------------------- Toast Feedback -------------------- */
  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    dom.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transform = "translateY(6px)";
      toast.style.transition = "opacity 0.2s ease, transform 0.2s ease";
      setTimeout(() => toast.remove(), 220);
    }, 2600);
  }

  /* -------------------- Theme Management -------------------- */
  function applyTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", normalized);
    state.preferences.theme = normalized;

    if (normalized === "dark") {
      dom.sunIcon.classList.remove("hidden");
      dom.moonIcon.classList.add("hidden");
    } else {
      dom.sunIcon.classList.add("hidden");
      dom.moonIcon.classList.remove("hidden");
    }

    if (dom.settingTheme) {
      dom.settingTheme.value = normalized;
    }
    saveState();
  }

  /* -------------------- Navigation & View Switching -------------------- */
  function setActiveView(viewName) {
    ui.activeView = viewName;

    dom.navItems.forEach((item) => {
      item.classList.toggle("active", item.dataset.section === viewName);
    });

    dom.viewSections.forEach((section) => {
      const views = (section.dataset.views || "").split(",");
      section.classList.toggle("active", views.includes(viewName));
    });

    // When viewing Tasks or Study Planner alone, let the container span full width
    const isSplitNeeded = viewName === "dashboard";
    dom.tasksPlannerSplit.classList.toggle("single-column", !isSplitNeeded);
    dom.tasksPlannerSplit.classList.toggle(
      "hidden",
      !["dashboard", "tasks", "planner"].includes(viewName)
    );

    if (dom.viewAllCoursesBtn) {
      dom.viewAllCoursesBtn.classList.toggle("hidden", viewName === "courses");
    }

    closeMobileSidebar();
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add("open");
    dom.sidebarOverlay.classList.add("show");
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove("open");
    dom.sidebarOverlay.classList.remove("show");
  }

  /* -------------------- Modal Helpers -------------------- */
  function openModal(modalEl) {
    modalEl.classList.remove("hidden");
  }

  function closeModal(modalEl) {
    modalEl.classList.add("hidden");
  }

  /* -------------------- Render: Header & Profile -------------------- */
  function renderHeader() {
    const name = state.preferences.name.trim() || "Student";
    dom.welcomeHeading.textContent = `Welcome back, ${name}!`;
    dom.profileName.textContent = name;
    dom.profileProgram.textContent = state.preferences.program || "College Student";

    const todayLabel = new Date().toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    dom.currentDateText.textContent = `${todayLabel} — Stay focused on your learning goals.`;

    // Populate Settings inputs
    dom.settingStudentName.value = name;
    dom.settingProgram.value = state.preferences.program;
    dom.settingWeeklyGoal.value = state.preferences.weeklyGoal;
    dom.settingTheme.value = state.preferences.theme;
  }

  /* -------------------- Render: Overview Stat Cards -------------------- */
  function renderOverview() {
    const totalCourses = state.courses.length;
    const completedTasks = state.tasks.filter((t) => t.completed).length;
    const pendingTasks = state.tasks.filter((t) => !t.completed).length;
    const totalHours = state.weeklyHours.reduce((sum, h) => sum + h, 0);

    dom.statTotalCourses.textContent = totalCourses;
    dom.statCompletedTasks.textContent = completedTasks;
    dom.statPendingTasks.textContent = pendingTasks;
    dom.statLearningHours.textContent = `${Number(totalHours.toFixed(1))}h`;
    dom.sidebarTaskBadge.textContent = pendingTasks;
  }

  /* -------------------- Render: Notifications -------------------- */
  function renderNotifications() {
    const unreadCount = state.notifications.filter((n) => n.unread).length;
    dom.notificationDot.classList.toggle("hidden", unreadCount === 0);

    if (state.notifications.length === 0) {
      dom.notificationList.innerHTML = `<li class="notification-item"><span>No notifications right now.</span></li>`;
      return;
    }

    dom.notificationList.innerHTML = state.notifications
      .map(
        (n) => `
        <li class="notification-item ${n.unread ? "unread" : ""}">
          <strong>${escapeHTML(n.title)}</strong>
          <span>${escapeHTML(n.detail)}</span>
        </li>
      `
      )
      .join("");
  }

  /* -------------------- Render: My Courses -------------------- */
  function renderCourses() {
    const query = ui.searchQuery.trim().toLowerCase();
    const filtered = state.courses.filter(
      (c) =>
        c.name.toLowerCase().includes(query) ||
        c.code.toLowerCase().includes(query) ||
        c.nextTopic.toLowerCase().includes(query)
    );

    if (filtered.length === 0) {
      dom.coursesGrid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          No courses match "<strong>${escapeHTML(ui.searchQuery)}</strong>".
        </div>
      `;
      return;
    }

    dom.coursesGrid.innerHTML = filtered
      .map(
        (course) => `
        <article class="card course-card">
          <div class="course-top">
            <div class="course-icon-box" style="background: ${course.accentBg}; color: ${course.accentColor};">
              ${getCourseIconSVG(course.iconType)}
            </div>
            <span class="course-tag">${escapeHTML(course.code)}</span>
          </div>

          <div>
            <h3 class="course-title">${escapeHTML(course.name)}</h3>
            <p class="course-meta">${course.completedModules}/${course.totalModules} modules • ${escapeHTML(course.instructor)}</p>
          </div>

          <div>
            <div class="course-progress-row">
              <span>Progress</span>
              <span>${course.progress}%</span>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${course.progress}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width: ${course.progress}%"></div>
            </div>
          </div>

          <button class="btn btn-primary continue-course-btn" data-course-id="${course.id}">
            Continue Learning
          </button>
        </article>
      `
      )
      .join("");
  }

  /* -------------------- Render: My Tasks -------------------- */
  function renderTasks() {
    const query = ui.searchQuery.trim().toLowerCase();

    const filtered = state.tasks.filter((task) => {
      const matchesStatus =
        ui.taskFilter === "all" ||
        (ui.taskFilter === "pending" && !task.completed) ||
        (ui.taskFilter === "completed" && task.completed);

      const matchesSearch =
        !query ||
        task.title.toLowerCase().includes(query) ||
        task.course.toLowerCase().includes(query) ||
        task.priority.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });

    dom.taskCounterLabel.textContent = `${filtered.length} task${filtered.length === 1 ? "" : "s"}`;

    if (filtered.length === 0) {
      dom.taskList.innerHTML = `
        <li class="empty-state">
          No tasks found. Click <strong>+ Add Task</strong> to create a new assignment or study item.
        </li>
      `;
      return;
    }

    dom.taskList.innerHTML = filtered
      .map((task) => {
        const priorityClass = `badge-${task.priority.toLowerCase()}`;
        const statusClass = task.completed ? "badge-completed" : "badge-pending";
        const statusLabel = task.completed ? "Completed" : "Pending";

        return `
          <li class="task-item ${task.completed ? "completed" : ""}">
            <div class="task-left">
              <button
                class="task-check-btn"
                data-action="toggle-task"
                data-task-id="${task.id}"
                aria-label="${task.completed ? "Mark task as pending" : "Mark task as completed"}"
                title="${task.completed ? "Mark as Pending" : "Mark as Completed"}"
              >
                ${
                  task.completed
                    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`
                    : ""
                }
              </button>

              <div class="task-content">
                <p class="task-title">${escapeHTML(task.title)}</p>
                <div class="task-meta-row">
                  <span>Due: ${formatShortDate(task.dueDate)}</span>
                  <span>• ${escapeHTML(task.course)}</span>
                  <span class="badge ${priorityClass}">${escapeHTML(task.priority)}</span>
                  <span class="badge ${statusClass}">${statusLabel}</span>
                </div>
              </div>
            </div>

            <div class="task-actions">
              <button
                class="action-icon-btn"
                data-action="edit-task"
                data-task-id="${task.id}"
                aria-label="Edit task"
                title="Edit task"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>
              <button
                class="action-icon-btn delete"
                data-action="delete-task"
                data-task-id="${task.id}"
                aria-label="Delete task"
                title="Delete task"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                </svg>
              </button>
            </div>
          </li>
        `;
      })
      .join("");
  }

  /* -------------------- Render: Weekly Study Planner -------------------- */
  function renderStudyPlanner() {
    // Build 7-day strip starting from today
    const days = [];
    for (let i = 0; i < 7; i++) {
      const dateStr = getOffsetDate(i);
      const [y, m, d] = dateStr.split("-").map(Number);
      const dateObj = new Date(y, m - 1, d);
      const hasSession = state.sessions.some((s) => s.date === dateStr);
      days.push({
        dateStr,
        dayName: dateObj.toLocaleDateString("en-US", { weekday: "short" }),
        dayNum: d,
        hasSession,
      });
    }

    dom.weekStrip.innerHTML = days
      .map(
        (day) => `
        <button
          class="day-pill ${ui.plannerSelectedDate === day.dateStr ? "active" : ""}"
          data-planner-date="${day.dateStr}"
          title="Filter sessions on ${formatShortDate(day.dateStr)}"
        >
          <span class="day-pill-name">${day.dayName}</span>
          <span class="day-pill-num">${day.dayNum}</span>
          ${day.hasSession ? `<span class="day-pill-dot" aria-hidden="true"></span>` : `<span style="height:5px;"></span>`}
        </button>
      `
      )
      .join("");

    // Filter & sort sessions chronologically
    const sortedSessions = [...state.sessions]
      .filter((s) => !ui.plannerSelectedDate || s.date === ui.plannerSelectedDate)
      .sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));

    if (ui.plannerSelectedDate) {
      dom.plannerFilterLabel.textContent = `Sessions on ${formatShortDate(ui.plannerSelectedDate)}`;
      dom.showAllSessionsBtn.classList.remove("hidden");
    } else {
      dom.plannerFilterLabel.textContent = `All upcoming sessions (${sortedSessions.length})`;
      dom.showAllSessionsBtn.classList.add("hidden");
    }

    if (sortedSessions.length === 0) {
      dom.plannerList.innerHTML = `
        <li class="empty-state">
          No study sessions scheduled${ui.plannerSelectedDate ? " for this day" : ""}. Click <strong>+ Add Session</strong> to plan one.
        </li>
      `;
      return;
    }

    dom.plannerList.innerHTML = sortedSessions
      .map(
        (session) => `
        <li class="planner-item">
          <div class="planner-time-box">
            <span class="planner-time">${formatTime(session.time)}</span>
            <span class="planner-date">${formatShortDate(session.date)}</span>
          </div>

          <div class="planner-info">
            <p class="planner-title">${escapeHTML(session.title)}</p>
            <p class="planner-sub">${escapeHTML(session.course)} • ${session.duration} hr${session.duration === 1 ? "" : "s"}</p>
          </div>

          <div class="task-actions">
            <button
              class="action-icon-btn"
              data-action="edit-session"
              data-session-id="${session.id}"
              aria-label="Edit study session"
              title="Edit session"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </svg>
            </button>
            <button
              class="action-icon-btn delete"
              data-action="delete-session"
              data-session-id="${session.id}"
              aria-label="Delete study session"
              title="Delete session"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
              </svg>
            </button>
          </div>
        </li>
      `
      )
      .join("");
  }

  /* -------------------- Render: Learning Progress & Chart -------------------- */
  function renderProgress() {
    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const maxHours = Math.max(...state.weeklyHours, 5);
    const totalHours = state.weeklyHours.reduce((sum, h) => sum + h, 0);
    const weeklyGoal = Number(state.preferences.weeklyGoal) || 20;

    dom.weeklyGoalBadge.textContent = `Goal: ${weeklyGoal}h / week`;
    dom.chartTotalLabel.textContent = `${Number(totalHours.toFixed(1))} hrs logged`;

    dom.weeklyChart.innerHTML = state.weeklyHours
      .map((hours, index) => {
        const heightPct = Math.round((hours / maxHours) * 100);
        return `
          <div class="chart-col" title="${dayLabels[index]}: ${hours} hours studied">
            <div class="chart-bar-wrap">
              <div class="chart-bar" style="height: ${Math.max(heightPct, 6)}%;">
                <span class="chart-bar-value">${hours}h</span>
              </div>
            </div>
            <span class="chart-day">${dayLabels[index]}</span>
          </div>
        `;
      })
      .join("");

    // Average Course Completion
    const avgProgress =
      state.courses.length > 0
        ? Math.round(
            state.courses.reduce((sum, c) => sum + c.progress, 0) / state.courses.length
          )
        : 0;

    dom.avgCourseProgressText.textContent = `${avgProgress}%`;
    dom.avgCourseProgressBar.style.width = `${avgProgress}%`;

    dom.courseProgressBreakdown.innerHTML = state.courses
      .map(
        (c) => `
        <div class="breakdown-row">
          <span>${escapeHTML(c.name)}</span>
          <strong>${c.progress}%</strong>
        </div>
      `
      )
      .join("");

    // Task Completion & Weekly Study Goal Cards
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter((t) => t.completed).length;
    const rate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

    dom.progressCompletedCount.textContent = `${completedTasks} / ${totalTasks}`;
    dom.taskCompletionRate.textContent = `${rate}% completion rate`;

    const formattedHours = Number(totalHours.toFixed(1));
    dom.progressWeeklyHours.textContent = `${formattedHours}h / ${weeklyGoal}h`;
    const remaining = Math.max(0, Number((weeklyGoal - formattedHours).toFixed(1)));
    dom.weeklyGoalStatus.textContent =
      remaining === 0 ? "Goal achieved!" : `${remaining}h left to target`;
  }

  /* -------------------- Master Render Function -------------------- */
  function renderAll() {
    renderHeader();
    renderOverview();
    renderNotifications();
    renderCourses();
    renderTasks();
    renderStudyPlanner();
    renderProgress();
  }

  /* -------------------- Event Handlers: Navigation -------------------- */
  dom.navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveView(btn.dataset.section);
    });
  });

  if (dom.viewAllCoursesBtn) {
    dom.viewAllCoursesBtn.addEventListener("click", () => setActiveView("courses"));
  }

  dom.profileTriggerBtn.addEventListener("click", () => setActiveView("settings"));
  dom.openSidebarBtn.addEventListener("click", openMobileSidebar);
  dom.closeSidebarBtn.addEventListener("click", closeMobileSidebar);
  dom.sidebarOverlay.addEventListener("click", closeMobileSidebar);

  dom.logoutBtn.addEventListener("click", () => {
    closeMobileSidebar();
    openModal(dom.logoutModal);
  });

  dom.resumeSessionBtn.addEventListener("click", () => {
    closeModal(dom.logoutModal);
    setActiveView("dashboard");
    showToast("Welcome back to your learnOS workspace!");
  });

  /* -------------------- Event Handlers: Search -------------------- */
  function updateSearch(value) {
    ui.searchQuery = value;
    const hasQuery = value.trim().length > 0;
    dom.clearSearchBtn.classList.toggle("hidden", !hasQuery);
    dom.searchBanner.classList.toggle("hidden", !hasQuery);
    dom.searchQueryLabel.textContent = value.trim();
    renderCourses();
    renderTasks();
  }

  dom.globalSearchInput.addEventListener("input", (e) => {
    updateSearch(e.target.value);
  });

  dom.clearSearchBtn.addEventListener("click", () => {
    dom.globalSearchInput.value = "";
    updateSearch("");
  });

  dom.resetSearchBannerBtn.addEventListener("click", () => {
    dom.globalSearchInput.value = "";
    updateSearch("");
  });

  /* -------------------- Event Handlers: Theme & Notifications -------------------- */
  dom.themeToggleBtn.addEventListener("click", () => {
    const nextTheme = state.preferences.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    showToast(`Switched to ${nextTheme} mode`);
  });

  dom.notificationBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isHidden = dom.notificationDropdown.classList.toggle("hidden");
    dom.notificationBtn.setAttribute("aria-expanded", String(!isHidden));
  });

  dom.markAllReadBtn.addEventListener("click", () => {
    state.notifications = state.notifications.map((n) => ({ ...n, unread: false }));
    saveState();
    renderNotifications();
    showToast("All notifications marked as read");
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".notification-wrapper")) {
      dom.notificationDropdown.classList.add("hidden");
      dom.notificationBtn.setAttribute("aria-expanded", "false");
    }
  });

  /* -------------------- Event Handlers: Courses (Continue Learning) -------------------- */
  dom.coursesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".continue-course-btn");
    if (!btn) return;
    const course = state.courses.find((c) => c.id === btn.dataset.courseId);
    if (!course) return;

    dom.courseModalTitle.textContent = course.name;
    const isDone = course.progress >= 100;

    dom.courseModalBody.innerHTML = `
      <div>
        <p><strong>${escapeHTML(course.code)}</strong> • ${escapeHTML(course.instructor)}</p>
        <p style="margin-top:0.35rem;">Current Progress: <strong>${course.progress}%</strong> (${course.completedModules}/${course.totalModules} modules completed)</p>
      </div>

      <div class="module-list">
        <div class="module-item">
          <span>Up Next: <strong>${escapeHTML(course.nextTopic)}</strong></span>
          <span class="badge badge-pending">${isDone ? "Completed" : "In Progress"}</span>
        </div>
      </div>

      <div class="modal-actions">
        <button type="button" class="btn btn-ghost" id="closeCourseModalBtn">Close</button>
        <button type="button" class="btn btn-primary" id="completeModuleBtn" ${isDone ? "disabled" : ""}>
          ${isDone ? "Course Completed" : "Complete Next Module (+1h)"}
        </button>
      </div>
    `;

    openModal(dom.courseModal);

    document.getElementById("closeCourseModalBtn").addEventListener("click", () => {
      closeModal(dom.courseModal);
    });

    document.getElementById("completeModuleBtn").addEventListener("click", () => {
      if (course.completedModules < course.totalModules) {
        course.completedModules += 1;
      }
      course.progress = Math.min(
        100,
        Math.round((course.completedModules / course.totalModules) * 100)
      );

      // Add +1 study hour to today's weekday slot (0 = Mon ... 6 = Sun)
      const jsDay = new Date().getDay();
      const chartIndex = jsDay === 0 ? 6 : jsDay - 1;
      state.weeklyHours[chartIndex] = Number((state.weeklyHours[chartIndex] + 1).toFixed(1));

      saveState();
      renderAll();
      closeModal(dom.courseModal);
      showToast(`Progress updated in ${course.name} (${course.progress}%)`);
    });
  });

  /* -------------------- Event Handlers: Tasks CRUD -------------------- */
  dom.taskFilterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      ui.taskFilter = tab.dataset.taskFilter;
      dom.taskFilterTabs.forEach((t) => t.classList.toggle("active", t === tab));
      renderTasks();
    });
  });

  dom.openAddTaskBtn.addEventListener("click", () => {
    dom.taskModalTitle.textContent = "Add New Task";
    dom.taskForm.reset();
    dom.taskIdInput.value = "";
    dom.taskDueDateInput.value = getOffsetDate(1);
    openModal(dom.taskModal);
    dom.taskTitleInput.focus();
  });

  dom.taskForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = dom.taskIdInput.value;
    const title = dom.taskTitleInput.value.trim();
    const dueDate = dom.taskDueDateInput.value;
    const priority = dom.taskPriorityInput.value;
    const course = dom.taskCourseInput.value;

    if (!title || !dueDate) return;

    if (id) {
      // Edit existing task
      const existing = state.tasks.find((t) => t.id === id);
      if (existing) {
        existing.title = title;
        existing.dueDate = dueDate;
        existing.priority = priority;
        existing.course = course;
        showToast("Task updated successfully");
      }
    } else {
      // Create new task
      state.tasks.unshift({
        id: `task-${Date.now()}`,
        title,
        dueDate,
        priority,
        course,
        completed: false,
      });
      showToast("New task added");
    }

    saveState();
    renderAll();
    closeModal(dom.taskModal);
  });

  dom.taskList.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("[data-action]");
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    const taskId = actionBtn.dataset.taskId;
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;

    if (action === "toggle-task") {
      task.completed = !task.completed;
      saveState();
      renderAll();
      showToast(task.completed ? "Task marked as completed" : "Task moved back to pending");
    } else if (action === "edit-task") {
      dom.taskModalTitle.textContent = "Edit Task";
      dom.taskIdInput.value = task.id;
      dom.taskTitleInput.value = task.title;
      dom.taskDueDateInput.value = task.dueDate;
      dom.taskPriorityInput.value = task.priority;
      dom.taskCourseInput.value = task.course;
      openModal(dom.taskModal);
    } else if (action === "delete-task") {
      state.tasks = state.tasks.filter((t) => t.id !== taskId);
      saveState();
      renderAll();
      showToast("Task deleted");
    }
  });

  /* -------------------- Event Handlers: Study Planner CRUD -------------------- */
  dom.weekStrip.addEventListener("click", (e) => {
    const pill = e.target.closest(".day-pill");
    if (!pill) return;
    const clickedDate = pill.dataset.plannerDate;
    ui.plannerSelectedDate = ui.plannerSelectedDate === clickedDate ? null : clickedDate;
    renderStudyPlanner();
  });

  dom.showAllSessionsBtn.addEventListener("click", () => {
    ui.plannerSelectedDate = null;
    renderStudyPlanner();
  });

  dom.openAddSessionBtn.addEventListener("click", () => {
    dom.plannerModalTitle.textContent = "Schedule Study Session";
    dom.plannerForm.reset();
    dom.sessionIdInput.value = "";
    dom.sessionDateInput.value = ui.plannerSelectedDate || getOffsetDate(0);
    dom.sessionTimeInput.value = "18:00";
    dom.sessionDurationInput.value = "1.5";
    openModal(dom.plannerModal);
    dom.sessionTitleInput.focus();
  });

  dom.plannerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const id = dom.sessionIdInput.value;
    const title = dom.sessionTitleInput.value.trim();
    const course = dom.sessionCourseInput.value;
    const date = dom.sessionDateInput.value;
    const time = dom.sessionTimeInput.value;
    const duration = Number(dom.sessionDurationInput.value) || 1;

    if (!title || !date || !time) return;

    if (id) {
      const existing = state.sessions.find((s) => s.id === id);
      if (existing) {
        existing.title = title;
        existing.course = course;
        existing.date = date;
        existing.time = time;
        existing.duration = duration;
        showToast("Study session updated");
      }
    } else {
      state.sessions.push({
        id: `sess-${Date.now()}`,
        title,
        course,
        date,
        time,
        duration,
      });
      showToast("Study session scheduled");
    }

    saveState();
    renderAll();
    closeModal(dom.plannerModal);
  });

  dom.plannerList.addEventListener("click", (e) => {
    const actionBtn = e.target.closest("[data-action]");
    if (!actionBtn) return;

    const action = actionBtn.dataset.action;
    const sessionId = actionBtn.dataset.sessionId;
    const session = state.sessions.find((s) => s.id === sessionId);
    if (!session) return;

    if (action === "edit-session") {
      dom.plannerModalTitle.textContent = "Edit Study Session";
      dom.sessionIdInput.value = session.id;
      dom.sessionTitleInput.value = session.title;
      dom.sessionCourseInput.value = session.course;
      dom.sessionDateInput.value = session.date;
      dom.sessionTimeInput.value = session.time;
      dom.sessionDurationInput.value = session.duration;
      openModal(dom.plannerModal);
    } else if (action === "delete-session") {
      state.sessions = state.sessions.filter((s) => s.id !== sessionId);
      saveState();
      renderAll();
      showToast("Study session removed");
    }
  });

  /* -------------------- Event Handlers: Settings -------------------- */
  dom.settingsForm.addEventListener("submit", (e) => {
    e.preventDefault();
    state.preferences.name = dom.settingStudentName.value.trim() || "Student";
    state.preferences.program = dom.settingProgram.value.trim() || "B.S. Computer Science";
    state.preferences.weeklyGoal = Math.max(1, Number(dom.settingWeeklyGoal.value) || 20);
    applyTheme(dom.settingTheme.value);
    saveState();
    renderAll();
    showToast("Preferences saved");
  });

  dom.resetDemoDataBtn.addEventListener("click", () => {
    state = createDefaultState();
    ui.searchQuery = "";
    ui.taskFilter = "all";
    ui.plannerSelectedDate = null;
    dom.globalSearchInput.value = "";
    dom.clearSearchBtn.classList.add("hidden");
    dom.searchBanner.classList.add("hidden");
    applyTheme(state.preferences.theme);
    saveState();
    renderAll();
    showToast("Sample student data restored");
  });

  /* -------------------- Global Modal Close Listeners -------------------- */
  document.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => {
      const targetId = el.dataset.closeModal;
      const modal = document.getElementById(targetId);
      if (modal) closeModal(modal);
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      [dom.taskModal, dom.plannerModal, dom.courseModal, dom.logoutModal].forEach((m) =>
        closeModal(m)
      );
      closeMobileSidebar();
    }
  });

  /* -------------------- Initialize Application -------------------- */
  applyTheme(state.preferences.theme);
  renderAll();
  setActiveView("dashboard");
})();
