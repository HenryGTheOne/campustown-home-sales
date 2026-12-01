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
  return Plotly.relayout(element, plotTheme());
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
