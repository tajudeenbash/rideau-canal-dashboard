require("dotenv").config(); const { aggregateReadings } = require("./aggregations");

const express = require("express");
const fs = require("node:fs/promises");
const path = require("node:path");

const app = express();
const port = process.env.PORT || 3000;

const readingsFile = path.join(
  __dirname,
  "..",
  "rideau-canal-sensor-simulation",
  "data",
  "sensor_readings.jsonl"
);

app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", mode: "local" });
});

app.get("/api/latest", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const contents = await fs.readFile(readingsFile, "utf8");
    const latest = new Map();

    // Read complete lines only: the simulator may be writing a new line.
    const lines = contents.split("\n");
    lines.pop();

    for (const line of lines) {
      if (!line.trim()) continue;

      const reading = JSON.parse(line);
      const timestamp = Date.parse(reading.timestamp);

      if (!reading.location || !Number.isFinite(timestamp)) {
        continue;
      }

      const previous = latest.get(reading.location);

      if (!previous || timestamp >= Date.parse(previous.timestamp)) {
        latest.set(reading.location, reading);
      }
    }

    res.json({
      mode: "local",
      dataType: "raw-readings",
      locations: [...latest.values()],
    });
  } catch (error) {
    console.error("Could not load sensor readings:", error.message);

    res.status(503).json({
      error: "Sensor data is unavailable. Check the simulator data file.",
    });
  }
});
app.get("/api/history", async (req, res) => {
  res.set("Cache-Control", "no-store");

  try {
    const contents = await fs.readFile(readingsFile, "utf8");

    // Ignore any unfinished line while the simulator is writing.
    const readings = contents
      .split("\n")
      .slice(0, -1)
      .filter(line => line.trim())
      .map(line => JSON.parse(line));

    const now = Date.now();
    const cutoff = now - 60 * 60 * 1000;

    const windows = aggregateReadings(readings, now).filter(
      window => Date.parse(window.windowEnd) > cutoff
    );

    res.json({
      mode: "local",
      dataType: "five-minute-aggregations",
      from: new Date(cutoff).toISOString(),
      to: new Date(now).toISOString(),
      windows
    });
  } catch (error) {
    console.error("Could not load history:", error.message);

    res.status(503).json({
      error: "Sensor history is unavailable. Check the simulator data file."
    });
  }
});
app.listen(port, () => {
  console.log(`Local server: http://localhost:${port}`);
  console.log(`Latest readings: http://localhost:${port}/api/latest`);
});