import { skillLevelList } from "@/data/skillLevels";
import { useSkillLevel } from "@/hooks/useSkillLevel";
import { cn } from "@/lib/utils";

interface Props {
  /** Heading above the choices. Pass an empty string to hide it. */
  heading?: string;
  className?: string;
  /** One choice per row. Use inside narrow panels such as Settings. */
  stacked?: boolean;
}

/** Three plain choices. Real radio buttons, so keyboard and screen readers work without extra code. */
const SkillLevelPicker = ({ heading = "How much have you built before?", className, stacked = false }: Props) => {
  const { level, setLevel } = useSkillLevel();
  const headingId = `skill-level-heading-${stacked ? "panel" : "page"}`;

  return (
    <div className={className}>
      {heading && <h2 id={headingId} className="text-xl font-semibold">{heading}</h2>}
      <p className="mt-1 text-base text-muted-foreground">
        {level ? "We set up the app to match. You can change this any time." : "Pick one and we will set up the app for you."}
      </p>
      <div role="radiogroup" aria-labelledby={heading ? headingId : undefined} aria-label={heading ? undefined : "Your experience level"} className={cn("mt-4 grid gap-3", !stacked && "sm:grid-cols-3")}>
        {skillLevelList.map((option) => {
          const selected = level === option.id;
          return (
            <label
              key={option.id}
              className={cn(
                "flex min-h-[5.5rem] cursor-pointer flex-col rounded-xl border p-4 transition-colors hover:border-primary focus-within:ring-2 focus-within:ring-ring",
                selected ? "border-primary bg-primary/10" : "border-border glass",
              )}
            >
              <input
                type="radio"
                name={`skill-level-${stacked ? "panel" : "page"}`}
                value={option.id}
                checked={selected}
                onChange={() => setLevel(option.id)}
                className="sr-only"
              />
              <span className="flex items-center gap-2 text-lg font-semibold">
                <span
                  aria-hidden="true"
                  className={cn("h-4 w-4 shrink-0 rounded-full border-2", selected ? "border-primary bg-primary" : "border-muted-foreground")}
                />
                {option.label}
              </span>
              <span className="mt-1 text-base text-muted-foreground">{option.summary}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};

export default SkillLevelPicker;
