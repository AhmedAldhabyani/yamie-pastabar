// weer.js
// Het weer in Amsterdam, via Open-Meteo (gratis, zonder account).
// Regent het, sneeuwt het of onweert het, dan zegt de website dat bezorgen langer kan duren.
const LAT = 52.3733;
const LON = 4.8937; // de Dam
let cache = null;

// WMO-weercodes: 51 t/m 67 is motregen en regen, 71 t/m 77 sneeuw, 80 t/m 84 buien,
// 85 en 86 sneeuwbuien, 95 en hoger onweer.
function describe(code, precipitation) {
  if (code >= 95) return 'Het onweert';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Het sneeuwt';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 84)) return 'Het regent';
  if (precipitation > 0) return 'Het regent';
  return null;
}

async function getWeather() {
  // Hooguit eens per 10 minuten opnieuw vragen
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache.data;
  let data;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${LAT}&longitude=${LON}`
      + '&current=precipitation,weather_code&timezone=Europe%2FAmsterdam';
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) throw new Error('Open-Meteo gaf status ' + res.status);
    const json = await res.json();
    const what = describe(json.current.weather_code, json.current.precipitation);
    data = { bad: !!what, message: what ? what + ': bezorgen kan langer duren.' : null, unavailable: false };
  } catch (e) {
    // Het weer is een extraatje. Lukt het niet, dan werkt de website gewoon door.
    return { bad: false, message: null, unavailable: true };
  }
  cache = { at: Date.now(), data };
  return data;
}

module.exports = function (app) {
  app.get('/api/weer', async (req, res) => {
    // Om te testen: /scherm/klant?proef=regen laat de melding zien, ook als het droog is
    if (req.query.proef === 'regen') {
      return res.json({ bad: true, message: 'Het regent: bezorgen kan langer duren.', unavailable: false });
    }
    res.json(await getWeather());
  });
};