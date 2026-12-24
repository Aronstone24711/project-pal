import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { checkSafety, refusalPayload, safeLanguage, safeString } from "../_shared/safety.ts";
import { analyzePCB } from "./pcb.ts";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const jsonHeaders = { ...corsHeaders, 'Content-Type': 'application/json' };
const allowedActions = new Set(['identify', 'suggest_projects', 'get_instructions', 'fix_code', 'board_info', 'custom_project', 'analyze_pcb']);

const norm = (value: unknown) => String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Keeps only parts the user really has, drops projects built on nothing they own, and puts the best fits first. */
function refineProjects(projects: Array<Record<string, unknown>>, owned: string[]) {
  const ownedNorm = owned.map(norm).filter(Boolean);
  const matchOwned = (item: unknown) => {
    const n = norm(item);
    return !!n && ownedNorm.some((o) => o === n || o.includes(n) || n.includes(o));
  };
  const seen = new Set<string>();
  return projects
    .filter((p) => p && typeof p === 'object' && typeof p.name === 'string')
    .map((p) => {
      const used = Array.isArray(p.componentsUsed) ? p.componentsUsed.filter(matchOwned) : [];
      const missing = Array.isArray(p.missingParts) ? p.missingParts.map((m) => String(m).slice(0, 60)).slice(0, 2) : [];
      const fit = used.length / Math.max(1, used.length + missing.length);
      return { ...p, componentsUsed: used, missingParts: missing, fit };
    })
    .filter((p) => {
      const key = norm(p.name);
      if (!p.componentsUsed.length || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .sort((a, b) => b.fit - a.fit)
    .slice(0, 6);
}

// Quick lookup tasks use the faster model. Long build guides and code fixes keep the stronger one.
const FAST_ACTIONS = new Set(['identify', 'suggest_projects', 'board_info']);

const respond = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: jsonHeaders });

const invalid = (message: string) => respond({ error: message }, 400);

const validateImage = (value: unknown) => {
  if (typeof value !== 'string' || value.length > 6_000_000) return null;
  return /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=\s]+$/.test(value) ? value : null;
};

const MAX_IMAGES = 10;
const MAX_TOTAL_IMAGE_CHARS = 9_000_000;

/** Optional list of up to 10 pictures (custom_project). Returns null when anything is invalid. */
const validateImages = (value: unknown): string[] | null => {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > MAX_IMAGES) return null;
  const out: string[] = [];
  let total = 0;
  for (const item of value) {
    const ok = validateImage(item);
    if (!ok) return null;
    total += ok.length;
    if (total > MAX_TOTAL_IMAGE_CHARS) return null;
    out.push(ok);
  }
  return out;
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return invalid('A valid request body is required.');

    const action = safeString(body.action, 32);
    if (!action || !allowedActions.has(action)) return invalid('Unsupported action.');

    const imageBase64 = validateImage(body.imageBase64);
    if (body.imageBase64 !== undefined && !imageBase64) return invalid('The image must be a supported image under 6MB.');

    const imageList = validateImages(body.images);
    if (!imageList) return invalid(`Send up to ${MAX_IMAGES} supported images, under 9MB in total.`);

    const language = safeLanguage(body.language);
    if (action === 'analyze_pcb') return analyzePCB(body, language, jsonHeaders);
    const englishLevel = ['easy', 'medium', 'hard'].includes(body.englishLevel) ? body.englishLevel : 'medium';
    // How experienced the builder says they are. Optional, so older app versions keep working.
    const skillHints: Record<string, string> = {
      beginner: 'The builder is a beginner. Prefer simple projects with few parts. Explain every step, name each pin, and warn about common mistakes such as LED direction, resistor values and 3.3V versus 5V.',
      intermediate: 'The builder has built a few circuits. Do not explain what a resistor or breadboard is. Give clear steps with pin numbers and short tips.',
      expert: 'The builder is experienced. Be concise and skip beginner explanations. Prefer non-trivial projects such as several peripherals, interrupts, state machines or low-power design. Give pin numbers, part numbers, electrical limits, and code that only comments what is not obvious.',
    };
    const skillInstruction = typeof body.skillLevel === 'string' && skillHints[body.skillLevel] ? `EXPERIENCE LEVEL: ${skillHints[body.skillLevel]}` : '';
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    let messages: Array<Record<string, unknown>> = [];
    let ownedNames: string[] = [];
    
    if (action === 'identify') {
      if (!imageBase64) return invalid('An image is required.');
      // Identify ANY items from image - electronics, craft supplies, household items, anything!
      messages = [
        {
          role: "system",
          content: `You are an expert item identifier for DIY and craft projects. Analyze the image and identify ALL items visible - this can include:
- Electronic components (Arduino, sensors, LEDs, wires, etc.)
- Craft supplies (paper, cardboard, fabric, glue, tape, etc.)
- Household items (bottles, cans, containers, rubber bands, etc.)
- Office supplies (pencils, pens, paper clips, rulers, etc.)
- Recycled materials (toilet paper rolls, egg cartons, plastic bottles, etc.)
- Natural materials (sticks, leaves, stones, etc.)
- Tools (scissors, rulers, etc.)
- Anything else that could be used to make something creative!
          
Return a JSON response with this exact structure:
{
  "components": [
    {
      "name": "Item Name",
      "type": "electronic|craft|household|tool|recycled|natural|office|other",
      "quantity": 1,
      "description": "Brief description of this item and what it could be used for"
    }
  ],
  "confidence": "high|medium|low"
}

Be thorough and identify EVERYTHING you can see - paper, pencils, used pens, cardboard, bottles, string, tape, etc. Think creatively about what projects could use these items.`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Identify all items in this image that could be used for DIY projects, crafts, or creative builds."
            },
            {
              type: "image_url",
              image_url: {
                url: imageBase64
              }
            }
          ]
        }
      ];
    } else if (action === 'suggest_projects') {
      if (!Array.isArray(body.components) || body.components.length < 1 || body.components.length > 100) {
        return invalid('Provide between 1 and 100 components.');
      }
      const components = body.components.map((item: unknown) => {
        if (!item || typeof item !== 'object') return null;
        const record = item as Record<string, unknown>;
        return {
          name: safeString(record.name, 120),
          type: safeString(record.type, 40),
          quantity: typeof record.quantity === 'number' && Number.isFinite(record.quantity) ? Math.max(1, Math.min(999, Math.floor(record.quantity))) : 1,
        };
      });
      if (components.some((item: { name: string | null } | null) => !item?.name)) return invalid('Each component needs a name.');
      ownedNames = components.map((item: { name: string | null } | null) => item!.name as string);
      const safety = checkSafety(JSON.stringify(components));
      if (safety.blocked) return respond(refusalPayload(safety), 422);
      // Suggest projects based on identified items (can be anything!)
      const languageInstruction = language !== 'en' 
        ? `IMPORTANT: Respond with all text content (name, description, tags) in ${language} language.` 
        : '';
      
      const complexityInstruction = englishLevel === 'easy' 
        ? 'WRITE IN VERY EASY ENGLISH. Use only common everyday words. Sentences must be under 12 words. Never use jargon: say "power wire" not "VCC", "signal wire" not "data line", "board" not "microcontroller". If a technical word is unavoidable, put a plain-words meaning in brackets right after it. Write as if explaining to an 8-year-old.'
        : englishLevel === 'hard'
        ? 'Use technical terminology and detailed explanations suitable for experienced makers and engineers.'
        : 'Use clear, standard vocabulary with straightforward explanations.';
      
      const avoidNames = Array.isArray(body.avoid) ? body.avoid.slice(0, 20).map((n: unknown) => safeString(n, 80)).filter(Boolean) : [];
      const avoidInstruction = avoidNames.length ? `The user has already seen these ideas, so suggest different ones: ${JSON.stringify(avoidNames)}.` : '';
      messages = [
        {
          role: "system",
          content: `You are a creative DIY project expert. Based on the items provided (which could be electronics, craft supplies, household items, recycled materials, office supplies, or anything else), suggest creative and fun projects that can be made.

Projects can include:
- Electronics projects (if electronic components are available)
- Paper crafts (origami, paper airplanes, cards, etc.)
- Art projects (drawings, sculptures, collages)
- Useful items (organizers, holders, decorations)
- Toys and games
- Science experiments
- Recycled art
- Any creative build!

${languageInstruction}
${complexityInstruction}
${skillInstruction}

CRITICAL RULES FOR DIFFICULTY LEVELS:
- "beginner": Simple projects anyone can do in under 30 minutes with basic skills.
- "intermediate": Projects requiring some skill, multiple steps, and 30-90 minutes.
- "advanced": MUST be genuinely complex, engineering-level projects. Examples: working robots, automated systems, IoT devices with sensors and actuators, motorized machines, complex circuits with multiple ICs, structural engineering projects, coded interactive installations, multi-stage mechanisms. Do NOT label simple crafts or basic LED circuits as "advanced". Advanced projects should require real technical knowledge, multiple subsystems, and 2+ hours of work.

Return a JSON response with this exact structure:
{
  "projects": [
    {
      "id": "unique-id",
      "name": "Project Name",
      "difficulty": "beginner|intermediate|advanced",
      "description": "Brief description of what the project does or creates",
      "estimatedTime": "30 mins",
      "componentsUsed": ["Item 1", "Item 2"],
      "missingParts": [],
      "tags": ["Craft", "Fun", "Educational", "Decoration", "Toy", "Useful"]
    }
  ]
}

PRECISION RULES (follow strictly):
- Every project must be buildable with the items the user listed. "componentsUsed" may ONLY contain items copied exactly from the user's list. Never invent items they did not list.
- If a project truly needs something small that is not listed (a resistor, a USB cable, tape), name it in "missingParts" (at most 2 items). Otherwise leave "missingParts" empty. Prefer projects with no missing parts.
- Do not suggest a project that needs a sensor, display, motor or board the user did not list.
- Keep "description" to one short sentence. Keep it factual: say what the finished project does.
- "estimatedTime" must match the difficulty rules above.
- Suggest exactly 6 projects: 2 beginner, 2 intermediate, 2 advanced when the items allow it; fewer is fine if the items cannot support a level. Do not repeat ideas.
${avoidInstruction}`
        },
        {
          role: "user",
          content: `Suggest creative projects I can make with these items: ${JSON.stringify(components)}`
        }
      ];
    } else if (action === 'get_instructions') {
      const projectId = safeString(body.projectId, 500);
      if (!projectId || !Array.isArray(body.components) || body.components.length < 1 || body.components.length > 100) {
        return invalid('Project and components are required.');
      }
      const components = body.components.map((item: unknown) => {
        if (!item || typeof item !== 'object') return null;
        const record = item as Record<string, unknown>;
        return {
          name: safeString(record.name, 120),
          type: safeString(record.type, 40),
          quantity: typeof record.quantity === 'number' && Number.isFinite(record.quantity)
            ? Math.max(1, Math.min(999, Math.floor(record.quantity)))
            : 1,
        };
      });
      if (components.some((item: { name: string | null } | null) => !item?.name)) {
        return invalid('Each component needs a name.');
      }
      const safety = checkSafety(`${projectId} ${JSON.stringify(components)}`);
      if (safety.blocked) return respond(refusalPayload(safety), 422);
      // Get detailed instructions for a specific project (works for any type of project)
      const languageInstruction = language !== 'en' 
        ? `IMPORTANT: Respond with all text content (name, overview, descriptions, tips, explanations, testing steps, troubleshooting) in ${language} language. Keep technical terms like pin names and code in English if applicable.` 
        : '';
      
      const complexityInstruction = englishLevel === 'easy' 
        ? `CRITICAL - EASY MODE. Follow all of these:
- Only common everyday words. Sentences under 12 words. One idea per sentence.
- No jargon. Say "power wire (+)" not "VCC", "ground wire (-)" not "GND rail", "board" not "MCU", "little chip that measures heat" not "temperature sensor IC".
- Any technical word that must stay (pin names, library names) gets a plain-words meaning in brackets right after it, e.g. "pin 9 (the hole marked 9 on the board)".
- Every step: say exactly what to hold, where to push it, and what it should look like after.
- Code comments must also be in very easy words, one comment per line of code.
- Never assume the reader knows electronics. Explain as if teaching an 8-year-old.`
        : englishLevel === 'hard'
        ? 'Use technical terminology freely. Include detailed explanations of why each step is necessary. Suitable for experienced makers.'
        : 'Use clear, standard vocabulary. Explain terms when first used. Balance between accessibility and accuracy.';
      
      messages = [
        {
          role: "system",
          content: `You are a professional electronics engineer and DIY expert who builds real, working projects. Your instructions MUST be 100% accurate and verified.

${languageInstruction}
${complexityInstruction}
${skillInstruction}

CRITICAL ACCURACY RULES:
1. **Pin numbers must be REAL**: Use actual, correct GPIO/analog/digital pin numbers for the specific microcontroller (Arduino Uno, ESP32, etc.). For Arduino Uno: Digital pins 0-13, Analog A0-A5. For ESP32: GPIO 0-39. NEVER invent pin numbers.
2. **Circuit connections must be PHYSICALLY CORRECT**: 
   - LEDs MUST have current-limiting resistors (220Ω-330Ω typical). Never connect LED directly to a pin without a resistor.
   - Specify which leg is anode (+, longer leg) and cathode (-, shorter leg).
   - Always include GND connections. Every circuit needs a complete path.
   - Sensors: specify VCC, GND, and signal pins correctly per the component's actual datasheet.
   - Servos: Signal, VCC (5V), GND — in correct order for standard servo connectors.
   - I2C devices: SDA and SCL pins must match the board (Arduino Uno: A4=SDA, A5=SCL; ESP32: GPIO21=SDA, GPIO22=SCL).
3. **Code must COMPILE and RUN**: 
   - Include ALL necessary #include statements and library names.
   - Use correct function names and syntax (e.g., analogRead not analogInput).
   - Pin modes must match usage (INPUT, OUTPUT, INPUT_PULLUP).
   - Variable types must be correct.
   - Code must match the EXACT pin numbers used in the circuit.
   - Add comments explaining each section.
4. **For craft/non-electronic projects**: Provide exact measurements (cm/inches), specific materials, and step-by-step visual descriptions.
5. **Double-check everything**: Before responding, mentally verify each connection and each line of code is correct.

Return a JSON response with this exact structure:
{
  "project": {
    "name": "Project Name",
    "overview": "What this project creates and why it's fun/useful",
    "components": [
      {
        "name": "Item Name",
        "quantity": 1,
        "notes": "Specific specs - e.g., '220Ω resistor' not just 'resistor', '5mm red LED' not just 'LED'"
      }
    ],
    "steps": [
      {
        "stepNumber": 1,
        "title": "Step Title",
        "description": "VERY detailed description. For circuits: specify EXACT pin numbers, which row/column on breadboard, wire colors. Example: 'Connect the LED anode (longer leg) to a 220Ω resistor. Connect the other end of the resistor to Arduino pin 9. Connect the LED cathode (shorter leg) to the GND rail on the breadboard.'",
        "connections": [
          {
            "from": "Arduino Pin 9",
            "to": "220Ω Resistor → LED Anode (long leg)",
            "wireColor": "red"
          },
          {
            "from": "LED Cathode (short leg)",
            "to": "GND Rail",
            "wireColor": "black"
          }
        ],
        "tips": ["Helpful tip with real technical advice"],
        "imageDescription": "Description of what the circuit/project should look like at this stage"
      }
    ],
    "code": {
      "filename": "project_code.ino",
      "code": "// Complete, compilable, correct code that matches the circuit exactly",
      "explanation": "Line-by-line explanation of what the code does and why"
    },
    "testing": ["Specific test: 'Upload code, LED on pin 9 should blink every 1 second'", "What to check if it doesn't work"],
    "troubleshooting": [
      {
        "problem": "LED doesn't light up",
        "solution": "1. Check LED polarity - longer leg should connect to resistor side. 2. Verify pin 9 connection. 3. Check GND wire. 4. Try a different LED in case it's burned out."
      }
    ]
  }
}

IMPORTANT: Every connection in "connections" array must have SPECIFIC, REAL pin identifiers — never vague descriptions like "connect to board" or "attach wire".`
        },
        {
          role: "user",
          content: `Provide detailed, ACCURATE build instructions for this project: ${projectId}. Available items: ${JSON.stringify(components)}. Remember: every pin number, every connection, and every line of code must be correct and verified.`
        }
      ];
    } else if (action === 'fix_code') {
      // Fix code based on user's problem description
      const currentCode = safeString(body.currentCode, 30_000);
      const problemDescription = safeString(body.problemDescription, 3_000);
      const deviceType = safeString(body.deviceType, 80);
      const lang = safeLanguage(body.language);
      if (!currentCode || !problemDescription || !deviceType) return invalid('Code, device, and problem description are required.');
      const safety = checkSafety(`${problemDescription}\n${currentCode}`);
      if (safety.blocked) return respond(refusalPayload(safety), 422);
      
      const languageInstruction = lang !== 'en' 
        ? `IMPORTANT: Respond with all text content (analysis, explanation, tips) in ${lang} language. Keep code and technical terms in English.` 
        : '';
      
      messages = [
        {
          role: "system",
          content: `You are an expert embedded systems programmer specializing in Arduino, Raspberry Pi, ESP32, ESP8266, and other microcontrollers. A user is having issues with their code and needs help fixing it.
${languageInstruction}
Analyze the problem, identify the issue, and provide a corrected version of the code.

Return a JSON response with this exact structure:
{
  "analysis": {
    "problemIdentified": "Clear description of what's wrong",
    "cause": "Why this problem occurs",
    "deviceCompatibility": "Notes about device-specific issues if any"
  },
  "fixedCode": {
    "filename": "fixed_project.ino",
    "code": "// The complete corrected code here",
    "changes": ["List of specific changes made to fix the code"]
  },
  "explanation": "Detailed explanation of what was fixed and why",
  "tips": ["Additional tips to prevent similar issues"],
  "deviceNotes": "Any specific notes for the target device (${deviceType})"
}

Be thorough in your analysis. Consider:
- Pin compatibility for the specific device
- Library compatibility
- Voltage level differences
- Memory constraints
- Timing issues
- Common beginner mistakes`
        },
        {
          role: "user",
          content: `I'm using a ${deviceType}. Here's my current code:

\`\`\`
${currentCode}
\`\`\`

My problem: ${problemDescription}

Please analyze and fix the code.`
        }
      ];
    } else if (action === 'board_info') {
      const { boardName, language: lang = 'en' } = body;
      const safeBoardName = safeString(boardName, 120);
      if (!safeBoardName) return invalid('Board name is required.');
      const safeBoardSafety = checkSafety(safeBoardName);
      if (safeBoardSafety.blocked) return respond(refusalPayload(safeBoardSafety), 422);
      const languageInstruction = lang !== 'en'
        ? `Write all descriptive text in ${lang} language. Keep pin names, board names and technical identifiers in English.`
        : '';

      messages = [
        {
          role: "system",
          content: `You are an expert in microcontrollers and single-board computers. Given a board name, return accurate, verified technical facts about it. Never invent pins or specs. If the board is unknown, say so in "notes".
${languageInstruction}
Return JSON with this exact structure:
{
  "name": "Canonical board name",
  "family": "e.g. Arduino, ESP, Raspberry Pi, STM32, Other",
  "mcu": "Microcontroller / SoC",
  "logicVoltage": "e.g. 3.3V",
  "digitalPins": "count or description",
  "analogPins": "count or description",
  "pwmPins": "count or description",
  "communication": ["I2C pins", "SPI pins", "UART pins"],
  "programmingEnv": "e.g. Arduino IDE, PlatformIO, MicroPython",
  "capabilities": ["WiFi", "Bluetooth", "..."],
  "commonUses": ["..."],
  "cautions": ["Voltage or pin cautions"],
  "notes": "Short summary"
}`
        },
        {
          role: "user",
          content: `Board: ${safeBoardName}. Provide accurate specifications.`
        }
      ];
    } else if (action === 'custom_project') {
      // User's own idea -> full personalised build plan
      const idea = safeString(body.idea, 4_000);
      const device = safeString(body.device, 120) ?? '';
      const ownComponents = safeString(body.ownComponents, 2_000) ?? '';
      const lang = safeLanguage(body.language);
      const level = ['easy', 'medium', 'hard'].includes(body.englishLevel) ? body.englishLevel : 'easy';
      // Every picture the person attached (max 10), without repeats.
      const ideaImages = [...new Set([...(imageBase64 ? [imageBase64] : []), ...imageList])].slice(0, MAX_IMAGES);
      if (!idea) return invalid('A project idea is required.');
      const safety = checkSafety(`${idea}\n${device}\n${ownComponents}`);
      if (safety.blocked) return respond(refusalPayload(safety), 422);

      const languageInstruction = lang !== 'en'
        ? `Respond with all text in ${lang} language. Keep code, pin names and library names in English.`
        : '';

      const complexityInstruction = level === 'easy'
        ? `EASY MODE: only everyday words, sentences under 12 words, no jargon, plain-words meaning in brackets for any technical term, comment every line of code in simple words.`
        : level === 'hard'
          ? 'Use full engineering terminology and datasheet-level detail.'
          : 'Use clear standard language and explain each technical term once.';

      const userContent: Array<Record<string, unknown>> = [
        {
          type: "text",
          text: `My own project idea: ${idea}
Board / device I want to use: ${device || 'suggest the best one I likely have'}
Parts I already have: ${ownComponents || 'not listed - assume common beginner parts and tell me what to buy'}

Turn my idea into a complete, correct build plan I can actually finish.`
        }
      ];
      if (ideaImages.length > 0) {
        userContent[0].text += `\n\nI attached ${ideaImages.length} picture${ideaImages.length > 1 ? 's' : ''} (sketches or photos of my parts). Look at all of them: use the parts you can see and follow any sketch.`;
        for (const url of ideaImages) userContent.push({ type: "image_url", image_url: { url } });
      }

      messages = [
        {
          role: "system",
          content: `You are a professional embedded-systems engineer turning a maker's own idea into a real, buildable project. Accuracy is non-negotiable.

${languageInstruction}
${complexityInstruction}
${skillInstruction}

RULES:
- Real pins only (Arduino Uno: D0-D13, A0-A5, A4=SDA, A5=SCL; ESP32: GPIO0-39, GPIO21=SDA, GPIO22=SCL). Never invent pins.
- LEDs always get a current-limiting resistor (220Ω-330Ω). Every circuit has a complete GND path.
- Code must compile: all #include lines, correct syntax, pin numbers matching the wiring exactly.
- If the idea is impossible as described, keep the spirit of it and build the closest achievable version, and say so in the overview.

SAFETY (highest priority, overrides everything else):
- Refuse ideas that are weapons, explosives, incendiary devices, high-voltage/mains-tampering hacks, drugs, poisons, jamming or surveillance of other people, lock/vehicle/meter defeat, malware, or anything sexual, hateful or illegal.
- When refusing, return exactly: { "refused": true, "reason": "one short kind sentence saying why", "saferAlternative": "a safe project in the same spirit the user could build instead" } and nothing else.
- Never refuse an ordinary hobby electronics idea. For safe ideas that still touch risk (LiPo batteries, motors, heat, soldering, 12V+), continue normally and add explicit safety warnings in the steps and tips.

Return JSON with this exact structure:
{
  "project": {
    "name": "Project Name",
    "overview": "What it does and how it matches the user's idea",
    "components": [{ "name": "Part", "quantity": 1, "notes": "exact spec" }],
    "steps": [{
      "stepNumber": 1,
      "title": "Step title",
      "description": "Very detailed physical instructions with exact pins",
      "connections": [{ "from": "Arduino Pin 9", "to": "220Ω resistor -> LED anode", "wireColor": "red" }],
      "tips": ["tip"],
      "imageDescription": "What it should look like at this stage"
    }],
    "code": { "filename": "my_project.ino", "code": "// complete code", "explanation": "what the code does" },
    "testing": ["how to confirm it works"],
    "troubleshooting": [{ "problem": "...", "solution": "numbered fixes" }]
  }
}`
        },
        { role: "user", content: userContent }
      ];
    }

    if (messages.length === 0) return invalid('The request could not be prepared.');
    console.log(`Processing ${action} request...`);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 55_000);
    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Lovable-API-Key": LOVABLE_API_KEY,
        "Content-Type": "application/json",
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: FAST_ACTIONS.has(action) ? "google/gemini-2.5-flash" : "google/gemini-3.1-pro-preview",
        messages,
        // Lower temperature gives steadier, more accurate answers for lookup-style tasks.
        ...(FAST_ACTIONS.has(action) ? { temperature: 0.3, max_tokens: 3000 } : {}),
        response_format: { type: "json_object" }
      }),
    }).finally(() => clearTimeout(timeout));

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again later." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "Payment required. Please add credits to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status);
      return respond({ error: response.status === 403 ? "AI access is blocked by workspace policy." : response.status === 401 ? "AI service configuration is unavailable." : "The AI service is unavailable right now." }, response.status);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    console.log("AI response received successfully");

    let result;
    try {
      result = JSON.parse(content);
    } catch {
      result = { raw: content };
    }

    if (action === 'suggest_projects' && Array.isArray(result?.projects)) {
      result.projects = refineProjects(result.projects, ownedNames);
    }

    return respond(result);

  } catch (error) {
    console.error("Error in analyze-components:", error);
    const errorMessage = error instanceof Error ? error.message : "Unknown error occurred";
    return respond({ error: errorMessage.includes('aborted') ? 'The request took too long. Please try again with a smaller request.' : 'The request could not be completed safely.' }, 500);
  }
});
