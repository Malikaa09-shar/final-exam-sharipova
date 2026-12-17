(function () {
  "use strict";
  const R = window.HabitRules;
  const today = "2026-12-17";
  const tests = [
    { name: "Nickname is trimmed and checked", run: function () { return R.validateNickname("  Malika  ").value === "Malika" && !R.validateNickname("x").ok; } },
    { name: "Weekly goal accepts 1–7 days", run: function () { return R.validateWeeklyGoal("5").value === 5 && !R.validateWeeklyGoal("8").ok; } },
    { name: "A habit can only be checked in once per day", run: function () { const prior = [{ habit_id: "walk", checkin_date: today }]; return !R.canCheckIn("walk", today, prior, today).ok && R.canCheckIn("run", today, prior, today).ok; } },
    { name: "Current and longest streaks are calculated", run: function () { const result = R.streakStats(["2026-12-15", "2026-12-16", today], today); return result.current === 3 && result.longest === 3; } },
    { name: "XP gives 10 points per check-in and one level per 100 XP", run: function () { const result = R.xpSummary([{ xp_earned: 10 }, { xp_earned: 10 }]); return result.xp === 20 && result.level === 1 && result.toNextLevel === 80; } }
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
