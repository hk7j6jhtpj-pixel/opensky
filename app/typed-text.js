// Typed text must be one visible line. A newline reaches the focused app as
// Enter, and format characters (bidi overrides, zero-width spaces, tag
// characters) change or hide what the review panel shows. Enter is a separate
// "press enter" step, which gets its own review.
const hidden = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;
// The zero-width joiner builds emoji sequences such as family and profession emoji.
const joiner = "\u200d";

const codePoint = (c) =>
  "U+" + c.codePointAt(0).toString(16).toUpperCase().padStart(4, "0");

function hiddenCharacters(text) {
  return [...String(text).matchAll(hidden)]
    .map(([c]) => c)
    .filter((c) => c !== joiner);
}

function checkTyped(text) {
  const found = hiddenCharacters(text);
  if (!found.length) return text;
  if (found.some((c) => /[\n\r\u2028\u2029]/.test(c)))
    throw Error("Type one line at a time. Use press enter for Enter.");
  throw Error(
    "Typed text has hidden characters: " +
      [...new Set(found.map(codePoint))].join(", "),
  );
}

// What the review panel shows. Every hidden character becomes a visible mark,
// so nothing typed can hide from or reorder the text being approved.
const marks = { "\n": "⏎", "\r": "␍", "\t": "⇥", "\u001b": "⎋" };
function visibleText(text) {
  return String(text).replace(hidden, (c) =>
    c === joiner ? c : (marks[c] ?? "⟨" + codePoint(c) + "⟩"),
  );
}

module.exports = { checkTyped, hiddenCharacters, visibleText };
