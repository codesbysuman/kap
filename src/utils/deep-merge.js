function isObject(obj) {
    return obj && typeof obj === "object" && !Array.isArray(obj);
}

export function deepMerge(target, source) {
    for (const key in source) {
        const tVal = target[key];
        const sVal = source[key];

        if (Array.isArray(tVal) && Array.isArray(sVal)) {
            target[key] = [...tVal, ...sVal]; // merge arrays
        } else if (isObject(tVal) && isObject(sVal)) {
            target[key] = deepMerge({ ...tVal }, sVal);
        } else {
            target[key] = sVal; // overwrite
        }
    }
    return target;
  }