'use client'

import { useActionState } from "react"
import { Login } from "@/src/app/actions/auth"
import Button from "./elements/Button"

type LoginFormProps = { onShowSignup: () => void }

export function LoginForm({ onShowSignup }: LoginFormProps){
    const [state, login, pending] = useActionState(Login, null)

    return(
        <section className="flex min-h-svh w-full items-center justify-center px-6 py-12">
            <form className="w-full max-w-md space-y-6" action={login}>
                <h1 className="text-3xl font-semibold">Connexion</h1>
                <label className="block space-y-2">
                    Votre e-mail
                    <input
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                        type="text"
                        name="mail"
                        autoComplete="email"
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
                    <Button text="S'inscrire" onClick={onShowSignup} />
                </span>
            </form>
        </section>
    )
}