export default function EmptyState({ icon: Icon, title, message, children }) {
  return (
    <div className="rounded-[2px] border border-dashed border-border bg-card px-6 py-12 text-center">
      {Icon && (
        <Icon className="mx-auto h-6 w-6 text-muted-foreground" strokeWidth={1.5} />
      )}
      <h2 className="mt-3 text-base font-semibold text-ink">{title}</h2>
      {message && (
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-muted-foreground">
          {message}
        </p>
      )}
      {children && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">{children}</div>
      )}
    </div>
  );
}