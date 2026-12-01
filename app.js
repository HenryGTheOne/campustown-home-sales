Plotly.setPlotConfig({ topojsonURL: "assets/" });
const $ = (id) => document.getElementById(id),
  money = (n) =>
    n == null
      ? "No data"
      : n.toLocaleString("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: 0,
        }),
  num = (n) =>
    n == null
      ? "No data"
      : n.toLocaleString("en-US", {
          maximumFractionDigits: 1,
          minimumFractionDigits: 1,
        });
const median = (a) => {
    a = a.filter(Number.isFinite).sort((a, b) => a - b);
    return a.length ? (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2 : null;
  },
  mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
let rows, valid, cities, campuses;
const groups = (r, key, names, fn) =>
  names.map((name) => ({
    name,
    value: fn(r.filter((x) => x[key] === name)),
    count: r.filter((x) => x[key] === name).length,
  }));
function control(parent, id, label, options, value) {
  let el = document.createElement("label");
  el.textContent = label + " ";
  el.innerHTML += options
    ? `<select id="${id}">${options.map((v) => `<option>${v}</option>`).join("")}</select>`
    : `<input type="number" id="${id}" value="${value}">`;
  $(parent).append(el);
  return $(id);
}
const accent = "#e49b42",
  base = "#398775";
function chart(id, data, title, axis, type = "bar", highlights = []) {
  const question = id.replace("chart", "");
  const finite = data.filter((d) => Number.isFinite(d.value));
  const values = finite.map((d) => d.value);
  if (!highlights.length && values.length) {
    const best = ["Q7", "Q8"].includes(question)
      ? Math.min(...values)
      : Math.max(...values);
    highlights = finite
      .filter(
        (d) =>
          d.value === best ||
          (["Q5", "Q6"].includes(question) &&
            d.value === Math.min(...values)) ||
          (question === "Q4" && d.value < 0) ||
          (question === "Q3" && d.value !== 0),
      )
      .map((d) => d.name);
  }
  const labels = {
    Q4: "Median price change (%)",
    Q5: "Median days on market (days)",
    Q6: "Annual tax / sale price (%)",
    Q8: "Median days on market (days)",
    Q9: "Sales count",
    Q10: "Median distance (miles)",
  };
  axis = labels[question] || axis;
  const isLine = type === "line";
  const price = axis.includes("price ($)");
  const format = price
    ? "$,.0f"
    : question === "Q9" || question === "Q3"
      ? ",.0f"
      : ",.1f";
  const trace = {
    type: isLine ? "scatter" : type,
    mode: isLine ? "lines+markers" : "markers",
    x: data.map((d) => (isLine ? d.name : d.value)),
    y: data.map((d) => (isLine ? d.value : d.name)),
    orientation: "h",
    marker: {
      size: 10,
      color: data.map((d) => (highlights.includes(d.name) ? accent : base)),
    },
    line: { color: base },
    customdata: data.map((d) => d.count ?? d.value),
    hovertemplate: isLine
      ? "%{x}<br>%{y:,.0f} sales<extra></extra>"
      : `%{y}<br>%{x:${format}}<br>Sales used %{customdata:,}<extra></extra>`,
  };
  return Plotly.react(
    id,
    [trace],
    {
      title,
      margin: { l: window.innerWidth < 600 ? 115 : 240, r: 20, t: 65, b: 65 },
      xaxis: {
        title: isLine ? "Closing month" : axis,
        tickformat: isLine ? undefined : format,
      },
      yaxis: {
        title: isLine
          ? axis
          : question === "Q1" ||
              question === "Q3" ||
              question === "Q7" ||
              question === "Q8"
            ? "City"
            : "Campus area",
        automargin: true,
        tickformat: isLine ? ",.0f" : undefined,
      },
      font: {
        color: document.body.classList.contains("dark") ? "#e2eee8" : "#173c34",
      },
      paper_bgcolor: "transparent",
      plot_bgcolor: "transparent",
    },
    { responsive: true, displayModeBar: false },
  );
}
function answer(id, data, format = money, lowest = false) {
  const usable = data.filter((d) => Number.isFinite(d.value));
  const best = (lowest ? Math.min : Math.max)(...usable.map((d) => d.value));
  const winners = usable.filter((d) => d.value === best);
  $(id + "answer").textContent = usable.length
    ? winners.map((d) => `${d.name} — ${format(d.value)}`).join("; ")
    : "No matching sales. Adjust your filters.";
  chart(
    id + "chart",
    data,
    id + " comparison",
    format === money ? "Sale price ($)" : "Value",
  );
}
Papa.parse("data/college_town_home_sales.csv", {
  download: true,
  header: true,
  skipEmptyLines: true,
  complete: (r) => {
    rows = r.data.map((d) => ({
      ...d,
      city: d.city + ", " + d.state,
      sale_price: +d.sale_price,
      beds: +d.beds,
      miles_to_campus: +d.miles_to_campus,
      tax: +d.tax_annual_amount,
      dom:
        d.list_date && d.contract_date
          ? (Date.parse(d.contract_date) - Date.parse(d.list_date)) / 86400000
          : null,
      year: d.sale_date.slice(0, 4),
      month: +d.sale_date.slice(5, 7),
    }));
    valid = rows.filter(
      (d) => d.sale_price >= 10000 && d.sale_price <= 5000000,
    );
    cities = [...new Set(rows.map((d) => d.city))].sort();
    campuses = [...new Set(rows.map((d) => d.university))].sort();
    init();
    $("main-content").setAttribute("aria-busy", "false");
    $("loading").remove();
  },
  error: () => {
    $("main-content").setAttribute("aria-busy", "false");
    $("loading").classList.add("load-error");
    $("loading").textContent =
      "We could not load the sales data. Please reload the page to try again.";
  },
});
function init() {
  for (let i = 1; i <= 10; i++)
    $("questions").innerHTML +=
      `<section id="Q${i}"><h2>Q${i} · ${["Highest median city price", "Mean and median gap", "How price exclusions change ranks", "Campus price change, 2024–2025", "Days on market by campus", "Annual tax burden", "Bedroom affordability", "Fastest market within your budget", "Monthly sales", "Distance within your budget"][i - 1]}</h2><div id="Q${i}controls"></div><p id="Q${i}answer" aria-live="polite"></p><div class="chart" id="Q${i}chart"></div></section>`;
  const cityStats = (r) =>
    groups(r, "city", cities, (a) => median(a.map((d) => d.sale_price)));
  answer("Q1", cityStats(valid));
  let gaps = groups(
    rows,
    "city",
    cities,
    (a) =>
      (mean(a.map((d) => d.sale_price)) / median(a.map((d) => d.sale_price)) -
        1) *
      100,
  );
  answer("Q2", gaps, (n) => num(n) + "%");
  $("Q2answer").textContent +=
    " High-priced sales pull the mean upward. Extreme reported prices can strongly affect this measure. " +
    cities
      .map((c) => {
        let a = rows.filter((d) => d.city === c).map((d) => d.sale_price);
        return `${c}: mean ${money(mean(a))}, median ${money(median(a))}`;
      })
      .join("; ");
  let rankings = [rows, valid].map((r) =>
    groups(r, "city", cities, (a) => mean(a.map((d) => d.sale_price))).sort(
      (a, b) => b.value - a.value,
    ),
  );
  let rankData = rankings[0].map((d, i) => ({
    name: d.name,
    value: rankings[1].findIndex((x) => x.name === d.name) - i,
    count: d.count,
  }));
  $("Q3answer").textContent = rankData
    .map(
      (d, i) =>
        `${d.name}: ${i + 1} → ${i + 1 + d.value} (${d.value > 0 ? "down" : "up"} ${Math.abs(d.value)})`,
    )
    .join("; ");
  chart(
    "Q3chart",
    rankData,
    "Change in mean-price rank",
    "Positions lost",
    "scatter",
  );
  answer(
    "Q4",
    groups(valid, "university", campuses, (a) => {
      let m = (y) =>
        median(a.filter((d) => d.year === y).map((d) => d.sale_price));
      return (m("2025") / m("2024") - 1) * 100;
    }),
    (n) => num(n) + "%",
  );
  let change = groups(
    valid,
    "university",
    campuses,
    (a) =>
      (median(a.filter((d) => d.year === "2025").map((d) => d.sale_price)) /
        median(a.filter((d) => d.year === "2024").map((d) => d.sale_price)) -
        1) *
      100,
  );
  $("Q4answer").textContent +=
    " Decreases: " +
    change
      .filter((d) => d.value < 0)
      .map((d) => d.name + " " + num(d.value) + "%")
      .join("; ");
  let dom = groups(
    valid.filter((d) => d.dom !== null),
    "university",
    campuses,
    (a) => median(a.map((d) => d.dom)),
  );
  answer("Q5", dom, (n) => num(n) + " days");
  $("Q5answer").textContent +=
    " Fastest: " +
    dom
      .filter((d) => d.value === Math.min(...dom.map((d) => d.value)))
      .map((d) => d.name + " " + num(d.value) + " days")
      .join("; ");
  let tax = groups(
    valid.filter((d) => d.tax > 0 && d.tax < 0.1 * d.sale_price),
    "university",
    campuses,
    (a) =>
      (100 * a.reduce((s, d) => s + d.tax, 0)) /
      a.reduce((s, d) => s + d.sale_price, 0),
  );
  answer("Q6", tax, (n) => num(n) + "%");
  $("Q6answer").textContent +=
    " Lowest: " +
    tax
      .filter((d) => d.value === Math.min(...tax.map((d) => d.value)))
      .map((d) => d.name + " " + num(d.value) + "%")
      .join("; ");
  control(
    "Q7controls",
    "bed",
    "Exact bedrooms",
    [...new Set(rows.map((d) => d.beds))].sort((a, b) => a - b),
  );
  control("Q8controls", "min", "Minimum price", null, 10000);
  control("Q8controls", "max", "Maximum price", null, 5000000);
  control("Q9controls", "city", "City", cities);
  control(
    "Q9controls",
    "year",
    "Year",
    [...new Set(rows.map((d) => d.year).filter(Boolean))].sort(),
  );
  control("Q10controls", "campus", "Campus", campuses);
  control("Q10controls", "budget", "Maximum budget", null, 500000);
  control("Q10controls", "beds", "Minimum bedrooms", null, 2);
  function live() {
    answer(
      "Q7",
      cityStats(valid.filter((d) => d.beds === +$("bed").value)),
      money,
      true,
    );
    answer(
      "Q8",
      groups(
        valid.filter(
          (d) =>
            d.sale_price >= +$("min").value &&
            d.sale_price <= +$("max").value &&
            d.dom !== null,
        ),
        "city",
        cities,
        (a) => median(a.map((d) => d.dom)),
      ),
      (n) => num(n) + " days",
      true,
    );
    let months = Array.from({ length: 12 }, (_, i) => ({
      name: new Date(2025, i).toLocaleString("en", { month: "short" }),
      value: rows.filter(
        (d) =>
          d.city === $("city").value &&
          d.year === $("year").value &&
          d.month === i + 1,
      ).length,
    }));
    answer("Q9", months, num);
    chart("Q9chart", months, "Sales by closing month", "Sales", "line");
    let a = valid.filter(
      (d) =>
        d.university === $("campus").value &&
        d.sale_price <= +$("budget").value &&
        d.beds >= +$("beds").value,
    );
    answer(
      "Q10",
      [
        {
          name: $("campus").value,
          value: median(a.map((d) => d.miles_to_campus)),
          count: a.length,
        },
      ],
      (n) => num(n) + " miles",
    );
    $("Q10answer").textContent += " · " + a.length + " matching sales.";
  }
  document
    .querySelectorAll("#questions input,#questions select")
    .forEach((e) => (e.oninput = live));
  live();
  explorer();
  refineFixedCharts();
  renderInsights();
}
function explorer() {
  control("filters", "location", "City", ["Any", ...cities]);
  control("filters", "university", "Campus", ["Any", ...campuses]);
  control("filters", "saleYear", "Year", [
    "Any",
    ...new Set(rows.map((d) => d.year).filter(Boolean)),
  ]);
  control("filters", "bedrooms", "Bedrooms", [
    "Any",
    ...new Set(rows.map((d) => d.beds)),
  ]);
  control("filters", "priceMin", "Minimum price", null, 10000);
  control("filters", "priceMax", "Maximum price", null, 5000000);
  control("filters", "distanceMin", "Minimum miles", null, 0);
  control("filters", "distanceMax", "Maximum miles", null, 15.1);
  control("filters", "basement", "Basement", ["Any", "Yes", "No", "Unknown"]);
  ["Min", "Max"].forEach((s) => {
    let input = document.createElement("input");
    input.type = "range";
    input.min = 0;
    input.max = 15.1;
    input.step = 0.1;
    input.value = $("distance" + s).value;
    input.setAttribute("aria-label", s + "imum campus distance");
    input.oninput = () => {
      $("distance" + s).value = input.value;
      update();
    };
    $("filters").append(input);
    $("distance" + s).addEventListener(
      "input",
      () => (input.value = $("distance" + s).value),
    );
  });
  let controls = [
      ...document.querySelectorAll(
        "#filters select,#filters input[type=number]",
      ),
    ],
    params = new URLSearchParams(location.search);
  controls.forEach((e) => {
    if (params.has(e.id)) e.value = params.get(e.id);
    e.addEventListener("input", update);
  });
  control("compare", "compareA", "First campus", campuses);
  control("compare", "compareB", "Second campus", campuses);
  $("compareB").selectedIndex = 1;
  let compare = () => {
    $("comparison").textContent = ["compareA", "compareB"]
      .map((id) => {
        let a = valid.filter((d) => d.university === $(id).value);
        return `${$(id).value} · ${money(median(a.map((d) => d.sale_price)))} · ${a.length.toLocaleString()} sales`;
      })
      .join(" | ");
  };
  $("compareA").onchange = $("compareB").onchange = compare;
  compare();
  let sort = "sale_price",
    direction = 1,
    current = [];
  function table() {
    let a = [...current].sort(
      (a, b) =>
        direction *
        (typeof a[sort] === "number"
          ? a[sort] - b[sort]
          : a[sort].localeCompare(b[sort])),
    );
    $("results").innerHTML =
      "<caption>Matching sales · first 50 in selected order</caption><thead><tr>" +
      ["city", "sale_price", "beds"]
        .map(
          (k) =>
            `<th scope="col" aria-sort="${k === sort ? (direction === 1 ? "ascending" : "descending") : "none"}"><button data-sort="${k}" aria-label="Sort by ${k.replace("_", " ")}">${{ city: "City", sale_price: "Sale price", beds: "Bedrooms" }[k]} <svg class="sort-icon" aria-hidden="true" viewBox="0 0 20 20"><path class="${k === sort && direction === -1 ? "inactive" : ""}" d="m5 8 5-5 5 5"/><path class="${k === sort && direction === 1 ? "inactive" : ""}" d="m5 12 5 5 5-5"/></svg></button></th>`,
        )
        .join("") +
      "</tr></thead><tbody>" +
      a
        .slice(0, 50)
        .map(
          (d) =>
            `<tr><td>${d.city}</td><td>${money(d.sale_price)}</td><td>${d.beds}</td></tr>`,
        )
        .join("") +
      "</tbody>";
    $("results")
      .querySelectorAll("button")
      .forEach(
        (b) =>
          (b.onclick = () => {
            direction = sort === b.dataset.sort ? -direction : 1;
            sort = b.dataset.sort;
            table();
          }),
      );
  }
  function update() {
    let p = new URLSearchParams();
    controls.forEach((e) => p.set(e.id, e.value));
    history.replaceState(null, "", "?" + p);
    current = valid.filter(
      (d) =>
        ($("location").value === "Any" || d.city === $("location").value) &&
        ($("university").value === "Any" ||
          d.university === $("university").value) &&
        ($("saleYear").value === "Any" || d.year === $("saleYear").value) &&
        ($("bedrooms").value === "Any" || d.beds === +$("bedrooms").value) &&
        d.sale_price >= +$("priceMin").value &&
        d.sale_price <= +$("priceMax").value &&
        d.miles_to_campus >= +$("distanceMin").value &&
        d.miles_to_campus <= +$("distanceMax").value &&
        ($("basement").value === "Any" ||
          d.has_basement ===
            { Yes: "1", No: "0", Unknown: "" }[$("basement").value]),
    );
    $("kpi").textContent = current.length
      ? `${money(median(current.map((d) => d.sale_price)))} median · ${current.length.toLocaleString()} sales · ${num(median(current.map((d) => d.dom)))} days on market`
      : "No matching sales. Try widening your filters.";
    chart(
      "exploreChart",
      groups(current, "city", cities, (a) =>
        median(a.map((d) => d.sale_price)),
      ),
      "Median prices in your selection",
      "Median sale price ($)",
    );
    table();
  }
  let points = cities.map((c) => {
    let a = valid.filter((d) => d.city === c);
    return {
      name: c,
      lat: median(a.map((d) => +d.latitude)),
      lon: median(a.map((d) => +d.longitude)),
    };
  });
  Plotly.newPlot(
    "map",
    [
      {
        type: "scattergeo",
        lat: points.map((d) => d.lat),
        lon: points.map((d) => d.lon),
        text: cities,
        mode: "markers",
        marker: { size: 13, color: "#398775" },
        hovertemplate: "%{text}<extra></extra>",
      },
    ],
    {
      title: "Click a city to explore its sales",
      geo: { scope: "usa", projection: { type: "albers usa" } },
      margin: { l: 0, r: 0, t: 40, b: 0 },
    },
    { responsive: true, displayModeBar: false },
  ).then(() =>
    $("map").on("plotly_click", (e) => {
      $("location").value = e.points[0].text;
      update();
    }),
  );
  update();
}

function citySummary(source) {
  return cities.map((name) => {
    const sales = source.filter((d) => d.city === name);
    const prices = sales.map((d) => d.sale_price);
    return {
      name,
      count: sales.length,
      mean: mean(prices),
      median: median(prices),
    };
  });
}
function refineFixedCharts() {
  const all = citySummary(rows);
  const gaps = all.map((d) => ((d.mean - d.median) / d.median) * 100);
  const largest = Math.max(...gaps);
  const winners = all.filter((d, i) => gaps[i] === largest);
  $("Q2answer").textContent = winners
    .map(
      (d) =>
        `${d.name} has the largest gap, ${num(((d.mean - d.median) / d.median) * 100)}%, with mean ${money(d.mean)} and median ${money(d.median)}. The highest reported sale in this city is ${money(Math.max(...rows.filter((r) => r.city === d.name).map((r) => r.sale_price)))}. High-priced observations pull the mean upward while the median depends on the middle sales.`,
    )
    .join(" ");
  Plotly.react(
    "Q2chart",
    ["median", "mean"].map((metric) => ({
      type: "bar",
      orientation: "h",
      name: metric === "mean" ? "Mean" : "Median",
      x: all.map((d) => d[metric]),
      y: all.map((d) => d.name),
      marker: {
        color: all.map((d) =>
          winners.includes(d) ? accent : metric === "mean" ? base : "#9ac5b8",
        ),
        line: { color: base, width: metric === "mean" ? 0 : 2 },
      },
      hovertemplate: "%{y}<br>%{x:$,.0f}<extra>" + metric + "</extra>",
    })),
    {
      title: "All prices · mean and median by city",
      barmode: "group",
      margin: { l: 160, r: 15, t: 60, b: 60 },
      xaxis: { title: "Sale price ($)", tickformat: "$,.0f" },
      yaxis: { title: "City", automargin: true },
      paper_bgcolor: "transparent",
      plot_bgcolor: "transparent",
    },
    { responsive: true, displayModeBar: false },
  );
  const cleaned = citySummary(valid);
  const rank = (list, value) => 1 + list.filter((d) => d.mean > value).length;
  const changes = all.map((d) => {
    const after = cleaned.find((c) => c.name === d.name);
    return {
      ...d,
      afterMean: after.mean,
      beforeRank: rank(all, d.mean),
      afterRank: rank(cleaned, after.mean),
    };
  });
  $("Q3answer").textContent =
    changes
      .map(
        (d) =>
          `${d.name}: ${money(d.mean)} (rank ${d.beforeRank}) to ${money(d.afterMean)} (rank ${d.afterRank}); ${d.afterRank === d.beforeRank ? "unchanged" : `${Math.abs(d.afterRank - d.beforeRank)} positions ${d.afterRank > d.beforeRank ? "down" : "up"}`}`,
      )
      .join(". ") + ".";
  chart(
    "Q3chart",
    changes.map((d) => ({
      name: d.name,
      value: d.afterRank - d.beforeRank,
      count: d.count,
    })),
    "Mean-price rank changes · positive means lower rank",
    "Rank positions lost",
    "scatter",
    changes.filter((d) => d.afterRank !== d.beforeRank).map((d) => d.name),
  );
}
function renderInsights() {
  const all = citySummary(rows),
    cleaned = citySummary(valid);
  const city = all.reduce((a, b) =>
    b.mean / b.median > a.mean / a.median ? b : a,
  );
  const after = cleaned.find((d) => d.name === city.name);
  const below = rows.filter((d) => d.sale_price < 10000).length;
  const above = rows.filter((d) => d.sale_price > 5000000).length;
  $("insights").innerHTML =
    `<h2>Insights</h2><article id="P1"><h3>P1. Data quality · extreme sale prices</h3>
    <p>The data description warns that some reported sale prices are implausible. Across the ${rows.length.toLocaleString()} completed sales, ${below} prices fall below $10,000 and ${above} exceed $5,000,000. Our inclusive price rule retains ${valid.length.toLocaleString()} sales. We apply it to the explorer and the questions that request valid prices. Q2 preserves all observations to expose the difference between means and medians, while Q3 explicitly compares both price scopes.</p>
    <p>${city.name} illustrates the effect. Its all-row mean is ${money(city.mean)} and its median is ${money(city.median)}, a gap of ${num(((city.mean - city.median) / city.median) * 100)}%. Applying the valid-price rule changes its mean to ${money(after.mean)} and its median to ${money(after.median)}. The table gives the corresponding sample sizes. These figures use the same city grouping and calculations as Q2 and Q3, with whole-dollar display rounding applied only after calculation.</p>
    <p>The mean incorporates the full magnitude of each price, so unusually expensive records can move it substantially. The median follows the middle observations and is less sensitive to extreme values. This exclusion rule defines the analysis sample without establishing which individual records are erroneous. We preserve every original listing and keep the source CSV intact, making the comparison reproducible. Readers should interpret the filtered results as descriptions of sales within the stated price bounds.</p>
    <table><caption>${city.name} before and after price filtering</caption><thead><tr><th>Price scope</th><th>Sales</th><th>Mean</th><th>Median</th></tr></thead><tbody><tr><td>All rows</td><td>${city.count.toLocaleString()}</td><td>${money(city.mean)}</td><td>${money(city.median)}</td></tr><tr><td>$10,000–$5,000,000</td><td>${after.count.toLocaleString()}</td><td>${money(after.mean)}</td><td>${money(after.median)}</td></tr></tbody></table></article>
    <article id="P2"><h3>P2. Working with a coding agent</h3><p>Using ChatGPT Codex Cloud with GPT-6 Astra brought analysis and interface development into the same workflow. For this site, the agent produced Q7–Q10 selectors, budget inputs, live written answers, and charts connected to the CSV. It also implemented a clickable geographic map with Plotly and connected city selection to the explorer. A Leaflet map could support the same interaction, although this implementation uses Plotly. Generating these connected interface pieces reduced the amount of HTML, JavaScript, and event handling that would otherwise need to be written by hand.</p>
    <p>A manual pandas or SQL workflow in a Jupyter Notebook would make intermediate groups, sample sizes, and filtering decisions easy to inspect cell by cell. That approach would be especially helpful for checking the inclusive price boundaries, excluding missing dates from days on market, and calculating tax burden as a ratio of sums. Producing a public page with shared URL filters and responsive controls would still require additional interface work beyond those calculations.</p>
    <p>The first implementation also showed why review matters. Q2 initially plotted only the percentage gap, so its requested mean-versus-median chart needed another pass. The lowest-price and shortest-market-time questions also needed their accent colors aligned with the written answers. Round 2 adds independent CSV calculations and compares them with the JavaScript results. The useful division of effort is to let the agent build and revise the interface while keeping explicit definitions, reproducible checks, and human review central to the analysis.</p></article>`;
}
