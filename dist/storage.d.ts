export declare class StorageService<T extends {
    id: string;
}> {
    private key;
    constructor(key: string);
    private ensureStorage;
    getAll(): T[];
    getById(id: string): T | undefined;
    create(item: T): T;
    update(id: string, updates: Partial<T>): T | undefined;
    delete(id: string): boolean;
    query(predicate: (item: T) => boolean): T[];
    private saveAll;
    clear(): void;
    count(): number;
}
export declare function generateId(): string;
export declare function formatDate(dateString: string): string;
export declare function escapeHtml(text: string): string;
