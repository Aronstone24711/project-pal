/** Broken LED circuits to diagnose. `answer` is the index of the correct choice. */
export interface Fault {
  kind: "open" | "reversed" | "broken" | "bigR" | "noR";
  symptom: string;
  reading: string;
  choices: string[];
  answer: number;
  why: string;
}

export const FAULTS: Fault[] = [
  { kind: "open", symptom: "The LED stays dark.", reading: "Meter across the switch: 5 V.", choices: ["Close the switch", "Change the LED colour", "Use a bigger battery", "Remove the resistor"], answer: 0, why: "All 5 V sits across an open switch, so no current flows." },
  { kind: "reversed", symptom: "Switch is closed, LED stays dark.", reading: "Meter across the LED: 5 V.", choices: ["Add a second resistor", "Turn the LED around", "Open the switch", "Use thicker wire"], answer: 1, why: "An LED passes current one way only. The long leg goes towards positive." },
  { kind: "broken", symptom: "Everything looks connected, still dark.", reading: "Battery reads 5 V. LED reads 0 V.", choices: ["Replace the battery", "Turn the LED around", "Reconnect the return wire", "Lower the resistor"], answer: 2, why: "Without a path back to the battery the circuit is incomplete. Check ground first." },
  { kind: "bigR", symptom: "The LED glows so faintly you can barely see it.", reading: "Resistor bands: brown, black, orange.", choices: ["Short the switch", "Remove the LED", "Add another 10 kΩ", "Swap 10 kΩ for 330 Ω"], answer: 3, why: "Brown, black, orange is 10 kΩ, which allows only about 0.3 mA." },
  { kind: "noR", symptom: "The last LED went very bright, then died.", reading: "There is no resistor in the loop.", choices: ["Add a 330 Ω series resistor", "Use a new LED as it is", "Close the switch faster", "Reverse the battery"], answer: 0, why: "A new LED would burn too. The resistor limits the current to about 9 mA." },
];
