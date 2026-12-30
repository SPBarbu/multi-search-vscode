import * as assert from 'assert';
import type { Memento } from 'vscode';
import { FilterHistory } from '../ui/filterHistory';

function workspaceState(): Memento {
    const values = new Map<string, string>();
    return {
        keys: () => Array.from(values.keys()),
        get<T>(key: string, fallback?: T) {
            const value = values.get(key);
            return value === undefined ? fallback : JSON.parse(value);
        },
        async update(key, value) {
            values.set(key, JSON.stringify(value));
        }
    };
}

suite('Workspace filter history', () => {
    test('recalls the five most recent unique filters, promoting reused entries', async () => {
        const history = new FilterHistory(workspaceState());
        for (const path of ['a', 'b', 'c', 'd', 'e', ' b ', 'f', '', '   ']) {
            await history.remember({ include: path });
        }
        assert.deepStrictEqual(history.entries.include, ['f', 'b', 'e', 'd', 'c']);
    });

    test('restores both fields after reload without sharing them across workspaces', async () => {
        const state = workspaceState();
        await new FilterHistory(state).remember({ include: '*', exclude: 'out/**, **/*.test.ts' });
        const reopened = new FilterHistory(state);
        await reopened.remember({ include: 'src/**' });
        assert.deepStrictEqual(new FilterHistory(state).entries, {
            include: ['src/**', '*'],
            exclude: ['out/**, **/*.test.ts']
        });
        assert.deepStrictEqual(new FilterHistory(workspaceState()).entries, { include: [], exclude: [] });
    });
});
