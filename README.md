# SWACHH PATH: Raipur-Bhilai Heavy Vehicle Dust Mitigation Console

SWACHH PATH is an intelligent, technology-driven monitoring and containment solution designed to reduce particulate matter (PM10 and PM2.5) emissions along the high-density industrial corridor of National Highway 53 (NH-53) connecting Raipur and Bhilai.

This repository contains the interactive control console and telemetry dashboard for tracking the pilot cohort of **1,200 heavy commercial vehicles** equipped with containment upgrades.

---

## 🎨 Interactive Live Dashboard Mockup

![Control Console Design](https://raw.githubusercontent.com/username/repository/main/dashboard_preview.jpg)
*(Note: Replace with your actual screenshot once uploaded)*

---

## 🚀 Key Project Components

### 1. Technology & Material Containment Optimizations
* **S-AMTS (Smart Automated Mechanical Tarping System)**: A high-torque electric dual-arm swing system covering cargo beds with 1000 GSM high-tensile, PVC-coated polyester. Reduces cargo wind lift by **92%**.
* **ACS-CD (Aerodynamic Cargo Shroud & Cab Deflector)**: Lightweight GRP composite guides that channel laminar airflow over the vehicle to reduce low-pressure cargo bed vortices. Improves fuel efficiency by **~4.8%**.
* **TSG-TL (Tailgate Sealing Gasket & Tension Locks)**: Extruded EPDM rubber bulb seals compressed under mechanical locks to hermetically seal granular dust and wet washery reject slurry.

### 2. Monitoring & Control Console Features
* **Real-time Map**: Powered by an HTML5 canvas rendering engine showing live vehicle vectors and pulsating ambient AQI monitoring stations (Siltara, Tatibandh, Kumhari, Charoda, Bhilai Steel Plant, Durg).
* **Dust Particle Simulation**: Emits real-time visual dust particulate plumes behind non-compliant/uncovered vehicles on the map.
* **Telemetry Counters**: Tracks active trips, compliance rates, live Tailgate Dust Indices, and cumulative dust prevented (in tons).
* **Live Incident Stream**: Displays warnings, geofence check confirmations, and driver warning response updates in real-time.
* **Search & Filters**: Instantly filters the active cohort registry table by registration plates, material cargo type, or warning level.

---

## 📁 Repository Structure

```bash
├── index.html        # Main dashboard structure & styling libraries
├── styles.css        # Glassmorphic UI styles, color scheme, and animations
├── app.js            # Telemetry simulation, map canvas animation, and table filters
└── README.md         # Project documentation
```

---

## ⚙️ How to Run Locally

Since this console is a client-side web application built with vanilla HTML5, CSS3, and JavaScript, no compilation or server setup is required:

1. Clone or download this repository.
2. Open `index.html` in any modern web browser (Google Chrome, Microsoft Edge, Firefox, Safari).
3. The dashboard will automatically begin simulating live vehicle telemetry and ambient sensor readings.
