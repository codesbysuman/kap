import { homedir } from "os";
import path from 'path';

export const PACKAGE_JSON_FILE_NAME = "kap.package.json";
export const LOCAL_PACKAGE_REGISTRY = path.resolve(homedir(),".kap/local-packages")
export const LOCAL_PACKAGE_REGISTRY_ENTRY = path.join(LOCAL_PACKAGE_REGISTRY, "kap.registry.json");
export const CHANGES_FILE_NAME = path.join(process.cwd(), 'kap.changes.json');
