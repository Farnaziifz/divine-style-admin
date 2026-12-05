export const persianDateTime = (iso: string | null | undefined) =>
  iso
    ? new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
    : '—';
