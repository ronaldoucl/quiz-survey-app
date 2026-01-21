// ============================================
// LOCAL STORAGE SERVICE
// ============================================
export class StorageService {
    constructor(key) {
        this.key = key;
        this.ensureStorage();
    }
    ensureStorage() {
        if (localStorage.getItem(this.key) === null) {
            localStorage.setItem(this.key, JSON.stringify([]));
        }
    }
    getAll() {
        try {
            const data = localStorage.getItem(this.key);
            return data ? JSON.parse(data) : [];
        }
        catch (error) {
            console.error(`Error reading from localStorage (${this.key}):`, error);
            return [];
        }
    }
    getById(id) {
        const items = this.getAll();
        return items.find(item => item.id === id);
    }
    create(item) {
        const items = this.getAll();
        items.push(item);
        this.saveAll(items);
        return item;
    }
    update(id, updates) {
        const items = this.getAll();
        const index = items.findIndex(item => item.id === id);
        if (index === -1)
            return undefined;
        items[index] = { ...items[index], ...updates, id };
        this.saveAll(items);
        return items[index];
    }
    delete(id) {
        const items = this.getAll();
        const index = items.findIndex(item => item.id === id);
        if (index === -1)
            return false;
        items.splice(index, 1);
        this.saveAll(items);
        return true;
    }
    query(predicate) {
        return this.getAll().filter(predicate);
    }
    saveAll(items) {
        try {
            localStorage.setItem(this.key, JSON.stringify(items));
        }
        catch (error) {
            console.error(`Error saving to localStorage (${this.key}):`, error);
            throw new Error('Failed to save data. Storage may be full.');
        }
    }
    clear() {
        localStorage.setItem(this.key, JSON.stringify([]));
    }
    count() {
        return this.getAll().length;
    }
}
// ============================================
// UTILITY FUNCTIONS
// ============================================
export function generateId() {
    return 'id_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
}
export function formatDate(dateString) {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });
}
export function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
//# sourceMappingURL=storage.js.map