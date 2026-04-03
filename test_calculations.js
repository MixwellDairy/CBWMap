// Test calculations logic from content.js

function calculateETA(distanceKm, mode, userSettings, temp) {
    let baseSpeed = mode === 'bike' ? (userSettings.bikeSpeed || 15) : (userSettings.walkSpeed || 5);

    // Adjust for temperature
    if (temp !== null && temp < 10) { // < 10 C / 50 F
        baseSpeed *= (1 - (userSettings.coldFactor || 10) / 100);
    }

    let speed = baseSpeed;
    // (Elevation adjustment omitted for simple unit test)

    const timeHours = distanceKm / speed;
    const timeMinutes = Math.round(timeHours * 60);

    if (timeMinutes < 60) return `${timeMinutes} min`;
    const h = Math.floor(timeMinutes / 60);
    const m = timeMinutes % 60;
    return `${h} hr ${m} min`;
}

// Simple test cases
const settings = { bikeSpeed: 20, walkSpeed: 5, coldFactor: 10 };

console.log("Test 1 (Biking 10km, 20C):", calculateETA(10, 'bike', settings, 20)); // Should be 30 min
console.log("Test 2 (Walking 5km, 20C):", calculateETA(5, 'walk', settings, 20));  // Should be 60 min (1 hr 0 min)
console.log("Test 3 (Biking 10km, 5C):", calculateETA(10, 'bike', settings, 5));   // Speed 18km/h -> 33 min
