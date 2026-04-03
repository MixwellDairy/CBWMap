# CBWMap (CustomBike&WalkMap)

CBWMap is a Chrome extension that personalizes your Google Maps walking and biking ETAs based on your actual performance data. By importing your health workouts (like Apple Health), CBWMap calculates how you perform on uphills, downhills, and in different temperatures to give you an incredibly accurate arrival time.

## Features
- **Personalized ETAs:** Replaces Google's generic estimates with times calculated from your history.
- **Elevation Aware:** Adjusts speed based on the incline of the route.
- **Weather Aware:** Accounts for how temperature affects your pace using National Weather Service data.
- **Apple Health Integration:** Import your workout data to automatically calibrate your speeds.
- **Custom UI:** Beautifully integrated into the Google Maps directions panel with light blue, rounded highlights.

## Installation
1. Download or clone this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked** and select the folder containing this extension.

## How to Export Data from Apple Health
To get the most accurate results, follow these steps to export your data:
1. Open the **Health** app on your iPhone.
2. Tap your profile picture or icon in the top right corner.
3. Scroll to the bottom and tap **Export All Health Data**.
4. Confirm by tapping **Export**. This may take a few minutes.
5. Once complete, share the resulting `.zip` file to your computer.
6. Extract the zip file and find `export.xml`.
7. In the CBWMap extension settings, upload the `export.xml` file.

## Usage
Once installed and configured, simply search for walking or biking directions on Google Maps. Your personalized CBWMap ETA will appear in a light blue rounded box. If data is missing, a link will guide you to the settings page to add your data.

## License
This project is licensed under the **Creative Commons Attribution-NonCommercial-ShareAlike 4.0 International (CC BY-NC-SA 4.0)** license.
- **Attribution:** You must give appropriate credit.
- **NonCommercial:** You may not use the material for commercial purposes (no reselling).
- **ShareAlike:** If you remix, transform, or build upon the material, you must distribute your contributions under the same license as the original.
