type RouteContext = {
    params: Promise<{ token: string }>;
};

export async function POST(request: Request, context: RouteContext){
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
        return Response.json({ error: "API_URL n'est pas configurée" }, { status: 500 });
    }

    const { token } = await context.params;
    const headers = new Headers();
    const cookie = request.headers.get("cookie");
    if (cookie) headers.set("cookie", cookie);

    const response = await fetch(
        `${apiUrl.replace(/\/+$/, "")}/share-links/${encodeURIComponent(token)}/accept`,
        { method: "POST", headers, cache: "no-store" }
    );
    const responseHeaders = new Headers();
    const responseType = response.headers.get("content-type");
    if (responseType) responseHeaders.set("content-type", responseType);
    return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
    });
}
