import { describe, expect, it } from "vitest";
import { runStation } from "./weatherStation";

describe("weather station", () => {
  it("switches outputs from the weather", () => {
    const on = runStation({ temp: 35, humidity: 80, rain: true, night: false }, { fanAt: 30, dryAt: 70 });
    expect(on).toEqual({ fan: true, rainAlarm: true, lamp: false, dryer: true });
  });
});
