type RouteContext = {
    params: Promise<{ id: string; path?: string[] }>;
};

async function proxyVoyageRequest(request: Request, context: RouteContext){
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
        return Response.json({ error: "API_URL n'est pas configurée" }, { status: 500 });
    }

    const { id, path = [] } = await context.params;
    const resourcePath = path.map(segment => encodeURIComponent(segment)).join("/");
    const query = new URL(request.url).search;
    const url = `${apiUrl.replace(/\/+$/, "")}/voyages/${encodeURIComponent(id)}${resourcePath ? `/${resourcePath}` : ""}${query}`;
    const headers = new Headers();
    const cookie = request.headers.get("cookie");
    const contentType = request.headers.get("content-type");
    if (cookie) headers.set("cookie", cookie);
    if (contentType) headers.set("content-type", contentType);

    const response = await fetch(url, {
        method: request.method,
        headers,
        body: request.method === "GET" || request.method === "HEAD" ? undefined : await request.text(),
        cache: "no-store",
    });

    const responseHeaders = new Headers();
    const responseType = response.headers.get("content-type");
    if (responseType) responseHeaders.set("content-type", responseType);
    return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
    });
}

export const GET = proxyVoyageRequest;
export const POST = proxyVoyageRequest;
export const PATCH = proxyVoyageRequest;
export const DELETE = proxyVoyageRequest;
