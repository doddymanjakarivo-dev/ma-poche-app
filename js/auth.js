
/* ==========================================
   MA POCHE - AUTHENTIFICATION
========================================== */

let modeAuth = "login";

function afficherAuth(mode) {
    modeAuth = mode;

    const connexion = mode === "login";

    document.getElementById("tab-login")
        .classList.toggle("active", connexion);

    document.getElementById("tab-register")
        .classList.toggle("active", !connexion);

    document.getElementById("auth-submit").textContent =
        connexion ? "Se connecter" : "Créer mon compte";

    document.getElementById("auth-message").textContent = "";
}

function afficherMessage(message, erreur = false) {
    const element = document.getElementById("auth-message");

    element.textContent = message;
    element.style.color = erreur ? "#FF7182" : "#76FFD0";
}

async function verifierSession() {
    const { data, error } =
        await window.supabaseClient.auth.getSession();

    if (error) {
        afficherMessage(error.message, true);
        return;
    }

    appliquerSession(data.session);
}

function appliquerSession(session) {
    const authSection = document.getElementById("auth-section");
    const appContent = document.getElementById("app-content");

    if (session) {
        window.maPocheSession = session;
        authSection.classList.add("hidden");
        appContent.classList.remove("hidden");
    } else {
        window.maPocheSession = null;
        appContent.classList.add("hidden");
        authSection.classList.remove("hidden");
    }
}

document.addEventListener("DOMContentLoaded", async () => {

    const client = window.supabaseClient;

    if (!client) {
        afficherMessage(
            "Impossible d'initialiser Supabase.",
            true
        );
        return;
    }

    document.getElementById("auth-form")
        .addEventListener("submit", async (event) => {

            event.preventDefault();

            const email =
                document.getElementById("auth-email").value.trim();

            const password =
                document.getElementById("auth-password").value;

            const bouton =
                document.getElementById("auth-submit");

            bouton.disabled = true;
            afficherMessage("Veuillez patienter...");

            try {
                if (modeAuth === "register") {

                    const { data, error } =
                        await client.auth.signUp({
                            email,
                            password,
                            options: {
                                emailRedirectTo: window.location.origin
                            }
                        });

                    if (error) throw error;

                    if (data.session) {
                        appliquerSession(data.session);
                    } else {
                        afficherMessage(
                            "Inscription réussie ! Vérifiez votre e-mail pour confirmer votre compte."
                        );
                    }

                } else {

                    const { data, error } =
                        await client.auth.signInWithPassword({
                            email,
                            password
                        });

                    if (error) throw error;

                    appliquerSession(data.session);
                }

            } catch (error) {
                afficherMessage(error.message, true);
            } finally {
                bouton.disabled = false;
            }
        });

    document.getElementById("logout-button")
        .addEventListener("click", async () => {

            const { error } = await client.auth.signOut();

            if (error) {
                alert(error.message);
                return;
            }

            appliquerSession(null);
        });

    await verifierSession();

    client.auth.onAuthStateChange((event, session) => {
        appliquerSession(session);
    });
});
