import * as assert from 'assert';
import { escapeHtml, createRegex, createFileNameMatch } from '../search/searchUtils';
import { SearchDefinition, SearchHighlight } from '../types';

suite('Search Utils Test Suite', () => {

    suite('filename matching', () => {
        const search: SearchDefinition = {
            searchTerm: 'target',
            isRegex: false,
            isCaseSensitive: false,
            isWholeWord: false
        };

        test('matches only the basename and returns an opening position and preview', () => {
            assert.deepStrictEqual(createFileNameMatch('src/MyTarget.ts', search), {
                isFileName: true, line: 1, column: 0, lineText: 'MyTarget.ts',
                matchStart: 2, matchEnd: 8
            });
            assert.strictEqual(createFileNameMatch('target/unrelated.ts', search), undefined);
        });

        test('respects literal, case-sensitive, whole-word and regex options', () => {
            assert.strictEqual(createFileNameMatch('Target.ts', { ...search, isCaseSensitive: true }), undefined);
            assert.strictEqual(createFileNameMatch('targets.ts', { ...search, isWholeWord: true }), undefined);
            assert.ok(createFileNameMatch('target.ts', { ...search, isWholeWord: true }));
            assert.ok(createFileNameMatch('target12.ts', { ...search, searchTerm: 'target\\d+', isRegex: true }));
            assert.strictEqual(createFileNameMatch('targets.ts', { ...search, isRegex: true, isWholeWord: true }), undefined);
            assert.strictEqual(createFileNameMatch('axb.ts', { ...search, searchTerm: 'a.b' }), undefined);
            assert.ok(createFileNameMatch('a.b.ts', { ...search, searchTerm: 'a.b' }));
        });

        test('requires all merged terms and ignores empty searches and zero-width matches', () => {
            const merged = { ...search, searchTerm: 'target|other', isRegex: true, mergedTerms: ['target', 'other'] };
            assert.strictEqual(createFileNameMatch('target.ts', merged), undefined);
            assert.ok(createFileNameMatch('target-other.ts', merged));
            assert.strictEqual(createFileNameMatch('target.ts', { ...search, searchTerm: '' }), undefined);
            assert.strictEqual(createFileNameMatch('target.ts', { ...search, searchTerm: '^', isRegex: true }), undefined);
        });
    });

    suite('escapeHtml', () => {
        test('should escape HTML special characters', () => {
            const input = '<script>alert("XSS")</script>';
            const expected = '&lt;script&gt;alert(&quot;XSS&quot;)&lt;/script&gt;';
            assert.strictEqual(escapeHtml(input), expected);
        });

        test('should escape ampersands', () => {
            assert.strictEqual(escapeHtml('A & B'), 'A &amp; B');
        });

        test('should escape single quotes', () => {
            assert.strictEqual(escapeHtml("It's"), 'It&#039;s');
        });

        test('should handle empty string', () => {
            assert.strictEqual(escapeHtml(''), '');
        });

        test('should handle string with no special characters', () => {
            assert.strictEqual(escapeHtml('Hello World'), 'Hello World');
        });
    });

    suite('createRegex', () => {
        test('should create case-insensitive regex by default', () => {
            const highlight: SearchHighlight = {
                id: 'test',
                searchTerm: 'test',
                decorationType: {} as any,
                color: '#fff',
                isRegex: false,
                isCaseSensitive: false,
                isWholeWord: false
            };

            const regex = createRegex(highlight);
            assert.strictEqual(regex.flags, 'gi');
            assert.strictEqual(regex.test('TEST'), true);
            assert.strictEqual(regex.test('test'), true);
        });

        test('should create case-sensitive regex when specified', () => {
            const highlight: SearchHighlight = {
                id: 'test',
                searchTerm: 'test',
                decorationType: {} as any,
                color: '#fff',
                isRegex: false,
                isCaseSensitive: true,
                isWholeWord: false
            };

            const regex = createRegex(highlight);
            assert.strictEqual(regex.flags, 'g');
            assert.strictEqual(regex.test('TEST'), false);
            assert.strictEqual(regex.test('test'), true);
        });

        test('should create whole word regex', () => {
            const highlight: SearchHighlight = {
                id: 'test',
                searchTerm: 'log',
                decorationType: {} as any,
                color: '#fff',
                isRegex: false,
                isCaseSensitive: false,
                isWholeWord: true
            };

            const regex = createRegex(highlight);
            assert.strictEqual(regex.test('log'), true);
            assert.strictEqual(regex.test('logger'), false);
            assert.strictEqual(regex.test('dialog'), false);
        });

        test('should handle regex patterns', () => {
            const highlight: SearchHighlight = {
                id: 'test',
                searchTerm: 'test\\d+',
                decorationType: {} as any,
                color: '#fff',
                isRegex: true,
                isCaseSensitive: false,
                isWholeWord: false
            };

            const regex = createRegex(highlight);
            assert.strictEqual(regex.test('test123'), true);
            assert.strictEqual(regex.test('test'), false);
        });

        test('should escape special regex characters in literal mode', () => {
            const highlight: SearchHighlight = {
                id: 'test',
                searchTerm: 'a+b*c?',
                decorationType: {} as any,
                color: '#fff',
                isRegex: false,
                isCaseSensitive: false,
                isWholeWord: false
            };

            const regex = createRegex(highlight);
            assert.strictEqual(regex.test('a+b*c?'), true);
            assert.strictEqual(regex.test('aaabbbccc'), false);
        });
    });
});
