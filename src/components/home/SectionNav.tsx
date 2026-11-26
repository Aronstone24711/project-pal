const groups = [
  { label: "Learn", items: [{ id: "learn", text: "Lessons" }] },
  { label: "Build", items: [{ id: "starters", text: "Starter projects" }, { id: "boards", text: "Board guide" }] },
  { label: "Make your own", items: [{ id: "ideas", text: "My ideas" }, { id: "journal", text: "Build journal" }] },
  { label: "About", items: [{ id: "how", text: "How it works" }, { id: "features-overview", text: "Features" }, { id: "faq", text: "FAQ" }] },
];

const go = (id: string) => {
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  document.getElementById(id)?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
};

/** One place to jump to any part of the home page, grouped by what the person wants to do. */
const SectionNav = () => (
  <nav aria-label="Jump to a section" className="max-w-5xl mx-auto pt-12">
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {groups.map((g) => (
        <li key={g.label}>
          <p className="terminal-label">{g.label}</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {g.items.map((i) => (
              <li key={i.id}>
                <button
                  type="button"
                  onClick={() => go(i.id)}
                  className="min-h-11 rounded-full border border-border px-4 text-sm hover:border-primary hover:text-primary transition-colors"
                >
                  {i.text}
                </button>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  </nav>
);

export default SectionNav;
