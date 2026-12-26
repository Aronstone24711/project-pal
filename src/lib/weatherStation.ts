export interface Sky { temp: number; humidity: number; rain: boolean; night: boolean }
export interface Limits { fanAt: number; dryAt: number }

/** What the virtual board switches on for this weather. */
export const runStation = (s: Sky, l: Limits) => ({
  fan: s.temp > l.fanAt,
  rainAlarm: s.rain,
  lamp: s.night,
  dryer: s.humidity > l.dryAt,
});

export const stationSketch = (l: Limits) => `void loop() {
  float temp = dht.readTemperature();
  float humidity = dht.readHumidity();
  bool rain = digitalRead(RAIN_PIN) == LOW;
  bool dark = analogRead(LDR_PIN) < 300;   // calibrate for your LDR

  digitalWrite(FAN_PIN, temp > ${l.fanAt});
  digitalWrite(BUZZER_PIN, rain);
  digitalWrite(LAMP_PIN, dark);
  digitalWrite(DRYER_PIN, humidity > ${l.dryAt});
  delay(2000);
}`;
