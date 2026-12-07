
/* ==========================================
   MA POCHE - AUTHENTIFICATION SUPABASE
========================================== */

function afficherMessage(message, erreur = false) {
    const element = document.getElementById("auth-message");

    if (!element) return;

    element.textContent = message;
    element.style.color = erreur ? "#FF7182" : "#76FFD0";
}

// Afficher l'application ou la connexion
function appliquerSession(session) {
    const authSection = document.getElementById("auth-section");
    const navigation = document.getElementById("navigation");
    const logoutButton = document.getElementById("logout-btn");

    const pages = document.querySelectorAll("main > section");

    if (session) {
        window.maPocheSession = session;

        authSection.classList.add("hidden");

        pages.forEach(page => {
            if (page.id === "accueil") {
                page.classList.remove("hidden");
            } else {
                page.classList.add("hidden");
            }
        });

        navigation.classList.remove("hidden");
        logoutButton.classList.remove("hidden");

        if (typeof calculerSoldes === "function") {
            calculerSoldes();
        }

        if (typeof afficherOperations === "function") {
            afficherOperations();
            document.getElementById("accueil")
                .classList.remove("hidden");
            document.getElementById("operations-section")
                .classList.add("hidden");
        }

    } else {
        window.maPocheSession = null;

        pages.forEach(page => page.classList.add("hidden"));

        authSection.classList.remove("hidden");
        navigation.classList.add("hidden");
        logoutButton.classList.add("hidden");
    }
}

// Connexion
async function connexion() {
    const email = document.getElementById("auth-email")
        .value.trim();

    const password = document.getElementById("auth-password")
        .value;

    if (!email || !password) {
        afficherMessage("Veuillez remplir tous les champs.", true);
        return;
    }

    afficherMessage("Connexion en cours...");

    try {
        const { data, error } =
            await window.supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        appliquerSession(data.session);
        afficherMessage("Connexion réussie !");

    } catch (error) {
        afficherMessage(error.message, true);
    }
}

// Création de compte
async function inscription() {
    const email = document.getElementById("auth-email")
        .value.trim();

    const password = document.getElementById("auth-password")
        .value;

    if (!email || !password) {
        afficherMessage("Veuillez remplir tous les champs.", true);
        return;
    }

    if (password.length < 6) {
        afficherMessage(
            "Le mot de passe doit contenir au moins 6 caractères.",
            true
        );
        return;
    }

    afficherMessage("Création de votre compte...");

    try {
        const { data, error } =
            await window.supabaseClient.auth.signUp({
                email,
                password,
                options: {
                    emailRedirectTo: window.location.origin
                }
            });

        if (error) throw error;

        if (data.session) {
            appliquerSession(data.session);
            afficherMessage("Compte créé avec succès !");
        } else {
            afficherMessage(
                "Compte créé ! Vérifiez votre e-mail pour confirmer votre inscription."
            );
        }

    } catch (error) {
        afficherMessage(error.message, true);
    }
}

// Déconnexion
async function deconnecter() {
    try {
        const { error } =
            await window.supabaseClient.auth.signOut();

        if (error) throw error;

        appliquerSession(null);
        afficherMessage("Vous êtes déconnecté.");

    } catch (error) {
        afficherMessage(error.message, true);
    }
}

// Initialisation
document.addEventListener("DOMContentLoaded", async () => {

    if (!window.supabaseClient) {
        afficherMessage(
            "Erreur : Supabase n'est pas initialisé.",
            true
        );
        return;
    }

    const { data, error } =
        await window.supabaseClient.auth.getSession();

    if (error) {
        afficherMessage(error.message, true);
        return;
    }

    appliquerSession(data.session);

    window.supabaseClient.auth.onAuthStateChange(
        (event, session) => {
            appliquerSession(session);
        }
    );
});
