// Main application logic
const csInterface = new CSInterface();
const storage = new StorageManager();
const editor = new NoteEditor();

let notes = [];
let currentNoteId = null;
let settings = {};
let autoSaveInterval = null;
let sidebarCollapsed = false;

// Initialize application
document.addEventListener('DOMContentLoaded', () => {
    init();
});

function init() {
    // Initialize modules
    storage.init(csInterface);
    editor.init('text-editor');
    
    // Load saved data
    settings = storage.loadSettings();
    notes = storage.loadNotes();
    
    // Apply settings
    applySettings();
    
    // Setup UI
    setupEventListeners();
    renderNotesList();
    
    // Get project info
    updateProjectInfo();
    
    // Set up auto-save
    if (settings.autoSave) {
        startAutoSave();
    }
    
    // Set editor change handler
    editor.setOnChange(() => {
        if (currentNoteId) {
            saveCurrentNote();
        }
    });
    
    updateStatus('Ready');
}

function setupEventListeners() {
    // Header buttons
    document.getElementById('menu-btn').addEventListener('click', toggleSidebar);
    document.getElementById('search-btn').addEventListener('click', toggleSearch);
    document.getElementById('sync-btn').addEventListener('click', syncNotes);
    document.getElementById('settings-btn').addEventListener('click', openSettings);
    
    // Sidebar
    document.getElementById('new-note-btn').addEventListener('click', createNewNote);
    document.getElementById('note-type-filter').addEventListener('change', filterNotes);
    
    // Search
    document.getElementById('search-input').addEventListener('input', searchNotes);
    document.getElementById('close-search').addEventListener('click', toggleSearch);
    
    // Editor toolbar
    document.getElementById('export-btn').addEventListener('click', exportCurrentNote);
    document.getElementById('print-btn').addEventListener('click', printCurrentNote);
    document.getElementById('delete-btn').addEventListener('click', deleteCurrentNote);
    
    // Quick note modal
    document.getElementById('quick-note').addEventListener('click', openQuickNote);
    document.getElementById('save-quick-note').addEventListener('click', saveQuickNote);
    document.getElementById('cancel-quick-note').addEventListener('click', closeQuickNote);
    
    // Settings modal
    document.getElementById('save-settings').addEventListener('click', saveSettings);
    document.getElementById('export-all').addEventListener('click', exportAllNotes);
    document.getElementById('import-notes').addEventListener('click', importNotes);
    document.getElementById('clear-all').addEventListener('click', clearAllData);
    document.getElementById('close-settings').addEventListener('click', closeSettings);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
}

function createNewNote() {
    const note = {
        id: generateId(),
        title: 'New Note',
        content: '',
        category: settings.defaultNoteType === 'project' ? 'general' : 'global',
        tags: [],
        created: new Date().toISOString(),
        modified: new Date().toISOString(),
        type: settings.defaultNoteType,
        projectId: settings.defaultNoteType === 'project' ? getProjectId() : null
    };
    
    notes.unshift(note);
    currentNoteId = note.id;
    
    renderNotesList();
    selectNote(note.id);
    editor.clearEditor();
    
    storage.saveNotes(notes);
    updateStatus('New note created');
}

function selectNote(noteId) {
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    
    // Save current note before switching
    if (currentNoteId && currentNoteId !== noteId) {
        saveCurrentNote();
    }
    
    currentNoteId = noteId;
    editor.loadNote(note);
    
    // Update UI
    document.querySelectorAll('.note-item').forEach(item => {
        item.classList.toggle('active', item.dataset.noteId === noteId);
    });
}

function saveCurrentNote() {
    if (!currentNoteId) return;
    
    const note = notes.find(n => n.id === currentNoteId);
    if (!note) return;
    
    const content = editor.getContent();
    note.title = content.title || 'Untitled';
    note.content = content.content;
    note.category = content.category;
    note.tags = content.tags;
    note.modified = new Date().toISOString();
    
    storage.saveNotes(notes);
    renderNotesList();
    
    document.getElementById('last-saved').textContent = 'Saved ' + new Date().toLocaleTimeString();
}

function deleteCurrentNote() {
    if (!currentNoteId) return;
    
    if (confirm('Are you sure you want to delete this note?')) {
        notes = notes.filter(n => n.id !== currentNoteId);
        currentNoteId = null;
        editor.clearEditor();
        storage.saveNotes(notes);
        renderNotesList();
        updateStatus('Note deleted');
    }
}

function renderNotesList() {
    const notesList = document.getElementById('notes-list');
    const filter = document.getElementById('note-type-filter').value;
    const projectId = getProjectId();
    
    let filteredNotes = notes;
    
    // Apply filter
    if (filter === 'project') {
        filteredNotes = notes.filter(n => n.type === 'project' && n.projectId === projectId);
    } else if (filter === 'global') {
        filteredNotes = notes.filter(n => n.type === 'global');
    } else if (filter === 'todo') {
        filteredNotes = notes.filter(n => n.category === 'todo');
    } else if (filter === 'template') {
        filteredNotes = notes.filter(n => n.isTemplate);
    }
    
    notesList.innerHTML = '';
    
    filteredNotes.forEach(note => {
        const noteItem = document.createElement('div');
        noteItem.className = 'note-item';
        noteItem.dataset.noteId = note.id;
        
        if (note.id === currentNoteId) {
            noteItem.classList.add('active');
        }
        
        const preview = note.content.replace(/<[^>]*>/g, '').substring(0, 50);
        const date = new Date(note.modified).toLocaleDateString();
        
        noteItem.innerHTML = `
            <div class="note-item-header">
                <span class="note-item-title">${note.title}</span>
                <span class="note-item-date">${date}</span>
            </div>
            <div class="note-item-preview">${preview}...</div>
            ${note.tags.length > 0 ? `
                <div class="note-item-tags">
                    ${note.tags.map(tag => `<span class="note-tag">${tag}</span>`).join('')}
                </div>
            ` : ''}
        `;
        
        noteItem.addEventListener('click', () => selectNote(note.id));
        notesList.appendChild(noteItem);
    });
    
    // Update count
    document.getElementById('note-count').textContent = `${filteredNotes.length} notes`;
}

function searchNotes() {
    const query = document.getElementById('search-input').value.toLowerCase();
    
    if (!query) {
        renderNotesList();
        return;
    }
    
    const filtered = notes.filter(note => {
        return note.title.toLowerCase().includes(query) ||
               note.content.toLowerCase().includes(query) ||
               note.tags.some(tag => tag.toLowerCase().includes(query));
    });
    
    // Render filtered results
    const notesList = document.getElementById('notes-list');
    notesList.innerHTML = '';
    
    filtered.forEach(note => {
        const noteItem = document.createElement('div');
        noteItem.className = 'note-item';
        noteItem.dataset.noteId = note.id;
        
        const preview = note.content.replace(/<[^>]*>/g, '').substring(0, 50);
        const date = new Date(note.modified).toLocaleDateString();
        
        noteItem.innerHTML = `
            <div class="note-item-header">
                <span class="note-item-title">${note.title}</span>
                <span class="note-item-date">${date}</span>
            </div>
            <div class="note-item-preview">${preview}...</div>
        `;
        
        noteItem.addEventListener('click', () => selectNote(note.id));
        notesList.appendChild(noteItem);
    });
}

function filterNotes() {
    renderNotesList();
}

function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebarCollapsed = !sidebarCollapsed;
    sidebar.classList.toggle('collapsed', sidebarCollapsed);
}

function toggleSearch() {
    const searchBar = document.getElementById('search-bar');
    searchBar.classList.toggle('hidden');
    if (!searchBar.classList.contains('hidden')) {
        document.getElementById('search-input').focus();
    }
}

function syncNotes() {
    storage.saveNotes(notes);
    updateProjectInfo();
    updateStatus('Notes synced');
}

function openSettings() {
    document.getElementById('settings-modal').classList.remove('hidden');
    
    // Load current settings
    document.getElementById('auto-save').checked = settings.autoSave;
    document.getElementById('sync-project').checked = settings.syncProject;
    document.getElementById('show-timestamps').checked = settings.showTimestamps;
    document.getElementById('dark-mode').checked = settings.darkMode;
    document.getElementById('save-interval').value = settings.saveInterval;
    document.getElementById('default-note-type').value = settings.defaultNoteType;
}

function closeSettings() {
    document.getElementById('settings-modal').classList.add('hidden');
}

function saveSettings() {
    settings.autoSave = document.getElementById('auto-save').checked;
    settings.syncProject = document.getElementById('sync-project').checked;
    settings.showTimestamps = document.getElementById('show-timestamps').checked;
    settings.darkMode = document.getElementById('dark-mode').checked;
    settings.saveInterval = parseInt(document.getElementById('save-interval').value);
    settings.defaultNoteType = document.getElementById('default-note-type').value;
    
    storage.saveSettings(settings);
    applySettings();
    closeSettings();
    updateStatus('Settings saved');
}

function applySettings() {
    // Apply dark mode
    document.body.classList.toggle('dark-mode', settings.darkMode);
    
    // Setup auto-save
    if (settings.autoSave) {
        startAutoSave();
    } else {
        stopAutoSave();
    }
}

function startAutoSave() {
    stopAutoSave();
    autoSaveInterval = setInterval(() => {
        if (currentNoteId) {
            saveCurrentNote();
        }
    }, settings.saveInterval * 1000);
}

function stopAutoSave() {
    if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
        autoSaveInterval = null;
    }
}

function exportCurrentNote() {
    if (currentNoteId) {
        editor.exportAsHTML();
    }
}

function printCurrentNote() {
    if (currentNoteId) {
        editor.print();
    }
}

function exportAllNotes() {
    storage.exportNotes(notes);
    updateStatus('All notes exported');
}

function importNotes() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    
    input.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            storage.importNotes(file, (error, importedNotes) => {
                if (error) {
                    alert('Error importing notes: ' + error.message);
                } else {
                    notes = [...notes, ...importedNotes];
                    storage.saveNotes(notes);
                    renderNotesList();
                    updateStatus('Notes imported successfully');
                }
            });
        }
    });
    
    input.click();
}

function clearAllData() {
    if (confirm('Are you sure you want to delete all notes? This cannot be undone!')) {
        if (confirm('This will permanently delete all notes. Are you absolutely sure?')) {
            notes = [];
            currentNoteId = null;
            editor.clearEditor();
            storage.clearAll();
            renderNotesList();
            updateStatus('All data cleared');
        }
    }
}

function openQuickNote() {
    document.getElementById('quick-note-modal').classList.remove('hidden');
    document.getElementById('quick-note-text').focus();
}

function closeQuickNote() {
    document.getElementById('quick-note-modal').classList.add('hidden');
    document.getElementById('quick-note-text').value = '';
}

function saveQuickNote() {
    const content = document.getElementById('quick-note-text').value;
    if (content.trim()) {
        const note = {
            id: generateId(),
            title: 'Quick Note - ' + new Date().toLocaleTimeString(),
            content: content,
            category: 'general',
            tags: ['quick'],
            created: new Date().toISOString(),
            modified: new Date().toISOString(),
            type: settings.defaultNoteType,
            projectId: settings.defaultNoteType === 'project' ? getProjectId() : null
        };
        
        notes.unshift(note);
        storage.saveNotes(notes);
        renderNotesList();
        closeQuickNote();
        updateStatus('Quick note saved');
    }
}

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + S: Save
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        saveCurrentNote();
    }
    
    // Ctrl/Cmd + N: New note
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        createNewNote();
    }
    
    // Ctrl/Cmd + F: Search
    if ((e.ctrlKey || e.metaKey) && e.key === 'f') {
        e.preventDefault();
        toggleSearch();
    }
    
    // Ctrl/Cmd + P: Print
    if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
        e.preventDefault();
        printCurrentNote();
    }
}

function updateProjectInfo() {
    csInterface.evalScript('getProjectInfo()', (result) => {
        if (result && result !== 'null') {
            try {
                const info = JSON.parse(result);
                document.getElementById('project-name').textContent = info.name || 'No Project';
            } catch (e) {
                document.getElementById('project-name').textContent = 'No Project';
            }
        }
    });
}

function getProjectId() {
    // This would get the actual project ID from Premiere
    // For now, return a placeholder
    return 'project_' + window.location.hostname;
}

function generateId() {
    return 'note_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function updateStatus(message) {
    const statusEl = document.getElementById('status-message');
    statusEl.textContent = message;
    setTimeout(() => {
        statusEl.textContent = 'Ready';
    }, 3000);
}

// Update theme with Premiere Pro's theme
csInterface.addEventListener('com.adobe.csxs.events.ThemeColorChanged', (event) => {
    changeTheme(event.data);
});

function changeTheme(event) {
    const hostEnv = csInterface.hostEnvironment;
    const bgColor = hostEnv.appSkinInfo.panelBackgroundColor.color;
    
    document.documentElement.style.setProperty('--bg-color', 
        `rgb(${bgColor.red}, ${bgColor.green}, ${bgColor.blue})`);
}

// Initialize theme
changeTheme();