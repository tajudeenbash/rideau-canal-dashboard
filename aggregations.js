const WINDOW_MS = 5 * 60 * 1000;

function aggregateReadings(readings, now = Date.now()) {
  const groups = new Map();
  const fields = [
    "iceThickness",
    "surfaceTemperature",
    "snowAccumulation",
    "externalTemperature"
  ];

  for (const reading of readings) {
    const timestamp = Date.parse(reading.timestamp);

    if (
      !reading.location ||
      !Number.isFinite(timestamp) ||
      !fields.every(field => Number.isFinite(reading[field]))
    ) {
      continue;
    }

    // Align windows to UTC clock boundaries: 18:00, 18:05, etc.
    const start = Math.floor(timestamp / WINDOW_MS) * WINDOW_MS;
    const end = start + WINDOW_MS;

    // Only return completed windows.
    if (end > now) continue;

    const key = JSON.stringify([reading.location, start]);

    if (!groups.has(key)) {
      groups.set(key, {
        location: reading.location,
        start,
        end,
        readings: []
      });
    }

    groups.get(key).readings.push(reading);
  }

  return [...groups.values()].map(group => {
    const values = field => group.readings.map(row => row[field]);
    const average = field => {
      const numbers = values(field);
      return numbers.reduce((sum, value) => sum + value, 0) /
        numbers.length;
    };

    const avgIceThickness = average("iceThickness");
    const avgSurfaceTemperature = average("surfaceTemperature");

    // Local design choice: classify using window averages.
    let safetyStatus = "Unsafe";

    if (avgIceThickness >= 30 && avgSurfaceTemperature <= -2) {
      safetyStatus = "Safe";
    } else if (avgIceThickness >= 25 && avgSurfaceTemperature <= 0) {
      safetyStatus = "Caution";
    }

    const timestamp = new Date(group.end).toISOString();

    return {
      id: `${group.location}-${timestamp}`,
      location: group.location,
      timestamp,
      windowStart: new Date(group.start).toISOString(),
      windowEnd: timestamp,
      avgIceThickness,
      minIceThickness: Math.min(...values("iceThickness")),
      maxIceThickness: Math.max(...values("iceThickness")),
      avgSurfaceTemperature,
      minSurfaceTemperature: Math.min(...values("surfaceTemperature")),
      maxSurfaceTemperature: Math.max(...values("surfaceTemperature")),
      maxSnowAccumulation: Math.max(...values("snowAccumulation")),
      avgExternalTemperature: average("externalTemperature"),
      readingCount: group.readings.length,
      safetyStatus
    };
  }).sort((a, b) => Date.parse(a.windowEnd) - Date.parse(b.windowEnd));
}

module.exports = { aggregateReadings };