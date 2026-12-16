type RouteContext = {
    params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext){
    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
        return Response.json({ error: "API_URL n'est pas configurée" }, { status: 500 });
    }

    const { id } = await context.params;
    const headers = new Headers();
    const cookie = request.headers.get("cookie");
    const contentType = request.headers.get("content-type");
    if (cookie) headers.set("cookie", cookie);
    if (contentType) headers.set("content-type", contentType);

    const response = await fetch(
        `${apiUrl.replace(/\/+$/, "")}/steps/${encodeURIComponent(id)}`,
        {
            method: "PATCH",
            headers,
            body: await request.text(),
            cache: "no-store",
        }
    );
    const responseHeaders = new Headers();
    const responseType = response.headers.get("content-type");
    if (responseType) responseHeaders.set("content-type", responseType);
    return new Response(response.body, {
        status: response.status,
        headers: responseHeaders,
    });
}
