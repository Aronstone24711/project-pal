import { describe, expect, it } from "vitest";
import { weatherIdea } from "./weatherIdea";

describe("weather idea", () => {
  it("suggests a rain alarm in rain and a fan in heat", () => {
    expect(weatherIdea({ main: "rain", temp: 24, humidity: 85 }, false).title).toBe("Rain alarm");
    expect(weatherIdea({ main: "clear", temp: 36, humidity: 40 }, false).title).toBe("Automatic desk fan");
  });
});
