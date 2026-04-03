// CBWMap Content Script

console.log("CBWMap: Content script loaded");

let userSettings = {};

// Load settings on startup
chrome.storage.local.get(null, (items) => {
  userSettings = items;
});

// Watch for changes to settings
chrome.storage.onChanged.addListener((changes) => {
  for (let key in changes) {
    userSettings[key] = changes[key].newValue;
  }
});

// Main loop to find and replace ETA
const observer = new MutationObserver((mutations) => {
  // Check if we are on a directions page
  if (window.location.href.includes("/dir/")) {
    processDirections();
  }
});

observer.observe(document.body, { childList: true, subtree: true });

// Initial check
if (window.location.href.includes("/dir/")) {
  processDirections();
}

async function processDirections() {
  console.log("CBWMap: Processing directions...");
  // Find Google Maps ETA elements
  // Note: These selectors are fragile and depend on Google's current HTML structure

  // Try to find route options.
  // Common selectors: [data-trip-index], [id^="section-directions-trip-"], .ext-directions-pane
  let routeOptions = document.querySelectorAll('[id^="section-directions-trip-"], [data-trip-index], .section-directions-trip');

  if (routeOptions.length === 0) {
      // Fallback for newer/different UI
      routeOptions = document.querySelectorAll('div[role="region"][aria-label^="Directions"] div[jsaction*="click"]');
  }

  for (let option of routeOptions) {
    if (option.dataset.cbwProcessed) continue;
    option.dataset.cbwProcessed = "true";

    const distanceElement = option.querySelector('.section-directions-trip-distance, .fontBodyMedium span:last-child, [aria-label*="km"], [aria-label*="miles"]');
    if (!distanceElement) continue;

    const distanceText = distanceElement.textContent || distanceElement.getAttribute('aria-label');
    const distanceKm = parseDistance(distanceText);
    const travelMode = detectTravelMode();

    if (travelMode && distanceKm) {
        injectCBWBox(option, distanceKm, travelMode);
    }
  }
}

function detectTravelMode() {
  const url = window.location.href;
  if (url.includes("!3m1!4b1")) return "walk"; // Often walking mode in URL
  if (url.includes("!3e2")) return "walk";
  if (url.includes("!3e1")) return "bike";

  // Or check active button in UI
  const activeBtn = document.querySelector('button[aria-checked="true"] img[src*="walk"], button[aria-checked="true"] img[src*="bike"]');
  if (activeBtn) {
    if (activeBtn.src.includes("walk")) return "walk";
    if (activeBtn.src.includes("bike")) return "bike";
  }
  return null;
}

function parseDistance(text) {
  const match = text.match(/([\d,.]+)\s*(km|m|miles|mi|ft)/i);
  if (!match) return null;
  let val = parseFloat(match[1].replace(',', ''));
  const unit = match[2].toLowerCase();

  if (unit === "miles" || unit === "mi") val *= 1.60934;
  else if (unit === "m") val /= 1000;
  else if (unit === "ft") val *= 0.0003048;
  return val;
}

async function injectCBWBox(container, distanceKm, mode) {
    const originalEtaContainer = container.querySelector('.fontHeadlineSmall, .section-directions-trip-duration');
    if (!originalEtaContainer) return;

    // Create CBW box
    const cbwBox = document.createElement('div');
    cbwBox.className = 'cbw-eta-box';

    if (!userSettings.hasData) {
        cbwBox.innerHTML = `
            <div class="cbw-main">No Custom Data</div>
            <div class="cbw-sub">This is not your custom speed. <a href="#" class="cbw-settings-link">Set up CBWMap</a></div>
        `;
        cbwBox.querySelector('.cbw-settings-link').onclick = (e) => {
            e.preventDefault();
            chrome.runtime.sendMessage({action: "openOptions"});
        };
    } else {
        const eta = await calculatePersonalizedETA(distanceKm, mode);
        cbwBox.innerHTML = `
            <div class="cbw-main">${eta}</div>
            <div class="cbw-sub">based on your data</div>
        `;
    }

    // Styling & Injection
    // We want to replace the original ETA but keep it visible small at bottom
    const originalEta = originalEtaContainer.textContent;
    originalEtaContainer.style.display = 'none';

    const googleEtaSmall = document.createElement('div');
    googleEtaSmall.className = 'cbw-google-eta-small';
    googleEtaSmall.textContent = `Google says: ${originalEta}`;

    container.prepend(cbwBox);
    container.appendChild(googleEtaSmall);
}

async function calculatePersonalizedETA(distanceKm, mode) {
    let baseSpeed = mode === 'bike' ? (userSettings.bikeSpeed || 15) : (userSettings.walkSpeed || 5);

    // Adjust for temperature
    const temp = await getCurrentTemperature();
    if (temp !== null && temp < 10) { // < 10 C / 50 F
        baseSpeed *= (1 - (userSettings.coldFactor || 10) / 100);
    }

    // Adjust for elevation
    const elevationData = await getElevationChange();
    let speed = baseSpeed;
    if (elevationData) {
        const incline = elevationData.gain / (distanceKm * 1000);
        if (incline > 0.05) { // Significant incline
            speed *= (1 - (userSettings.uphillFactor || 20) / 100);
        } else if (incline < -0.05) { // Significant decline
            speed *= (1 + (userSettings.downhillFactor || 15) / 100);
        }
    }

    const timeHours = distanceKm / speed;
    const timeMinutes = Math.round(timeHours * 60);

    if (timeMinutes < 60) return `${timeMinutes} min`;
    const h = Math.floor(timeMinutes / 60);
    const m = timeMinutes % 60;
    return `${h} hr ${m} min`;
}

async function getElevationChange() {
    try {
        // Try to find two points in the URL to compare elevation
        // Example: /dir/40.7128,-74.0060/40.7306,-73.9352/
        const dirMatch = window.location.href.match(/\/dir\/(-?\d+\.\d+),(-?\d+\.\d+)\/(-?\d+\.\d+),(-?\d+\.\d+)/);
        let locations = "";

        if (dirMatch) {
            locations = `${dirMatch[1]},${dirMatch[2]}|${dirMatch[3]},${dirMatch[4]}`;
        } else {
            const mapMatch = window.location.href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
            if (!mapMatch) return null;
            locations = `${mapMatch[1]},${mapMatch[2]}`;
        }

        const res = await fetch(`https://api.open-elevation.com/api/v1/lookup?locations=${locations}`);
        const data = await res.json();

        if (data.results.length >= 2) {
            const gain = data.results[1].elevation - data.results[0].elevation;
            return { gain: gain, current: data.results[0].elevation };
        } else if (data.results.length === 1) {
            return { gain: 0, current: data.results[0].elevation };
        }
        return null;
    } catch (e) {
        console.error("CBWMap: Elevation fetch failed", e);
        return null;
    }
}

async function getCurrentTemperature() {
    try {
        // Step 1: Get coords from URL
        const match = window.location.href.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
        if (!match) return null;
        const lat = match[1];
        const lon = match[2];

        // Step 2: Call NWS Points API
        const pointsRes = await fetch(`https://api.weather.gov/points/${lat},${lon}`);
        const pointsData = await pointsRes.json();
        const forecastUrl = pointsData.properties.forecastHourly;

        // Step 3: Get Hourly Forecast
        const forecastRes = await fetch(forecastUrl);
        const forecastData = await forecastRes.json();
        const currentPeriod = forecastData.properties.periods[0];

        // NWS returns Fahrenheit by default, but check unit
        let temp = currentPeriod.temperature;
        if (currentPeriod.temperatureUnit === 'F') {
            temp = (temp - 32) * 5/9; // Convert to Celsius
        }
        return temp;
    } catch (e) {
        console.error("CBWMap: Failed to fetch weather", e);
        return null;
    }
}
