export function Example({
  name,
  from = "components/game",
  title,
  description,
  children,
  code,
  note,
}) {
  return (
    <main data-example={name}>
      <div className="eyebrow">@gumlark/blipit-{from}</div>
      <h1>{title ?? name}</h1>
      <p>{description}</p>
      <div className="sample">{children}</div>
      <h2>Usage</h2>
      <pre className="snippet">
        <code>{code}</code>
      </pre>
      <p className="note">
        <strong>Check before shipping</strong>
        <br />
        {note}
      </p>
    </main>
  );
}
