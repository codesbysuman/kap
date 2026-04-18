// utils/json.js
import { readFile, writeFile } from "fs/promises";

export async function writeJSON(filePath, data) {
    await writeFile(filePath, JSON.stringify(data, null, 2));
}

export async function updateJSON(filePath, newData) {
    let existing = {};

    try {
        const content = await readFile(filePath, "utf-8");
        existing = JSON.parse(content);
    } catch { }

    const merged = { ...existing, ...newData };

    await writeFile(filePath, JSON.stringify(merged, null, 2));
}