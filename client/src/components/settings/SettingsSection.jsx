function SettingsSection({ title, subtitle, action, children }) {
  const titleId = `section-${title.replace(/\s+/g, '-')}`;
  return (
    <section aria-labelledby={titleId} className="border-t border-zinc-200 py-8 dark:border-zinc-800">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 id={titleId} className="text-lg font-semibold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-sm text-zinc-500">{subtitle}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

export default SettingsSection;
