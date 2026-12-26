/** Instant answers about the app itself, so guidance works without the AI. */
export const guideTopics = [
  { ask: "Show me around", answer: "Here is the route:\n\n1. **Learn**: short lessons with quizzes.\n2. **Build**: pick a board and a starter project.\n3. **My ideas**: your saved plans and build journal.\n4. **PCB Lab**: design a circuit and draft its board.\n5. **Community**: read and share projects.\n\n[Start learning](#go:learn) [Open PCB Lab](#go:pcb)" },
  { ask: "I have some parts, what now?", answer: "Photograph your parts and the app suggests projects for them. Add as many photos as you need.\n\n[Scan my parts](#go:scan) [See starter projects](#go:build)" },
  { ask: "My project is not working", answer: "First unplug the power and check ground wires. Then describe the problem or paste your code.\n\n[Get help fixing it](#go:debug)" },
  { ask: "How do I make a PCB?", answer: "Open PCB Lab, choose **Design**, describe what it should do and press **Generate circuit**. Then open the **PCB** tab to see the draft board and save it for KiCad. Check it before ordering.\n\n[Open PCB Lab](#go:pcb)" },
];

export type GuideTarget = "learn" | "build" | "ideas" | "about" | "scan" | "debug" | "pcb" | "community";
