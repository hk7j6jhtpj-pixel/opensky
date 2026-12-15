const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validate, local } = require("../app/commands");
const { visibleText, hiddenCharacters } = require("../app/typed-text");
const { linux } = require("../app/linux");

const type = (text) => validate([{ action: "type", text }]);

test("typed text rejects a hidden Enter and other control characters", () => {
  for (const text of [
    "ls\n",
    "echo hi\r",
    "a\r\nb",
    "line break",
    "para break",
  ])
    assert.throws(() => type(text), /one line at a time.*press enter/i, text);
  for (const text of ["a\tb", "\u001b[2J", "nul\u0000", "del\u007f"])
    assert.throws(() => type(text), /hidden characters/, JSON.stringify(text));
});

test("typed text rejects bidi overrides, zero-width and tag characters", () => {
  for (const [text, code] of [
    ["‮abc", "U+202E"],
    ["a⁦b⁩", "U+2066"],
    ["a​b", "U+200B"],
    ["﻿hi", "U+FEFF"],
    ["soft­hyphen", "U+00AD"],
    ["hi\u{e0041}\u{e0042}", "U+E0041"],
  ])
    assert.throws(() => type(text), new RegExp(code.replace("+", "\\+")));
});

test("typed text keeps ordinary Unicode, emoji sequences and long lines", () => {
  for (const text of [
    "héllo 👩‍💻",
    "👨‍👩‍👧",
    "שלום עולם",
    "مرحبا",
    "你好，世界",
    "x".repeat(5000),
  ])
    assert.deepEqual(type(text), [{ action: "type", text }]);
  assert.throws(() => type("x".repeat(5001)), /Invalid text/);
});

test("a user's own multi-line type command is refused, a single line still works", () => {
  assert.throws(() => validate([local("type first\nsecond")]), /press enter/);
  assert.deepEqual(validate([local("type hello world")]), [
    { action: "type", text: "hello world" },
  ]);
});

test("the review panel shows every hidden character as a visible mark", () => {
  assert.equal(visibleText("ls\n"), "ls⏎");
  assert.equal(visibleText("a\r\tb\u001b"), "a␍⇥b⎋");
  assert.equal(visibleText("‮abc"), "⟨U+202E⟩abc");
  assert.equal(visibleText("a​b\u{e0041}"), "a⟨U+200B⟩b⟨U+E0041⟩");
  assert.equal(visibleText("👩‍💻"), "👩‍💻");
  assert.deepEqual(hiddenCharacters("👩‍💻 ok"), []);
});

test("the Linux driver refuses hidden characters before starting a process", async () => {
  const calls = [];
  const driver = linux({}, async (...args) => calls.push(args));
  await assert.rejects(driver.type("rm -rf ~\n"), /press enter/);
  await assert.rejects(driver.type("‮abc"), /U\+202E/);
  assert.deepEqual(calls, []);
});
