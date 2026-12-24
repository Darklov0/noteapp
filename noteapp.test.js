const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

const appScript = fs.readFileSync(
  path.join(__dirname, "script.js"),
  "utf8"
);

function createApp(initialNotes = []) {
  const storedValues = new Map([
    ["notes", JSON.stringify(initialNotes)]
  ]);
  const alerts = [];
  const elements = {
    title: { value: "" },
    content: { value: "" },
    notes: { innerHTML: "" }
  };
  const addButton = { onclick: null };
  const context = {
    alert: (message) => alerts.push(message),
    document: {
      getElementById: (id) => elements[id],
      querySelector: () => addButton
    },
    localStorage: {
      getItem: (key) => storedValues.get(key) ?? null,
      setItem: (key, value) => storedValues.set(key, value)
    },
    window: {}
  };

  vm.runInNewContext(appScript, context);

  return { context, elements, addButton, alerts, storedValues };
}

test("addNote rejects incomplete fields for each input combination", async (t) => {
  const cases = [
    { title: "", content: "", description: "both fields are empty" },
    { title: "Title", content: "", description: "content is empty" },
    { title: "", content: "Content", description: "title is empty" }
  ];

  for (const { title, content, description } of cases) {
    await t.test(description, () => {
      const { context, elements, alerts, storedValues } = createApp();
      elements.title.value = title;
      elements.content.value = content;

      context.addNote();

      assert.deepEqual(alerts, ["Fill both fields!"]);
      assert.deepEqual(JSON.parse(storedValues.get("notes")), []);
    });
  }
});

test("window.onload renders each saved note with its correct index", () => {
  const { context, elements } = createApp([
    { title: "First note", content: "First content" },
    { title: "Second note", content: "Second content" }
  ]);
  elements.notes.innerHTML = "stale content";

  context.window.onload();

  assert.match(elements.notes.innerHTML, /First note/);
  assert.match(elements.notes.innerHTML, /First content/);
  assert.match(elements.notes.innerHTML, /editNote\(0\)/);
  assert.match(elements.notes.innerHTML, /deleteNote\(0\)/);
  assert.match(elements.notes.innerHTML, /Second note/);
  assert.match(elements.notes.innerHTML, /Second content/);
  assert.match(elements.notes.innerHTML, /editNote\(1\)/);
  assert.match(elements.notes.innerHTML, /deleteNote\(1\)/);
  assert.doesNotMatch(elements.notes.innerHTML, /stale content/);
});

test("addNote saves a note, clears the form, and renders it", () => {
  const { context, elements, storedValues } = createApp();
  elements.title.value = "Shopping";
  elements.content.value = "Buy apples";

  context.addNote();

  assert.deepEqual(JSON.parse(storedValues.get("notes")), [
    { title: "Shopping", content: "Buy apples" }
  ]);
  assert.equal(elements.title.value, "");
  assert.equal(elements.content.value, "");
  assert.match(elements.notes.innerHTML, /Shopping/);
  assert.match(elements.notes.innerHTML, /Buy apples/);
});

test("deleteNote removes the selected note", () => {
  const { context, elements, storedValues } = createApp([
    { title: "Keep", content: "This note stays" },
    { title: "Remove", content: "This note is deleted" }
  ]);

  context.deleteNote(1);

  assert.deepEqual(JSON.parse(storedValues.get("notes")), [
    { title: "Keep", content: "This note stays" }
  ]);
  assert.match(elements.notes.innerHTML, /Keep/);
  assert.doesNotMatch(elements.notes.innerHTML, /Remove/);
});

test("editNote updates the selected note and restores the add handler", () => {
  const { context, elements, addButton, storedValues } = createApp([
    { title: "Old title", content: "Old content" }
  ]);
  context.editNote(0);
  elements.title.value = "Updated title";
  elements.content.value = "Updated content";
  addButton.onclick();

  assert.deepEqual(JSON.parse(storedValues.get("notes")), [
    { title: "Updated title", content: "Updated content" }
  ]);
  assert.equal(addButton.onclick, context.addNote);
  assert.equal(elements.title.value, "");
  assert.equal(elements.content.value, "");
});
