import { cookies } from "next/headers"
import { redirect } from "next/navigation"

export type UserProfile = {
    id: number
    mail: string
}

export async function setSession(sid: string){
    (await cookies()).set('sid', sid, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30*60,
        path: '/',
    })
}

export async function setUserProfile(profile: UserProfile){
    (await cookies()).set('user-profile', JSON.stringify(profile), {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30*60,
        path: '/',
    })
}

export async function getUserProfile(): Promise<UserProfile | null>{
    const cookieStore = await cookies()
    const value = cookieStore.get('user-profile')?.value
    if (!value) return null

    try {
        const profile: unknown = JSON.parse(value)
        if (
            typeof profile === 'object' &&
            profile !== null &&
            'id' in profile &&
            typeof profile.id === 'number' &&
            'mail' in profile &&
            typeof profile.mail === 'string'
        ) {
            return { id: profile.id, mail: profile.mail }
        }
    } catch {
        await cookieStore.delete('user-profile')
        return null
    }

    await cookieStore.delete('user-profile')
    return null
}

export async function getSession(){
    return (await cookies()).get('sid')?.value
}

export async function requireSession(){
    const sid = await getSession()
    if(!sid) redirect('/login')
    return sid
}