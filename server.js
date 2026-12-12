// Load environment variables from local configuration.
require("dotenv").config();

const express = require("express");
const path = require("node:path");
const { CosmosClient } = require("@azure/cosmos");
// Initialize the Express web application.
const app = express();
const port = process.env.PORT || 3000;
const locations = ["Dow's Lake", "Fifth Avenue", "NAC"];
// Validate required Cosmos DB configuration settings.
for (const name of [
  "COSMOS_ENDPOINT",
  "COSMOS_KEY",
  "COSMOS_DATABASE",
  "COSMOS_CONTAINER"
]) {
  if (!process.env[name]) {
    throw new Error(`Missing required setting: ${name}`);
  }
}
// Initialize the Azure Cosmos DB client.
const client = new CosmosClient({
  endpoint: process.env.COSMOS_ENDPOINT,
  key: process.env.COSMOS_KEY
});
// Connect to the sensor aggregation container.
const container = client
  .database(process.env.COSMOS_DATABASE)
  .container(process.env.COSMOS_CONTAINER);
// Define the sensor aggregation fields returned by queries.
const fields = `
  c.id, c.location, c.timestamp, c.windowStart, c.windowEnd,
  c.avgIceThickness, c.minIceThickness, c.maxIceThickness,
  c.avgSurfaceTemperature,
  c.minSurfaceTemperature, c.maxSurfaceTemperature,
  c.maxSnowAccumulation, c.avgExternalTemperature,
  c.readingCount, c.safetyStatus
`;
// Serve dashboard HTML, CSS and JavaScript files.
app.use(express.static(path.join(__dirname, "public")));
// Disable API response caching to ensure fresh data.
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
// Provide an application health endpoint.
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    mode: "cosmos",
    databaseConnection: "Checked when data is requested"
  });
});
// Retrieve the latest aggregation for each monitoring location.
app.get("/api/latest", async (req, res) => {
  try {
    const results = await Promise.all(
      locations.map(async location => {
        const { resources } = await container.items.query(
          {
            query: `
              SELECT TOP 1 ${fields}
              FROM c
              WHERE c.location = @location
              ORDER BY c.windowEnd DESC
            `,
            parameters: [
              { name: "@location", value: location }
            ]
          },
          { partitionKey: location }
        ).fetchAll();

        return resources[0];
      })
    );

    res.json({
      mode: "cosmos",
      dataType: "five-minute-aggregations",
      locations: results.filter(Boolean)
    });
  } catch (error) {
    console.error("Latest data query failed. Code:", error.code);

    res.status(503).json({
      error: "Cosmos DB data is unavailable. Check server configuration."
    });
  }
});
// Retrieve historical aggregations from the last hour.
app.get("/api/history", async (req, res) => {
  try {
    const now = Date.now();
    const cutoff = now - 60 * 60 * 1000;

    const { resources } = await container.items.query({
      query: `
        SELECT ${fields}
        FROM c
        WHERE c.windowEnd >= @from
        ORDER BY c.windowEnd ASC
      `,
      parameters: [
        {
          name: "@from",
          value: new Date(cutoff).toISOString()
        }
      ]
    }).fetchAll();
// Filter records by valid location and timestamp.
    const windows = resources.filter(row => {
      const end = Date.parse(row.windowEnd);

      return locations.includes(row.location) &&
        Number.isFinite(end) &&
        end > cutoff &&
        end <= now;
    });

    res.json({
      mode: "cosmos",
      dataType: "five-minute-aggregations",
      from: new Date(cutoff).toISOString(),
      to: new Date(now).toISOString(),
      windows
    });
  } catch (error) {
    console.error("History query failed. Code:", error.code);

    res.status(503).json({
      error: "Cosmos DB history is unavailable. Check server configuration."
    });
  }
});
// Start the Express web server.
app.listen(port, () => {
  console.log(`Dashboard: http://localhost:${port}`);
  console.log("Data source: Azure Cosmos DB");
});