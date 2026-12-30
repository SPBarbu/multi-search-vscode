import type { FileMatchDetail } from '../types';

interface ResultFolder {
    name: string;
    fullPath: string;
    files: { name: string; fullPath: string; detail: FileMatchDetail }[];
    subfolders: Record<string, ResultFolder>;
}

export function compactFile(folder: ResultFolder) {
    if (folder.files.length !== 1 || Object.keys(folder.subfolders).length !== 0) {
        return undefined;
    }

    const file = folder.files[0];
    return folder.name === '.' ? file : { ...file, name: folder.name + '/' + file.name };
}

// The webview embeds this function, so it must be self-contained.
export function buildFolderTree(fileMatchDetails: FileMatchDetail[]): Record<string, ResultFolder> {
    function createFolder(name: string, fullPath: string): ResultFolder {
        return { name, fullPath, files: [], subfolders: Object.create(null) };
    }

    const root = createFolder('', '');
    for (const detail of fileMatchDetails) {
        const parts = detail.filePath.split(/[\\/]/);
        const fileName = parts[parts.length - 1];
        parts.pop();
        if (parts.length === 0) {
            parts.push('.');
        }

        let folder = root;
        for (const name of parts) {
            const fullPath = folder.fullPath ? folder.fullPath + '/' + name : name;
            folder = folder.subfolders[name] ??= createFolder(name, fullPath);
        }
        folder.files.push({ name: fileName, fullPath: detail.filePath, detail });
    }

    function compact(folders: Record<string, ResultFolder>) {
        for (const key of Object.keys(folders)) {
            let folder = folders[key];
            while (folder.files.length === 0) {
                const children = Object.values(folder.subfolders);
                if (children.length !== 1) {
                    break;
                }
                const child = children[0];
                child.name = folder.name + '/' + child.name;
                folder = child;
            }
            folders[key] = folder;
            compact(folder.subfolders);
        }
    }

    compact(root.subfolders);
    return root.subfolders;
}
