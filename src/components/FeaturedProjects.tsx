import { useState } from "react";
import { ArrowRight, Clock, Cpu, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BOARDS, starterProjects, type StarterProject } from "@/data/starterProjects";

interface FeaturedProjectsProps {
  onStartProject: (project: StarterProject, board: string) => void;
}

// The three showcase projects, each with the board it suits best by default.
const featured: Array<{ id: string; board: string }> = [
  { id: "night-lamp", board: "Arduino" },
  { id: "plant-monitor", board: "ESP32" },
  { id: "obstacle-rover", board: "Arduino" },
];

const FeaturedProjects = ({ onStartProject }: FeaturedProjectsProps) => {
  const [boards, setBoards] = useState<Record<string, string>>(
    () => Object.fromEntries(featured.map((f) => [f.id, f.board])),
  );

  return (
    <section id="starters" className="max-w-5xl mx-auto pt-20 scroll-mt-24" aria-labelledby="featured-projects">
      <div className="flex items-end justify-between gap-4 border-b border-border/60 pb-4">
        <div>
          <p className="terminal-label">Project library</p>
          <h2 id="featured-projects" className="mt-2 text-2xl md:text-3xl font-bold">
            Start with a project you can see
          </h2>
        </div>
        <Sparkles className="hidden sm:block h-5 w-5 text-primary" aria-hidden="true" />
      </div>

      <ul className="mt-6 grid gap-4 lg:grid-cols-3">
        {featured.map(({ id }) => {
          const project = starterProjects[id];
          const board = boards[id];
          return (
            <li key={id} className="group overflow-hidden rounded-lg glass">
              <img
                src={project.image}
                alt={`Wiring sketch for ${project.name}`}
                width={800}
                height={600}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-semibold">{project.name}</h3>
                  <Badge variant="outline">{project.level}</Badge>
                </div>
                <p className="mt-2 text-base text-muted-foreground">{project.description}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5" />{project.time}</span>
                  <span className="inline-flex items-center gap-1.5"><Cpu className="h-3.5 w-3.5" />{project.parts.slice(0, 3).map((p) => p.name).join(" · ")}</span>
                </div>
                <div className="mt-5 flex items-center gap-2">
                  <Select value={board} onValueChange={(v) => setBoards((prev) => ({ ...prev, [id]: v }))}>
                    <SelectTrigger className="h-9 w-[9.5rem]" aria-label={`Board for ${project.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {BOARDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" onClick={() => onStartProject(project, board)} className="gap-2">
                    Start project <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default FeaturedProjects;
