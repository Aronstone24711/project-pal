/** Static lesson content. It is bundled with the app, so it works fully offline. */
export type Level = "easy" | "medium" | "hard";

export interface LessonSection {
  title: string;
  body: string;
  /** Optional everyday comparison. Only used where it really helps. */
  analogy?: string;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  title: string;
  summary: string;
  intro: Record<Level, string>;
  sections: LessonSection[];
  keyTerms: Array<{ term: string; meaning: string }>;
  safety?: string;
  quiz: QuizQuestion[];
  /** Keys into starterProjects. */
  projects: string[];
}

export interface Track {
  id: "beginner" | "expert";
  label: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

const q = (question: string, options: string[], answer: number, explanation: string): QuizQuestion => ({ question, options, answer, explanation });

const beginner: Lesson[] = [
  {
    id: "b-circuit",
    title: "What is a circuit?",
    summary: "Voltage, current and resistance, and how Ohm's law ties them together.",
    intro: {
      easy: "A circuit is a loop. Power leaves the battery, goes through something that uses it, and comes back. Break the loop anywhere and it stops.",
      medium: "A circuit is a closed path. Current flows out of a power source, through a load such as an LED, and back to the source. Voltage, current and resistance describe what is going on.",
      hard: "A circuit is a closed conductive path between two potentials. For resistive parts, V = I × R describes the relationship, and Kirchhoff's laws cover how currents and voltages add up around a loop.",
    },
    sections: [
      {
        title: "Voltage",
        body: "Voltage is the difference in electrical level between two points, measured in volts. A 5V pin sits 5 volts above ground. On its own it doesn't move anything. It's the push that makes current flow once you give it a path.",
        analogy: "Water behind a dam has pressure even while none is flowing.",
      },
      {
        title: "Current",
        body: "Current is how much charge passes a point each second, measured in amps. In small electronics you will mostly see milliamps (mA), where 1000mA is 1A. A typical LED uses about 10mA. A phone charger can supply 2000mA. Parts usually get damaged by too much current.",
      },
      {
        title: "Resistance",
        body: "Resistance, measured in ohms (Ω), is how hard it is for current to get through. A resistor is a part made to have a specific amount. For the same voltage, a bigger resistor means less current.",
      },
      {
        title: "Ohm's law",
        body: "V = I × R. Know any two and you can find the third. Put 5V across a 1000Ω resistor and the current is 5 ÷ 1000 = 0.005A, which is 5mA. Want 10mA from 5V instead? R = 5 ÷ 0.010 = 500Ω.",
      },
      {
        title: "The loop has to close",
        body: "Current only flows if there is an unbroken path from + through the part and back to GND. If an LED won't light, a missing ground wire is the first thing to check.",
      },
    ],
    keyTerms: [
      { term: "Voltage (V)", meaning: "The electrical push between two points." },
      { term: "Current (A)", meaning: "How much charge flows each second." },
      { term: "Resistance (Ω)", meaning: "How much a part holds back current." },
      { term: "GND", meaning: "The 0V point every circuit returns to." },
    ],
    safety: "Never connect + straight to GND. That's a short circuit, and it can overheat wires and damage your board or battery. And don't experiment with wall power at all.",
    quiz: [
      q("Using V = I × R, what current flows through 220Ω at 5V?", ["About 2.3mA", "About 23mA", "About 230mA"], 1, "5 ÷ 220 is about 0.0227A, which is 23mA."),
      q("What happens if the loop is broken?", ["Current flows faster", "No current flows", "Voltage doubles"], 1, "Current needs a complete path. An open circuit stops it."),
      q("Which unit measures resistance?", ["Volt", "Amp", "Ohm"], 2, "Resistance is measured in ohms (Ω)."),
    ],
    projects: ["blink-led"],
  },
  {
    id: "b-breadboard",
    title: "Reading a breadboard",
    summary: "Which holes are connected, so you can build without soldering.",
    intro: {
      easy: "A breadboard is a plastic board full of little holes. Inside, strips of metal join some of the holes together. Once you know which, you can build circuits without any soldering.",
      medium: "A breadboard has metal strips under the holes that connect them in groups. Push a part's leg into a hole and it is connected to everything else in that strip.",
      hard: "A solderless breadboard is a grid of spring clips joined by metal strips: 5-hole terminal strips on each side of the center channel, and long power rails along the edges. The contacts add a little resistance and a few picofarads of capacitance, which rarely matters below a few MHz.",
    },
    sections: [
      {
        title: "Rows of five",
        body: "Look at the numbered rows. In each row, the five holes marked a to e are joined together, and so are f to j. Put an LED leg in a5 and a resistor leg in c5 and they're connected. The two halves of the board are not joined to each other.",
      },
      {
        title: "The gap in the middle",
        body: "The channel down the middle breaks the connection between the two halves. Chips and push buttons straddle it so that the pins on opposite sides don't touch.",
      },
      {
        title: "Power rails",
        body: "The long strips along the edges, usually marked red (+) and blue (−), run the whole length of the board. Connect your board's 5V or 3.3V to one and GND to the other, and you can tap power anywhere along it.",
      },
      {
        title: "Rails that stop halfway",
        body: "On many full-size breadboards the rails are split in the middle. If the parts at one end have no power, check this first. A short jumper wire across the break fixes it.",
      },
    ],
    keyTerms: [
      { term: "Terminal strip", meaning: "Five holes that are joined together." },
      { term: "Power rail", meaning: "A long strip for + or GND." },
      { term: "Jumper wire", meaning: "A wire with pins that links two holes." },
    ],
    safety: "Unplug the USB cable before you move wires around. A wire dropped across the two rails shorts + to GND.",
    quiz: [
      q("Are holes a5 and e5 connected?", ["Yes", "No"], 0, "Holes a to e in the same numbered row share one strip."),
      q("Why do chips straddle the center gap?", ["So the pins on each side aren't joined", "It looks tidier", "It keeps them cool"], 0, "Each side of the gap is its own set of strips, so opposite pins stay apart."),
      q("What are the long strips along the edges for?", ["Power and ground", "Signals only", "Nothing"], 0, "They are power rails, one for + and one for GND."),
    ],
    projects: ["blink-led"],
  },
  {
    id: "b-led",
    title: "LEDs and resistors",
    summary: "Find the right way round, pick a resistor, and light it safely.",
    intro: {
      easy: "An LED is a small light. It only works one way round, and it always needs a resistor in front of it so it doesn't get too much current.",
      medium: "An LED is a diode: current flows through it in one direction only, and it drops a fairly fixed voltage when lit. A resistor in series sets the current to a safe level.",
      hard: "An LED has a forward voltage Vf of about 1.8 to 2.2V for red and about 3V for blue and white. The series resistor sets the forward current: R = (Vsupply − Vf) ÷ If.",
    },
    sections: [
      {
        title: "Which leg is which",
        body: "The longer leg is the anode (+). The shorter leg is the cathode (−), and it sits next to the flat edge on the rim of the LED. The cathode goes toward GND. If the legs have been trimmed, look inside the LED: the bigger piece of metal is the cathode.",
      },
      {
        title: "Why it needs a resistor",
        body: "Once an LED turns on, it barely resists current at all. With nothing to limit it, the current climbs until the LED burns out, or until your board's pin gives up first.",
      },
      {
        title: "Working out the value",
        body: "Resistor = (supply voltage − LED voltage) ÷ the current you want. For 5V, a red LED at about 2V and 10mA: (5 − 2) ÷ 0.010 = 300Ω. Use the next standard value up, 330Ω. On a 3.3V board aim lower, around 6mA: (3.3 − 2) ÷ 0.006 is about 217Ω, so 220Ω or 330Ω works.",
      },
      {
        title: "Wiring it",
        body: "Board pin, then the resistor, then the LED's long leg. The short leg goes to GND. The resistor can sit on either side of the LED and does the same job.",
      },
    ],
    keyTerms: [
      { term: "Anode", meaning: "The LED's + leg. It's the longer one." },
      { term: "Cathode", meaning: "The LED's − leg. It's the shorter one, by the flat edge." },
      { term: "Forward voltage", meaning: "The voltage an LED uses up when it's lit. About 2V for red." },
    ],
    safety: "Always put a resistor in series with an LED. Keep each pin's current low: about 10mA on an Arduino, and 6mA or less on ESP32 and Raspberry Pi 3.3V pins.",
    quiz: [
      q("Which LED leg goes toward GND?", ["The longer leg", "The shorter leg"], 1, "The shorter leg is the cathode (−)."),
      q("Supply 5V, LED 2V, 10mA. Which resistor?", ["30Ω", "300Ω (use 330Ω)", "3000Ω"], 1, "(5 − 2) ÷ 0.01 = 300Ω. Round up to the next standard value, 330Ω."),
      q("What happens with no resistor?", ["The LED is dimmer", "Too much current can burn it out", "Nothing"], 1, "Nothing limits the current, so the LED or the pin can be destroyed."),
    ],
    projects: ["blink-led", "night-lamp"],
  },
  {
    id: "b-button",
    title: "Buttons, pull-up and pull-down",
    summary: "Read a button reliably, without random readings.",
    intro: {
      easy: "A button tells your board when you press it. A resistor keeps the reading steady when you're not pressing.",
      medium: "A digital input needs a defined level when the button is open. A pull-up or pull-down resistor provides it.",
      hard: "An unconnected CMOS input floats and picks up noise. A pull resistor (10kΩ is typical, or the microcontroller's internal 20 to 50kΩ) fixes the idle level. Mechanical bounce still has to be filtered separately.",
    },
    sections: [
      {
        title: "Floating pins",
        body: "A pin connected to nothing doesn't read 0. It reads whatever noise it picks up, so it flips between HIGH and LOW at random. Touch the bare wire with a finger and the reading changes.",
      },
      {
        title: "Pull-up",
        body: "A resistor from the pin to + holds it HIGH. The button connects the pin to GND, so pressed reads LOW. On Arduino you can skip the resistor and use pinMode(pin, INPUT_PULLUP), which switches on a built-in one.",
      },
      {
        title: "Pull-down",
        body: "The mirror image. A resistor to GND holds the pin LOW, and the button connects it to +, so pressed reads HIGH. Most people find pull-up easier because it needs no extra part.",
      },
      {
        title: "Bounce",
        body: "The metal contacts inside a button chatter for a few milliseconds when you press. Your code can see that as five presses instead of one. Ignore any change that comes within 20 to 50ms of the last one.",
      },
    ],
    keyTerms: [
      { term: "Floating", meaning: "An input connected to nothing, so its reading is random." },
      { term: "Pull-up", meaning: "A resistor that holds a pin HIGH." },
      { term: "Debounce", meaning: "Ignoring the chatter when contacts close." },
    ],
    safety: "On 3.3V boards (ESP32, Raspberry Pi) pull up to 3.3V, never 5V. 5V can damage the pin.",
    quiz: [
      q("With INPUT_PULLUP, what does a pressed button read?", ["HIGH", "LOW"], 1, "The button connects the pin to GND, so it reads LOW."),
      q("Why does an input need a pull resistor?", ["To save power", "So the pin doesn't float", "To make LEDs brighter"], 1, "It gives the pin a known level while the button is open."),
      q("What is bounce?", ["Contacts chattering for a moment when pressed", "A loose wire", "A slow board"], 0, "The contacts bounce for a few milliseconds before they settle."),
    ],
    projects: ["button-toggle"],
  },
  {
    id: "b-analog-digital",
    title: "Analog vs digital signals",
    summary: "On and off, versus everything in between.",
    intro: {
      easy: "Digital means only ON or OFF. Analog means any value in between, like a dimmer knob instead of a switch.",
      medium: "A digital signal has two states, HIGH and LOW. An analog signal can take any value in a range. Boards read analog signals through an ADC.",
      hard: "Digital inputs resolve to logic thresholds (VIH and VIL). Analog inputs are sampled by an ADC and quantized to an integer code.",
    },
    sections: [
      {
        title: "Digital",
        body: "A digital pin is either HIGH (close to the supply voltage) or LOW (close to 0V). A button is digital, and so is an LED that is either on or off. Compare a light switch.",
      },
      {
        title: "Analog",
        body: "An analog value can be anywhere in a range, such as 0 to 5V. A knob, a light sensor and a temperature sensor all give analog values. Compare a dimmer.",
      },
      {
        title: "Turning voltage into a number",
        body: "An analog-to-digital converter (ADC) measures a voltage and gives you a number. An Arduino Uno returns 0 to 1023 for 0 to 5V. An ESP32 returns 0 to 4095 for roughly 0 to 3.3V.",
      },
      {
        title: "Raspberry Pi has no analog inputs",
        body: "A Pi can't read analog values on its own. Add an ADC chip such as the MCP3008, which talks to the Pi over SPI.",
      },
    ],
    keyTerms: [
      { term: "HIGH / LOW", meaning: "The two digital states." },
      { term: "ADC", meaning: "Analog-to-digital converter. It turns a voltage into a number." },
      { term: "Resolution", meaning: "How many steps the ADC divides its range into." },
    ],
    safety: "Never put more voltage on an analog pin than the board allows. On an ESP32 the limit is 3.3V.",
    quiz: [
      q("What kind of signal is a button?", ["Analog", "Digital"], 1, "It's either pressed or it isn't."),
      q("An Uno's analogRead returns 512. Roughly what voltage is that?", ["About 1.2V", "About 2.5V", "About 5V"], 1, "512 ÷ 1023 × 5V is about 2.5V."),
      q("How can a Raspberry Pi read an analog signal?", ["With analogRead()", "With an external ADC chip", "It can't read analog at all"], 1, "Add an ADC chip such as the MCP3008."),
    ],
    projects: ["led-dimmer", "night-lamp"],
  },
  {
    id: "b-sensors",
    title: "Reading sensors",
    summary: "Turn light, moisture and temperature into numbers your code can use.",
    intro: {
      easy: "A sensor gives your board a number. Your code decides what the number means.",
      medium: "Sensors turn something physical, like light or moisture, into a voltage or digital data. You read the value, work out what it means, then act on it.",
      hard: "Sensors are either analog (a voltage, often ratiometric to the supply) or digital (I2C, SPI, 1-Wire). Calibration maps raw codes to physical units, and filtering reduces noise.",
    },
    sections: [
      {
        title: "A light sensor in a voltage divider",
        body: "An LDR changes its resistance with light. On its own that's no use to a board, which reads voltage. Put the LDR in series with a 10kΩ resistor and connect the point between them to an analog pin. The voltage there moves as the light changes.",
      },
      {
        title: "Look at the raw numbers first",
        body: "Print readings to the Serial Monitor before you write any logic. Note the value in bright light and in the dark, or in dry soil and in wet soil. Those two numbers are what everything else is built on.",
      },
      {
        title: "Calibrate",
        body: "Use map() or a little maths to turn raw readings into a 0 to 100% value, using the minimum and maximum you just measured.",
      },
      {
        title: "Decide with a threshold",
        body: "if (light < 300) turn the LED on. A single threshold flickers when the reading hovers near it. Use two: one to switch on and a slightly different one to switch off. That gap is called hysteresis.",
      },
    ],
    keyTerms: [
      { term: "Voltage divider", meaning: "Two resistors that split a voltage between them." },
      { term: "Calibration", meaning: "Matching raw readings to something meaningful." },
      { term: "Hysteresis", meaning: "A gap between the on and off thresholds." },
    ],
    safety: "Use a capacitive soil sensor if you can, and keep water away from the board and the USB cable.",
    quiz: [
      q("What do you pair with an LDR to read it?", ["A fixed resistor, as a voltage divider", "A capacitor only", "Nothing"], 0, "The divider turns a change in resistance into a change in voltage."),
      q("Why print the raw values first?", ["To find the real minimum and maximum", "The Serial Monitor needs it", "To save power"], 0, "You need your own min and max readings to calibrate."),
      q("What stops a lamp flickering near the threshold?", ["Hysteresis", "More current", "A bigger LED"], 0, "Separate on and off thresholds stop it toggling rapidly."),
    ],
    projects: ["night-lamp", "plant-monitor"],
  },
  {
    id: "b-multimeter",
    title: "Using a multimeter",
    summary: "Measure voltage, check connections and confirm resistor values.",
    intro: {
      easy: "A multimeter shows you what is really happening in your circuit. It's the first tool to reach for when something doesn't work.",
      medium: "A multimeter measures voltage, resistance, continuity and current. It's your main debugging tool.",
      hard: "Measure DC voltage in parallel. Measure resistance and continuity with the circuit unpowered. Measure current in series, with the lead in the input that matches the expected range.",
    },
    sections: [
      {
        title: "Measuring voltage",
        body: "Turn the dial to DC voltage (a V with a straight line). Put the black probe on GND and the red probe on the point you want to test. A 5V rail should read somewhere between 4.8V and 5.1V.",
      },
      {
        title: "Continuity",
        body: "Switch to the beep setting, with the power off. If the meter beeps, the two points are connected. It's the quickest way to find a broken wire or a bad breadboard contact.",
      },
      {
        title: "Resistance",
        body: "Set the dial to Ω with the power off, ideally with the part out of the circuit. Compare the reading with the color bands.",
      },
      {
        title: "Current",
        body: "To measure current the meter has to be part of the circuit, so you break the circuit and put the meter in the gap. Afterwards move the red lead back to the voltage socket. Leaving it in the current socket and then measuring voltage can blow the meter's fuse.",
      },
    ],
    keyTerms: [
      { term: "DC V", meaning: "The setting for steady voltage, like a battery or USB." },
      { term: "Continuity", meaning: "The beep test for a connection." },
      { term: "Series", meaning: "In line with the current, so all of it passes through." },
    ],
    safety: "Never measure wall power with a hobby meter. Never measure resistance or continuity on a circuit that's powered.",
    quiz: [
      q("Which setting finds a broken wire?", ["Continuity", "AC voltage", "Current"], 0, "It beeps when two points are connected."),
      q("Should the circuit be powered when you measure resistance?", ["Yes", "No"], 1, "Turn the power off, or the reading is wrong and the meter can be damaged."),
      q("How do you measure current?", ["In parallel with the part", "In series, in the path of the current"], 1, "The current has to flow through the meter."),
    ],
    projects: ["blink-led"],
  },
  {
    id: "b-pwm",
    title: "PWM and dimming",
    summary: "Dim an LED by switching it on and off very fast.",
    intro: {
      easy: "PWM switches a light on and off so fast that your eyes see it as dimmer or brighter.",
      medium: "Pulse-width modulation changes how long a pin stays HIGH in each cycle. That fraction is the duty cycle, and it sets the average power.",
      hard: "PWM sets a duty cycle D at a fixed frequency f, so the average voltage is about D × Vcc. Pick f above visible flicker (a few hundred Hz or more for LEDs) and suited to the load (around 20kHz for motors, to stay out of hearing range).",
    },
    sections: [
      {
        title: "Duty cycle",
        body: "0% means always off, 50% means on half the time, 100% means always on. On Arduino, analogWrite takes 0 to 255, so analogWrite(pin, 128) is about 50%.",
      },
      {
        title: "Which pins can do it",
        body: "On an Arduino Uno the PWM pins are marked with a ~: 3, 5, 6, 9, 10 and 11. An ESP32 can output PWM on almost any pin through its LEDC peripheral. On a Raspberry Pi, gpiozero offers software PWM.",
      },
      {
        title: "Dimming with a knob",
        body: "Read a potentiometer with analogRead (0 to 1023), divide by 4 to get 0 to 255, and send that to analogWrite on the LED pin.",
      },
      {
        title: "Bigger loads",
        body: "A pin only provides a control signal. For a motor or a strip of LEDs, the pin switches a transistor or a driver, and that handles the real power.",
      },
    ],
    keyTerms: [
      { term: "PWM", meaning: "Pulse-width modulation." },
      { term: "Duty cycle", meaning: "The percentage of each cycle the signal is HIGH." },
      { term: "Frequency", meaning: "How many cycles happen per second." },
    ],
    safety: "Never power a motor straight from a board pin. Use a driver and a separate supply.",
    quiz: [
      q("analogWrite(pin, 128) is about what duty cycle?", ["25%", "50%", "100%"], 1, "128 ÷ 255 is about 50%."),
      q("Which Uno pin supports PWM?", ["Pin 2", "Pin 9", "Pin 4"], 1, "Pin 9 is one of the pins marked ~."),
      q("Why does a PWM LED look dim and not flickery?", ["It switches too fast for your eyes to follow", "The resistor smooths it out", "It doesn't actually work"], 0, "Your eyes average out the fast pulses."),
    ],
    projects: ["led-dimmer"],
  },
];

const expert: Lesson[] = [
  {
    id: "e-power",
    title: "Power budgeting",
    summary: "Add up the current before motors and radios cause problems.",
    intro: {
      easy: "Every part uses some current. Add it all up so your battery or power supply can keep up.",
      medium: "A power budget adds up the current of every part, including peaks, so you can size the regulator, battery and wiring.",
      hard: "Budget average and peak current per rail, regulator dissipation (P = (Vin − Vout) × I for a linear regulator) and battery life (capacity ÷ average current), with margin.",
    },
    sections: [
      {
        title: "List every load",
        body: "Write down the board, sensors, LEDs, radios and motors. Take the typical and maximum current for each from its datasheet.",
      },
      {
        title: "Peaks matter more than averages",
        body: "An ESP32 transmitting over Wi-Fi can spike to 250 to 350mA for a moment. A stalled motor can pull several amps. If the supply can't handle the peak, the voltage sags and the board resets, even though the average looked fine.",
      },
      {
        title: "Where the heat goes",
        body: "A linear regulator turns the voltage it drops into heat. Dropping 9V to 5V at 300mA wastes (9 − 5) × 0.3 = 1.2W, which is enough to burn a finger. For big drops, use a buck converter instead.",
      },
      {
        title: "Battery life",
        body: "2000mAh ÷ 80mA average is 25 hours. Take off about 20% for margin and plan on 20.",
      },
      {
        title: "Keep noisy loads apart",
        body: "Give motors their own supply and connect only the grounds. Put a bulk capacitor, 100µF or more, close to the motor driver.",
      },
    ],
    keyTerms: [
      { term: "Peak current", meaning: "The short-term maximum a part draws." },
      { term: "Buck converter", meaning: "An efficient step-down voltage regulator." },
      { term: "Brownout", meaning: "A reset caused by the supply voltage sagging." },
    ],
    safety: "Lithium cells can catch fire if shorted or over-discharged. Use protected cells and a proper charger. Don't build anything that runs from wall power unless you know how to do it safely.",
    quiz: [
      q("A linear regulator drops 12V to 5V at 200mA. How much heat does it make?", ["0.4W", "1.4W", "2.4W"], 1, "(12 − 5) × 0.2 = 1.4W."),
      q("A 1000mAh battery, 50mA average draw. About how long does it last?", ["2 hours", "20 hours", "200 hours"], 1, "1000 ÷ 50 = 20 hours, before margin."),
      q("Why size the supply for peak current?", ["Peaks can sag the supply and reset the board", "Averages aren't allowed", "Peaks save power"], 0, "A short spike pulls the voltage down and can reset the microcontroller."),
    ],
    projects: ["obstacle-rover", "weather-logger"],
  },
  {
    id: "e-buses",
    title: "I2C and SPI buses",
    summary: "Two ways to connect sensors and displays with only a few wires.",
    intro: {
      easy: "I2C and SPI let your board talk to sensors and screens using just a few wires.",
      medium: "I2C shares two wires between many devices, each with its own address. SPI uses more wires and is faster.",
      hard: "I2C is open-drain (SDA and SCL) and needs pull-ups sized for the bus capacitance. SPI is push-pull with SCLK, MOSI, MISO and a chip select per device, and has four modes (CPOL and CPHA).",
    },
    sections: [
      {
        title: "I2C basics",
        body: "Two signal wires: SDA for data and SCL for the clock. Every device has an address, such as 0x3C for many small OLEDs. If you don't know a device's address, run an I2C scanner sketch.",
      },
      {
        title: "Pull-ups",
        body: "I2C lines need pull-up resistors to the bus voltage, usually 2.2kΩ to 10kΩ. Many breakout boards already include them. Several in parallel can make the pull-up too strong, so if a bus misbehaves, count them.",
      },
      {
        title: "SPI basics",
        body: "SCLK, MOSI and MISO are shared. Each device also gets its own chip select (CS) line. It's faster than I2C, which is why displays and SD cards often use it.",
      },
      {
        title: "Voltage levels",
        body: "A 5V module on a 3.3V board needs a level shifter, unless the module also runs happily at 3.3V. Check before you connect.",
      },
      {
        title: "Keep the wires short",
        body: "I2C was meant for short distances on one board. Long cables add capacitance and cause errors. Slow the clock down, or use a bus extender.",
      },
    ],
    keyTerms: [
      { term: "SDA / SCL", meaning: "I2C data and clock." },
      { term: "Address", meaning: "The ID that picks one device on the I2C bus." },
      { term: "Chip select", meaning: "The SPI line that chooses which device is listening." },
    ],
    safety: "Don't pull I2C lines up to 5V on a 3.3V board such as an ESP32 or Raspberry Pi.",
    quiz: [
      q("How many signal wires does I2C use?", ["2", "4", "8"], 0, "SDA and SCL, plus power and GND."),
      q("Why does I2C need pull-ups?", ["Devices can only pull the lines low", "To make it faster", "To save power"], 0, "Devices pull a line low, and the resistor brings it back high."),
      q("You add a third SPI device. What does it need?", ["Its own chip select line", "A new I2C address", "Nothing extra"], 0, "Each SPI device gets its own CS line."),
    ],
    projects: ["plant-monitor", "weather-logger"],
  },
  {
    id: "e-adc",
    title: "ADC resolution and noise",
    summary: "Get analog readings that stay put.",
    intro: {
      easy: "Analog readings can jump around. A few tricks make them steady and accurate.",
      medium: "ADC accuracy depends on its resolution, its reference voltage and noise. Averaging and tidy wiring help.",
      hard: "Effective resolution is limited by reference accuracy, INL and DNL, and noise. Oversampling by 4ⁿ adds about n bits. Source impedance has to suit the sample-and-hold stage.",
    },
    sections: [
      {
        title: "Resolution",
        body: "A 10-bit ADC has 1024 steps. Over 5V that's about 4.9mV per step. A 12-bit ADC over 3.3V gives about 0.8mV per step.",
      },
      {
        title: "The reference voltage",
        body: "Readings are relative to the reference. If you power an Uno from USB and the 5V is really 4.8V, every reading is off by the same 4%. Use a stable reference when accuracy matters.",
      },
      {
        title: "Average several samples",
        body: "Take 16 readings and average them. Random noise cancels out and the number settles down.",
      },
      {
        title: "ESP32 quirks",
        body: "The ESP32's ADC isn't linear near 0V and near the top of its range. ADC2 can't be used while Wi-Fi is on, so use ADC1 pins. Espressif also provides calibration functions that help.",
      },
      {
        title: "A small capacitor",
        body: "A 100nF capacitor from the analog pin to GND, close to the board, smooths out fast noise.",
      },
    ],
    keyTerms: [
      { term: "LSB", meaning: "The voltage of one ADC step." },
      { term: "Vref", meaning: "The voltage the ADC measures against." },
      { term: "Oversampling", meaning: "Averaging many samples to cut noise." },
    ],
    quiz: [
      q("Volts per step for a 10-bit ADC at 5V?", ["About 4.9mV", "About 49mV", "About 0.49mV"], 0, "5 ÷ 1024 is about 4.9mV."),
      q("Which ESP32 ADC still works when Wi-Fi is on?", ["ADC1", "ADC2"], 0, "ADC2 is shared with the Wi-Fi driver."),
      q("A simple fix for noisy readings?", ["Average several samples", "Raise the voltage", "Use longer wires"], 0, "Averaging cancels out random noise."),
    ],
    projects: ["plant-monitor"],
  },
  {
    id: "e-interrupts",
    title: "Interrupts vs polling",
    summary: "React to events right away without blocking your loop.",
    intro: {
      easy: "Polling means checking again and again. An interrupt means the board gets tapped on the shoulder when something happens.",
      medium: "Polling checks an input on every pass through loop(). An interrupt runs a short function the moment a pin changes.",
      hard: "An ISR preempts the main code. Keep it short, mark shared variables volatile, protect multi-byte access, and leave the real work to the main loop.",
    },
    sections: [
      {
        title: "Polling",
        body: "loop() reads the pin on each pass. It's simple, but if the loop spends a second inside delay(), a button press during that second is missed.",
      },
      {
        title: "Interrupts",
        body: "attachInterrupt(digitalPinToInterrupt(pin), isr, FALLING) calls isr() as soon as the pin goes from HIGH to LOW, wherever the main code happens to be at that moment.",
      },
      {
        title: "Keep the ISR short",
        body: "Set a flag or add one to a counter, then return. Don't print to Serial and don't call delay() inside an ISR. Do the real work in loop() when it sees the flag.",
      },
      {
        title: "Shared variables",
        body: "Any variable that both the ISR and loop() use should be declared volatile. On 8-bit boards like the Uno, a 16-bit or 32-bit value can change halfway through a read, so switch interrupts off briefly while you copy it.",
      },
      {
        title: "Which to choose",
        body: "Poll for slow things, like a temperature reading once a second. Use interrupts for fast or rare events, like rotary encoder pulses or a wake-up button.",
      },
    ],
    keyTerms: [
      { term: "ISR", meaning: "Interrupt service routine, the function that runs on the interrupt." },
      { term: "volatile", meaning: "Tells the compiler a variable can change at any time." },
      { term: "Edge", meaning: "A change from LOW to HIGH, or from HIGH to LOW." },
    ],
    quiz: [
      q("Should you call delay() inside an ISR?", ["Yes", "No"], 1, "An ISR has to be quick and must never wait."),
      q("Variables shared with an ISR should be…", ["volatile", "const", "static only"], 0, "volatile stops the compiler reusing a stale value."),
      q("What's the best way to count fast encoder pulses?", ["Polling with a delay()", "Interrupts"], 1, "An interrupt catches every edge."),
    ],
    projects: ["button-toggle", "obstacle-rover"],
  },
  {
    id: "e-state",
    title: "Design with state machines",
    summary: "Replace tangled delays with clear states and rules.",
    intro: {
      easy: "A state machine is a list of modes your project can be in, plus the rules for switching between them.",
      medium: "A finite state machine describes behavior as named states, with transitions triggered by events or timers.",
      hard: "Implement an FSM with an enum and a switch on the current state, run entry actions on transitions, and use millis() for non-blocking timing so behavior is deterministic and testable.",
    },
    sections: [
      {
        title: "Name the states",
        body: "A rover might have DRIVING, BACKING_UP, TURNING and STOPPED. If you can't name the states, the program probably does too many things at once.",
      },
      {
        title: "Write down the transitions",
        body: "DRIVING goes to BACKING_UP when the distance is under 20cm. BACKING_UP goes to TURNING after half a second. TURNING goes back to DRIVING after 600ms.",
      },
      {
        title: "Time with millis()",
        body: "When you enter a state, store millis(). Later, check whether millis() minus that start time is past the duration you want. loop() never sits waiting, so the robot can still read its sensor the whole time.",
      },
      {
        title: "One switch statement",
        body: "switch (state) { case DRIVING: ... break; } Each case does its own job and decides what the next state is.",
      },
    ],
    keyTerms: [
      { term: "State", meaning: "A mode the system can be in." },
      { term: "Transition", meaning: "A rule that moves it to another state." },
      { term: "Non-blocking", meaning: "Code that never waits around." },
    ],
    safety: "Always include a safe STOPPED state, and go there if a sensor reading is missing or something goes wrong.",
    quiz: [
      q("Why use millis() instead of delay()?", ["loop() keeps running and stays responsive", "It uses less memory", "The compiler requires it"], 0, "delay() freezes everything else."),
      q("What triggers a transition?", ["An event or a timer", "Random chance", "Only power-off"], 0, "Transitions follow rules you write."),
      q("A good fallback state for a robot?", ["STOPPED", "FULL_SPEED"], 0, "Fail safe: stop the motors."),
    ],
    projects: ["obstacle-rover"],
  },
  {
    id: "e-sleep",
    title: "Low-power sleep design",
    summary: "Run for months on a battery by sleeping between jobs.",
    intro: {
      easy: "If your project naps between jobs, its battery lasts much longer.",
      medium: "Sleep modes switch off most of the chip between tasks, cutting the average current from tens of mA to microamps.",
      hard: "Average current = (I_active × t_active + I_sleep × t_sleep) ÷ period. Minimize wake time, regulator quiescent current, and leakage through dividers and LEDs.",
    },
    sections: [
      {
        title: "Duty cycling",
        body: "Wake up, measure, send, go back to sleep. Say the board is awake for 2 seconds at 80mA, then asleep for 298 seconds at 10µA. The average works out to about 0.54mA, so a 2000mAh battery lasts over five months.",
      },
      {
        title: "ESP32 deep sleep",
        body: "esp_sleep_enable_timer_wakeup(microseconds); esp_deep_sleep_start(); Normal RAM is lost during deep sleep. Keep anything that must survive, like a counter, in RTC memory.",
      },
      {
        title: "Hidden drains",
        body: "The power LED, the USB-to-serial chip and a linear regulator can each waste milliamps. A dev board rarely reaches the sleep current in the chip's datasheet, so measure your own board.",
      },
      {
        title: "Switch sensors off",
        body: "Power a sensor from a GPIO pin or a MOSFET so it draws nothing while the board sleeps.",
      },
    ],
    keyTerms: [
      { term: "Deep sleep", meaning: "The lowest-power mode, with most of the chip switched off." },
      { term: "Quiescent current", meaning: "What a regulator uses just to stay on." },
      { term: "Wake source", meaning: "The timer or pin that wakes the chip." },
    ],
    safety: "Use protected lithium cells and a proper charger, and never leave a charging battery unattended.",
    quiz: [
      q("What does an ESP32 lose in deep sleep?", ["Normal RAM", "Flash", "RTC memory"], 0, "Normal RAM is powered down. RTC memory is kept."),
      q("What helps battery life the most?", ["Spending less time awake", "A brighter LED", "A faster clock"], 0, "Average current is dominated by how long the chip is awake."),
      q("Why might a dev board still draw 10mA while asleep?", ["The power LED and regulator use current", "Bad code only", "It can't sleep"], 0, "Parts on the board draw current whatever the chip is doing."),
    ],
    projects: ["weather-logger"],
  },
];

export const tracks: Track[] = [
  { id: "beginner", label: "Start here", title: "Beginner electronics", description: "Start from zero. You don't need any parts to read these.", lessons: beginner },
  { id: "expert", label: "Go deeper", title: "Expert systems", description: "For when you've built a few things and want them to keep working.", lessons: expert },
];

export const allLessons: Lesson[] = tracks.flatMap((t) => t.lessons);
