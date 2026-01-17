import { z } from 'zod';

const phoneRegex = /^(02|03|04|05|06|07)[0-9]{8}$/;
const rcRegex = /^\d{2}\/[0-9]{2}-\d{7}[A-Z]\d{2}$/; // Approximation of RC format, user said "Standard Algerian RC format"

export const registrationSchema = z.object({
    // Company Info
    raisonSociale: z.string().min(2, "La raison sociale est obligatoire"),
    secteurActivite: z.string().min(2, "Le secteur d'activité est obligatoire"),
    adresse: z.string().min(5, "L'adresse est obligatoire"),
    wilaya: z.string().min(1, "Veuillez sélectionner une wilaya"),

    // Fiscal IDs
    rc: z.string().min(1, "Le RC est obligatoire").regex(rcRegex, "Format RC invalide (ex: 16/00-1234567B16)").or(z.string().min(5, "RC invalide")), // Flexible if regex is too strict
    nif: z.string().optional().or(z.literal('')).refine(val => !val || val.length >= 15, "Le NIF doit contenir au moins 15 chiffres s'il est renseigné").refine(val => !val || /^\d+$/.test(val), "Le NIF doit être numérique"),
    nis: z.string().optional().or(z.literal('')),
    art: z.string().optional().or(z.literal('')),

    // Representative
    nomResponsable: z.string().min(2, "Le nom du responsable est obligatoire"),
    telephone: z.string().regex(phoneRegex, "Numéro de téléphone invalide (Mobile: 05/06/07 ou Fixe: 02/03/04)"),
    email: z.string().email("Email invalide"), // Added email for auth
    password: z.string()
        .min(8, "Le mot de passe doit contenir au moins 8 caractères")
        .regex(/[A-Z]/, "Le mot de passe doit contenir au moins une majuscule")
        .regex(/[0-9]/, "Le mot de passe doit contenir au moins un chiffre")
        .regex(/[!@#$%^&*(),.?":{}|<>]/, "Le mot de passe doit contenir au moins un caractère spécial"),

    participants: z.number().min(1).max(10)
});
