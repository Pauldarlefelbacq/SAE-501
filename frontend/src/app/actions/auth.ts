'use server'

import { redirect } from "next/navigation"
import { apiPostWithSession } from "../lib/api/client"
import { setSession, setUserProfile } from "../lib/session"

type AuthActionState = { error: string } | null
type AuthResponse = {
    message: string
    user: { id: number; mail: string; nom: string }
}

export async function Signup(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
    try {
        const result = await apiPostWithSession<AuthResponse>('/auth/signup', {
            nom: formData.get('nom'),
            mail: formData.get('mail'),
            password: formData.get('password'),
            preferences: formData.get('preferences'),
        })
        await setSession(result.sid)
        await setUserProfile({ id: result.data.user.id, mail: result.data.user.mail })
    } catch (error) {
        return { error: error instanceof Error ? error.message : 'Signup failed' }
    }
    redirect('/')
}

export async function Login(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
    try {
        const result = await apiPostWithSession<AuthResponse>('/auth/login', {
            mail: formData.get('mail'),
            password: formData.get('password'),
        })
        await setSession(result.sid)
        await setUserProfile({ id: result.data.user.id, mail: result.data.user.mail })
    } catch (error) {
        return { error: error instanceof Error ? error.message : 'Login failed' }
    }
    redirect('/')
}