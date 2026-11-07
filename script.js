function loadNotes() {
  const notes = JSON.parse(localStorage.getItem("notes")) || [];
  const notesDiv = document.getElementById("notes");
  notesDiv.innerHTML = "";
  notes.forEach((note, index) => {
    notesDiv.innerHTML += `
      <div class="note">
        <h3>${note.title}</h3>
        <p>${note.content}</p>
        <button onclick="editNote(${index})">Edit</button>
        <button onclick="deleteNote(${index})">Delete</button>
      </div>
    `;
  });
}

function addNote() {
  const title = document.getElementById("title").value;
  const content = document.getElementById("content").value;
  if (!title || !content) return alert("Fill both fields!");

  const notes = JSON.parse(localStorage.getItem("notes")) || [];
  notes.push({ title, content });
  localStorage.setItem("notes", JSON.stringify(notes));

  document.getElementById("title").value = "";
  document.getElementById("content").value = "";
  loadNotes();
}

function deleteNote(index) {
  const notes = JSON.parse(localStorage.getItem("notes")) || [];
  notes.splice(index, 1);
  localStorage.setItem("notes", JSON.stringify(notes));
  loadNotes();
}

function editNote(index) {
  const notes = JSON.parse(localStorage.getItem("notes")) || [];
  document.getElementById("title").value = notes[index].title;
  document.getElementById("content").value = notes[index].content;

  // Save changes instead of adding new note
  document.querySelector("button").onclick = function () {
    notes[index].title = document.getElementById("title").value;
    notes[index].content = document.getElementById("content").value;
    localStorage.setItem("notes", JSON.stringify(notes));

    document.getElementById("title").value = "";
    document.getElementById("content").value = "";
    loadNotes();

    // Reset button back to addNote
    document.querySelector("button").onclick = addNote;
  };
}

window.onload = loadNotes;
