import { useEffect, useRef } from "react";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import { labAI } from "@/features/pcb-lab/api";
import { mountLab } from "@/features/pcb-lab/lab";
import { LAB_MARKUP } from "@/features/pcb-lab/markup";
import "@/features/pcb-lab/lab.css";

const PcbLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  useDocumentHead("PCB Lab | Project Pal", "Analyze circuit board photos or design a circuit with wiring, safety checks and code.");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = LAB_MARKUP; // fixed markup from our own source
    return mountLab(root, labAI);
  }, []);

  return <div ref={ref} className="pcb-lab" />;
};

export default PcbLab;
