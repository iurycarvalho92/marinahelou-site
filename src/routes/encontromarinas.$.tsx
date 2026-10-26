import { createFileRoute } from "@tanstack/react-router";

const TARGET = "https://eventos.marinasporsp.com.br";

function buildRedirect(request: Request) {
  const url = new URL(request.url);
  const rest = url.pathname.replace(/^\/encontromarinas\/?/, "");
  const location = `${TARGET}/${rest}${url.search}`;
  return new Response(null, {
    status: 301,
    headers: { location, "cache-control": "public, max-age=3600" },
  });
}

export const Route = createFileRoute("/encontromarinas/$")({
  server: {
    handlers: {
      GET: ({ request }) => buildRedirect(request),
      HEAD: ({ request }) => buildRedirect(request),
    },
  },
});
