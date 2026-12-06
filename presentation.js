// Apply the same presentation to initial plots, live updates, and theme changes.
function plotTheme() {
  const css = getComputedStyle(document.body);
  const color = (name) => css.getPropertyValue(name).trim();
  return {
    font: { family: "Inter, sans-serif", size: 12, color: color("--ink") },
    paper_bgcolor: "transparent",
    plot_bgcolor: "transparent",
    "title.font": {
      family: "Plus Jakarta Sans, sans-serif",
      size: innerWidth < 560 ? 13 : 17,
      color: color("--ink"),
    },
    "xaxis.gridcolor": color("--line"),
    "yaxis.gridcolor": color("--line"),
    "xaxis.zerolinecolor": color("--line"),
    "yaxis.zerolinecolor": color("--line"),
    "xaxis.tickfont.color": color("--muted"),
    "yaxis.tickfont.color": color("--muted"),
    "legend.font.color": color("--ink"),
    "hoverlabel.bgcolor": color("--surface"),
    "hoverlabel.font.color": color("--ink"),
    "geo.bgcolor": color("--surface"),
    "geo.landcolor": color("--wash"),
    "geo.showland": true,
    "geo.subunitcolor": color("--line"),
    "geo.lakecolor": color("--surface"),
  };
}
function stylePlot(element) {
  const css = getComputedStyle(document.body);
  const replacements = {
    "#e49b42": css.getPropertyValue("--accent").trim(),
    "#398775": css.getPropertyValue("--chart").trim(),
    "#9ac5b8": css.getPropertyValue("--secondary").trim(),
  };
  element.data.forEach((trace, index) => {
    // Retain the semantic colors from each calculation's answer selection.
    trace._originalColors ||= {
      marker: trace.marker?.color,
      line: trace.line?.color,
    };
    const recolor = (value) =>
      Array.isArray(value) ? value.map(recolor) : replacements[value] || value;
    const changes = {};
    if (trace._originalColors.marker)
      changes["marker.color"] = [recolor(trace._originalColors.marker)];
    if (trace._originalColors.line)
      changes["line.color"] = recolor(trace._originalColors.line);
    if (Object.keys(changes).length) Plotly.restyle(element, changes, [index]);
  });
  return Plotly.relayout(element, {
    ...plotTheme(),
    ...chartReadability(element),
  });
}
for (const method of ["newPlot", "react"]) {
  const original = Plotly[method];
  Plotly[method] = function (...args) {
    return original.apply(this, args).then(async (element) => {
      await stylePlot(element);
      return element;
    });
  };
}
function toggleTheme() {
  const dark = document.body.classList.toggle("dark");
  document
    .getElementById("theme-toggle")
    .setAttribute("aria-pressed", String(dark));
  document.querySelectorAll(".js-plotly-plot").forEach(stylePlot);
}

function wrapChartLabel(text, limit) {
  const lines = [""];
  for (const word of String(text).split(" ")) {
    const last = lines.length - 1;
    if (lines[last] && lines[last].length + word.length + 1 > limit)
      lines.push(word);
    else lines[last] += (lines[last] ? " " : "") + word;
  }
  return lines.join("<br>");
}
function chartReadability(element) {
  const id = element.id;
  if (id === "map")
    return {
      height: innerWidth <= 560 ? 300 : 400,
      "geo.coastlinecolor": getComputedStyle(document.body)
        .getPropertyValue("--line")
        .trim(),
    };
  const mobile = element.clientWidth < 500;
  const monthly = id === "Q9chart";
  const percentage = ["Q4chart", "Q6chart"].includes(id);
  const price = ["Q1chart", "Q2chart", "Q7chart", "exploreChart"].includes(id);
  const integer = ["Q3chart", "Q9chart"].includes(id);
  const format = price ? "$,.0f" : integer ? ",.0f" : ",.1f";
  const suffix = percentage
    ? "%"
    : ["Q5chart", "Q8chart"].includes(id)
      ? " days"
      : id === "Q10chart"
        ? " miles"
        : "";
  const titles = {
    Q1chart: "Median sale price by city",
    Q2chart: "Mean and median sale prices · all rows",
    Q3chart: "Mean-price rank change",
    Q4chart: "Median price change · 2024 to 2025",
    Q5chart: "Median days on market by campus",
    Q6chart: "Annual tax as a share of sale price",
    Q7chart: "Median price for selected bedrooms",
    Q8chart: "Median days on market within budget",
    Q9chart: "Monthly completed sales",
    Q10chart: "Median distance within your budget",
    exploreChart: "Median prices in your selection",
  };
  element.data.forEach((trace, index) => {
    const count = id === "Q2chart" ? "" : "<br>Sales used %{customdata:,}";
    const hover = monthly
      ? "%{x}<br>%{y:,.0f} sales<extra></extra>"
      : `%{y}<br>%{x:${format}}${suffix}${count}<extra>${trace.name || ""}</extra>`;
    Plotly.restyle(element, { hovertemplate: hover }, [index]);
  });
  const categories = monthly ? element.data[0].x : element.data[0].y;
  const labelLines = categories.map((label) =>
    wrapChartLabel(label, mobile ? 17 : 34),
  );
  const labelHeight =
    Math.max(...labelLines.map((label) => label.split("<br>").length)) * 15 +
    10;
  return {
    height: monthly
      ? 420
      : Math.max(
          id === "Q10chart" ? 320 : 580,
          categories.length * labelHeight + 180,
        ),
    "title.text": wrapChartLabel(
      titles[id] || element.layout.title.text,
      mobile ? 30 : 65,
    ),
    "title.x": 0,
    "title.xanchor": "left",
    "margin.t": 90,
    "margin.b": 90,
    "margin.l": monthly ? 65 : mobile ? 115 : 230,
    "margin.r": 20,
    "xaxis.automargin": true,
    "yaxis.automargin": true,
    "xaxis.tickangle": 0,
    "yaxis.tickangle": 0,
    [monthly ? "yaxis.tickformat" : "xaxis.tickformat"]: format,
    [monthly ? "yaxis.ticksuffix" : "xaxis.ticksuffix"]: percentage ? "%" : "",
    [monthly ? "yaxis.nticks" : "xaxis.nticks"]: mobile ? 3 : 6,
    [monthly ? "xaxis.tickmode" : "yaxis.tickmode"]: "array",
    [monthly ? "xaxis.tickvals" : "yaxis.tickvals"]: categories,
    [monthly ? "xaxis.ticktext" : "yaxis.ticktext"]: categories.map((label) =>
      wrapChartLabel(label, mobile ? 17 : 34),
    ),
    "yaxis.title.standoff": 12,
    "xaxis.title.standoff": 18,
    "legend.orientation": "h",
    "legend.y": 1.08,
    "legend.x": 0,
  };
}
let chartResizeTimer;
addEventListener("resize", () => {
  clearTimeout(chartResizeTimer);
  chartResizeTimer = setTimeout(
    () => document.querySelectorAll(".js-plotly-plot").forEach(stylePlot),
    180,
  );
});
