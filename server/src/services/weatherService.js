import axios from 'axios';

// In-memory cache with 10-minute TTL
const weatherCache = new Map();
const CACHE_TTL_MS = 10 * 60 * 1000;

// Format cache key to ~1.1km grid
function getCacheKey(lat, lng) {
  return `${lat.toFixed(2)},${lng.toFixed(2)}`;
}

// Decode WMO Weather interpretation codes
export function decodeWmoCode(code) {
  switch (code) {
    case 0:
      return { condition: 'Clear Sky', icon: 'Sun', severity: 'clear' };
    case 1:
      return { condition: 'Mainly Clear', icon: 'Sun', severity: 'clear' };
    case 2:
      return { condition: 'Partly Cloudy', icon: 'CloudSun', severity: 'clear' };
    case 3:
      return { condition: 'Overcast', icon: 'Cloud', severity: 'cloudy' };
    case 45:
    case 48:
      return { condition: 'Fog & Depositing Rime', icon: 'CloudFog', severity: 'fog' };
    case 51:
      return { condition: 'Light Drizzle', icon: 'CloudDrizzle', severity: 'rain' };
    case 53:
      return { condition: 'Moderate Drizzle', icon: 'CloudDrizzle', severity: 'rain' };
    case 55:
      return { condition: 'Dense Drizzle', icon: 'CloudDrizzle', severity: 'rain' };
    case 56:
    case 57:
      return { condition: 'Freezing Drizzle', icon: 'CloudSnow', severity: 'ice' };
    case 61:
      return { condition: 'Slight Rain', icon: 'CloudRain', severity: 'rain' };
    case 63:
      return { condition: 'Moderate Rain', icon: 'CloudRain', severity: 'rain' };
    case 65:
      return { condition: 'Heavy Rain', icon: 'CloudRain', severity: 'heavy_rain' };
    case 66:
    case 67:
      return { condition: 'Freezing Rain', icon: 'CloudSnow', severity: 'ice' };
    case 71:
      return { condition: 'Slight Snowfall', icon: 'CloudSnow', severity: 'snow' };
    case 73:
      return { condition: 'Moderate Snowfall', icon: 'CloudSnow', severity: 'snow' };
    case 75:
      return { condition: 'Heavy Snowfall', icon: 'CloudSnow', severity: 'snow' };
    case 77:
      return { condition: 'Snow Grains', icon: 'CloudSnow', severity: 'snow' };
    case 80:
    case 81:
    case 82:
      return { condition: 'Rain Showers', icon: 'CloudRain', severity: 'rain' };
    case 85:
    case 86:
      return { condition: 'Snow Showers', icon: 'CloudSnow', severity: 'snow' };
    case 95:
      return { condition: 'Thunderstorm', icon: 'CloudLightning', severity: 'storm' };
    case 96:
    case 99:
      return { condition: 'Thunderstorm with Hail', icon: 'CloudLightning', severity: 'storm' };
    default:
      return { condition: 'Atmospheric Conditions', icon: 'Cloud', severity: 'normal' };
  }
}

/**
 * Evaluate accessibility hazards based on real forecast metrics
 */
export function evaluateAccessibilityRisks(current, hourly = null) {
  const risks = [];
  const advisories = {
    manual_wheelchair: [],
    power_wheelchair: [],
    walker_cane: [],
    stroller: [],
    visual_guide: []
  };

  const temp = current.temperature_2m;
  const apparentTemp = current.apparent_temperature;
  const precip = current.precipitation;
  const rain = current.rain;
  const windSpeed = current.wind_speed_10m;
  const windGusts = current.wind_gusts_10m || windSpeed;
  const code = current.weather_code;

  // 1. Rain & Wet Surface Slip Hazard
  const isWet = (rain > 0) || (precip > 0.1) || [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99].includes(code);
  const isHeavyRain = (precip > 2.5) || [65, 82, 95, 96, 99].includes(code);

  if (isWet) {
    risks.push({
      type: 'slippery_surfaces',
      level: isHeavyRain ? 'high' : 'moderate',
      title: isHeavyRain ? 'Heavy Rain: Extreme Slippery Surfaces Alert' : 'Wet Pavement & Ramp Traction Warning',
      description: isHeavyRain
        ? 'Heavy precipitation creates slick surfaces on curb cuts, tactile blister pavers, and pedestrian ramps. Standing water may submerge curb ramp transitions.'
        : 'Active moisture reduces traction on ramps, polished pavers, tactile paving, and metal utility covers.',
      affectedProfiles: ['manual_wheelchair', 'power_wheelchair', 'walker_cane', 'stroller', 'visual_guide']
    });

    advisories.manual_wheelchair.push('Wet push-rims reduce braking grip; wear textured gloves and reduce descent speed on ramps.');
    advisories.power_wheelchair.push('Drive wheels may lose traction on wet slopes > 6%; keep electronics protected from moisture.');
    advisories.walker_cane.push('Rubber cane tips lose significant friction on wet ceramic or metal surfaces.');
    advisories.visual_guide.push('Tactile ground indicators can become slick; rely on audio crosswalk signals.');
    advisories.stroller.push('Be cautious on downward curb ramps; keep safety wrist straps secured.');
  }

  // 2. Heat Stress & Thermal Surface Hazard
  if (apparentTemp >= 34 || temp >= 33) {
    const isExtremeHeat = apparentTemp >= 38 || temp >= 37;
    risks.push({
      type: 'extreme_heat',
      level: isExtremeHeat ? 'high' : 'moderate',
      title: isExtremeHeat ? 'Dangerous Heat Stress: Elevated Thermal Warning' : 'Warm Weather & Surface Heat Advisory',
      description: `Current temperature is ${temp.toFixed(1)}°C with an apparent heat index of ${apparentTemp.toFixed(1)}°C. High thermal stress for physical exertion. Metal handrails, curb ramp transition plates, and wheelchair push rims may be hot to touch.`,
      affectedProfiles: ['manual_wheelchair', 'power_wheelchair', 'walker_cane']
    });

    advisories.manual_wheelchair.push('High exertion heat fatigue risk; carry water and seek tree-shaded sidewalk corridors.');
    advisories.power_wheelchair.push('High ambient heat can decrease battery runtime; avoid prolonged direct sun parking.');
    advisories.walker_cane.push('Plan journeys during cooler morning/evening hours and locate bench rest stations.');
  }

  // 3. High Wind & Destabilization Hazard
  if (windSpeed >= 22 || windGusts >= 35) {
    const isHighWind = windSpeed >= 32 || windGusts >= 50;
    risks.push({
      type: 'high_wind',
      level: isHighWind ? 'high' : 'moderate',
      title: isHighWind ? 'Severe Wind Warning: Pedestrian Destabilization' : 'Moderate Wind Advisory',
      description: `Wind speed is ${windSpeed.toFixed(1)} km/h (gusts up to ${windGusts.toFixed(1)} km/h). May cause balance loss for cane/walker pedestrians and blow construction barriers or street trash into sidewalk corridors.`,
      affectedProfiles: ['manual_wheelchair', 'walker_cane', 'stroller', 'visual_guide']
    });

    advisories.walker_cane.push('Use steady, wide cane placement to maintain balance against sudden crosswinds.');
    advisories.manual_wheelchair.push('Watch for wind-blown debris, loose signs, and tree branches on footpaths.');
  }

  // 4. Thunderstorm Hazard
  if ([95, 96, 99].includes(code)) {
    risks.push({
      type: 'thunderstorm',
      level: 'severe',
      title: 'Thunderstorm Emergency: Flash Flooding & Lightning',
      description: 'Active severe weather detected. Curb cuts may quickly flood, concealing drop-offs. Seek safe indoor shelter immediately.',
      affectedProfiles: ['all', 'manual_wheelchair', 'power_wheelchair', 'walker_cane', 'stroller', 'visual_guide']
    });
  }

  // Determine overall risk level
  let overallRiskLevel = 'low';
  if (risks.some(r => r.level === 'severe')) {
    overallRiskLevel = 'severe';
  } else if (risks.some(r => r.level === 'high')) {
    overallRiskLevel = 'high';
  } else if (risks.some(r => r.level === 'moderate')) {
    overallRiskLevel = 'moderate';
  }

  return {
    risks,
    overallRiskLevel,
    advisories,
    hasActiveRisks: risks.length > 0,
    disclaimer: 'Weather-aware accessibility warnings represent macro-environmental atmospheric conditions, not physical inspection of individual footpaths. Never assume a route is safe solely because weather conditions are clear.'
  };
}

/**
 * Fetch live weather from official Open-Meteo API
 */
export async function getLiveWeather(lat, lng) {
  const cacheKey = getCacheKey(lat, lng);
  const cached = weatherCache.get(cacheKey);

  if (cached && (Date.now() - cached.timestamp < CACHE_TTL_MS)) {
    return cached.data;
  }

  const endpoint = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,weather_code,wind_speed_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,rain,weather_code,wind_speed_10m&timezone=auto&forecast_days=2`;

  try {
    const res = await axios.get(endpoint, { timeout: 8000 });
    const { current, hourly, current_units, timezone } = res.data;

    const decoded = decodeWmoCode(current.weather_code);
    const assessment = evaluateAccessibilityRisks(current, hourly);

    // Format the next 8 hourly steps for preview
    const hourlyForecast = [];
    if (hourly && hourly.time) {
      const nowIndex = 0;
      for (let i = nowIndex; i < Math.min(hourly.time.length, nowIndex + 8); i++) {
        const codeInfo = decodeWmoCode(hourly.weather_code[i]);
        hourlyForecast.push({
          time: hourly.time[i],
          temperature: hourly.temperature_2m[i],
          precipitationProbability: hourly.precipitation_probability ? hourly.precipitation_probability[i] : 0,
          precipitation: hourly.precipitation[i],
          weatherCode: hourly.weather_code[i],
          condition: codeInfo.condition,
          icon: codeInfo.icon
        });
      }
    }

    const result = {
      location: {
        latitude: lat,
        longitude: lng,
        timezone
      },
      current: {
        temperature: current.temperature_2m,
        apparentTemperature: current.apparent_temperature,
        humidity: current.relative_humidity_2m,
        precipitation: current.precipitation,
        rain: current.rain,
        weatherCode: current.weather_code,
        weatherCondition: decoded.condition,
        icon: decoded.icon,
        windSpeed: current.wind_speed_10m,
        windGusts: current.wind_gusts_10m || current.wind_speed_10m,
        units: {
          temperature: current_units?.temperature_2m || '°C',
          windSpeed: current_units?.wind_speed_10m || 'km/h',
          precipitation: current_units?.precipitation || 'mm'
        },
        time: current.time
      },
      hourly: hourlyForecast,
      accessibility: assessment,
      lastUpdated: new Date().toISOString(),
      attribution: {
        text: 'Weather data by Open-Meteo.com',
        url: 'https://open-meteo.com/'
      }
    };

    // Save in cache
    weatherCache.set(cacheKey, { timestamp: Date.now(), data: result });

    return result;
  } catch (err) {
    console.error(`[Open-Meteo API Error] (${lat}, ${lng}):`, err.message);
    throw new Error(`Failed to fetch weather from Open-Meteo: ${err.message}`);
  }
}

/**
 * Fetch and analyze weather along an entire route corridor
 */
export async function getRouteWeather(origin, destination) {
  if (!origin || !destination) {
    throw new Error('Origin and destination coordinates are required for route weather.');
  }

  // Sample origin and destination
  const [originWeather, destWeather] = await Promise.all([
    getLiveWeather(origin.lat, origin.lng),
    getLiveWeather(destination.lat, destination.lng)
  ]);

  // Combine unique risks from both points
  const combinedRisks = [...originWeather.accessibility.risks];
  destWeather.accessibility.risks.forEach((destRisk) => {
    if (!combinedRisks.some(r => r.type === destRisk.type)) {
      combinedRisks.push({
        ...destRisk,
        title: `Destination: ${destRisk.title}`
      });
    }
  });

  // Calculate worst risk level along route
  const levels = ['low', 'moderate', 'high', 'severe'];
  const worstLevelIndex = Math.max(
    levels.indexOf(originWeather.accessibility.overallRiskLevel),
    levels.indexOf(destWeather.accessibility.overallRiskLevel)
  );
  const corridorRiskLevel = levels[worstLevelIndex];

  return {
    corridorSummary: {
      originCondition: originWeather.current.weatherCondition,
      originTemp: originWeather.current.temperature,
      destCondition: destWeather.current.weatherCondition,
      destTemp: destWeather.current.temperature,
      averageTemp: ((originWeather.current.temperature + destWeather.current.temperature) / 2).toFixed(1),
      maxPrecipitation: Math.max(originWeather.current.precipitation, destWeather.current.precipitation),
      overallRiskLevel: corridorRiskLevel,
      hasActiveRisks: combinedRisks.length > 0
    },
    combinedRisks,
    originSample: {
      lat: origin.lat,
      lng: origin.lng,
      current: originWeather.current,
      risks: originWeather.accessibility.risks
    },
    destinationSample: {
      lat: destination.lat,
      lng: destination.lng,
      current: destWeather.current,
      risks: destWeather.accessibility.risks
    },
    mobilityAdvisories: {
      ...originWeather.accessibility.advisories
    },
    disclaimer: originWeather.accessibility.disclaimer,
    attribution: originWeather.attribution,
    checkedAt: new Date().toISOString()
  };
}

