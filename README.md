# WEATHER
# Weather Website

A clean, responsive weather website built with plain HTML, CSS and JavaScript. It shows live weather, forecasts, air quality, sunrise and sunset times, and a live rain radar map. No frameworks, no build step and no API keys needed.

## Features

- **Current weather**: temperature, condition, daily high and low, and feels-like temperature
- **Detail tiles**: humidity, wind (with direction arrow and gusts), rain chance, rain today, UV index, cloud cover, dew point, pressure and visibility
- **Hourly forecast**: the next 24 hours, with a chart you can switch between temperature and rain chance
- **7-day forecast**: daily conditions with temperature range bars and rain chance
- **Air quality**: US AQI with a colour badge and health tip, plus PM2.5, PM10, ozone, NO₂, SO₂ and CO readings
- **Weather radar**: interactive map showing the last 2 hours of rain, with play, pause and a time slider
- **Sun and moon**: sunrise, sunset, daylight length and moon phase
- **Forecast tips**: simple advice such as "carry an umbrella" or "very high UV" (generated from the forecast, not official weather warnings)
- **City search**: search suggestions as you type, a "use my location" button, and saved cities you can add or remove
- **Settings**: °C/°F switch and light/dark theme, remembered in your browser
- **Auto refresh**: updates every 10 minutes, or press the Refresh button
- **Responsive design**: works on phones, tablets and laptops

## Tech Stack

- HTML5, CSS3 and vanilla JavaScript
- [Leaflet](https://leafletjs.com/) for the radar map
- Data services (all free to use for personal and educational projects):
  - [Open-Meteo](https://open-meteo.com/) for weather, air quality and city search
  - [RainViewer](https://www.rainviewer.com/) for radar images
  - [OpenStreetMap](https://www.openstreetmap.org/copyright) for map tiles

## Project Structure

```
weather-website/
├── index.html   # Page structure
├── style.css    # Design, layout and responsive rules
├── script.js    # Data loading, drawing the page, radar, search
└── README.md
```

## Getting Started

You need a modern web browser and an internet connection. Running a small local server is recommended, because some features (such as "use my location") may not work when you open the file directly.

### 1. Get the code

```bash
git clone https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
cd YOUR-REPOSITORY
```

### 2. Start a local server

Using Python:

```bash
python3 -m http.server 8000
```

Or using Node.js with `npx`:

```bash
npx serve
```

### 3. Open the website

Go to `http://localhost:8000` in your browser. Press `Ctrl + Shift + R` for a fresh reload after changing any file.

## How It Works

1. `script.js` sends the selected city's latitude and longitude to the Open-Meteo forecast and air quality APIs.
2. The JSON response is turned into the temperature, forecast, tiles, charts and air quality section.
3. The radar uses Leaflet to draw the map, then lays RainViewer's recent radar images over it as an animated rain layer.
4. Saved cities, units and theme are stored in the browser's `localStorage`.

## Customization

- **Change the default cities**: edit the `DEF` list near the top of `script.js`. Each city needs a name, latitude and longitude.
- **Change the colours**: edit the colour variables at the top of `style.css` (the `:root` section) and the header gradients (`.hero[data-c=...]`).
- **Change the radar zoom**: edit the number in `setView([cur.lat,cur.lon],6)` inside the `radar()` function in `script.js`.

## Limitations

- Open-Meteo does not provide official weather alerts, so the tips shown are generated from the forecast only.
- The radar shows past rain only (not a forecast), and coverage varies by country.
- Open-Meteo and RainViewer are free for non-commercial use. A commercial website needs their paid plans. Please read their terms before using this project commercially.

## Credits

- Weather and air quality data by [Open-Meteo](https://open-meteo.com/)
- Radar data by [RainViewer](https://www.rainviewer.com/)
- Map tiles © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright)
- Map library by [Leaflet](https://leafletjs.com/)

## Author

Made by **ADHITHYAN B**.

## License

This project is open source under the [MIT License](LICENSE). Add a `LICENSE` file to your repository if you want to use this license.
