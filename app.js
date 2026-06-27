// SWACHH PATH - Raipur-Bhilai Heavy Vehicle Dust Mitigation Dashboard Logic
// Real-time telemetry simulation and Canvas mapping

// 1. Initial State & Configuration
const activeTrucksCount = 842;
const totalPilotFleet = 1200;
let baselineAQI = 295; // Initial high AQI before optimizations
let currentAQI = 112;  // Reduced average AQI with S-AMTS deployment
let totalDustPrevented = 142.85; // Tons
let complianceRate = 92.4; // %

// Hotspots along the Raipur-Bhilai NH-53 Corridor (x: 0 to 100% of canvas width)
const hotspots = [
    { name: "Siltara Industrial Area", xPct: 0.1, yPct: 0.2, type: "Loading Hub", aqi: 135, radius: 25 },
    { name: "Tatibandh Junction", xPct: 0.25, yPct: 0.5, type: "Hotspot", aqi: 124, radius: 20 },
    { name: "Kumhari Toll Plaza", xPct: 0.45, yPct: 0.5, type: "Toll Gate", aqi: 108, radius: 18 },
    { name: "Charoda Industrial Zone", xPct: 0.65, yPct: 0.5, type: "Hotspot", aqi: 116, radius: 22 },
    { name: "Bhilai Steel Plant (BSP)", xPct: 0.85, yPct: 0.75, type: "Steel Plant", aqi: 142, radius: 30 },
    { name: "Nehru Nagar (Durg)", xPct: 0.9, yPct: 0.45, type: "Urban Center", aqi: 95, radius: 15 }
];

// Cargo Materials & Base Dust Emission Factors
const cargoTypes = [
    { name: "Coal Washery Reject", emissionFactor: 8.5 },
    { name: "Granulated Blast Furnace Slag", emissionFactor: 9.2 },
    { name: "Fly Ash", emissionFactor: 12.0 },
    { name: "Iron Ore Fines", emissionFactor: 10.5 },
    { name: "River Sand / Gravel", emissionFactor: 6.0 }
];

// Transporters
const transporters = [
    "Raipur Goods Transport Corp",
    "Chhattisgarh Logistics Ltd",
    "Durg Goods Carrier Union",
    "BSP In-house Fleet",
    "Shree Cement Logistics",
    "Mahanadi Mineral Transport"
];

// Mitigation Technologies & Outflow Reduction Percentages
const mitigations = [
    { name: "S-AMTS Only", reduction: 0.85, badgeClass: "badge tarping" },
    { name: "S-AMTS + ACS-CD", reduction: 0.92, badgeClass: "badge shroud" },
    { name: "S-AMTS + ACS-CD + TSG-TL", reduction: 0.98, badgeClass: "badge seal" },
    { name: "None (Control Truck)", reduction: 0.00, badgeClass: "badge uncovered" }
];

// 2. Pre-generate Fleet Cohort
let fleetRegistry = [];
const rtoRaipur = "CG-04";
const rtoDurg = "CG-07";

function generateFleet() {
    fleetRegistry = [];
    // Generate 60 visible trucks in the dashboard view representing the 1200 fleet
    for (let i = 0; i < 60; i++) {
        const isRaipur = Math.random() > 0.5;
        const prefix = isRaipur ? rtoRaipur : rtoDurg;
        const alphabet = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + String.fromCharCode(65 + Math.floor(Math.random() * 26));
        const num = Math.floor(1000 + Math.random() * 9000);
        const vehicleId = `${prefix}-${alphabet}-${num}`;

        const transporter = transporters[Math.floor(Math.random() * transporters.length)];
        const cargo = cargoTypes[Math.floor(Math.random() * cargoTypes.length)];
        
        // Distribution of technologies in pilot cohort:
        // ~60% have full cover, 25% have partial, 10% have tarp only, 5% are control trucks
        const rand = Math.random();
        let techIndex = 0;
        if (rand > 0.95) techIndex = 3; // None (Control)
        else if (rand > 0.85) techIndex = 0; // S-AMTS
        else if (rand > 0.6) techIndex = 1; // S-AMTS + ACS-CD
        else techIndex = 2; // Full cover (S-AMTS + ACS-CD + TSG-TL)

        const tech = mitigations[techIndex];
        
        // Tarp status (Control is uncovered, others are covered unless there is an override/incident)
        let tarpStatus = techIndex !== 3;
        if (techIndex !== 3 && Math.random() > 0.97) {
            // Simulated sensor error / override: tarp cover is off!
            tarpStatus = false;
        }

        const speed = Math.floor(35 + Math.random() * 30); // 35-65 km/h
        const currentLocIdx = Math.floor(Math.random() * hotspots.length);
        const lastHotspot = hotspots[currentLocIdx].name;

        // Calculate Dust Outflow (PM) = f(Speed, Cargo, Reduction Tech)
        let baseOutflow = cargo.emissionFactor * (speed / 45);
        let actualOutflow = baseOutflow;
        if (tarpStatus) {
            actualOutflow = baseOutflow * (1 - tech.reduction);
        }
        // round to 1 decimal place
        actualOutflow = Math.round(actualOutflow * 10) / 10;

        // Position on NH-53 (for canvas animation)
        // Let's set initial position and movement direction
        const direction = Math.random() > 0.5 ? 1 : -1;
        const currentX = hotspots[currentLocIdx].xPct + (Math.random() * 0.1 - 0.05);

        fleetRegistry.push({
            id: vehicleId,
            transporter: transporter,
            cargo: cargo.name,
            techName: tech.name,
            badgeClass: tech.badgeClass,
            tarpStatus: tarpStatus,
            outflow: actualOutflow,
            speed: speed,
            lastHotspot: lastHotspot,
            x: currentX,
            y: 0.5 + (Math.random() * 0.04 - 0.02), // offset slightly from center road line
            direction: direction,
            particles: []
        });
    }
}

// 3. Render Table
let currentFilter = 'all';

function renderFleetTable() {
    const tableBody = document.getElementById("fleetTableBody");
    const searchQuery = document.getElementById("truckSearch").value.toLowerCase();
    tableBody.innerHTML = "";

    const filteredList = fleetRegistry.filter(truck => {
        // Search filter
        if (searchQuery && !truck.id.toLowerCase().includes(searchQuery)) return false;

        // Status filters
        if (currentFilter === 'covered' && !truck.tarpStatus) return false;
        if (currentFilter === 'uncovered' && truck.tarpStatus) return false;
        if (currentFilter === 'high-outflow' && truck.outflow < 4.0) return false;

        return true;
    });

    if (filteredList.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--text-secondary); padding: 24px;">No vehicles match the selected criteria.</td></tr>`;
        return;
    }

    filteredList.forEach(truck => {
        const tr = document.createElement("tr");

        // Outflow bar calculation
        const outflowMax = 12.0;
        const outflowPct = Math.min((truck.outflow / outflowMax) * 100, 100);
        let barColor = "var(--success)";
        if (truck.outflow > 7.0) barColor = "var(--danger)";
        else if (truck.outflow > 3.0) barColor = "var(--warning)";

        tr.innerHTML = `
            <td style="font-weight: 600; color: var(--accent);">${truck.id}</td>
            <td>${truck.transporter}</td>
            <td><i class="fa-solid fa-industry" style="font-size: 11px; margin-right: 6px; color: var(--text-secondary);"></i>${truck.cargo}</td>
            <td><span class="${truck.badgeClass}">${truck.techName}</span></td>
            <td>
                <span class="badge ${truck.tarpStatus ? 'covered' : 'uncovered'}">
                    <i class="fa-solid ${truck.tarpStatus ? 'fa-circle-check' : 'fa-circle-xmark'}"></i>
                    ${truck.tarpStatus ? 'COVERED' : 'UNCOVERED'}
                </span>
            </td>
            <td>
                <div class="outflow-cell">
                    <div class="outflow-bar">
                        <div class="outflow-bar-fill" style="width: ${outflowPct}%; background-color: ${barColor};"></div>
                    </div>
                    <span class="outflow-val" style="color: ${barColor};">${truck.outflow}</span>
                </div>
            </td>
            <td>${truck.speed} km/h</td>
            <td>${truck.lastHotspot}</td>
        `;
        tableBody.appendChild(tr);
    });
}

function filterFleet(filterType, element) {
    currentFilter = filterType;
    
    // Update active button styles
    const buttons = document.querySelectorAll(".filter-buttons .filter-btn");
    buttons.forEach(btn => btn.classList.remove("active"));
    
    // Find matching button
    if (element) {
        element.classList.add("active");
    }
    
    renderFleetTable();
}

// Search interaction
document.getElementById("truckSearch").addEventListener("input", renderFleetTable);

// 4. Incident Generator
const incidentLogs = [
    { type: "success", text: "Truck CG-04-ZD-3829 deployed S-AMTS automated cover at Mandhar Loading Terminal." },
    { type: "warning", text: "High turbulence detected at Kumhari Bridge. Active cab deflectors compensating." },
    { type: "alert", text: "Truck CG-07-C-1988 Tailgate Unlocked alert! Fine Coal Dust outflow indices spiked to 11.2 PM." },
    { type: "success", text: "Smart geofence boundary crossed. Vehicle CG-07-AD-5480 confirmed fully closed." },
    { type: "alert", text: "Manual override detected on CG-04-JD-1294 (Siltara road). Cargo uncovered while traveling at 58km/h." },
    { type: "warning", text: "Rear PM sensor connection warning on vehicle CG-04-FA-4029. Re-initializing telemetry." },
    { type: "success", text: "Bhilai Steel Plant terminal outbound scan: 98% tarp cover verified on 24 heavy carriers." }
];

const incidentEl = document.getElementById("incidentsList");
let activeAlertCount = 2;

function addIncident(type, text) {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const item = document.createElement("div");
    item.className = "incident-item";
    
    let iconClass = "fa-circle-check";
    if (type === "warning") iconClass = "fa-triangle-exclamation";
    else if (type === "alert") iconClass = "fa-circle-xmark";

    item.innerHTML = `
        <div class="incident-icon ${type}">
            <i class="fa-solid ${iconClass}"></i>
        </div>
        <div class="incident-content">
            <div class="incident-title" style="color: ${type === 'alert' ? 'var(--danger)' : type === 'warning' ? 'var(--warning)' : 'var(--success)'}">
                ${type.toUpperCase()}: ${type === 'alert' ? 'Containment Violation' : type === 'warning' ? 'System Warning' : 'Deployment Status'}
            </div>
            <div class="incident-desc">${text}</div>
            <div class="incident-meta">
                <span><i class="fa-regular fa-clock"></i> ${time}</span>
                <span><i class="fa-solid fa-wifi"></i> IoT Live Link</span>
            </div>
        </div>
    `;

    incidentEl.insertBefore(item, incidentEl.firstChild);
    
    // Maintain max 8 incidents
    if (incidentEl.children.length > 8) {
        incidentEl.removeChild(incidentEl.lastChild);
    }

    if (type === "alert") {
        activeAlertCount++;
        document.getElementById("activeAlertsCount").textContent = `${activeAlertCount} Active`;
        document.getElementById("activeAlertsCount").style.background = "var(--danger-glow)";
        document.getElementById("activeAlertsCount").style.color = "var(--danger)";
    }
}

// Initial incidents
function initIncidents() {
    incidentEl.innerHTML = "";
    addIncident("success", "S-AMTS automated system check passed for all 1,200 fleet modules.");
    addIncident("warning", "High crosswind velocities reported on Kumhari Stretch - caution flag issued.");
    addIncident("alert", "Vehicle CG-04-ZD-4321 speed 62 km/h with UNCOVERED cargo. Dust level HIGH.");
    addIncident("success", "Automated warning sent to transporter Raipur Goods Transport Corp.");
}

// Periodically inject simulated incident alerts
setInterval(() => {
    const isIncident = Math.random() > 0.4;
    if (isIncident) {
        const templates = [
            { type: "success", text: "Truck " + randomTruckId() + " successfully completed tarping sequence at Bhilai Out-Gate." },
            { type: "warning", text: "Minor sensor jitter on Tailgate Bulb Seal sensor of vehicle " + randomTruckId() + "." },
            { type: "alert", text: "Uncovered truck " + randomTruckId() + " (Control Group) detected moving at " + Math.floor(40 + Math.random()*25) + " km/h on NH-53. Heavy PM dust plume." },
            { type: "success", text: "Automatic air misting sprinklers activated at Siltara toll plaza corridor." }
        ];
        const choice = templates[Math.floor(Math.random() * templates.length)];
        addIncident(choice.type, choice.text);
    }
}, 7000);

function randomTruckId() {
    const randTruck = fleetRegistry[Math.floor(Math.random() * fleetRegistry.length)];
    return randTruck ? randTruck.id : "CG-04-ZD-9999";
}

// 5. Canvas Animation Map
const canvas = document.getElementById("mapCanvas");
const ctx = canvas.getContext("2d");

let showSensors = true;
let showTrucks = true;

document.getElementById("btnToggleSensors").addEventListener("click", function() {
    showSensors = !showSensors;
    this.classList.toggle("active");
});

document.getElementById("btnToggleTrucks").addEventListener("click", function() {
    showTrucks = !showTrucks;
    this.classList.toggle("active");
});

function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
}

window.addEventListener("resize", resizeCanvas);
resizeCanvas();

// Particle System for Uncovered Dust Outflow
class DustParticle {
    constructor(x, y, vx, vy) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.alpha = 1.0;
        this.size = Math.random() * 3 + 1;
        this.decay = Math.random() * 0.03 + 0.01;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.alpha -= this.decay;
    }

    draw(c) {
        c.save();
        c.globalAlpha = this.alpha;
        c.fillStyle = "rgba(163, 140, 117, 0.4)"; // Dust color
        c.beginPath();
        c.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        c.fill();
        c.restore();
    }
}

// Main Map Animation Loop
let frameCount = 0;
function animateMap() {
    frameCount++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 1. Draw Grid Background (sleek UI style)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.02)";
    ctx.lineWidth = 1;
    const gridSpacing = 40;
    for (let x = 0; x < canvas.width; x += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += gridSpacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }

    // 2. Draw NH-53 Highway Line (Central Corridor)
    const roadY = canvas.height * 0.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
    ctx.lineWidth = 14;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(30, roadY);
    ctx.lineTo(canvas.width - 30, roadY);
    ctx.stroke();

    // Center divider dash
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(35, roadY);
    ctx.lineTo(canvas.width - 35, roadY);
    ctx.stroke();
    ctx.setLineDash([]); // Reset dash

    // Draw Connector Road from industrial areas
    ctx.strokeStyle = "rgba(255, 255, 255, 0.04)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    // Siltara road coming from top left
    ctx.moveTo(canvas.width * 0.1, canvas.height * 0.2);
    ctx.lineTo(canvas.width * 0.25, roadY);
    // BSP road coming from bottom right
    ctx.moveTo(canvas.width * 0.85, canvas.height * 0.75);
    ctx.lineTo(canvas.width * 0.75, roadY);
    ctx.stroke();

    // Labels
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.font = "italic 10px Outfit";
    ctx.fillText("NH-53 CORRIDOR (TO DURG/RAJNANDGAON)", canvas.width - 240, roadY + 20);
    ctx.fillText("NH-53 (TO RAIPUR CITY / TATIBANDH)", 40, roadY - 14);

    // 3. Draw Hotspots / Sensors
    if (showSensors) {
        hotspots.forEach(spot => {
            const sx = spot.xPct * canvas.width;
            const sy = spot.yPct * canvas.height;

            // Pulse radius calculation
            const pulseRate = 0.03;
            const pulse = 1 + 0.15 * Math.sin(frameCount * pulseRate + spot.radius);

            // Determine status color based on simulated AQI
            // Siltara/BSP have higher AQIs; Nehru Nagar is lower
            let aqiColor = "rgba(16, 185, 129, 0.15)";
            let dotColor = "var(--success)";
            if (spot.aqi > 130) {
                aqiColor = "rgba(239, 68, 68, 0.15)";
                dotColor = "var(--danger)";
            } else if (spot.aqi > 110) {
                aqiColor = "rgba(245, 158, 11, 0.15)";
                dotColor = "var(--warning)";
            }

            // Glow radius
            ctx.fillStyle = aqiColor;
            ctx.beginPath();
            ctx.arc(sx, sy, spot.radius * pulse, 0, Math.PI * 2);
            ctx.fill();

            // Center Point
            ctx.fillStyle = dotColor;
            ctx.beginPath();
            ctx.arc(sx, sy, 5, 0, Math.PI * 2);
            ctx.fill();

            // Label
            ctx.fillStyle = "var(--text-primary)";
            ctx.font = "600 11px Outfit";
            ctx.textAlign = "center";
            ctx.fillText(spot.name, sx, sy - 15);

            ctx.fillStyle = "var(--text-secondary)";
            ctx.font = "500 9px Outfit";
            ctx.fillText(`AQI: ${spot.aqi} [${spot.type}]`, sx, sy - 5);
        });
    }

    // 4. Update and Draw Animated Vehicles
    if (showTrucks) {
        fleetRegistry.forEach((truck, index) => {
            // Movement along corridor
            const speedFactor = 0.0001 * (truck.speed / 50);
            truck.x += speedFactor * truck.direction;

            // Boundary wrapping
            if (truck.x > 0.95 && truck.direction === 1) {
                truck.direction = -1; // turnaround
            } else if (truck.x < 0.05 && truck.direction === -1) {
                truck.direction = 1;
            }

            // Calculate exact screen coordinates
            const tx = truck.x * canvas.width;
            let ty = roadY + (truck.y - 0.5) * 50; // spread relative to highway lane
            
            // Adjust position if coming from connecting roads
            if (truck.x < 0.25 && truck.x > 0.10 && index % 6 === 0) {
                // Siltara road interpolation
                const ratio = (truck.x - 0.10) / (0.25 - 0.10);
                const startY = canvas.height * 0.2;
                ty = startY + (roadY - startY) * ratio;
            } else if (truck.x > 0.75 && truck.x < 0.85 && index % 5 === 0) {
                // BSP road interpolation
                const ratio = (0.85 - truck.x) / (0.85 - 0.75);
                const startY = canvas.height * 0.75;
                ty = startY + (roadY - startY) * ratio;
            }

            // Dust Particle Generation: if cargo is NOT covered (or high leakage), generate dust cloud
            if (!truck.tarpStatus && frameCount % 3 === 0) {
                // Velocity opposite to truck direction
                const vx = -truck.direction * (0.8 + Math.random() * 0.5);
                const vy = (Math.random() - 0.5) * 0.5;
                truck.particles.push(new DustParticle(tx, ty, vx, vy));
            } else if (truck.tarpStatus && truck.outflow > 1.5 && frameCount % 12 === 0) {
                // Small micro leakage particles
                const vx = -truck.direction * (0.5 + Math.random() * 0.3);
                const vy = (Math.random() - 0.5) * 0.3;
                truck.particles.push(new DustParticle(tx, ty, vx, vy));
            }

            // Render particles
            truck.particles.forEach((p, pIdx) => {
                p.update();
                p.draw(ctx);
                if (p.alpha <= 0) {
                    truck.particles.splice(pIdx, 1);
                }
            });

            // Draw Truck Node
            const color = truck.tarpStatus ? "var(--success)" : "var(--danger)";
            const radius = truck.tarpStatus ? 4.5 : 5.5;

            // Glow for uncovered vehicles representing active pollution source
            if (!truck.tarpStatus) {
                ctx.shadowColor = "rgba(239, 68, 68, 0.6)";
                ctx.shadowBlur = 8;
            }

            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.arc(tx, ty, radius, 0, Math.PI * 2);
            ctx.fill();

            // Clear shadow for next draw
            ctx.shadowBlur = 0;

            // Draw speed vector tail
            ctx.strokeStyle = color;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(tx - (truck.direction * 10), ty);
            ctx.stroke();

            // Interactivity: If hovered or focused (let's display vehicle ID for first 5 trucks)
            if (index < 3) {
                ctx.fillStyle = "rgba(255, 255, 255, 0.7)";
                ctx.font = "8px monospace";
                ctx.textAlign = "center";
                ctx.fillText(truck.id, tx, ty - 8);
            }
        });
    }

    requestAnimationFrame(animateMap);
}

// 6. Chart.js Implementations
let outflowChartObj, reductionChartObj;

function initCharts() {
    // Chart 1: Outflow comparisons (Material Efficacy)
    const ctxOutflow = document.getElementById('outflowChart').getContext('2d');
    outflowChartObj = new Chart(ctxOutflow, {
        type: 'bar',
        data: {
            labels: ['Uncovered (Base)', 'S-AMTS Tarp', 'S-AMTS + ACS-CD', 'S-AMTS + Shroud + Seals'],
            datasets: [{
                label: 'Average Fine PM Outflow (mg/m³)',
                data: [10.2, 1.53, 0.81, 0.20],
                backgroundColor: [
                    'rgba(239, 68, 68, 0.65)',
                    'rgba(6, 182, 212, 0.65)',
                    'rgba(129, 140, 248, 0.65)',
                    'rgba(16, 185, 129, 0.65)'
                ],
                borderColor: [
                    'var(--danger)',
                    'var(--accent)',
                    '#818cf8',
                    'var(--success)'
                ],
                borderWidth: 1.5,
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    callbacks: {
                        label: function(context) { return `Outflow: ${context.parsed.y} mg/m³`; }
                    }
                }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: 'var(--text-secondary)', font: { family: 'Outfit' } },
                    title: { display: true, text: 'Dust Concentration (mg/m³)', color: 'var(--text-secondary)' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: 'var(--text-secondary)', font: { family: 'Outfit', size: 10 } }
                }
            }
        }
    });

    // Chart 2: Cumulative Reduction Trend Line
    const ctxReduction = document.getElementById('reductionChart').getContext('2d');
    reductionChartObj = new Chart(ctxReduction, {
        type: 'line',
        data: {
            labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6 (Current)'],
            datasets: [{
                label: 'Tons of PM Prevented',
                data: [14.2, 38.6, 64.1, 90.8, 118.2, 142.8],
                fill: true,
                backgroundColor: 'rgba(16, 185, 129, 0.1)',
                borderColor: 'var(--success)',
                borderWidth: 2.5,
                tension: 0.35,
                pointBackgroundColor: 'var(--success)',
                pointRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                y: {
                    grid: { color: 'rgba(255, 255, 255, 0.05)' },
                    ticks: { color: 'var(--text-secondary)', font: { family: 'Outfit' } },
                    title: { display: true, text: 'Cumulative Tons Prevented', color: 'var(--text-secondary)' }
                },
                x: {
                    grid: { display: false },
                    ticks: { color: 'var(--text-secondary)', font: { family: 'Outfit' } }
                }
            }
        }
    });
}

// 7. Dynamic UI Counter Updates
function startCountersSimulation() {
    // Every 3.5 seconds, update KPIs slightly to represent live inflows/outflows
    setInterval(() => {
        // Active trips fluctuate slightly
        const deltaTrips = Math.floor(Math.random() * 5) - 2;
        const currentActive = Math.max(820, Math.min(860, parseInt(document.getElementById("activeTripsVal").textContent) + deltaTrips));
        document.getElementById("activeTripsVal").textContent = currentActive;

        // Dust Prevented ticks up dynamically based on traffic flow
        // Each trip prevents approx 0.005 tons per minute
        const incrementalPrevented = Math.round((currentActive * 0.00008) * 100) / 100;
        totalDustPrevented += incrementalPrevented;
        document.getElementById("preventedVal").textContent = `${totalDustPrevented.toFixed(2)} T`;

        // Update Average Outflow Index slightly
        const randomOutflow = Math.round((17.5 + Math.random() * 1.8) * 10) / 10;
        document.getElementById("outflowVal").textContent = `${randomOutflow} PM`;

        // Compliance rate shifts slightly based on log items
        const numUncovered = fleetRegistry.filter(t => !t.tarpStatus).length;
        const calcComp = Math.round((100 - (numUncovered / fleetRegistry.length) * 100) * 10) / 10;
        document.getElementById("complianceVal").textContent = `${calcComp}%`;

        // Update random truck speed and recalculate outflow
        const randIdx = Math.floor(Math.random() * fleetRegistry.length);
        if (fleetRegistry[randIdx]) {
            const oldSpeed = fleetRegistry[randIdx].speed;
            const speedChange = Math.floor(Math.random() * 7) - 3;
            fleetRegistry[randIdx].speed = Math.max(30, Math.min(65, oldSpeed + speedChange));
            
            // Recalculate
            const cargoFactor = cargoTypes.find(c => c.name === fleetRegistry[randIdx].cargo).emissionFactor;
            let baseOutflow = cargoFactor * (fleetRegistry[randIdx].speed / 45);
            let techReduction = mitigations.find(m => m.name === fleetRegistry[randIdx].techName).reduction;
            let actualOutflow = fleetRegistry[randIdx].tarpStatus ? baseOutflow * (1 - techReduction) : baseOutflow;
            fleetRegistry[randIdx].outflow = Math.round(actualOutflow * 10) / 10;
        }

        // Periodically resolve a random uncovered truck cover back to covered (simulates warning compliance)
        const uncoveredTrucks = fleetRegistry.filter(t => !t.tarpStatus && t.techName !== "None (Control Truck)");
        if (uncoveredTrucks.length > 0 && Math.random() > 0.7) {
            const resolvedTruck = uncoveredTrucks[Math.floor(Math.random() * uncoveredTrucks.length)];
            resolvedTruck.tarpStatus = true;
            addIncident("success", `Warning response: Truck ${resolvedTruck.id} driver deployed cover at secondary checkpoint.`);
            activeAlertCount = Math.max(0, activeAlertCount - 1);
            document.getElementById("activeAlertsCount").textContent = `${activeAlertCount} Active`;
            if (activeAlertCount === 0) {
                document.getElementById("activeAlertsCount").style.background = "var(--success-glow)";
                document.getElementById("activeAlertsCount").style.color = "var(--success)";
            }
        }

        // Re-render table if open
        renderFleetTable();

        // Update cumulative chart data point
        if (reductionChartObj) {
            const currentData = reductionChartObj.data.datasets[0].data;
            currentData[currentData.length - 1] = Math.round(totalDustPrevented * 10) / 10;
            reductionChartObj.update('none');
        }

    }, 3500);
}

// 8. Clock Implementation
function updateClock() {
    const now = new Date();
    // format as YYYY-MM-DD HH:MM:SS
    const yyyy = now.getFullYear();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const min = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    document.getElementById("liveClock").textContent = `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
}
setInterval(updateClock, 1000);
updateClock();

// 9. Initializing execution
generateFleet();
renderFleetTable();
initIncidents();
initCharts();
animateMap();
startCountersSimulation();
