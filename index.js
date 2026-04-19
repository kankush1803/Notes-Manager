// ========================================
//  STATE
// ========================================

let state = {
  notes: [],
  searchQuery: "",
  isSorted: false,
  activeCategory: "all",
  editingId: null
};


// ========================================
//  DOM REFERENCES
// ========================================

const noteInput = document.getElementById("noteInput");
const addBtn = document.getElementById("addBtn");
const searchInput = document.getElementById("searchInput");
const notesContainer = document.getElementById("notesContainer");
const categorySelect = document.getElementById("categorySelect");
const charCount = document.getElementById("charCount");
const totalCount = document.getElementById("totalCount");
const categoryCount = document.getElementById("categoryCount");
const filterChips = document.getElementById("filterChips");
const clearAllBtn = document.getElementById("clearAllBtn");

// Edit Modal
const editModal = document.getElementById("editModal");
const editInput = document.getElementById("editInput");
const editCharCount = document.getElementById("editCharCount");
const editCategorySelect = document.getElementById("editCategorySelect");
const editSaveBtn = document.getElementById("editSaveBtn");
const editCancelBtn = document.getElementById("editCancelBtn");
const modalCloseBtn = document.getElementById("modalCloseBtn");

// Toast
const toastContainer = document.getElementById("toastContainer");


// ========================================
//  LOCAL STORAGE
// ========================================

function saveToStorage() {
  localStorage.setItem("notesApp_notes", JSON.stringify(state.notes));
}

function loadFromStorage() {
  const saved = localStorage.getItem("notesApp_notes");
  if (saved) {
    try {
      state.notes = JSON.parse(saved);
    } catch (e) {
      state.notes = [];
    }
  }
}


// ========================================
//  STATE UPDATE FUNCTIONS
// ========================================

function addNote(text, category) {
  const newNote = {
    id: Date.now(),
    text: text,
    category: category || "general",
    createdAt: new Date().toISOString(),
    updatedAt: null
  };

  state.notes = [...state.notes, newNote];
  saveToStorage();
  render();
  showToast("✅ Note added!");
}

function deleteNote(id) {
  state.notes = state.notes.filter(note => note.id !== id);
  saveToStorage();
  render();
  showToast("🗑️ Note deleted");
}

function updateNote(id, newText, newCategory) {
  state.notes = state.notes.map(note => {
    if (note.id === id) {
      return {
        ...note,
        text: newText,
        category: newCategory,
        updatedAt: new Date().toISOString()
      };
    }
    return note;
  });
  saveToStorage();
  render();
  showToast("✏️ Note updated!");
}

function duplicateNote(id) {
  const original = state.notes.find(note => note.id === id);
  if (!original) return;

  const duplicate = {
    ...original,
    id: Date.now(),
    text: original.text + " (copy)",
    createdAt: new Date().toISOString(),
    updatedAt: null
  };

  state.notes = [...state.notes, duplicate];
  saveToStorage();
  render();
  showToast("📋 Note duplicated!");
}

function clearAllNotes() {
  if (state.notes.length === 0) return;
  state.notes = [];
  saveToStorage();
  render();
  showToast("🧹 All notes cleared");
}

function setSearchQuery(query) {
  state.searchQuery = query.toLowerCase();
  render();
}

function setActiveCategory(category) {
  state.activeCategory = category;
  render();
}


// ========================================
//  DERIVED DATA
// ========================================

function getVisibleNotes() {
  let filtered = state.notes.filter(note =>
    note.text.toLowerCase().includes(state.searchQuery)
  );

  // Category filter
  if (state.activeCategory !== "all") {
    filtered = filtered.filter(note =>
      note.category === state.activeCategory
    );
  }

  // Sort
  if (state.isSorted) {
    filtered.sort((a, b) =>
      a.text.localeCompare(b.text)
    );
  }

  return filtered;
}

function getUniqueCategories() {
  const cats = new Set(state.notes.map(note => note.category));
  return cats.size;
}


// ========================================
//  HELPERS
// ========================================

const categoryLabels = {
  general: "📁 General",
  work: "💼 Work",
  personal: "💜 Personal",
  ideas: "💡 Ideas",
  urgent: "🔥 Urgent"
};

function formatTime(isoString) {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return diffMins + "m ago";
  if (diffHrs < 24) return diffHrs + "h ago";
  if (diffDays < 7) return diffDays + "d ago";

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric"
  });
}

function updateCharCount(input, display) {
  const len = input.value.length;
  const max = parseInt(input.getAttribute("maxlength")) || 500;
  display.textContent = len + " / " + max;

  display.classList.remove("warning", "danger");
  if (len >= max) {
    display.classList.add("danger");
  } else if (len >= max * 0.8) {
    display.classList.add("warning");
  }
}


// ========================================
//  TOAST NOTIFICATIONS
// ========================================

function showToast(message) {
  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  toastContainer.appendChild(toast);

  setTimeout(function () {
    toast.classList.add("removing");
    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 300);
  }, 2500);
}


// ========================================
//  EDIT MODAL
// ========================================

function openEditModal(id) {
  const note = state.notes.find(n => n.id === id);
  if (!note) return;

  state.editingId = id;
  editInput.value = note.text;
  editCategorySelect.value = note.category;
  updateCharCount(editInput, editCharCount);
  editModal.classList.remove("hidden");
  editInput.focus();
}

function closeEditModal() {
  state.editingId = null;
  editModal.classList.add("hidden");
}

function saveEdit() {
  if (state.editingId === null) return;

  const text = editInput.value.trim();
  if (!text) {
    showToast("⚠️ Note cannot be empty");
    return;
  }

  updateNote(state.editingId, text, editCategorySelect.value);
  closeEditModal();
}


// ========================================
//  RENDER
// ========================================

function render() {
  const notesToShow = getVisibleNotes();

  // Update stats
  totalCount.textContent = state.notes.length + (state.notes.length === 1 ? " note" : " notes");
  categoryCount.textContent = getUniqueCategories() + " categories";

  // Update filter chips
  const chips = filterChips.querySelectorAll(".chip");
  chips.forEach(function (chip) {
    if (chip.dataset.category === state.activeCategory) {
      chip.classList.add("active");
    } else {
      chip.classList.remove("active");
    }
  });

  // Clear container
  notesContainer.innerHTML = "";

  // Empty state inline
  if (notesToShow.length === 0) {
    const msg = state.notes.length > 0
      ? '<div class="empty-state"><div class="empty-illustration">🔍</div><h2>No matching notes</h2><p>Try a different search or filter.</p></div>'
      : '<div class="empty-state"><div class="empty-illustration">📭</div><h2>No notes yet</h2><p>Start by writing your first note above!</p></div>';
    notesContainer.innerHTML = msg;
    return;
  }

  // Render notes
  notesToShow.forEach(function (note, index) {
    const div = document.createElement("div");
    div.className = "note-card";
    div.dataset.category = note.category;
    div.style.animationDelay = (index * 0.05) + "s";

    const timeLabel = note.updatedAt
      ? "Edited " + formatTime(note.updatedAt)
      : formatTime(note.createdAt);

    div.innerHTML =
      '<span class="note-category-badge">' + (categoryLabels[note.category] || note.category) + '</span>' +
      '<p class="note-text">' + escapeHtml(note.text) + '</p>' +
      '<div class="note-footer">' +
        '<span class="note-time">' + timeLabel + '</span>' +
        '<div class="note-actions">' +
          '<button class="note-action-btn edit-btn" data-id="' + note.id + '" title="Edit">✏️</button>' +
          '<button class="note-action-btn duplicate-btn" data-id="' + note.id + '" title="Duplicate">📋</button>' +
          '<button class="note-action-btn delete-btn" data-id="' + note.id + '" title="Delete">🗑️</button>' +
        '</div>' +
      '</div>';

    notesContainer.appendChild(div);
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}


// ========================================
//  EVENT LISTENERS
// ========================================

// Add note
addBtn.addEventListener("click", function () {
  const text = noteInput.value.trim();
  if (!text) {
    showToast("⚠️ Please write something first");
    noteInput.focus();
    return;
  }

  addNote(text, categorySelect.value);
  noteInput.value = "";
  updateCharCount(noteInput, charCount);
  noteInput.focus();
});

// Keyboard shortcut: Ctrl+Enter to add
noteInput.addEventListener("keydown", function (e) {
  if (e.ctrlKey && e.key === "Enter") {
    e.preventDefault();
    addBtn.click();
  }
});

// Character count for main input
noteInput.addEventListener("input", function () {
  updateCharCount(noteInput, charCount);
});

// Character count for edit input
editInput.addEventListener("input", function () {
  updateCharCount(editInput, editCharCount);
});

// Note actions (delegated)
notesContainer.addEventListener("click", function (e) {
  const btn = e.target.closest(".note-action-btn");
  if (!btn) return;

  const id = Number(btn.dataset.id);

  if (btn.classList.contains("delete-btn")) {
    deleteNote(id);
  } else if (btn.classList.contains("edit-btn")) {
    openEditModal(id);
  } else if (btn.classList.contains("duplicate-btn")) {
    duplicateNote(id);
  }
});

// Search
searchInput.addEventListener("input", function (e) {
  setSearchQuery(e.target.value);
});



// Category filter chips
filterChips.addEventListener("click", function (e) {
  const chip = e.target.closest(".chip");
  if (!chip) return;

  setActiveCategory(chip.dataset.category);
});

// Clear all
clearAllBtn.addEventListener("click", function () {
  if (state.notes.length === 0) {
    showToast("📭 No notes to clear");
    return;
  }

  if (confirm("Are you sure you want to delete all notes?")) {
    clearAllNotes();
  }
});

// Edit modal events
editSaveBtn.addEventListener("click", function () {
  saveEdit();
});

editCancelBtn.addEventListener("click", function () {
  closeEditModal();
});

modalCloseBtn.addEventListener("click", function () {
  closeEditModal();
});

// Close modal on overlay click
editModal.addEventListener("click", function (e) {
  if (e.target === editModal) {
    closeEditModal();
  }
});

// Close modal on Escape
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !editModal.classList.contains("hidden")) {
    closeEditModal();
  }
});

// Save edit on Ctrl+Enter in modal
editInput.addEventListener("keydown", function (e) {
  if (e.ctrlKey && e.key === "Enter") {
    e.preventDefault();
    saveEdit();
  }
});


// ========================================
//  INITIALIZATION
// ========================================

/* Load saved notes and render */
loadFromStorage();
render();