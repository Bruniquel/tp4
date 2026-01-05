// tp4.js
(function () {
  console.log("tp4.js chargé");

  /* ==============================
     1) SETUP SVG
  ============================== */

  const margin = { top: 60, right: 30, bottom: 20, left: 60 };
  const width = 960;
  const height = 960;

  const svg = d3
    .select("#visu-tp4")
    .append("svg")
    .attr("width", width)
    .attr("height", height);

  const innerW = width - margin.left - margin.right;
  const innerH = height - margin.top - margin.bottom;

  const g = svg
    .append("g")
    .attr("transform", `translate(${margin.left},${margin.top})`);

  /* ==============================
     2) LOAD DATA + MATRIX
     (Ton JSON s’appelle ici got_graph.json)
  ============================== */

  d3.json("./data/got_graph.json").then(function (graph) {
    console.log("graph chargé", graph);
    console.log("nodes", graph.nodes.length, "links", graph.links.length);

    const nodes = graph.nodes;
    const links = graph.links;

    // Matrice aplatie (107x107), symétrique demandé à l'étape 6
    const adjacencyMatrix = createAdjacencyMatrix(nodes, links, appearances, true);
    console.log("matrix", adjacencyMatrix.length); // doit faire 11449

    /* ==============================
       3) SCALE WEIGHT (quantize)
       (utile surtout pour l'étape 4)
    ============================== */

    const maxWeight = d3.max(adjacencyMatrix, (d) => +d.weight);

    const weightScale = d3
      .scaleQuantize()
      .domain([0, maxWeight])
      .range(d3.schemeBlues[9]);

    /* ==============================
       5) SCALE BAND FOR POSITIONS
    ============================== */

    const positionsPersonnages = d3.range(nodes.length); // [0..106]

    const echellexy = d3
      .scaleBand()
      .range([0, innerW]) // matrice carrée
      .domain(positionsPersonnages)
      .paddingInner(0.1)
      .align(0)
      .round(true);

    /* ==============================
       4) DRAW MATRIX
    ============================== */

    const matrixViz = g
      .selectAll("rect")
      .data(adjacencyMatrix, (d) => d.id)
      .join("rect")
      .attr("width", echellexy.bandwidth())
      .attr("height", echellexy.bandwidth())
      .attr("x", (d) => echellexy(d.x))
      .attr("y", (d) => echellexy(d.y))
      .style("stroke", "black")
      .style("stroke-width", ".2px")
      .style("fill", (d) => weightScale(d.weight));

    /* ==============================
       5) AXES (labels)
    ============================== */

    const labels = svg
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`)
      .style("font-size", "8px")
      .style("font-family", "sans-serif");

    // Colonnes (x) : on tourne -90°
    const columns = labels
      .append("g")
      .attr("class", "columns")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .text((d) => d.character)
      .attr("y", -6)
      .attr("dy", "0.32em")
      .attr("text-anchor", "start")
      .attr("transform", (d) => {
        const x = echellexy(d.id) + echellexy.bandwidth() / 2;
        return `translate(${x},0) rotate(-90)`;
      });

    // Lignes (y)
    const rows = labels
      .append("g")
      .attr("class", "rows")
      .selectAll("text")
      .data(nodes)
      .join("text")
      .text((d) => d.character)
      .attr("x", -6)
      .attr("y", (d) => echellexy(d.id) + echellexy.bandwidth() / 2)
      .attr("dy", "0.32em")
      .attr("text-anchor", "end");

    /* ==============================
       6) IMPROVE RENDER:
       - couleur de zone si même zone, gris sinon
       - opacity selon weight
    ============================== */

    const zoneScale = d3.scaleOrdinal(d3.schemeCategory10);

    const opacityScale = d3
      .scaleLinear()
      .domain([0, maxWeight])
      .range([0, 1]);

    const boost = 10;

    matrixViz
      .style("fill", (d) => (d.zone_s === d.zone_t ? zoneScale(d.zone_s) : "#eee"))
      .style("opacity", (d) => opacityScale(+d.weight * boost));

    /* ==============================
       7) UPDATE (reorder + animation)
    ============================== */

    function update(newPositions) {
      echellexy.domain(newPositions);

      const t = d3.transition().duration(900);

      // Update rows labels
      rows
        .transition(t)
        .attr("y", (d) => echellexy(d.id) + echellexy.bandwidth() / 2);

      // Update columns labels
      columns
        .transition(t)
        .attr("transform", (d) => {
          const x = echellexy(d.id) + echellexy.bandwidth() / 2;
          return `translate(${x},0) rotate(-90)`;
        });

      // Update matrix cells
      matrixViz
        .transition(t)
        .attr("x", (d) => echellexy(d.x))
        .attr("y", (d) => echellexy(d.y));
    }

    /* ==============================
       7.1 MENU EVENT
    ============================== */

    const select = document.getElementById("orderSelect");
    if (select) {
      select.addEventListener("change", (e) => {
        const v = e.target.value;
        console.log("ordre choisi:", v);

        if (v === "appearances") update(appearances);
        if (v === "zones") update(zones);
        if (v === "influences") update(influences);
      });
    }

    // Optionnel: appliquer un ordre par défaut au chargement
    // update(appearances);
  });
})();
