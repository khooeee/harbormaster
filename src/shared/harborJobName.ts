const pad = (value: number) => String(value).padStart(2, '0');

/** Harbor's default job name: the local start time, as `2026-12-07__22-19-07`. */
export function harborJobName(date: Date): string {
  const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-');
  const time = [pad(date.getHours()), pad(date.getMinutes()), pad(date.getSeconds())].join('-');
  return `${day}__${time}`;
}
