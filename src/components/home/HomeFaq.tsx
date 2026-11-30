import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

const faqs = [
  {
    q: "Do I need to sign in?",
    a: "No sign-in is needed for lessons or personal project tools. Sign in to publish posts and manage drafts in the Community Blog. Lesson progress can sync to your account when you are online; personal workspace projects and Build Journal entries stay in this browser.",
  },
  {
    q: "Does it really work without internet?",
    a: "Yes. Bundled lessons, board notes, saved plans, personal workspace ideas and Build Journal entries are available offline. Photo recognition, new AI plans, Pal, live weather and the Community Blog need internet. An own-idea request can wait and retry when you reconnect.",
  },
  {
    q: "Which boards are supported?",
    a: "Arduino, ESP32, Raspberry Pi and STM32 out of the box, plus any board you add yourself — specs are fetched for you when you are online.",
  },
  {
    q: "Can I bring my own idea?",
    a: "Yes. Describe an idea, list parts, or upload up to 10 photos; an idea made only from pictures is also accepted. Plan generation needs internet, and the saved idea stays in your personal workspace.",
  },
  {
    q: "Can I add pictures to a public post?",
    a: "The Community Blog currently supports text posts only. The separate Build Journal lets you save photos and descriptions on this device, but those entries are not public.",
  },
];

const HomeFaq = () => (
  <section id="faq" className="max-w-3xl mx-auto pt-20 scroll-mt-24" aria-labelledby="faq">
    <div className="border-b border-border/60 pb-4">
      <p className="terminal-label">Questions</p>
      <h2 id="faq" className="mt-2 text-2xl md:text-3xl font-bold">
        Before you start
      </h2>
    </div>

    <Accordion type="single" collapsible className="mt-4">
      {faqs.map((faq) => (
        <AccordionItem key={faq.q} value={faq.q}>
          <AccordionTrigger className="text-left">{faq.q}</AccordionTrigger>
          <AccordionContent className="text-muted-foreground">{faq.a}</AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  </section>
);

export default HomeFaq;