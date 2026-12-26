import * as React from "react";
import { styled } from "styled-components";

const Reader = styled.div`
  --sl-color-white: ${({ theme }) => theme.colors.textDialog};
  --sl-color-gray-1: ${({ theme }) => theme.colors.textDialog};
  --sl-color-gray-3: ${({ theme }) => theme.colors.textMuted};
  --sl-color-gray-5: ${({ theme }) => theme.colors.borderForm};
  --sl-color-gray-7: ${({ theme }) => theme.colors.bgSurface};
  --sl-color-text-accent: ${({ theme }) => theme.colors.textLink};
  --sl-color-accent: ${({ theme }) => theme.colors.accentBright};
  --help-title: var(--sl-color-white);
  --sl-text-sm: 0.875rem;
  --sl-text-lg: 1.125rem;
  color: var(--sl-color-gray-3);
`;
export type HelpSection = {
  id: string;
  title: string;
  content: React.ReactNode;
  searchText?: string;
};
export type HelpTopic = {
  id: string;
  href: string;
  title: string;
  description: string;
  category: string;
  icon?: React.ReactNode;
  keywords?: readonly string[];
  sections: readonly HelpSection[];
};
export type HelpReaderProps = {
  topics: readonly HelpTopic[];
  currentId?: string | null;
  /** Use local section navigation in a dialog or other surface that shares the host URL. */
  embedded?: boolean;
  homeHref: string;
  onNavigate: (id: string | null) => void;
  onBack: () => void;
  title?: string;
  backLabel?: string;
  query?: string;
  onQueryChange?: (query: string) => void;
  children?: React.ReactNode;
};
const normalClick = (event: React.MouseEvent<HTMLAnchorElement>) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.shiftKey &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey;
function matches(topic: HelpTopic, query: string) {
  const all = [
    topic.title,
    topic.description,
    topic.category,
    ...(topic.keywords ?? []),
    ...topic.sections.flatMap((s) => [
      s.title,
      s.searchText ?? (typeof s.content === "string" ? s.content : ""),
    ]),
  ]
    .join(" ")
    .toLowerCase();
  return query
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .every((term) => all.includes(term));
}
/** Keep this mounted across topic changes or persist query and onQueryChange in the router. */
export function HelpReader({
  topics,
  currentId = null,
  embedded = false,
  homeHref,
  onNavigate,
  onBack,
  backLabel = "Back",
  title = "How to Play",
  query,
  onQueryChange,
  children,
}: HelpReaderProps) {
  const [stored, set] = React.useState("");
  const value = query ?? stored;
  const previous = React.useRef<string | null | undefined>(undefined);
  const heading = React.useRef<HTMLHeadingElement>(null);
  const id = React.useId();
  const headings = React.useRef(new Map<string, HTMLHeadingElement>());
  const sectionId = (name: string) => (embedded ? id + "-" + name : name);
  const topic = topics.find((t) => t.id === currentId);
  const showingArticle = currentId !== null;
  const list = new Map<string, HelpTopic[]>();
  if (!showingArticle)
    for (const t of topics) {
      if (!matches(t, value)) continue;
      const group = list.get(t.category) ?? [];
      group.push(t);
      list.set(t.category, group);
    }
  React.useEffect(() => {
    if (previous.current === currentId) return;
    previous.current = currentId;
    // An embedding game's hash belongs to the game, even if it matches a section ID.
    const anchor = embedded ? "" : window.location.hash.slice(1);
    const section =
      anchor && topic?.sections.find((s) => encodeURIComponent(s.id) === anchor || s.id === anchor);
    const target = section && headings.current.get(section.id);
    (target || heading.current)?.focus();
  }, [currentId, topic, embedded]);
  const navigate = (next: string | null) => (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!normalClick(e)) return;
    e.preventDefault();
    onNavigate(next);
  };
  return (
    <Reader className="blipit-help">
      <div className="help-top">
        {showingArticle ? (
          <a className="home-link" href={homeHref} onClick={navigate(null)} aria-label="All topics">
            ← All topics
          </a>
        ) : (
          <button className="home-link" type="button" aria-label={backLabel} onClick={onBack}>
            ← {backLabel}
          </button>
        )}
        {!showingArticle && (
          <input
            type="search"
            aria-label="Search help"
            placeholder="Search help"
            value={value}
            onChange={(e) => {
              set(e.target.value);
              onQueryChange?.(e.target.value);
            }}
          />
        )}
      </div>
      <h1 ref={heading} tabIndex={-1}>
        {showingArticle ? (topic?.title ?? "Topic not found") : title}
      </h1>
      <div className="sl-markdown-content">
        {topic ? (
          <>
            <p>{topic.description}</p>
            <nav aria-label="On this page">
              {topic.sections.map((s) => (
                <a
                  key={s.id}
                  href={"#" + encodeURIComponent(sectionId(s.id))}
                  onClick={(e) => {
                    if (!normalClick(e)) return;
                    const target = headings.current.get(s.id);
                    if (!embedded) {
                      target?.focus();
                      return;
                    }
                    e.preventDefault();
                    target?.focus({ preventScroll: true });
                    target?.scrollIntoView?.({ block: "start" });
                  }}
                >
                  {s.title}
                </a>
              ))}
            </nav>
            {topic.sections.map((s) => (
              <section key={s.id} className="help-section" aria-labelledby={sectionId(s.id)}>
                <h2
                  id={sectionId(s.id)}
                  tabIndex={-1}
                  ref={(node) => {
                    if (node) headings.current.set(s.id, node);
                    else headings.current.delete(s.id);
                  }}
                >
                  {s.title}
                </h2>
                {s.content}
              </section>
            ))}
          </>
        ) : showingArticle ? (
          <p role="status">Choose another topic from the directory.</p>
        ) : (
          <>
            {!list.size && <p role="status">No results. Try a different search.</p>}
            {[...list].map(([category, group], i) => (
              <section key={category} aria-labelledby={id + i}>
                <h2 id={id + i}>{category}</h2>
                <div className="topic-grid">
                  {group.map((t) => (
                    <div key={t.id} className="topic-card" data-testid={"help-topic-" + t.id}>
                      {t.icon && (
                        <span className="icon" aria-hidden="true">
                          {t.icon}
                        </span>
                      )}
                      <div className="topic-card-text">
                        <a href={t.href} onClick={navigate(t.id)}>
                          {t.title}
                        </a>
                        <p>{t.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </>
        )}
      </div>
      {children}
    </Reader>
  );
}
