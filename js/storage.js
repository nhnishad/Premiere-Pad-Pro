// Storage manager for persistent data
class StorageManager {
    constructor() {
        this.storageKey = 'premierePadPro_notes';
        this.settingsKey = 'premierePadPro_settings';
        this.csInterface = null;
    }

    init(csInterface) {
        this.csInterface = csInterface;
    }

    // Save notes to multiple storage locations for redundancy
    saveNotes(notes) {
        try {
            // Save to localStorage
            localStorage.setItem(this.storageKey, JSON.stringify(notes));
            
            // Save to file system
            this.saveToFile(notes);
            
            return true;
        } catch (error) {
            console.error('Error saving notes:', error);
            return false;
        }
    }

    // Load notes from storage
    loadNotes() {
        try {
            // Try localStorage first
            const localData = localStorage.getItem(this.storageKey);
            if (localData) {
                return JSON.parse(localData);
            }
            
            // Try file system as backup
            return this.loadFromFile() || [];
        } catch (error) {
            console.error('Error loading notes:', error);
            return [];
        }
    }

    // Save to file system using CEP
    saveToFile(notes) {
        if (!this.csInterface) return;
        
        const dataStr = JSON.stringify(notes, null, 2);
        const extensionPath = this.csInterface.getSystemPath(SystemPath.EXTENSION);
        const filePath = extensionPath + '/data/notes.json';
        
        // Create data directory if it doesn't exist
        const result = window.cep.fs.makedir(extensionPath + '/data/');
        
        // Write file
        window.cep.fs.writeFile(filePath, dataStr);
    }

    // Load from file system
    loadFromFile() {
        if (!this.csInterface) return null;
        
        const extensionPath = this.csInterface.getSystemPath(SystemPath.EXTENSION);
        const filePath = extensionPath + '/data/notes.json';
        
        const result = window.cep.fs.readFile(filePath);
        if (result.err === 0) {
            try {
                return JSON.parse(result.data);
            } catch (e) {
                return null;
            }
        }
        return null;
    }

    // Save settings
    saveSettings(settings) {
        localStorage.setItem(this.settingsKey, JSON.stringify(settings));
    }

    // Load settings
    loadSettings() {
        try {
            const settings = localStorage.getItem(this.settingsKey);
            return settings ? JSON.parse(settings) : this.getDefaultSettings();
        } catch (error) {
            return this.getDefaultSettings();
        }
    }

    // Get default settings
    getDefaultSettings() {
        return {
            autoSave: true,
            syncProject: true,
            showTimestamps: true,
            darkMode: false,
            saveInterval: 30,
            defaultNoteType: 'project',
            fontSize: '14px',
            fontFamily: 'Arial'
        };
    }

    // Export notes as JSON
    exportNotes(notes) {
        const dataStr = JSON.stringify(notes, null, 2);
        const blob = new Blob([dataStr], {type: 'application/json'});
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `premiere-notes-${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        
        URL.revokeObjectURL(url);
    }

    // Import notes from JSON
    importNotes(file, callback) {
        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const notes = JSON.parse(e.target.result);
                callback(null, notes);
            } catch (error) {
                callback(error, null);
            }
        };
        reader.readAsText(file);
    }

    // Clear all data
    clearAll() {
        localStorage.removeItem(this.storageKey);
        localStorage.removeItem(this.settingsKey);
        
        if (this.csInterface) {
            const extensionPath = this.csInterface.getSystemPath(SystemPath.EXTENSION);
            const filePath = extensionPath + '/data/notes.json';
            window.cep.fs.deleteFile(filePath);
        }
    }
}