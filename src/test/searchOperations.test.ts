import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import { initSearchOperations, searchInFiles, updateFileSearchForDocument } from '../search/searchOperations';
import { SearchHighlight } from '../types';

suite('Filename search results', () => {
    let root: string;
    let highlight: SearchHighlight;

    setup(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'multi-search-filenames-'));
        highlight = {
            id: 'filename-test', searchTerm: 'target', isRegex: false,
            isCaseSensitive: false, isWholeWord: false, filePath: '*',
            workspaceRoot: root, color: '#fff',
            decorationType: vscode.window.createTextEditorDecorationType({})
        };
        initSearchOperations({
            searchHighlights: new Map([[highlight.id, highlight]]),
            searchMatchIndices: new Map(),
            webviewProvider: { updateWebview: () => {} }
        });
    });

    teardown(() => {
        highlight.decorationType.dispose();
        fs.rmSync(root, { recursive: true, force: true });
    });

    function write(file: string, content: string): void {
        const fullPath = path.join(root, file);
        fs.mkdirSync(path.dirname(fullPath), { recursive: true });
        fs.writeFileSync(fullPath, content);
    }

    test('returns filename-only and content matches without duplicate files', async () => {
        write('Target-empty.txt', '');
        write('target-both.txt', 'target target\n');
        write('content.txt', 'target\n');
        write('target-folder/unrelated.txt', 'nothing\n');
        write('node_modules/target.txt', '');
        await searchInFiles(highlight, false);
        const details = highlight.fileMatchDetails!;
        assert.deepStrictEqual(details.map(file => file.filePath).sort(),
            ['Target-empty.txt', 'content.txt', 'target-both.txt']);
        assert.strictEqual(details.find(file => file.filePath === 'Target-empty.txt')!.lines[0].isFileName, true);
        const both = details.find(file => file.filePath === 'target-both.txt')!;
        assert.strictEqual(both.matchCount, 2);
        assert.ok(both.lines.every(line => !line.isFileName));
        assert.strictEqual(highlight.isSearching, false);
    });

    test('uses include and exclude filters and explicit file scopes', async () => {
        write('src/target.txt', '');
        write('src/target-skip.txt', '');
        write('outside/target.txt', '');
        highlight.filePath = 'src/**';
        highlight.excludePath = '**/*-skip.txt';
        await searchInFiles(highlight, false);
        assert.deepStrictEqual(highlight.fileMatchDetails!.map(file => file.filePath), ['src/target.txt']);
        highlight.filePath = 'outside/target.txt';
        await searchInFiles(highlight, false);
        assert.deepStrictEqual(highlight.fileMatchDetails!.map(file => file.filePath), ['outside/target.txt']);
    });

    test('keeps filename-only results when a document loses its content matches', async () => {
        write('target.txt', 'target\n');
        await searchInFiles(highlight, false);
        write('target.txt', 'nothing\n');
        const document = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(root, 'target.txt')));
        await updateFileSearchForDocument(document, highlight);
        assert.strictEqual(highlight.fileMatchDetails!.length, 1);
        assert.strictEqual(highlight.fileMatchDetails![0].lines[0].isFileName, true);
        assert.strictEqual(highlight.fileMatchDetails![0].matchCount, 1);
    });
});
