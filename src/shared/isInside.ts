export function isInside(target: string, dir: string): boolean {
  return target === dir || target.startsWith(`${dir}/`);
}
