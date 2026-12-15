'use client'

import { useActionState } from "react"
import { Signup } from "@/src/app/actions/auth"
import Button from "./elements/Button"

type SignupFormProps = { onShowLogin: () => void }

export function SignupForm({ onShowLogin }: SignupFormProps){
    const [state, signup, pending] = useActionState(Signup, null)

    return(
        <section className="flex min-h-svh w-full items-center justify-center px-6 py-12">
            <form className="w-full max-w-md space-y-6" action={signup}>
                <h1 className="text-3xl font-semibold">Créer un compte</h1>
                <label className="block space-y-2">
                    Votre nom
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        type="text"
                        name="nom"
                        autoComplete="name"
                        required
                    />
                </label>
                 <label className="block space-y-2">
                    Votre mail
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        type="email"
                        name="mail"
                        autoComplete="email"
                        required
                    />
                </label>
                 <label className="block space-y-2">
                    Vos préférences
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        type="text"
                        name="preferences"
                        required
                    />
                </label>
                <label className="block space-y-2">
                    Mot de passe
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        type="password"
                        name="password"
                        autoComplete="current-password"
                        required
                    />
                </label>
                {state?.error && <p className="text-red-700" role="alert">{state.error}</p>}
                <span className="grid w-fit mx-auto">
                    <Button
                        disabled={pending}
                        text={pending ? "Inscription..." : "S'inscrire"}
                        type="submit"
                        variant="secondary"
                    />
                </span>
                <div className="flex *:flex-1 items-center">
                    <hr/>
                    <p className="text-center">Ou</p>
                    <hr/>
                </div>
                <span className="grid w-fit mx-auto">
                    <Button text="Se connecter" onClick={onShowLogin} />
                </span>
            </form>
        </section>
    )
}