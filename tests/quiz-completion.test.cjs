const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { runInNewContext } = require("node:vm");
const { test } = require("node:test");

const app = readFileSync("app.js", "utf8");
const finishQuiz = app.match(/function finishQuiz\(\) \{[\s\S]*?\n\}/);

test("quiz awards XP and marks first completion only once", () => {
  assert.ok(finishQuiz, "finishQuiz function must exist in app.js");

  const awards = [];
  const results = [];
  let unlocks = 0;
  const lesson = { id: "cpu-quiz", xp: 20 };
  const context = {
    Q: { correct: 4, total: 4, lesson },
    S: { done: {}, doneAt: {} },
    todayKey() { return "2026-11-29"; },
    checkDailyGoals() {},
    markUnlock() {
      unlocks += 1;
    },
    touchDay() {},
    addXp(amount) {
      awards.push(amount);
    },
    save() {},
    showResult(_lesson, first) {
      results.push(first);
    },
  };

  runInNewContext(`${finishQuiz[0]}; finishQuiz();`, context);
  context.Q = { correct: 4, total: 4, lesson };
  runInNewContext(`${finishQuiz[0]}; finishQuiz();`, context);

  assert.deepEqual(awards, [30]);
  assert.equal(unlocks, 1);
  assert.equal(context.S.done[lesson.id], true);
  assert.deepEqual(results, [true, false]);
});
