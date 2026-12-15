'use server'

import { redirect } from "next/navigation"
import { apiPostWithSession } from "../lib/api/client"
import { setSession } from "../lib/session"

type AuthActionState = { error: string } | null

export async function Signup(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
    try {
        const result = await apiPostWithSession('/auth/signup', {
            nom: formData.get('nom'),
            mail: formData.get('mail'),
            password: formData.get('password'),
            preferences: formData.get('preferences'),
        })
        await setSession(result.sid)
    } catch (error) {
        return { error: error instanceof Error ? error.message : 'Signup failed' }
    }
    redirect('/')
}

export async function Login(_prev: AuthActionState, formData: FormData): Promise<AuthActionState> {
    try {
        const result = await apiPostWithSession('/auth/login', {
            mail: formData.get('mail'),
            password: formData.get('password'),
        })
        await setSession(result.sid)
    } catch (error) {
        return { error: error instanceof Error ? error.message : 'Login failed' }
    }
    redirect('/')
}