/** Date with its year, for lists that span years. */
export function formatDate(value: string | null): string {
  const date = new Date(value ?? '');
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}
