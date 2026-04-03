// CBWMap Options Page Script

const STORAGE_KEYS = {
  WALK_SPEED: "walkSpeed",
  BIKE_SPEED: "bikeSpeed",
  UPHILL_FACTOR: "uphillFactor",
  DOWNHILL_FACTOR: "downhillFactor",
  COLD_FACTOR: "coldFactor",
  HAS_DATA: "hasData",
};

document.addEventListener("DOMContentLoaded", () => {
  // Load saved settings
  chrome.storage.local.get(
    [
      STORAGE_KEYS.WALK_SPEED,
      STORAGE_KEYS.BIKE_SPEED,
      STORAGE_KEYS.UPHILL_FACTOR,
      STORAGE_KEYS.DOWNHILL_FACTOR,
      STORAGE_KEYS.COLD_FACTOR,
    ],
    (items) => {
      if (items.walkSpeed) document.getElementById("walkSpeed").value = items.walkSpeed;
      if (items.bikeSpeed) document.getElementById("bikeSpeed").value = items.bikeSpeed;
      if (items.uphillFactor) document.getElementById("uphillFactor").value = items.uphillFactor;
      if (items.downhillFactor) document.getElementById("downhillFactor").value = items.downhillFactor;
      if (items.coldFactor) document.getElementById("coldFactor").value = items.coldFactor;
    }
  );

  document.getElementById("saveBtn").addEventListener("click", () => {
    saveSettings(() => {
      const status = document.getElementById("status");
      status.textContent = "Settings saved successfully!";
      status.style.color = "#34a853";
      setTimeout(() => (status.textContent = ""), 3000);
    });
  });

  document.getElementById("importBtn").addEventListener("click", processHealthFile);
});

function saveSettings(callback) {
  const walkVal = parseFloat(document.getElementById("walkSpeed").value);
  const bikeVal = parseFloat(document.getElementById("bikeSpeed").value);
  const uphillVal = parseFloat(document.getElementById("uphillFactor").value);
  const downhillVal = parseFloat(document.getElementById("downhillFactor").value);
  const coldVal = parseFloat(document.getElementById("coldFactor").value);

  if (isNaN(walkVal) || isNaN(bikeVal)) {
    alert("Please enter valid numbers for walking and biking speeds.");
    return;
  }

  const settings = {
    [STORAGE_KEYS.WALK_SPEED]: walkVal,
    [STORAGE_KEYS.BIKE_SPEED]: bikeVal,
    [STORAGE_KEYS.UPHILL_FACTOR]: isNaN(uphillVal) ? 20 : uphillVal,
    [STORAGE_KEYS.DOWNHILL_FACTOR]: isNaN(downhillVal) ? 15 : downhillVal,
    [STORAGE_KEYS.COLD_FACTOR]: isNaN(coldVal) ? 10 : coldVal,
    [STORAGE_KEYS.HAS_DATA]: true,
  };
  chrome.storage.local.set(settings, callback);
}

function processHealthFile() {
  const fileInput = document.getElementById("healthFile");
  const file = fileInput.files[0];
  if (!file) {
    alert("Please select a file first.");
    return;
  }

  const progressContainer = document.getElementById("progressContainer");
  const progressFill = document.getElementById("progressFill");
  const progressText = document.getElementById("progressText");
  const status = document.getElementById("status");

  progressContainer.style.display = "block";
  status.textContent = "Processing... this may take a minute for large files.";

  const reader = new FileReader();
  reader.onload = function (e) {
    const content = e.target.result;
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(content, "text/xml");

    // In Apple Health export.xml, Workouts are stored in <Workout> tags.
    // We want WorkoutActivityType="HKWorkoutActivityTypeWalking" and "HKWorkoutActivityTypeCycling"
    const workouts = xmlDoc.getElementsByTagName("Workout");
    let totalWalkSpeed = 0, walkCount = 0;
    let totalBikeSpeed = 0, bikeCount = 0;

    for (let i = 0; i < workouts.length; i++) {
      const workout = workouts[i];
      const type = workout.getAttribute("workoutActivityType");
      let duration = parseFloat(workout.getAttribute("duration"));
      const durationUnit = workout.getAttribute("durationUnit") || "min";
      const distance = parseFloat(workout.getAttribute("totalDistance"));
      const unit = workout.getAttribute("totalDistanceUnit");

      // Normalize duration to hours
      if (durationUnit === "min") duration = duration / 60;
      else if (durationUnit === "hr") duration = duration;
      else if (durationUnit === "sec") duration = duration / 3600;

      // Simple progress update (simulated for UI)
      if (i % 100 === 0) {
        const percent = Math.round((i / workouts.length) * 100);
        progressFill.style.width = percent + "%";
        progressText.textContent = percent + "% processed";
      }

      if (duration > 0 && distance > 0) {
        let distanceKm = distance;
        if (unit === "mi") distanceKm = distance * 1.60934;
        else if (unit === "m") distanceKm = distance / 1000;
        else if (unit === "ft") distanceKm = distance * 0.0003048;

        const speedKmh = distanceKm / duration;

        if (type === "HKWorkoutActivityTypeWalking" || type === "HKWorkoutActivityTypeHiking") {
          totalWalkSpeed += speedKmh;
          walkCount++;
        } else if (type === "HKWorkoutActivityTypeCycling") {
          totalBikeSpeed += speedKmh;
          bikeCount++;
        }
      }
    }

    if (walkCount > 0) {
      document.getElementById("walkSpeed").value = (totalWalkSpeed / walkCount).toFixed(1);
    }
    if (bikeCount > 0) {
      document.getElementById("bikeSpeed").value = (totalBikeSpeed / bikeCount).toFixed(1);
    }

    progressFill.style.width = "100%";
    progressText.textContent = "100% processed";
    status.textContent = `Processed ${workouts.length} records. Found ${walkCount} walking and ${bikeCount} biking workouts. Click Save to apply.`;
    status.style.color = "#34a853";
  };

  reader.onerror = () => {
    alert("Error reading file.");
  };

  reader.readAsText(file);
}
