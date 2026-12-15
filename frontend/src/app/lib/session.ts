import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export async function setSession(sid: string){
    (await cookies()).set('sid', sid, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30*60,
        path: '/',
    })
}

export async function getSession(){
    return (await cookies()).get('sid')?.value
}

export async function requireSession(){
    const sid = await getSession()
    if(!sid) redirect('/login')
    return sid
}