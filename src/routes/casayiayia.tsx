import { createFileRoute } from "@tanstack/react-router";

const TARGET = "https://eventos.marinasporsp.com.br/casa-de-yiayia";

function buildRedirect(request: Request) {
  const url = new URL(request.url);
  return new Response(null, {
    status: 301,
    headers: {
      location: `${TARGET}${url.search}`,
      "cache-control": "public, max-age=3600",
    },
  });
}

export const Route = createFileRoute("/casayiayia")({
  server: {
    handlers: {
      GET: ({ request }) => buildRedirect(request),
      HEAD: ({ request }) => buildRedirect(request),
    },
  },
});
