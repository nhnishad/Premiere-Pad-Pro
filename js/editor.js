// Rich text editor functionality
class NoteEditor {
    constructor() {
        this.editor = null;
        this.currentNote = null;
        this.onChange = null;
    }

    init(editorId) {
        this.editor = document.getElementById(editorId);
        this.setupEventListeners();
    }

    setupEventListeners() {
        // Text formatting buttons
        document.getElementById('bold-btn').addEventListener('click', () => {
            document.execCommand('bold', false, null);
            this.triggerChange();
        });

        document.getElementById('italic-btn').addEventListener('click', () => {
            document.execCommand('italic', false, null);
            this.triggerChange();
        });

        document.getElementById('underline-btn').addEventListener('click', () => {
            document.execCommand('underline', false, null);
            this.triggerChange();
        });

        document.getElementById('strike-btn').addEventListener('click', () => {
            document.execCommand('strikeThrough', false, null);
            this.triggerChange();
        });

        // List buttons
        document.getElementById('bullet-btn').addEventListener('click', () => {
            document.execCommand('insertUnorderedList', false, null);
            this.triggerChange();
        });

        document.getElementById('number-btn').addEventListener('click', () => {
            document.execCommand('insertOrderedList', false, null);
            this.triggerChange();
        });

        // Checkbox button
        document.getElementById('checkbox-btn').addEventListener('click', () => {
            this.insertCheckbox();
        });

        // Code block button
        document.getElementById('code-btn').addEventListener('click', () => {
            this.insertCodeBlock();
        });

        // Font controls
        document.getElementById('font-family').addEventListener('change', (e) => {
            document.execCommand('fontName', false, e.target.value);
            this.triggerChange();
        });

        document.getElementById('font-size').addEventListener('change', (e) => {
            const size = e.target.value + 'px';
            document.execCommand('fontSize', false, '7');
            const fontElements = this.editor.getElementsByTagName('font');
            for (let i = 0; i < fontElements.length; i++) {
                if (fontElements[i].size === '7') {
                    fontElements[i].removeAttribute('size');
                    fontElements[i].style.fontSize = size;
                }
            }
            this.triggerChange();
        });

        // Color controls
        document.getElementById('text-color').addEventListener('change', (e) => {
            document.execCommand('foreColor', false, e.target.value);
            this.triggerChange();
        });

        document.getElementById('bg-color').addEventListener('change', (e) => {
            document.execCommand('hiliteColor', false, e.target.value);
            this.triggerChange();
        });

        // Special inserts
        document.getElementById('link-btn').addEventListener('click', () => {
            const url = prompt('Enter URL:');
            if (url) {
                document.execCommand('createLink', false, url);
                this.triggerChange();
            }
        });

        document.getElementById('timestamp-btn').addEventListener('click', () => {
            this.insertTimestamp();
        });

        document.getElementById('marker-btn').addEventListener('click', () => {
            this.insertMarker();
        });

        // Editor input event
        this.editor.addEventListener('input', () => {
            this.updateStats();
            this.triggerChange();
        });

        // Handle paste to clean formatting
        this.editor.addEventListener('paste', (e) => {
            e.preventDefault();
            const text = e.clipboardData.getData('text/plain');
            document.execCommand('insertText', false, text);
        });
    }

    loadNote(note) {
        this.currentNote = note;
        this.editor.innerHTML = note.content || '';
        document.getElementById('note-title').value = note.title || '';
        document.getElementById('note-category').value = note.category || 'general';
        document.getElementById('note-tags').value = (note.tags || []).join(', ');
        this.updateStats();
    }

    getContent() {
        return {
            content: this.editor.innerHTML,
            title: document.getElementById('note-title').value,
            category: document.getElementById('note-category').value,
            tags: document.getElementById('note-tags').value.split(',').map(t => t.trim()).filter(t => t)
        };
    }

    clearEditor() {
        this.editor.innerHTML = '';
        document.getElementById('note-title').value = '';
        document.getElementById('note-category').value = 'general';
        document.getElementById('note-tags').value = '';
        this.currentNote = null;
        this.updateStats();
    }

    insertCheckbox() {
        const checkbox = `<input type="checkbox" class="note-checkbox"> `;
        document.execCommand('insertHTML', false, checkbox);
        this.triggerChange();
    }

    insertCodeBlock() {
        const code = `<pre><code>// Your code here</code></pre>`;
        document.execCommand('insertHTML', false, code);
        this.triggerChange();
    }

    insertTimestamp() {
        const now = new Date();
        const timestamp = now.toLocaleString();
        const html = `<span class="timestamp" style="color: #999; font-size: 12px;">[${timestamp}]</span> `;
        document.execCommand('insertHTML', false, html);
        this.triggerChange();
    }

    insertMarker() {
        const csInterface = new CSInterface();
        csInterface.evalScript('getCurrentTimeCode()', (timecode) => {
            const html = `<span class="marker" style="color: #f39c12; font-weight: bold;">[${timecode || '00:00:00:00'}]</span> `;
            document.execCommand('insertHTML', false, html);
            this.triggerChange();
        });
    }

    updateStats() {
        const text = this.editor.innerText || '';
        const words = text.trim().split(/\s+/).filter(w => w.length > 0).length;
        const chars = text.length;
        const lines = text.split('\n').length;

        document.getElementById('word-count').textContent = `${words} words`;
        document.getElementById('char-count').textContent = `${chars} characters`;
        document.getElementById('line-count').textContent = `${lines} lines`;
    }

    triggerChange() {
        if (this.onChange) {
            this.onChange();
        }
    }

    setOnChange(callback) {
        this.onChange = callback;
    }

    exportAsHTML() {
        const content = this.editor.innerHTML;
        const title = document.getElementById('note-title').value || 'Untitled';
        const html = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${title}</title>
                <style>
                    body { font-family: Arial, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; }
                    h1 { color: #333; }
                    .content { line-height: 1.6; }
                </style>
            </head>
            <body>
                <h1>${title}</h1>
                <div class="content">${content}</div>
            </body>
            </html>
        `;
        
        const blob = new Blob([html], {type: 'text/html'});
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title}.html`;
        a.click();
        URL.revokeObjectURL(url);
    }

    print() {
        const content = this.editor.innerHTML;
        const title = document.getElementById('note-title').value || 'Untitled';
        const printWindow = window.open('', '_blank');
        printWindow.document.write(`
            <html>
            <head>
                <title>${title}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 20px; }
                    h1 { color: #333; }
                </style>
            </head>
            <body>
                <h1>${title}</h1>
                <div>${content}</div>
            </body>
            </html>
        `);
        printWindow.document.close();
        printWindow.print();
    }
}