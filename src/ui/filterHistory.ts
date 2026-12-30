import type { Memento } from 'vscode';

const historyKey = 'filterHistory';

interface Filters {
    include: string[];
    exclude: string[];
}

function recent(entries: string[], value?: string): string[] {
    const filter = value?.trim();
    if (!filter || filter === entries[0]) {
        return entries;
    }
    return [filter, ...entries.filter(entry => entry !== filter)].slice(0, 5);
}

export class FilterHistory {
    entries: Filters;

    constructor(private readonly state: Memento) {
        this.entries = state.get<Filters>(historyKey, { include: [], exclude: [] });
    }

    async remember(filters: { include?: string; exclude?: string }) {
        const include = recent(this.entries.include, filters.include);
        const exclude = recent(this.entries.exclude, filters.exclude);
        if (include === this.entries.include && exclude === this.entries.exclude) return;

        this.entries = { include, exclude };
        await this.state.update(historyKey, this.entries);
    }
}
