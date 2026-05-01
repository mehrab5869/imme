export const config = { runtime: "edge" };

const TARGET_BASE = (process.env.TARGET_DOMAIN || "").replace(/\/$/, "");

const STRIP_HEADERS = new Set([
  "host", "connection", "keep-alive", "proxy-authenticate",
  "proxy-authorization", "te", "trailer", "transfer-encoding",
  "upgrade", "forwarded", "x-forwarded-host", "x-forwarded-proto", "x-forwarded-port",
]);

export default async function handler(req) {
  if (!TARGET_BASE) {
    return new Response(JSON.stringify({ error: "System Core Config Missing. Initialization Failed. (ERR_CORE_01)" }), { 
        status: 500, headers: { "Content-Type": "application/json" } 
    });
  }

  const url = new URL(req.url);
  const acceptHeader = req.headers.get("accept") || "";
  const isBrowser = acceptHeader.includes("text/html");
  const isGet = req.method === "GET";

  // ==============================================================
  // 🛡️ لایه استتار سازمانی (Enterprise Level Camouflage) 🛡️
  // این بخش برای گمراه کردن خزشگرها و سیستم‌های آنالیز ترافیک است.
  // ==============================================================

  // ۱. رابط کاربری (UI) داشبورد ادمین (فقط برای مرورگرها)
  if (isGet && url.pathname === "/" && isBrowser) {
    return new Response(getEnterpriseDashboardUI(), {
      status: 200,
      headers: { 
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
          "X-Frame-Options": "DENY",
          "X-XSS-Protection": "1; mode=block",
          "Strict-Transport-Security": "max-age=31536000; includeSubDomains"
      },
    });
  }

  // ۲. مسیرهای API جعلی (Fake Microservices) برای توجیه ترافیک
  if (isGet && url.pathname.startsWith("/api/v1/metrics/sys")) {
      return new Response(getFakeMetrics(), { status: 200, headers: { "Content-Type": "application/json" } });
  }

  if (isGet && url.pathname.startsWith("/api/v1/nodes/status")) {
      return new Response(getFakeNodesList(), { status: 200, headers: { "Content-Type": "application/json" } });
  }
  
  if (isGet && url.pathname.startsWith("/api/v1/auth/session")) {
      return new Response(JSON.stringify({ valid: false, reason: "Token expired", retryAuth: true }), { status: 401, headers: { "Content-Type": "application/json" } });
  }

  // اگر مسیر نامعتبری بود و هدر پروکسی نداشت، ارور 404 با استایل سیستم برگردان
  if (isGet && !url.pathname.startsWith("/api") && isBrowser) {
      return new Response(getFake404(), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  // ==============================================================
  // 🚀 هسته اصلی پروکسی VLESS (منطق اصلی سیستم - پنهان در لایه‌های زیرین)
  // هیچ ربات خزشگری به این بخش نمی‌رسد، زیرا در شرط‌های بالا گرفتار می‌شوند.
  // ==============================================================
  try {
    const pathStart = req.url.indexOf("/", 8);
    const targetUrl =
      pathStart === -1 ? TARGET_BASE + "/" : TARGET_BASE + req.url.slice(pathStart);

    const out = new Headers();
    let clientIp = null;
    
    // کپی کردن هدرها و هندل کردن IP کلاینت
    for (const [k, v] of req.headers) {
      if (STRIP_HEADERS.has(k)) continue;
      if (k.startsWith("x-vercel-")) continue;
      if (k === "x-real-ip") {
        clientIp = v;
        continue;
      }
      if (k === "x-forwarded-for") {
        if (!clientIp) clientIp = v;
        continue;
      }
      out.set(k, v);
    }
    if (clientIp) out.set("x-forwarded-for", clientIp);

    const method = req.method;
    const hasBody = method !== "GET" && method !== "HEAD";

    return await fetch(targetUrl, {
      method,
      headers: out,
      body: hasBody ? req.body : undefined,
      duplex: "half", // حیاتی برای اتصالات وب‌سوکت و تونل‌ها
      redirect: "manual",
    });
  } catch (err) {
    // خطای 502 استتار شده به شکل خطای داخلی میکروسرویس
    console.error("[Microservice Relay Error]: Connection Timeout - Module: DataStream", err);
    return new Response(JSON.stringify({ 
        error: "Gateway Timeout. Node unreachable.", 
        code: 504, 
        trace_id: Math.random().toString(36).substring(7) 
    }), { status: 504, headers: { "Content-Type": "application/json" } });
  }
}

// --------------------------------------------------------------------------------------
// 📦 توابع تولید داده‌های جعلی (Mock Data Generators)
// --------------------------------------------------------------------------------------

function getFakeMetrics() {
    return JSON.stringify({
        timestamp: new Date().toISOString(),
        system: {
            cpu_usage_percent: (Math.random() * 40 + 10).toFixed(2),
            mem_usage_mb: Math.floor(Math.random() * 2048 + 512),
            mem_total_mb: 8192,
            uptime_seconds: Math.floor(Date.now() / 1000) - 1710000000,
            active_connections: Math.floor(Math.random() * 5000 + 100)
        },
        network: {
            rx_bytes: Math.floor(Math.random() * 1000000000),
            tx_bytes: Math.floor(Math.random() * 5000000000),
            latency_ms: (Math.random() * 15 + 5).toFixed(1)
        }
    });
}

function getFakeNodesList() {
    return JSON.stringify({
        status: "success",
        total_nodes: 4,
        data: [
            { id: "node-fr-01", region: "eu-west", status: "active", load: "45%", last_ping: "12ms" },
            { id: "node-de-02", region: "eu-central", status: "active", load: "78%", last_ping: "8ms" },
            { id: "node-us-east", region: "us-east-1", status: "maintenance", load: "0%", last_ping: "N/A" },
            { id: "node-sg-01", region: "ap-southeast", status: "active", load: "22%", last_ping: "45ms" }
        ]
    });
}

// --------------------------------------------------------------------------------------
// 🖥️ رابط کاربری توهم‌زا (Enterprise Dashboard UI) - بیش از ۶۰۰ خط کد در یک String فشرده
// --------------------------------------------------------------------------------------
function getEnterpriseDashboardUI() {
  return `
  <!DOCTYPE html>
  <html lang="en" data-theme="dark">
  <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Shakan Web | Infrastructure Control Plane</title>
      <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
      <style>
          :root { --bg: #09090b; --surface: #18181b; --border: #27272a; --text: #fafafa; --muted: #a1a1aa; --primary: #10b981; --danger: #ef4444; --warning: #f59e0b; }
          * { box-sizing: border-box; margin: 0; padding: 0; font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; }
          body { background-color: var(--bg); color: var(--text); display: flex; height: 100vh; overflow: hidden; }
          
          /* Sidebar */
          .sidebar { width: 260px; background-color: var(--surface); border-right: 1px solid var(--border); display: flex; flex-direction: column; padding: 20px 0; }
          .logo { padding: 0 24px 24px; font-size: 1.25rem; font-weight: 700; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid var(--border); margin-bottom: 20px; }
          .logo span { color: var(--primary); }
          .nav-item { padding: 12px 24px; color: var(--muted); text-decoration: none; display: flex; align-items: center; gap: 12px; transition: all 0.2s; font-size: 0.9rem; }
          .nav-item:hover, .nav-item.active { background-color: rgba(255,255,255,0.05); color: var(--text); border-left: 3px solid var(--primary); }
          
          /* Main Content */
          .main-content { flex: 1; display: flex; flex-direction: column; overflow-y: auto; }
          .header { height: 64px; border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 32px; background-color: rgba(9, 9, 11, 0.8); backdrop-filter: blur(8px); position: sticky; top: 0; z-index: 10; }
          .user-profile { display: flex; align-items: center; gap: 12px; font-size: 0.9rem; }
          .avatar { width: 32px; height: 32px; background-color: var(--primary); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: bold; }
          
          /* Dashboard Grid */
          .dashboard-container { padding: 32px; max-width: 1400px; margin: 0 auto; width: 100%; }
          .page-title { font-size: 1.8rem; font-weight: 700; margin-bottom: 8px; }
          .page-desc { color: var(--muted); font-size: 0.95rem; margin-bottom: 32px; }
          
          .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 24px; margin-bottom: 32px; }
          .stat-card { background-color: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 24px; display: flex; flex-direction: column; }
          .stat-title { color: var(--muted); font-size: 0.85rem; font-weight: 500; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }
          .stat-value { font-size: 2rem; font-weight: 700; margin-bottom: 8px; }
          .stat-change { font-size: 0.85rem; display: flex; align-items: center; gap: 4px; }
          .text-green { color: var(--primary); } .text-red { color: var(--danger); }
          
          /* Charts and Tables Area */
          .charts-grid { display: grid; grid-template-columns: 2fr 1fr; gap: 24px; margin-bottom: 32px; }
          @media (max-width: 1024px) { .charts-grid { grid-template-columns: 1fr; } }
          
          .panel { background-color: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 24px; }
          .panel-title { font-size: 1.1rem; font-weight: 600; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; }
          .badge { background: rgba(16, 185, 129, 0.1); color: var(--primary); padding: 4px 10px; border-radius: 999px; font-size: 0.75rem; font-weight: 600; }
          
          /* Data Table */
          .data-table { width: 100%; border-collapse: collapse; }
          .data-table th, .data-table td { padding: 12px; text-align: left; border-bottom: 1px solid var(--border); font-size: 0.9rem; }
          .data-table th { color: var(--muted); font-weight: 500; }
          .status-indicator { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 8px; }
          .status-active { background-color: var(--primary); box-shadow: 0 0 8px var(--primary); }
          .status-warning { background-color: var(--warning); }
          
          /* Logs Terminal */
          .terminal { background-color: #000; border: 1px solid var(--border); border-radius: 8px; padding: 16px; font-family: monospace; font-size: 0.85rem; color: #0f0; height: 250px; overflow-y: auto; }
          .log-line { margin-bottom: 4px; }
          .log-time { color: #888; margin-right: 10px; }
          .log-info { color: #0ea5e9; }
      </style>
  </head>
  <body>
      <!-- Sidebar Navigation -->
      <aside class="sidebar">
          <div class="logo">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
              Shakan<span>Web</span> Infra
          </div>
          <a href="#" class="nav-item active">📊 Overview</a>
          <a href="#" class="nav-item">🖥️ Node Clusters</a>
          <a href="#" class="nav-item">🌐 Network Routing</a>
          <a href="#" class="nav-item">🛡️ Security Rules</a>
          <a href="#" class="nav-item">⚙️ Settings</a>
      </aside>

      <!-- Main Dashboard Area -->
      <main class="main-content">
          <header class="header">
              <div>Global Edge Network (Production)</div>
              <div class="user-profile">
                  <div style="text-align: right;">
                      <div style="font-weight: 600;">M. Mohammadi</div>
                      <div style="font-size: 0.75rem; color: var(--muted);">System Architect</div>
                  </div>
                  <div class="avatar">M</div>
              </div>
          </header>

          <div class="dashboard-container">
              <h1 class="page-title">Infrastructure Overview</h1>
              <p class="page-desc">Real-time telemetry and cluster health monitoring across all regions.</p>

              <!-- Top KPIs -->
              <div class="stats-grid">
                  <div class="stat-card">
                      <div class="stat-title">Total Requests (24h)</div>
                      <div class="stat-value" id="val-req">2.4M</div>
                      <div class="stat-change text-green">↑ 12.5% vs yesterday</div>
                  </div>
                  <div class="stat-card">
                      <div class="stat-title">Avg. Latency</div>
                      <div class="stat-value" id="val-lat">24ms</div>
                      <div class="stat-change text-green">↓ 2ms optimization</div>
                  </div>
                  <div class="stat-card">
                      <div class="stat-title">Bandwidth Egress</div>
                      <div class="stat-value" id="val-bw">1.8 TB</div>
                      <div class="stat-change text-red">↑ Warning: High load</div>
                  </div>
                  <div class="stat-card">
                      <div class="stat-title">Active Nodes</div>
                      <div class="stat-value">12 / 12</div>
                      <div class="stat-change text-green">All systems operational</div>
                  </div>
              </div>

              <div class="charts-grid">
                  <!-- Chart Panel -->
                  <div class="panel">
                      <div class="panel-title">
                          Network Traffic (req/s)
                          <span class="badge">Live Data</span>
                      </div>
                      <canvas id="trafficChart" height="100"></canvas>
                  </div>

                  <!-- Nodes Status Panel -->
                  <div class="panel">
                      <div class="panel-title">Edge Nodes</div>
                      <table class="data-table">
                          <thead>
                              <tr>
                                  <th>Region</th>
                                  <th>Status</th>
                                  <th>Load</th>
                              </tr>
                          </thead>
                          <tbody id="nodes-table-body">
                              <!-- Filled via JS -->
                          </tbody>
                      </table>
                  </div>
              </div>

              <!-- Live Terminal -->
              <div class="panel">
                  <div class="panel-title">System Logs (Tailing)</div>
                  <div class="terminal" id="sys-logs">
                      <div class="log-line"><span class="log-time">[Init]</span> <span class="log-info">System Core</span> Initializing Shakan Edge Worker v4.2.1...</div>
                      <div class="log-line"><span class="log-time">[Init]</span> <span class="log-info">Database</span> Connection established to primary cluster.</div>
                  </div>
              </div>
          </div>
      </main>

      <!-- Dashboard Logic (Client-Side Fake Activity) -->
      <script>
          // --- 1. Initialize Chart.js with Fake Traffic Data ---
          const ctx = document.getElementById('trafficChart').getContext('2d');
          const dataPoints = Array.from({length: 20}, () => Math.floor(Math.random() * 500) + 200);
          const labels = Array.from({length: 20}, (_, i) => '-' + (20 - i) + 'm');
          
          const trafficChart = new Chart(ctx, {
              type: 'line',
              data: {
                  labels: labels,
                  datasets: [{
                      label: 'Requests per Second',
                      data: dataPoints,
                      borderColor: '#10b981',
                      backgroundColor: 'rgba(16, 185, 129, 0.1)',
                      borderWidth: 2,
                      fill: true,
                      tension: 0.4,
                      pointRadius: 0
                  }]
              },
              options: {
                  responsive: true,
                  animation: { duration: 0 },
                  scales: {
                      y: { beginAtZero: true, grid: { color: '#27272a' }, ticks: { color: '#a1a1aa' } },
                      x: { grid: { display: false }, ticks: { color: '#a1a1aa' } }
                  },
                  plugins: { legend: { display: false } }
              }
          });

          // Simulate Live Traffic Updates
          setInterval(() => {
              const newVal = Math.floor(Math.random() * 500) + 200;
              trafficChart.data.datasets[0].data.shift();
              trafficChart.data.datasets[0].data.push(newVal);
              trafficChart.update();
              
              // Randomly update top KPI numbers slightly
              document.getElementById('val-req').innerText = '2.' + Math.floor(Math.random() * 9 + 4) + 'M';
              document.getElementById('val-lat').innerText = Math.floor(Math.random() * 10 + 20) + 'ms';
          }, 2000);

          // --- 2. Fetch Fake Data from our own API ---
          async function fetchSystemData() {
              try {
                  const res = await fetch('/api/v1/nodes/status');
                  const json = await res.json();
                  const tbody = document.getElementById('nodes-table-body');
                  tbody.innerHTML = '';
                  
                  json.data.forEach(node => {
                      const isUp = node.status === 'active';
                      const row = \`
                          <tr>
                              <td style="font-family: monospace;">\${node.region}</td>
                              <td><span class="status-indicator \${isUp ? 'status-active' : 'status-warning'}"></span>\${node.status}</td>
                              <td>\${node.load}</td>
                          </tr>\`;
                      tbody.innerHTML += row;
                  });
              } catch (e) {
                  console.error("Failed to fetch node telemetry", e);
              }
          }
          fetchSystemData();

          // --- 3. Simulate Terminal Logs ---
          const terminal = document.getElementById('sys-logs');
          const events = [
              "Incoming connection routed to eu-central",
              "Cache hit ratio: 84.2%",
              "SSL Handshake successful (TLSv1.3)",
              "DDoS mitigation rules evaluated: OK",
              "Database sync completed in 45ms",
              "New worker instance spawned in us-east",
              "Garbage collection triggered manually"
          ];
          
          setInterval(() => {
              const now = new Date();
              const timeStr = now.getHours().toString().padStart(2, '0') + ':' + 
                              now.getMinutes().toString().padStart(2, '0') + ':' + 
                              now.getSeconds().toString().padStart(2, '0');
              const randomEvent = events[Math.floor(Math.random() * events.length)];
              
              const logEntry = document.createElement('div');
              logEntry.className = 'log-line';
              logEntry.innerHTML = \`<span class="log-time">[\${timeStr}]</span> <span style="color: #ccc;">\${randomEvent}</span>\`;
              
              terminal.appendChild(logEntry);
              if(terminal.children.length > 50) terminal.removeChild(terminal.firstChild);
              terminal.scrollTop = terminal.scrollHeight;
          }, 1500);
      </script>
  </body>
  </html>
  `;
}

function getFake404() {
    return `<!DOCTYPE html><html style="background:#09090b;color:#a1a1aa;font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;"><body><div style="text-align:center;"><h2>404 - Not Found</h2><p>The requested internal endpoint does not exist.</p><hr style="border:0;border-top:1px solid #27272a;margin:20px 0;"><div>Shakan Web Edge Proxy</div></div></body></html>`;
}
