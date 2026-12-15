const { test } = require("node:test");
const assert = require("node:assert/strict");

// Load the macOS driver against a recording ApplicationServices. Each test
// file runs in its own process, so the platform override stays here.
Object.defineProperty(process, "platform", { value: "darwin" });
const typed = [];
let pending;
const services = {
  func: (signature) => {
    if (signature.includes("CGEventKeyboardSetUnicodeString"))
      return (event, length, buffer) => (pending = buffer.toString("utf16le"));
    if (signature.includes("CGEventPost"))
      return () => {
        if (pending != null) typed.push(pending);
        pending = null;
      };
    return () => ({});
  },
};
const koffi = require.resolve("koffi");
require.cache[koffi] = {
  id: koffi,
  filename: koffi,
  loaded: true,
  exports: { load: () => services, struct: () => ({}) },
};
const driver = require("../app/native");

test("macOS typing posts a single line and nothing for a hidden Enter", () => {
  driver.type("echo opensky");
  assert.deepEqual(typed.splice(0), ["echo opensky", "echo opensky"]);
  for (const text of ["echo opensky-test\n", "a\rb", "‮abc", "a​b"])
    assert.throws(() => driver.type(text), undefined, JSON.stringify(text));
  assert.deepEqual(typed, []);
});
