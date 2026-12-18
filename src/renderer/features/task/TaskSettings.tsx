import type { TomlSection } from '../../../shared/task';

const label = (text: string) => text.replaceAll('_', ' ');

/** A task's `task.toml`, one card per table. */
export function TaskSettings({ config }: { config: TomlSection[] }) {
  if (config.length === 0) return null;
  return (
    <section className="task-settings">
      {config.map((section) => (
        <div key={section.name} className="task-settings-card">
          <h4>{section.name ? label(section.name) : 'general'}</h4>
          <dl>
            {section.entries.map((entry) => (
              <div key={entry.key}>
                <dt>{label(entry.key)}</dt>
                <dd>{entry.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  );
}
