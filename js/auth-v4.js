/* ==========================================
   MA POCHE - AUTHENTIFICATION SUPABASE
   Version 3.2 - Trigger uniquement (sans insertion manuelle)
========================================== */

let modeAuth = "login";

function afficherMessage(message, erreur = false) {
    const element = document.getElementById("auth-message");
    if (!element) return;
    element.textContent = message;
    element.style.color = erreur ? "#FF7182" : "#76FFD0";
}

function basculerModeAuth() {
    const registerFields = document.getElementById("auth-fields-register");
    const submit = document.getElementById("auth-submit");
    const toggle = document.getElementById("auth-toggle");
    const title = document.getElementById("auth-title");

    if (modeAuth === "login") {
        modeAuth = "register";
        registerFields.classList.remove("hidden");
        submit.textContent = "Créer mon compte";
        toggle.textContent = "J'ai déjà un compte";
        title.textContent = "Inscription";
    } else {
        modeAuth = "login";
        registerFields.classList.add("hidden");
        submit.textContent = "Se connecter";
        toggle.textContent = "Créer un compte";
        title.textContent = "Connexion";
    }
}

function soumettreAuth() {
    if (modeAuth === "login") connexion();
    else inscription();
}

async function appliquerSession(session) {
    const authSection = document.getElementById("auth-section");
    const navigation = document.getElementById("navigation");
    const logoutButton = document.getElementById("logout-btn");
    const pages = document.querySelectorAll("main > section");

    if (session) {
        window.maPocheSession = session;
        authSection.classList.add("hidden");
        pages.forEach(page => {
            if (page.id === "accueil") page.classList.remove("hidden");
            else page.classList.add("hidden");
        });
        navigation.classList.remove("hidden");
        logoutButton.classList.remove("hidden");

        if (typeof chargerDonnees === "function") await chargerDonnees();
        await afficherBienvenue();

        if (typeof calculerSoldes === "function") calculerSoldes();
        if (typeof afficherOperationsAccueil === "function") afficherOperationsAccueil();
    } else {
        window.maPocheSession = null;
        pages.forEach(page => page.classList.add("hidden"));
        authSection.classList.remove("hidden");
        navigation.classList.add("hidden");
        logoutButton.classList.add("hidden");
    }
}

async function afficherBienvenue() {
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) return;

    const { data: profile } = await window.supabaseClient
        .from('profiles')
        .select('pseudo, prenom')
        .eq('id', user.id)
        .maybeSingle();

    const bienvenue = document.getElementById("bienvenue-message");
    if (bienvenue && profile) {
        const nomAffiche = profile.pseudo || profile.prenom || "utilisateur";
        bienvenue.textContent = `Bienvenue, ${nomAffiche} !`;
        bienvenue.classList.remove("animate-welcome");
        void bienvenue.offsetWidth;
        bienvenue.classList.add("animate-welcome");
    }
}

async function connexion() {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    
    if (!email || !password) {
        afficherMessage("Veuillez remplir l'e-mail et le mot de passe.", true);
        return;
    }
    
    afficherMessage("Connexion en cours...");
    try {
        const { data, error } = await window.supabaseClient.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await appliquerSession(data.session);
        afficherMessage("Connexion réussie !");
    } catch (error) {
        afficherMessage(error.message, true);
    }
}

async function inscription() {
    const email = document.getElementById("auth-email").value.trim();
    const password = document.getElementById("auth-password").value;
    const nom = document.getElementById("auth-nom").value.trim();
    const prenom = document.getElementById("auth-prenom").value.trim();
    const pseudo = document.getElementById("auth-pseudo").value.trim();
    const telephone = document.getElementById("auth-telephone").value.trim();

    if (!email) { afficherMessage("Veuillez saisir votre adresse e-mail.", true); return; }
    if (!password) { afficherMessage("Veuillez saisir votre mot de passe.", true); return; }
    if (!nom) { afficherMessage("Veuillez saisir votre nom.", true); return; }
    if (!prenom) { afficherMessage("Veuillez saisir votre prénom.", true); return; }
    if (!pseudo) { afficherMessage("Veuillez saisir votre pseudo.", true); return; }
    if (!telephone) { afficherMessage("Veuillez saisir votre numéro de téléphone.", true); return; }

    if (password.length < 6) {
        afficherMessage("Le mot de passe doit contenir au moins 6 caractères.", true);
        return;
    }

    afficherMessage("Création de votre compte...");
    try {
        // Envoi des données au Trigger Supabase (qui créera le profil automatiquement)
        const { data, error } = await window.supabaseClient.auth.signUp({
            email, password,
            options: { 
                emailRedirectTo: window.location.origin,
                data: {
                    nom: nom,
                    prenom: prenom,
                    pseudo: pseudo,
                    telephone: telephone
                }
            }
        });
        if (error) throw error;

        // L'insertion manuelle a été supprimée, le Trigger s'en occupe.

        if (data.session) {
            await appliquerSession(data.session);
            afficherMessage("Compte créé avec succès !");
        } else {
            afficherMessage("Compte créé ! Vérifiez votre e-mail pour confirmer votre inscription.");
        }
    } catch (error) {
        afficherMessage(error.message, true);
    }
}

async function deconnecter() {
    try {
        const { error } = await window.supabaseClient.auth.signOut();
        if (error) throw error;
        await appliquerSession(null);
        afficherMessage("Vous êtes déconnecté.");
    } catch (error) {
        afficherMessage(error.message, true);
    }
}

document.addEventListener("DOMContentLoaded", async () => {
    if (!window.supabaseClient) {
        afficherMessage("Erreur : Supabase n'est pas initialisé.", true);
        return;
    }
    const { data, error } = await window.supabaseClient.auth.getSession();
    if (error) {
        afficherMessage(error.message, true);
        return;
    }
    await appliquerSession(data.session);
    window.supabaseClient.auth.onAuthStateChange(async (event, session) => {
        await appliquerSession(session);
    });
});


/* ==========================================
   MENU DU PROFIL (BOUTON MP)
========================================== */
function toggleMenuProfil() {
    const menu = document.getElementById("menu-profil");
    if (menu) {
        menu.classList.toggle("hidden");
    }
}

// Fermer le menu si on clique ailleurs sur la page
document.addEventListener("click", (event) => {
    const menu = document.getElementById("menu-profil");
    const avatarBtn = document.getElementById("avatar-btn");
    
    if (menu && !menu.classList.contains("hidden")) {
        if (!menu.contains(event.target) && !avatarBtn.contains(event.target)) {
            menu.classList.add("hidden");
        }
    }
});