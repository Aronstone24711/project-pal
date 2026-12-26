import { useEffect, useRef } from "react";
import { useDocumentHead } from "@/hooks/useDocumentHead";
import { labAI } from "@/features/pcb-lab/api";
import { mountLab } from "@/features/pcb-lab/lab";
import { LAB_MARKUP } from "@/features/pcb-lab/markup";
import "@/features/pcb-lab/lab.css";
import AssistantChat from "@/components/AssistantChat";

const PcbLab = () => {
  const ref = useRef<HTMLDivElement>(null);
  useDocumentHead("PCB Lab | Project Pal", "Analyze circuit board photos or design a circuit with wiring, safety checks and code.");

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = LAB_MARKUP; // fixed markup from our own source
    const cleanup = mountLab(root, labAI);
    // A project idea handed over from the home page opens the Design side, filled in.
    const idea = new URLSearchParams(window.location.hash.split("?")[1] ?? window.location.search).get("idea");
    if (idea) {
      root.querySelector<HTMLButtonElement>("#tabG")?.click();
      const box = root.querySelector<HTMLTextAreaElement>("#idea");
      if (box) box.value = idea.slice(0, 500);
    }
    return cleanup;
  }, []);

  return (
    <>
      <div ref={ref} className="pcb-lab" />
      <AssistantChat language="en" englishLevel="easy" context="The user is in PCB Lab: analyzing board photos or designing a circuit and draft PCB." />
    </>
  );
};

export default PcbLab;
