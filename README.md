@'
# Rideau Canal Monitoring Dashboard

## Overview

A cloud-hosted web dashboard that displays simulated environmental sensor readings retrieved from Azure Cosmos DB.

## Features

- Monitoring of three Rideau Canal locations
- Five-minute sensor aggregations
- Average ice thickness
- Average surface temperature
- Average external temperature
- Maximum snow accumulation
- Sensor status classification
- Automatic refresh every 30 seconds
- Stale data detection
- Historical data charts

## Monitoring Locations

- Dow's Lake
- Fifth Avenue
- National Arts Centre (NAC)

## Technologies

- Node.js 24 LTS
- Express.js
- HTML, CSS and JavaScript
- Azure Cosmos DB
- Azure App Service
- GitHub

## Architecture

Azure IoT Hub -> Azure Stream Analytics -> Azure Cosmos DB -> Node.js Dashboard -> Web Browser

## Installation

git clone https://github.com/tajudeenbash/rideau-canal-dashboard.git

cd rideau-canal-dashboard

npm install

## Environment Variables

Create a local .env file with the following settings:

COSMOS_ENDPOINT=your_cosmos_endpoint
COSMOS_KEY=your_read_only_key
COSMOS_DATABASE=RideauCanalDB
COSMOS_CONTAINER=SensorAggregations

Never publish actual credentials.

## Run Locally

npm start

Open http://localhost:3000

## Azure Deployment

Resource Group: rg-rideau-canal

Web App: rideau-bashiru-dashboard-2026

Hosting Plan: F1 Free

Runtime: Node.js 24 LTS

Build Automation: SCM_DO_BUILD_DURING_DEPLOYMENT=true

## Dashboard URL

https://rideau-bashiru-dashboard-2026.azurewebsites.net

## Security

- Credentials are stored in environment variables.
- The dashboard uses a read-only Cosmos DB key.
- Local .env files are excluded from Git.
- Azure application settings provide cloud configuration.

## Cost Optimization

The dashboard uses the Azure App Service F1 Free hosting plan to minimize hosting costs.

## Testing

Local dashboard testing successfully displayed historical sensor aggregations from Cosmos DB.

Fresh sensor readings depend on the simulator and Stream Analytics job running.

## Related Repositories

https://github.com/tajudeenbash/rideau-canal-monitoring

https://github.com/tajudeenbash/rideau-canal-sensor-simulation

## Disclaimer

This dashboard displays simulated environmental data for educational purposes and does not provide actual skating safety advice.

## Author

Bashiru Tajudeen Opeyemi

Algonquin College

Cloud Development and Operations

December 2026
'@ | Set-Content README.md -Encoding UTF8