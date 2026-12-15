import type { ReactNode } from 'react'

type ButtonProps = {
    text: ReactNode
    lien?: string
    onClick?: () => void
    variant?: 'primary' | 'secondary'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
}

const variantClasses = {
    primary: 'text-accent bg-background border-primary hover:border-accent hover:bg-accent hover:text-background',
    secondary: 'text-background bg-surface border-surface hover:border-surface hover:bg-background hover:text-surface',
}

export default function Button({ text, lien, onClick, variant = 'primary', type = 'button', disabled }: ButtonProps){
    const className = `font-climate inline-flex px-2.5 py-1 content-center items-center gap-2.5 border-2 rounded-xs
        ${variantClasses[variant]} transition-all duration-100`

    if (lien) {
        return <a href={lien} className={className}>{text}</a>
    }

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${className} cursor-pointer tracking-wider`}
        >
            {text}
        </button>
    )
}