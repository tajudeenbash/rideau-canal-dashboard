(() => {
  const series = [
    { location: "Dow's Lake", color: "#2563eb" },
    { location: "Fifth Avenue", color: "#9333ea" },
    { location: "NAC", color: "#c2410c" }
  ];

  const namespace = "http://www.w3.org/2000/svg";
  const status = document.querySelector("#history-status");

  function element(tag, attributes, text) {
    const node = document.createElementNS(namespace, tag);

    for (const [key, value] of Object.entries(attributes)) {
      node.setAttribute(key, value);
    }

    if (text !== undefined) node.textContent = text;
    return node;
  }

  function drawChart(containerId, windows, field, from, to, title) {
    const container = document.getElementById(containerId);
    container.replaceChildren();

    const valid = windows.filter(row =>
      Number.isFinite(row[field]) &&
      Number.isFinite(Date.parse(row.windowEnd))
    );

    if (!valid.length) {
      container.textContent = "No completed windows in the last hour.";
      return;
    }

    const values = valid.map(row => row[field]);
    const minimum = Math.min(...values);
    const maximum = Math.max(...values);
    const padding = Math.max((maximum - minimum) * 0.15, 0.5);
    const lower = minimum - padding;
    const upper = maximum + padding;

    const x = time => 65 + ((time - from) / (to - from)) * 640;
    const y = value => 230 - ((value - lower) / (upper - lower)) * 200;

    const svg = element("svg", {
      viewBox: "0 0 740 285",
      role: "img",
      "aria-label": title,
      style: "width:100%;height:auto"
    });

    svg.appendChild(element("title", {}, title));

    for (let index = 0; index <= 4; index++) {
      const value = lower + ((upper - lower) * index) / 4;
      const position = y(value);

      svg.appendChild(element("line", {
        x1: 65, x2: 705, y1: position, y2: position,
        stroke: "#cbd5e1"
      }));

      svg.appendChild(element("text", {
        x: 55, y: position + 4,
        "text-anchor": "end",
        "font-size": 12, fill: "#334155"
      }, value.toFixed(2)));
    }

    for (let index = 0; index <= 4; index++) {
      const time = from + ((to - from) * index) / 4;

      svg.appendChild(element("text", {
        x: x(time), y: 255,
        "text-anchor": "middle",
        "font-size": 12, fill: "#334155"
      }, new Date(time).toLocaleTimeString([], {
        hour: "2-digit", minute: "2-digit"
      })));
    }

    for (const item of series) {
      const points = valid
        .filter(row => row.location === item.location)
        .sort((a, b) => Date.parse(a.windowEnd) - Date.parse(b.windowEnd));

      let previous = null;

      for (const point of points) {
        const time = Date.parse(point.windowEnd);

        // Leave a gap if a five-minute window is missing.
        if (
          previous &&
          time - Date.parse(previous.windowEnd) <= 5 * 60 * 1000
        ) {
          svg.appendChild(element("line", {
            x1: x(Date.parse(previous.windowEnd)),
            y1: y(previous[field]),
            x2: x(time),
            y2: y(point[field]),
            stroke: item.color,
            "stroke-width": 2
          }));
        }

        const dot = element("circle", {
          cx: x(time),
          cy: y(point[field]),
          r: 4,
          fill: item.color
        });

        dot.appendChild(element("title", {},
          `${item.location}: ${point[field].toFixed(2)}; ` +
          `window ending ${new Date(time).toLocaleTimeString()}; ` +
          `${point.readingCount} readings`
        ));

        svg.appendChild(dot);
        previous = point;
      }
    }

    container.appendChild(svg);
  }

  async function loadHistory() {
    try {
      const response = await fetch("/api/history", {
        cache: "no-store",
        signal: AbortSignal.timeout(10000)
      });

      if (!response.ok) throw new Error("History API unavailable");

      const data = await response.json();
      const from = Date.parse(data.from);
      const to = Date.parse(data.to);

      if (
        !Array.isArray(data.windows) ||
        !Number.isFinite(from) ||
        !Number.isFinite(to) ||
        to <= from
      ) {
        throw new Error("Invalid history response");
      }

      drawChart(
        "ice-chart", data.windows, "avgIceThickness",
        from, to, "Average ice thickness in centimetres"
      );

      drawChart(
        "temperature-chart", data.windows, "avgSurfaceTemperature",
        from, to, "Average surface temperature in degrees Celsius"
      );

      status.textContent =
        `${data.windows.length} location-window results. ` +
        "Azure Stream Analytics aggregates from Cosmos DB. " +
        "Times shown in your local timezone. Refreshes every 30 seconds.";
    } catch (error) {
      status.textContent =
        "History unavailable. Check that the server is running.";

      document.getElementById("ice-chart").replaceChildren();
      document.getElementById("temperature-chart").replaceChildren();
    }
  }

  loadHistory();
  setInterval(loadHistory, 30000);
})();