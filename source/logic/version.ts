function partsOf(version: string): number[] {
  return version
    .replace(/^v/, "")
    .split(".")
    .map((part) => parseInt(part, 10) || 0);
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const first = partsOf(candidate);
  const second = partsOf(current);
  for (let index = 0; index < 3; index += 1) {
    const difference = (first[index] ?? 0) - (second[index] ?? 0);
    if (difference !== 0) {
      return difference > 0;
    }
  }
  return false;
}
