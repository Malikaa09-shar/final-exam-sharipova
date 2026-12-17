/* Pure habit rules only: no DOM, storage, network, or page code. */
(function (root) {
  "use strict";

  const XP_PER_CHECKIN = 10;
  const DAYS_IN_WEEK = 7;
  const MAX_HABIT_NAME = 40;
  const MIN_NICKNAME = 2;
  const MAX_NICKNAME = 20;

  function dateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function dateFromKey(key) {
    const parts = String(key).split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function shiftDate(key, days) {
    const date = dateFromKey(key);
    date.setDate(date.getDate() + days);
    return dateKey(date);
  }

  function cleanNickname(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function cleanHabitName(value) {
    return String(value || "").trim().replace(/\s+/g, " ");
  }

  function validateNickname(value) {
    const nickname = cleanNickname(value);
    if (nickname.length < MIN_NICKNAME || nickname.length > MAX_NICKNAME) {
      return { ok: false, message: "Nickname must be 2–20 characters." };
    }
    return { ok: true, value: nickname };
  }

  function validateHabitName(value) {
    const name = cleanHabitName(value);
    if (name.length < 2 || name.length > MAX_HABIT_NAME) {
      return { ok: false, message: "Habit name must be 2–40 characters." };
    }
    return { ok: true, value: name };
  }

  function validateWeeklyGoal(value) {
    const goal = Number(value);
    if (!Number.isInteger(goal) || goal < 1 || goal > DAYS_IN_WEEK) {
      return { ok: false, message: "Choose a goal from 1 to 7 days per week." };
    }
    return { ok: true, value: goal };
  }

  function canCheckIn(habitId, day, checkins, today) {
    if (day !== today) return { ok: false, message: "You can only check in for today." };
    const alreadyCheckedIn = checkins.some(function (entry) {
      return entry.habit_id === habitId && entry.checkin_date === day;
    });
    if (alreadyCheckedIn) return { ok: false, message: "You already checked in today." };
    return { ok: true, value: { habit_id: habitId, checkin_date: day, xp_earned: XP_PER_CHECKIN } };
  }

  function uniqueSortedDates(checkins) {
    return Array.from(new Set(checkins.map(function (entry) {
      return typeof entry === "string" ? entry : entry.checkin_date;
    }))).sort();
  }

  function streakStats(checkins, today) {
    const dates = uniqueSortedDates(checkins);
    const dateSet = new Set(dates);
    let longest = 0;
    let run = 0;
    let previous = null;

    dates.forEach(function (key) {
      run = previous && shiftDate(previous, 1) === key ? run + 1 : 1;
      if (run > longest) longest = run;
      previous = key;
    });

    let current = 0;
    let cursor = dateSet.has(today) ? today : shiftDate(today, -1);
    while (dateSet.has(cursor)) {
      current += 1;
      cursor = shiftDate(cursor, -1);
    }
    return { current: current, longest: longest, dates: dates };
  }

  function weeklyProgress(checkins, goal, today) {
    const start = shiftDate(today, -(DAYS_IN_WEEK - 1));
    const count = uniqueSortedDates(checkins).filter(function (key) {
      return key >= start && key <= today;
    }).length;
    return { count: count, goal: Number(goal), complete: count >= Number(goal) };
  }

  function xpSummary(checkins) {
    const xp = checkins.reduce(function (sum, entry) {
      return sum + Number(entry.xp_earned || XP_PER_CHECKIN);
    }, 0);
    return { xp: xp, level: Math.floor(xp / 100) + 1, toNextLevel: 100 - (xp % 100) };
  }

  function visibleHabits(habits, showArchived) {
    return habits.filter(function (habit) { return Boolean(habit.archived) === Boolean(showArchived); });
  }

  function setArchived(habits, habitId, archived) {
    return habits.map(function (habit) {
      return habit.id === habitId ? Object.assign({}, habit, { archived: Boolean(archived) }) : habit;
    });
  }

  function lastFourteenDays(today) {
    const days = [];
    for (let offset = 13; offset >= 0; offset -= 1) days.push(shiftDate(today, -offset));
    return days;
  }

  root.HabitRules = Object.freeze({
    XP_PER_CHECKIN: XP_PER_CHECKIN,
    dateKey: dateKey,
    shiftDate: shiftDate,
    validateNickname: validateNickname,
    validateHabitName: validateHabitName,
    validateWeeklyGoal: validateWeeklyGoal,
    canCheckIn: canCheckIn,
    streakStats: streakStats,
    weeklyProgress: weeklyProgress,
    xpSummary: xpSummary,
    visibleHabits: visibleHabits,
    setArchived: setArchived,
    lastFourteenDays: lastFourteenDays
  });
})(window);
