import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import {
  getDatabase,
  onChildAdded,
  onChildChanged,
  onChildRemoved,
  push,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyCNe-QsI_mSlz92qoa_QqD7fpkttsKkhB8",
  authDomain: "todo2-backend.firebaseapp.com",
  projectId: "todo2-backend",
  storageBucket: "todo2-backend.firebasestorage.app",
  messagingSenderId: "765225620062",
  appId: "1:765225620062:web:d4ad10b31532a41f2f5acf",
  databaseURL: "https://todo2-backend-default-rtdb.firebaseio.com/",
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

const form = document.querySelector("#todo-form");
const input = document.querySelector("#todo-input");
const board = document.querySelector("#note-board");
const template = document.querySelector("#note-template");
const notesRef = ref(db, "todos");
const noteElements = new Map();

function createNoteElement(noteDoc) {
  const note = template.content.firstElementChild.cloneNode(true);
  const noteCheck = note.querySelector(".note-check");
  const noteText = note.querySelector(".note-text");
  const editBtn = note.querySelector(".note-edit");
  const deleteBtn = note.querySelector(".note-delete");
  let currentText = noteDoc.text || "";
  let completed = Boolean(noteDoc.completed);

  note.dataset.id = noteDoc.id;
  noteText.textContent = currentText;
  note.classList.toggle("completed", completed);
  noteCheck.setAttribute("aria-pressed", String(completed));

  if (noteDoc.temp) {
    noteCheck.disabled = true;
    editBtn.disabled = true;
    deleteBtn.disabled = true;
  }

  noteCheck.addEventListener("click", async () => {
    const nextCompleted = !completed;
    note.classList.toggle("completed", nextCompleted);
    noteCheck.setAttribute("aria-pressed", String(nextCompleted));
    completed = nextCompleted;

    await update(ref(db, `todos/${noteDoc.id}`), {
      completed: nextCompleted,
      updatedAt: serverTimestamp(),
    });
  });

  editBtn.addEventListener("click", async () => {
    const isEditing = noteText.getAttribute("contenteditable") === "true";
    if (!isEditing) {
      noteText.setAttribute("contenteditable", "true");
      noteText.focus();
      editBtn.textContent = "Save";
      return;
    }

    const trimmed = noteText.textContent.trim();
    if (!trimmed) {
      noteText.textContent = currentText;
    } else if (trimmed !== currentText) {
      await update(ref(db, `todos/${noteDoc.id}`), {
        text: trimmed,
        updatedAt: serverTimestamp(),
      });
      currentText = trimmed;
    }

    noteText.removeAttribute("contenteditable");
    editBtn.textContent = "Edit";
  });

  deleteBtn.addEventListener("click", async () => {
    await remove(ref(db, `todos/${noteDoc.id}`));
  });

  return note;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const value = input.value.trim();
  if (!value) {
    return;
  }

  input.value = "";
  input.focus();

  const tempNote = createNoteElement({
    id: `temp-${Date.now()}`,
    text: value,
    temp: true,
  });
  board.prepend(tempNote);

  try {
    const newRef = push(notesRef);
    await set(newRef, {
      text: value,
      completed: false,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    tempNote.remove();
    alert("저장에 실패했습니다. Firebase Realtime Database 규칙을 확인해주세요.");
    console.error(error);
  }
});

onChildAdded(notesRef, (snapshot) => {
  const noteDoc = { id: snapshot.key, ...snapshot.val() };
  if (noteElements.has(noteDoc.id)) {
    return;
  }
  const note = createNoteElement(noteDoc);
  noteElements.set(noteDoc.id, note);
  board.prepend(note);
});

onChildChanged(notesRef, (snapshot) => {
  const noteDoc = { id: snapshot.key, ...snapshot.val() };
  const note = noteElements.get(noteDoc.id);
  if (!note) {
    return;
  }
  const noteText = note.querySelector(".note-text");
  const noteCheck = note.querySelector(".note-check");
  noteText.textContent = noteDoc.text || "";
  note.classList.toggle("completed", Boolean(noteDoc.completed));
  noteCheck.setAttribute("aria-pressed", String(Boolean(noteDoc.completed)));
});

onChildRemoved(notesRef, (snapshot) => {
  const note = noteElements.get(snapshot.key);
  if (!note) {
    return;
  }
  note.remove();
  noteElements.delete(snapshot.key);
});

input.focus();
