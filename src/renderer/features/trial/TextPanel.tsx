export function TextPanel({ title, text }: { title: string; text: string | null }) {
  return (
    <section className="text-panel">
      <h4>{title}</h4>
      {text ? <pre>{text}</pre> : <p className="muted">No {title.toLowerCase()} recorded.</p>}
    </section>
  );
}
