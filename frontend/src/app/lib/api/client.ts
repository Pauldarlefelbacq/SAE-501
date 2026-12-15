import 'server-only'
import { notFound } from 'next/navigation'
import { cookies } from 'next/headers'

async function getSessionHeaders(): Promise<Record<string, string>>{
    const sid = (await cookies()).get('sid')?.value
    return sid ? { Cookie: `sid=${encodeURIComponent(sid)}` } : {}
}

export async function apiGet<T>(path: string){
    const res = await fetch(`${process.env.API_URL}${path}`, {
        headers: await getSessionHeaders(),
    })
    if (res.status === 404) notFound();

    if (!res.ok) throw new Error(`API ${res.status} sur ${path}`);
    
    return (await res.json()) as T
}

export async function apiPost<T>(path: string, data?: object){
    const res = await fetch(`${process.env.API_URL}${path}`, {
        method: "POST",
        body: JSON.stringify(data),
        headers: {
            "Content-Type": "application/json",
            ...await getSessionHeaders(),
        }
    })
    if (!res.ok) throw {message: "error with post"}
    return (await res.json()) as T
}

export async function apiPostWithSession<T>(path: string, data?: object){
    const res = await fetch(`${process.env.API_URL}${path}`, {
        method: "POST",
        body: JSON.stringify(data),
        headers: {
            "Content-Type": "application/json",
            ...await getSessionHeaders(),
        }
    })
    if (!res.ok) throw new Error(`API ${res.status} sur ${path}`)

    const cookie = res.headers.get('set-cookie')?.match(/(?:^|,\s*)sid=([^;,]+)/)?.[1]
    if (!cookie) throw new Error(`API ${path} did not return a session cookie`)

    return {
        data: await res.json() as T,
        sid: decodeURIComponent(cookie),
    }
}

export async function apiPatch<T>(path:string, data?: object){
    const res = await fetch(`${process.env.API_URL}${path}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
        headers: {
            "Content-Type": "application/json",
            ...await getSessionHeaders(),
        }
    })
    if (!res.ok) throw {message: "error with patch"}
    return (await res.json()) as T
}

export async function apiDelete(path: string): Promise<void>{
    // await requireSession()
    const res = await fetch(`${process.env.API_URL}${path}`, {
        method: "DELETE",
        headers: await getSessionHeaders(),
    })

    if (res.status === 404) notFound()
    if (!res.ok) throw {message: "error with delete"}
}