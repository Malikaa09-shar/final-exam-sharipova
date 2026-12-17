(function () {
  "use strict";
  const R = window.HabitRules;
  const today = "2026-12-17";
  const tests = [
    { name: "Nickname and habit names are validated", run: function () { return R.validateNickname("  Malika  ").value === "Malika" && !R.validateNickname("x").ok && R.validateHabitName(" Morning walk ").value === "Morning walk"; } },
    { name: "Weekly goal accepts 1–7 days", run: function () { return R.validateWeeklyGoal("5").value === 5 && !R.validateWeeklyGoal("8").ok; } },
    { name: "Check-ins reject duplicate and future dates", run: function () { const prior = [{ habit_id: "walk", checkin_date: today }]; return !R.canCheckIn("walk", today, prior, today).ok && !R.canCheckIn("run", "2026-12-18", prior, today).ok && R.canCheckIn("run", today, prior, today).ok; } },
    { name: "Current and longest streaks are calculated", run: function () { const result = R.streakStats(["2026-12-15", "2026-12-16", today], today); return result.current === 3 && result.longest === 3; } },
    { name: "Archiving hides but preserves a habit; XP levels are correct", run: function () { const habits = [{ id: "walk", archived: false }]; const changed = R.setArchived(habits, "walk", true); const score = R.xpSummary([{ xp_earned: 10 }, { xp_earned: 10 }]); return R.visibleHabits(changed, false).length === 0 && R.visibleHabits(changed, true)[0].id === "walk" && habits.length === 1 && score.xp === 20 && score.level === 1 && score.toNextLevel === 80; } }
  ];
  const results = document.getElementById("testResults");
  const summary = document.getElementById("testSummary");
  let passed = 0;
  function runAt(index) {
    if (index >= tests.length) {
      summary.textContent = passed + " / " + tests.length + " self-tests passed.";
      summary.className = "status-panel " + (passed === tests.length ? "test-pass" : "error-panel");
      return;
    }
    const item = tests[index];
    let success = false;
    try { success = item.run() === true; } catch (error) { success = false; }
    if (success) passed += 1;
    const li = document.createElement("li");
    li.className = success ? "test-pass" : "test-fail";
    li.textContent = (success ? "PASS · " : "FAIL · ") + item.name;
    results.appendChild(li);
    runAt(index + 1);
  }
  runAt(0);
})();
