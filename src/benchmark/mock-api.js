import http from "node:http";

import {
  fetchAndInterpretDataset,
  fetchBenchmarkDataset,
  interpretBenchmarkDataset
} from "./data/service.js";

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

async function routeRequest(request, response) {
  const url = new URL(request.url, "http://127.0.0.1");
  const match = url.pathname.match(/^\/(datasets|interpret|fetch-and-interpret)\/([^/]+)$/);

  if (!match) {
    sendJson(response, 404, {
      ok: false,
      error: {
        code: "ROUTE_NOT_FOUND",
        message: `Unknown route: ${url.pathname}`
      }
    });
    return;
  }

  const [, route, datasetId] = match;
  let payload;

  if (route === "datasets") {
    payload = await fetchBenchmarkDataset(datasetId);
  } else if (route === "interpret") {
    payload = await interpretBenchmarkDataset(datasetId);
  } else {
    payload = await fetchAndInterpretDataset(datasetId);
  }

  sendJson(response, payload.ok ? 200 : 404, payload);
}

export async function startMockBenchmarkApi({ port = 0 } = {}) {
  const server = http.createServer((request, response) => {
    routeRequest(request, response).catch((error) => {
      sendJson(response, 500, {
        ok: false,
        error: {
          code: "INTERNAL_ERROR",
          message: error.message
        }
      });
    });
  });

  await new Promise((resolve) => {
    server.listen(port, "127.0.0.1", resolve);
  });

  const address = server.address();
  const actualPort = typeof address === "object" && address ? address.port : port;

  return {
    baseUrl: `http://127.0.0.1:${actualPort}`,
    close() {
      return new Promise((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    }
  };
}
