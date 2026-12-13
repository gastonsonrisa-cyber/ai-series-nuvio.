
const ADDON_ID = "org.aiseries.nuvio";

const SERIES = [
  // Acá iremos agregando las series reales y sus episodios verificados.
  // No agregues enlaces inventados.
];

const manifest = {
  id: ADDON_ID,
  version: "1.0.0",
  name: "AI SERIES",
  description: "Catálogo de miniseries y dramas creados con inteligencia artificial.",
  resources: ["catalog", "meta", "stream"],
  types: ["series"],
  catalogs: [
    {
      type: "series",
      id: "ai-series",
      name: "AI SERIES"
    }
  ],
  idPrefixes: ["ais:"]
};

function json(data) {
  return new Response(JSON.stringify(data), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "public, max-age=60"
    }
  });
}

function findSeries(id) {
  return SERIES.find(series => `ais:${series.id}` === id);
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type"
        }
      });
    }

    if (path === "/manifest.json") {
      return json(manifest);
    }

    const catalogMatch = path.match(
      /^\/catalog\/series\/ai-series(?:\/[^/]+)?\.json$/
    );

    if (catalogMatch) {
      return json({
        metas: SERIES.map(series => ({
          id: `ais:${series.id}`,
          type: "series",
          name: series.name,
          poster: series.poster || "",
          description: series.description || "",
          genres: series.genres || []
        }))
      });
    }

    const metaMatch = path.match(
      /^\/meta\/series\/(ais:[^/]+)\.json$/
    );

    if (metaMatch) {
      const series = findSeries(metaMatch[1]);

      if (!series) {
        return json({ meta: null });
      }

      return json({
        meta: {
          id: `ais:${series.id}`,
          type: "series",
          name: series.name,
          poster: series.poster || "",
          description: series.description || "",
          genres: series.genres || [],
          videos: (series.episodes || []).map(episode => ({
            id: episode.id,
            title: episode.title,
            season: episode.season,
            episode: episode.episode,
            released: episode.released || null,
            overview: episode.overview || ""
          }))
        }
      });
    }

    const streamMatch = path.match(
      /^\/stream\/series\/(.+)\.json$/
    );

    if (streamMatch) {
      const videoId = decodeURIComponent(streamMatch[1]);

      for (const series of SERIES) {
        const episode = (series.episodes || []).find(
          item => item.id === videoId
        );

        if (episode) {
          const streams = (episode.sources || [])
            .filter(source =>
              source.url &&
              /^https?:\/\//i.test(source.url)
            )
            .map(source => ({
              name: source.name || "Fuente externa",
              title: source.language || "Abrir episodio",
              externalUrl: source.url
            }));

          return json({ streams });
        }
      }

      return json({ streams: [] });
    }

    return new Response("AI SERIES - Addon activo", {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Access-Control-Allow-Origin": "*"
      }
    });
  }
};
