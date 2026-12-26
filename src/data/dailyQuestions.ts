export const dailyQuestions = [
  { q: "An LED on a 5 V pin needs what in series?", a: ["A resistor", "A capacitor", "Nothing"], right: 0, why: "The resistor limits the current so the LED and pin survive." },
  { q: "Ohm's law says current equals…", a: ["voltage × resistance", "voltage ÷ resistance", "resistance ÷ voltage"], right: 1, why: "I = V ÷ R." },
  { q: "Which two wires does I2C use?", a: ["TX and RX", "SDA and SCL", "MOSI and MISO"], right: 1, why: "SDA carries data and SCL carries the clock." },
  { q: "What does a pull-up resistor do?", a: ["Holds a pin HIGH when nothing drives it", "Raises the supply voltage", "Stores charge"], right: 0, why: "It stops an input from floating." },
  { q: "A resistor marked 103 is…", a: ["103 Ω", "1 kΩ", "10 kΩ"], right: 2, why: "10 followed by 3 zeros is 10,000 Ω." },
  { q: "Why not drive a motor straight from a pin?", a: ["It needs more current than a pin can give", "Motors need AC", "Pins are inputs only"], right: 0, why: "Use a driver or transistor, with a flyback diode." },
  { q: "The longer LED leg is usually the…", a: ["negative side", "positive side", "ground"], right: 1, why: "The longer leg is the anode (+)." },
];
