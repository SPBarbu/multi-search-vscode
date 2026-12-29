import * as assert from 'assert';
import { buildFolderTree } from '../ui/folderTree';

suite('Search result folders', () => {
    function result(filePath: string) {
        return { filePath, matchCount: 2, lines: [] };
    }

    test('compacts each result path independently and preserves file targets', () => {
        const path = 'native/debug/eve/src/everServicesApi/services';
        const detail = result(path + '/services.md');
        const tree = buildFolderTree([detail, result('docs/api/index.md')]);

        assert.strictEqual(tree.native.name, path);
        assert.strictEqual(tree.native.fullPath, path);
        assert.deepStrictEqual(tree.native.files, [{ name: 'services.md', fullPath: detail.filePath, detail }]);
        assert.strictEqual(tree.docs.name, 'docs/api');
    });

    test('stops at branches and direct matches regardless of result order', () => {
        const tree = buildFolderTree([
            result('native/debug/src/api/services/test.md'),
            result('native/debug/tests/unit/index.md'),
            result('native/debug/src/readme.md')
        ]);

        assert.strictEqual(tree.native.name, 'native/debug');
        const { src, tests } = tree.native.subfolders;
        assert.strictEqual(src.name, 'src');
        assert.strictEqual(src.files[0].name, 'readme.md');
        assert.strictEqual(src.subfolders.api.name, 'api/services');
        assert.strictEqual(src.subfolders.api.fullPath, 'native/debug/src/api/services');
        assert.strictEqual(tests.name, 'tests/unit');
    });

    test('keeps workspace-root files separate from compact paths', () => {
        const tree = buildFolderTree([result('root.md'), result('lib/src/file.ts')]);
        assert.strictEqual(tree['.'].files[0].name, 'root.md');
        assert.strictEqual(tree.lib.name, 'lib/src');
    });
});
