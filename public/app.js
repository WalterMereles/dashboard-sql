// --- Variables globales ---
let chartResumen;
const chartClientes = {};
let chartPaginas;
let chartRetornos;

// --- Actualizar resumen general ---
function updateResumenGeneral(row) {
  const cont = document.getElementById("numerosResumen");
  cont.innerHTML = `
    <div class="contador retornados">
      <span>${row.retornados}</span><br>Retornados
    </div>
    <div class="contador noret">
      <span>${row.no_retor}</span><br>No Retornados
    </div>
    <div class="contador rotos">
      <span>${row.rotos}</span><br>Rotos
    </div>
  `;

  const ctx = document.getElementById("chartResumen").getContext("2d");
  const valores = [row.retornados, row.no_retor, row.rotos];

  if (!chartResumen) {
    chartResumen = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Retornados", "No Retornados", "Rotos"],
        datasets: [
          {
            data: valores,
            backgroundColor: ["#4caf50", "#f44336", "#ff9800"],
            borderWidth: 1
          }
        ]
      },
      options: { responsive: true, plugins: { legend: { position: "bottom" } } }
    });
  } else {
    chartResumen.data.datasets[0].data = valores;
    chartResumen.update();
  }
}

// --- Actualizar resumen por clientes ---
function updateResumenClientes(data) {
  const cont = document.getElementById("numerosClientes");
  cont.innerHTML = "";

  data.forEach(row => {
    let card = document.getElementById(`clienteCard-${row.cliente}`);
    if (!card) {
      card = document.createElement("div");
      card.id = `clienteCard-${row.cliente}`;
      card.className = "cliente-card";
      card.innerHTML = `
        <h3>${row.cliente}</h3>
        <div>Retornados: <span class="numRet">${row.retornados}</span></div>
        <div>No Retornados: <span class="numNoRet">${row.no_retor}</span></div>
        <div>Rotos: <span class="numRot">${row.rotos}</span></div>
        <canvas id="chart${row.cliente}" height="100"></canvas>
      `;
      cont.appendChild(card);

      const ctx = card.querySelector("canvas").getContext("2d");
      chartClientes[row.cliente] = new Chart(ctx, {
        type: "doughnut",
        data: {
          labels: ["Retornados", "No Retornados", "Rotos"],
          datasets: [
            {
              data: [row.retornados, row.no_retor, row.rotos],
              backgroundColor: ["#4caf50", "#f44336", "#ff9800"],
              borderWidth: 1
            }
          ]
        },
        options: { responsive: true, plugins: { legend: { position: "bottom" } } }
      });
    } else {
      card.querySelector(".numRet").textContent = row.retornados;
      card.querySelector(".numNoRet").textContent = row.no_retor;
      card.querySelector(".numRot").textContent = row.rotos;
      chartClientes[row.cliente].data.datasets[0].data = [
        row.retornados,
        row.no_retor,
        row.rotos
      ];
      chartClientes[row.cliente].update();
    }
  });
}

// --- Gráfico total de páginas por cliente ---
function updateGraficoPaginas(data) {
  const ctx = document.getElementById("chartPaginas").getContext("2d");
  const labels = data.map(r => r.cliente);
  const valores = data.map(r => parseInt(r.total_paginas || 0));

  if (!chartPaginas) {
    chartPaginas = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Total de Páginas por Cliente",
            data: valores,
            backgroundColor: "#42a5f5"
          }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, title: { display: true, text: "Páginas" } }
        }
      }
    });
  } else {
    chartPaginas.data.labels = labels;
    chartPaginas.data.datasets[0].data = valores;
    chartPaginas.update();
  }
}

// --- Cargar datos desde el servidor ---
async function loadResumenGeneral() {
  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo: "count_totales" })
  });
  const data = await res.json();
  updateResumenGeneral(data[0]);
}

async function loadResumenClientes() {
  const clientes = ["ANDE", "DNCP", "ESSAP", "SENAVE", "MEC", "DNIT"];
  const resultados = [];
  for (const c of clientes) {
    const res = await fetch("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "count_cliente", cliente: c })
    });
    const data = await res.json();
    resultados.push({ cliente: c, ...data[0] });
  }
  updateResumenClientes(resultados);
}

async function loadGraficoPaginas() {
  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo: "paginas_por_cliente" })
  });
  const data = await res.json();
  updateGraficoPaginas(data);
}

// --- Cargar catálogos dinámicos ---
async function loadCatalogos() {
  try {
    const res = await fetch("/api/query", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo: "catalogos" })
    });

    const data = await res.json();
    if (!data) return;

    const formList = document.getElementById("formulariosList");
    const carpetaList = document.getElementById("carpetasList");

    formList.innerHTML = "";
    carpetaList.innerHTML = "";

    data.formularios.forEach(f => {
      const opt = document.createElement("option");
      opt.value = f;
      formList.appendChild(opt);
    });

    data.carpetas.forEach(c => {
      const opt = document.createElement("option");
      opt.value = c;
      carpetaList.appendChild(opt);
    });
  } catch (err) {
    console.error("Error cargando catálogos:", err);
  }
}

// --- Reporte de retornos por carpeta_fecha ---
async function loadRetornosPorCarpeta() {
  const cliente = document.getElementById("clienteFiltro").value;
  const formulario = document.getElementById("formularioFiltro").value;
  const carpeta_fecha = document.getElementById("fechaFiltro").value;

  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tipo: "retornos_por_carpeta",
      params: { cliente, formulario, carpeta_fecha }
    })
  });

  const data = await res.json();
  renderRetornosPorCarpeta(data);
}

// --- Mostrar tabla de retornos ---
function renderRetornosPorCarpeta(data) {
  const cont = document.getElementById("resultadoRetornos");
  if (!cont) return;

  if (data.length === 0) {
    cont.innerHTML = "<p>No se encontraron registros.</p>";
    return;
  }

  let html = `
    <table class="tabla-retornos">
      <thead>
        <tr>
          <th>Cliente</th>
          <th>Formulario</th>
          <th>Carpeta Fecha</th>
          <th>Total Procesados</th>
          <th>Retornados</th>
          <th>Falta Retornar</th>
        </tr>
      </thead>
      <tbody>
  `;

  data.forEach(row => {
    html += `
      <tr>
        <td>${row.cliente}</td>
        <td>${row.formulario}</td>
        <td>${row.carpeta_fecha}</td>
        <td>${row.total_procesados}</td>
        <td class="ok">${row.retornados}</td>
        <td class="pendiente">${row.falta_retorno}</td>
      </tr>
    `;
  });

  html += "</tbody></table>";
  cont.innerHTML = html;
}

// --- Gráfico retornos ---
function updateChartRetornos(data) {
  const ctx = document.getElementById("chartRetornos").getContext("2d");
  const labels = data.map(r => r.carpeta_fecha);
  const retornados = data.map(r => parseInt(r.retornados || 0));
  const faltan = data.map(r => parseInt(r.falta_retorno || 0));

  const dataset = {
    labels,
    datasets: [
      {
        label: "Retornados",
        data: retornados,
        backgroundColor: "#4caf50"
      },
      {
        label: "Faltan",
        data: faltan,
        backgroundColor: "#f44336"
      }
    ]
  };

  if (!chartRetornos) {
    chartRetornos = new Chart(ctx, {
      type: "bar",
      data: dataset,
      options: {
        responsive: true,
        plugins: { legend: { position: "bottom" } },
        scales: {
          x: { title: { display: true, text: "Carpeta Fecha" } },
          y: { beginAtZero: true, title: { display: true, text: "Cantidad" } }
        }
      }
    });
  } else {
    chartRetornos.data = dataset;
    chartRetornos.update();
  }
}


// --- Inicialización ---
document.getElementById("btnBuscarRetornos")?.addEventListener("click", loadRetornosPorCarpeta);
loadCatalogos();
loadResumenGeneral();
loadResumenClientes();
loadGraficoPaginas();

setInterval(() => {
  loadResumenGeneral();
  loadResumenClientes();
  loadGraficoPaginas();
}, 20000);

// --- Paginación de tabla ---
let currentPage = 1;
const rowsPerPage = 10;
let lastQueryData = [];

function renderTablePage(page) {
  const tbody = document.querySelector("#tablaResultados tbody");
  const start = (page - 1) * rowsPerPage;
  const end = start + rowsPerPage;
  const pageData = lastQueryData.slice(start, end);

  tbody.innerHTML = pageData
    .map(
      row => `
    <tr>
      <td>${row.id}</td>
      <td>${row.raiz}</td>
      <td>${row.nombrerenombrado}</td>
      <td>${row.retornado}</td>
      <td>${row.roto}</td>
      <td>${row.uuid_pdf || ""}</td>
      <td>${row.carpeta_fecha || ""}</td>
      <td>${row.formulario || ""}</td>
      <td>${row.paginas || ""}</td>
    </tr>`
    )
    .join("");

  document.getElementById("pageInfo").textContent = `Página ${page} de ${Math.ceil(
    lastQueryData.length / rowsPerPage
  )}`;
}

// --- Consultas personalizadas ---
document.getElementById("consultaForm").addEventListener("submit", async e => {
  e.preventDefault();
  currentPage = 1;

  const cliente = document.getElementById("clienteSelect").value;
  const retornado = document.getElementById("retornadoSelect").value;
  const roto = document.getElementById("rotoSelect").value;
  const formulario = document.getElementById("formularioInput").value.trim();
  const nombrerenombrado = document.getElementById("nombrerenombradoInput").value.trim();
  const uuid = document.getElementById("uuidInput").value.trim();
  const carpeta_fecha = document.getElementById("carpetaFechaInput").value.trim();

  let query = `SELECT * FROM control_procesados.archivos WHERE 1=1`;
  const params = [];

  if (cliente) {
    params.push(cliente);
    query += ` AND raiz=$${params.length}`;
  }
  if (retornado) {
    params.push(retornado === "true");
    query += ` AND retornado=$${params.length}`;
  }
  if (roto) {
    params.push(roto === "true");
    query += ` AND roto=$${params.length}`;
  }
  if (formulario) {
    params.push(`%${formulario}%`);
    query += ` AND formulario ILIKE $${params.length}`;
  }
  if (nombrerenombrado) {
    params.push(`%${nombrerenombrado}%`);
    query += ` AND nombrerenombrado ILIKE $${params.length}`;
  }
  if (uuid) {
    params.push(`%${uuid}%`);
    query += ` AND uuid_pdf ILIKE $${params.length}`;
  }
  if (carpeta_fecha) {
    params.push(`%${carpeta_fecha}%`);
    query += ` AND carpeta_fecha ILIKE $${params.length}`;
  }

  const res = await fetch("/api/query", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tipo: "custom", query, params })
  });

  lastQueryData = await res.json();
  renderTablePage(currentPage);
});

// --- Navegación de páginas ---
document.getElementById("prevPage").addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    renderTablePage(currentPage);
  }
});

document.getElementById("nextPage").addEventListener("click", () => {
  if (currentPage < Math.ceil(lastQueryData.length / rowsPerPage)) {
    currentPage++;
    renderTablePage(currentPage);
  }
});
