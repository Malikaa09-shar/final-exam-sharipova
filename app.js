(function () {
  "use strict";

  const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
  const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";
  const LOCAL_KEY = "greenpulse-demo-v1";
  const nicknameInput = document.getElementById("nickname");
  const form = document.getElementById("habitForm");
  const list = document.getElementById("habitList");
  const statusPanel = document.getElementById("statusPanel");
  const statusText = document.getElementById("statusText");
  const emptyPanel = document.getElementById("emptyPanel");
  const toast = document.getElementById("toast");
  const today = HabitRules.dateKey(new Date());
  const hasSupabaseConfig = SUPABASE_URL.startsWith("https://") &&
    SUPABASE_URL !== "YOUR_SUPABASE_PROJECT_URL" && SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY";
  const client = hasSupabaseConfig && window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
    : null;

  let state = { habits: [], checkins: [], loading: false, error: "", success: "", showArchived: false };
  let toastTimer = null;
  const savedNickname = localStorage.getItem("greenpulse-nickname") || "";
  nicknameInput.value = savedNickname;

  function setStatus(message, kind) {
    statusPanel.hidden = !message;
    statusText.textContent = message || "";
    statusPanel.className = "status-panel" + (kind ? " " + kind : "");
  }

  function showToast(message, isError) {
    toast.textContent = message;
    toast.className = "toast show" + (isError ? " error" : "");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { toast.className = "toast"; }, 2600);
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function readLocal() {
    try {
      const data = JSON.parse(localStorage.getItem(LOCAL_KEY) || "{}");
      return { habits: data.habits || [], checkins: data.checkins || [] };
    } catch (error) {
      return { habits: [], checkins: [] };
    }
  }

  function writeLocal() {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ habits: state.habits, checkins: state.checkins }));
  }

  function setLoading(value) {
    state.loading = value;
    if (value) setStatus("Loading your habits…", "");
  }

  async function loadData() {
    const validation = HabitRules.validateNickname(nicknameInput.value);
    if (!validation.ok) {
      state.habits = [];
      state.checkins = [];
      state.error = "Enter a nickname to load or create your sport habits.";
      render();
      return;
    }
    const nickname = validation.value;
    localStorage.setItem("greenpulse-nickname", nickname);
    setLoading(true);
    state.error = "";
    try {
      if (client) {
        const response = await client.from("habits").select("*").eq("nickname", nickname).order("created_at", { ascending: false });
        if (response.error) throw response.error;
        state.habits = response.data || [];
        if (state.habits.length) {
          const ids = state.habits.map(function (habit) { return habit.id; });
          const checks = await client.from("checkins").select("*").in("habit_id", ids).order("checkin_date", { ascending: true });
          if (checks.error) throw checks.error;
          state.checkins = checks.data || [];
        } else {
          state.checkins = [];
        }
      } else {
        const local = readLocal();
        state.habits = local.habits.filter(function (habit) { return habit.nickname === nickname; });
        const ids = new Set(state.habits.map(function (habit) { return habit.id; }));
        state.checkins = local.checkins.filter(function (checkin) { return ids.has(checkin.habit_id); });
      }
      state.success = "";
    } catch (error) {
      state.error = error.message || "Could not load data. Check your connection and database policies.";
    } finally {
      state.loading = false;
      render();
    }
  }

  async function createHabit(event) {
    event.preventDefault();
    const nickname = HabitRules.validateNickname(nicknameInput.value);
    const habitName = HabitRules.validateHabitName(document.getElementById("habitName").value);
    const goal = HabitRules.validateWeeklyGoal(document.getElementById("weeklyGoal").value);
    if (!nickname.ok) return showToast(nickname.message, true);
    if (!habitName.ok) return showToast(habitName.message, true);
    if (!goal.ok) return showToast(goal.message, true);
    const payload = { nickname: nickname.value, name: habitName.value, category: "Sport", goal_per_week: goal.value, archived: false };
    state.loading = true;
    render();
    try {
      if (client) {
        const result = await client.from("habits").insert(payload).select().single();
        if (result.error) throw result.error;
        state.habits.unshift(result.data);
      } else {
        const local = readLocal();
        const habit = Object.assign({ id: crypto.randomUUID(), created_at: new Date().toISOString() }, payload);
        local.habits.unshift(habit);
        localStorage.setItem(LOCAL_KEY, JSON.stringify(local));
        state.habits.unshift(habit);
      }
      document.getElementById("habitName").value = "";
      state.success = "Sport habit added.";
      showToast(state.success, false);
    } catch (error) {
      state.error = error.message || "Could not add this habit. Check the database insert policy.";
    } finally {
      state.loading = false;
      render();
    }
  }

  async function checkIn(habitId, button) {
    const allowed = HabitRules.canCheckIn(habitId, today, state.checkins, today);
    if (!allowed.ok) return showToast(allowed.message, true);
    const payload = Object.assign({}, allowed.value, { nickname: HabitRules.validateNickname(nicknameInput.value).value });
    button.disabled = true;
    button.textContent = "Saving…";
    try {
      if (client) {
        const result = await client.from("checkins").insert(payload).select().single();
        if (result.error) throw result.error;
        state.checkins.push(result.data);
      } else {
        const local = readLocal();
        const record = Object.assign({ id: crypto.randomUUID(), created_at: new Date().toISOString() }, payload);
        local.checkins.push(record);
        localStorage.setItem(LOCAL_KEY, JSON.stringify(local));
        state.checkins.push(record);
      }
      state.success = "+10 XP — check-in saved.";
      showToast(state.success, false);
    } catch (error) {
      state.error = error.message || "Could not save check-in. You may already have checked in today.";
      showToast(state.error, true);
    }
    render();
  }

  async function updateArchive(habitId, archived) {
    try {
      if (client) {
        const result = await client.from("habits").update({ archived: archived }).eq("id", habitId).eq("nickname", HabitRules.validateNickname(nicknameInput.value).value).select().single();
        if (result.error) throw result.error;
      } else {
        state.habits = HabitRules.setArchived(state.habits, habitId, archived);
        writeLocal();
      }
      state.habits = HabitRules.setArchived(state.habits, habitId, archived);
      state.success = archived ? "Habit archived. Its history is safe." : "Habit restored.";
      showToast(state.success, false);
    } catch (error) {
      state.error = error.message || "Could not update this habit.";
      showToast(state.error, true);
    }
    render();
  }

  function updateOverview() {
    const recent = state.checkins.filter(function (entry) {
      return entry.checkin_date >= HabitRules.shiftDate(today, -6) && entry.checkin_date <= today;
    });
    const xp = HabitRules.xpSummary(state.checkins);
    document.getElementById("weekTotal").textContent = String(recent.length);
    document.getElementById("weekCaption").textContent = recent.length === 1 ? "check-in" : "check-ins";
    document.getElementById("xpTotal").textContent = String(xp.xp);
    document.getElementById("levelTotal").textContent = String(xp.level);
    const activeCount = HabitRules.visibleHabits(state.habits, false).length;
    const archivedCount = state.habits.length - activeCount;
    document.getElementById("habitCount").textContent = (state.showArchived ? archivedCount : activeCount) + (state.showArchived ? " archived" : activeCount === 1 ? " habit" : " habits");
    document.getElementById("archiveCount").textContent = String(archivedCount);
  }

  function renderHabit(habit) {
    const checks = state.checkins.filter(function (entry) { return entry.habit_id === habit.id; });
    const streak = HabitRules.streakStats(checks, today);
    const week = HabitRules.weeklyProgress(checks, habit.goal_per_week, today);
    const checkedToday = checks.some(function (entry) { return entry.checkin_date === today; });
    const card = el("article", "habit-card");
    const head = el("div", "habit-card-head");
    const titleGroup = el("div");
    titleGroup.append(el("h3", "habit-name", habit.name), el("div", "habit-meta", (habit.category || "Sport") + " · " + habit.goal_per_week + " days / week"));
    head.append(titleGroup, el("span", "goal-label", week.count + " / " + week.goal + " THIS WEEK"));
    card.append(head);

    const stats = el("div", "stats");
    const current = el("span", "stat"); current.append(el("strong", "highlight", String(streak.current)), document.createTextNode(" day streak"));
    const longest = el("span", "stat"); longest.append(el("strong", "", String(streak.longest)), document.createTextNode(" best streak"));
    const earned = el("span", "stat"); earned.append(el("strong", "", String(checks.length * HabitRules.XP_PER_CHECKIN)), document.createTextNode(" XP"));
    stats.append(current, longest, earned); card.append(stats);

    const strip = el("div", "week-track"); strip.setAttribute("aria-label", "Last 14 days of check-ins");
    const days = HabitRules.lastFourteenDays(today);
    days.forEach(function (day) {
      const cell = el("span", "day-cell" + (streak.dates.includes(day) ? " done" : "") + (day === today ? " today" : ""));
      cell.title = day;
      cell.setAttribute("aria-label", day + (streak.dates.includes(day) ? ": completed" : ": not completed"));
      strip.appendChild(cell);
    });
    card.append(strip);
    const daysLabel = el("div", "days-label"); daysLabel.append(el("span", "", "14 DAYS AGO"), el("span", "", "TODAY")); card.append(daysLabel);

    const row = el("div", "checkin-row");
    row.append(el("span", "checkin-note", state.showArchived ? "Archived · check-in history preserved." : week.complete ? "Weekly goal reached — nice work." : "Small, steady progress adds up."));
    const action = el("button", state.showArchived ? "button button-quiet archive-button" : "button button-primary", state.showArchived ? "Restore habit" : checkedToday ? "Checked in today ✓" : "Check in today · +10 XP");
    action.type = "button";
    if (state.showArchived) action.dataset.restore = habit.id;
    else { action.disabled = checkedToday || state.loading; action.dataset.checkin = habit.id; }
    const archive = el("button", "button button-quiet archive-button", state.showArchived ? "Keep archived" : "Archive");
    archive.type = "button"; archive.disabled = state.showArchived; archive.dataset.archive = habit.id;
    row.append(action, archive); card.append(row);
    return card;
  }

  function render() {
    updateOverview();
    list.replaceChildren();
    if (state.loading) setStatus("Loading and saving your progress…", "");
    else if (state.error) {
      statusPanel.hidden = false; statusPanel.className = "error-panel";
      statusPanel.replaceChildren(document.createTextNode(state.error + " "));
      const retry = el("button", "retry-button", "Try again"); retry.type = "button"; retry.id = "retryLoad"; statusPanel.appendChild(retry);
    } else if (state.success) setStatus(state.success, "success-panel");
    else setStatus(client ? "Synced with Supabase" : "Preview mode · saved on this device", "");
    const visible = HabitRules.visibleHabits(state.habits, state.showArchived);
    visible.forEach(function (habit) { list.appendChild(renderHabit(habit)); });
    const emptyTitle = document.getElementById("emptyTitle");
    const emptyCopy = document.getElementById("emptyCopy");
    emptyTitle.textContent = state.showArchived ? "No archived habits" : "Your first habit starts here";
    emptyCopy.textContent = state.showArchived ? "Habits you archive stay here with their full check-in history. Restore one any time." : "Add one small sport goal. You can check in once a day and watch your streak grow.";
    document.getElementById("jumpToForm").hidden = state.showArchived;
    emptyPanel.hidden = state.loading || Boolean(state.error) || visible.length > 0;
    document.getElementById("activeTab").classList.toggle("is-active", !state.showArchived);
    document.getElementById("activeTab").setAttribute("aria-pressed", String(!state.showArchived));
    document.getElementById("archiveTab").classList.toggle("is-active", state.showArchived);
    document.getElementById("archiveTab").setAttribute("aria-pressed", String(state.showArchived));
    if (!visible.length && !state.loading && !state.error) statusPanel.hidden = false;
    document.getElementById("connectionLabel").textContent = client ? "DATABASE CONNECTED" : "LOCAL PREVIEW";
    document.querySelector(".connection i").style.background = client ? "var(--green)" : "var(--warn)";
  }

  form.addEventListener("submit", createHabit);
  nicknameInput.addEventListener("change", loadData);
  list.addEventListener("click", function (event) {
    const button = event.target.closest("[data-checkin]");
    if (button) checkIn(button.dataset.checkin, button);
    const archive = event.target.closest("[data-archive]");
    if (archive) updateArchive(archive.dataset.archive, true);
    const restore = event.target.closest("[data-restore]");
    if (restore) updateArchive(restore.dataset.restore, false);
  });
  document.getElementById("activeTab").addEventListener("click", function () { state.showArchived = false; render(); });
  document.getElementById("archiveTab").addEventListener("click", function () { state.showArchived = true; render(); });
  statusPanel.addEventListener("click", function (event) {
    if (event.target.id === "retryLoad") loadData();
  });
  document.getElementById("jumpToForm").addEventListener("click", function () { document.getElementById("habitName").focus(); });
  if (savedNickname) loadData(); else { state.loading = false; state.habits = []; state.checkins = []; render(); setStatus("Add your nickname above to begin.", ""); }
})();
