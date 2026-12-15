// The browser only talks to this frontend. Every /api request is passed on to the
// backend from here, so the backend can stay on an internal ClusterIP Service.
// BACKEND_URL is read per request: the same image works in every environment.
export const dynamic = "force-dynamic";

async function proxy(request) {
  const backend = process.env.BACKEND_URL || "http://localhost:8080";
  const { pathname, search } = new URL(request.url);

  const headers = {};
  for (const name of ["authorization", "content-type"]) {
    const value = request.headers.get(name);
    if (value) headers[name] = value;
  }

  try {
    const response = await fetch(backend + pathname + search, {
      method: request.method,
      headers,
      body: request.method === "GET" ? undefined : await request.text(),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return new Response(response.body, {
      status: response.status,
      headers: { "content-type": response.headers.get("content-type") || "application/json" },
    });
  } catch (error) {
    console.error(JSON.stringify({
      level: "error",
      time: new Date().toISOString(),
      msg: "backend unreachable",
      handler: pathname,
      error: error.cause?.code || error.name,
    }));
    return Response.json({ message: "The backend is not reachable" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST };
