
/* ==========================================
   MA POCHE - MOTEUR FINANCIER
   Supabase + Gestion personnelle
========================================== */

const client = window.supabaseClient;

const CATEGORIES = {
    revenu: [
        "Salaire",
        "Commerce",
        "Activités secondaires",
        "Autres revenus"
    ],
    depense: [
        "Nourriture et provisions",
        "Loyer",
        "Eau et électricité",
        "Transport",
        "Santé",
        "Éducation",
        "Vêtements",
        "Autres dépenses"
    ]
};

const COMPTES = {
    liquide: "Argent liquide",
    banque: "Banque",
    mobile: "Mobile Money",
    epargne: "Épargne"
};

let operations = [];
let budgetMensuel = 0;

function utilisateurId() {
    return window.maPocheSession?.user?.id;
}

function formatAr(montant) {
    return new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0
    }).format(montant || 0) + " Ar";
}

function dateAujourdHui() {
    const maintenant = new Date();
    const decalage = maintenant.getTimezoneOffset() * 60000;

    return new Date(maintenant - decalage)
        .toISOString().slice(0, 10);
}

function moisActuel() {
    return dateAujourdHui().slice(0, 7);
}

/* CHARGEMENT DES DONNÉES */

async function chargerDonnees() {
    const userId = utilisateurId();

    if (!userId) return;

    try {
        const { data, error } = await client
            .from("operations")
            .select("*")
            .eq("user_id", userId)
            .order("date", { ascending: false });

        if (error) throw error;

        operations = data || [];

        await chargerBudget();
        calculerSoldes();
        afficherOperations();
        afficherComptes();
        afficherRecap();

    } catch (error) {
        console.error("Erreur de chargement :", error);
        alert("Impossible de charger les données : " + error.message);
    }
}

/* BUDGET */

async function chargerBudget() {
    const userId = utilisateurId();

    if (!userId) return;

    const { data, error } = await client
        .from("budgets")
        .select("*")
        .eq("user_id", userId)
        .eq("mois", moisActuel())
        .maybeSingle();

    if (error) throw error;

    budgetMensuel = data ? Number(data.montant) : 0;

    const saisie = document.getElementById("budget-saisie");
    if (saisie) saisie.value = budgetMensuel || "";

    afficherBudget(depensesDuMois());
}

async function enregistrerBudget() {
    const montant = Number(
        document.getElementById("budget-saisie").value
    );

    if (!Number.isFinite(montant) || montant <= 0) {
        alert("Veuillez saisir un budget valide.");
        return;
    }

    const userId = utilisateurId();
    if (!userId) return;

    try {
        const { data: existant, error: rechercheErreur } = await client
            .from("budgets")
            .select("id")
            .eq("user_id", userId)
            .eq("mois", moisActuel())
            .maybeSingle();

        if (rechercheErreur) throw rechercheErreur;

        let resultat;

        if (existant) {
            resultat = await client
                .from("budgets")
                .update({ montant })
                .eq("id", existant.id)
                .eq("user_id", userId);
        } else {
            resultat = await client
                .from("budgets")
                .insert({
                    user_id: userId,
                    mois: moisActuel(),
                    montant
                });
        }

        if (resultat.error) throw resultat.error;

        budgetMensuel = montant;
        afficherBudget(depensesDuMois());

        alert("Budget enregistré avec succès !");

    } catch (error) {
        console.error(error);
        alert("Erreur budget : " + error.message);
    }
}

/* CALCULS */

function depensesDuMois() {
    return operations.reduce((total, operation) => {
        if (
            operation.type === "depense" &&
            operation.date?.startsWith(moisActuel())
        ) {
            return total + Number(operation.montant);
        }
        return total;
    }, 0);
}

function soldeCompte(compte) {
    return operations.reduce((total, operation) => {
        if (operation.compte !== compte) return total;

        const montant = Number(operation.montant);

        return total + (
            operation.type === "revenu" ? montant : -montant
        );
    }, 0);
}

function calculerSoldes() {
    const mois = moisActuel();

    const duMois = operations.filter(op =>
        op.date?.startsWith(mois)
    );

    const revenus = duMois
        .filter(op => op.type === "revenu")
        .reduce((s, op) => s + Number(op.montant), 0);

    const depenses = duMois
        .filter(op => op.type === "depense")
        .reduce((s, op) => s + Number(op.montant), 0);

    const disponible =
        soldeCompte("liquide") +
        soldeCompte("banque") +
        soldeCompte("mobile");

    document.getElementById("solde").textContent =
        formatAr(disponible);

    document.getElementById("revenus").textContent =
        formatAr(revenus);

    document.getElementById("depenses").textContent =
        formatAr(depenses);

    document.getElementById("epargne").textContent =
        formatAr(soldeCompte("epargne"));

    afficherBudget(depenses);
}

/* CATÉGORIES ET FORMULAIRE */

function changerCategories() {
    const type = document.getElementById("type").value;
    const categorie = document.getElementById("categorie");

    if (!categorie) return;

    categorie.innerHTML = "";

    (CATEGORIES[type] || []).forEach(nom => {
        const option = document.createElement("option");
        option.value = nom;
        option.textContent = nom;
        categorie.appendChild(option);
    });
}

function ouvrirFormulaire(type = "revenu") {
    cacherToutesLesPages();

    document.getElementById("formulaire-section")
        .classList.remove("hidden");

    document.getElementById("type").value = type;

    document.getElementById("titre-formulaire").textContent =
        type === "revenu" ? "Nouveau revenu" : "Nouvelle dépense";

    document.getElementById("date-operation").value =
        dateAujourdHui();

    changerCategories();
}

/* ENREGISTRER UNE OPÉRATION */

async function enregistrerOperation() {
    const type = document.getElementById("type").value;
    const categorie = document.getElementById("categorie").value;
    const montant = Number(document.getElementById("montant").value);
    const compte = document.getElementById("compte").value;
    const date = document.getElementById("date-operation").value;
    const note = document.getElementById("note").value.trim();

    if (!Number.isFinite(montant) || montant <= 0) {
        alert("Veuillez saisir un montant valide.");
        return;
    }

    if (!date || date > dateAujourdHui()) {
        alert("Veuillez saisir une date valide.");
        return;
    }

    const userId = utilisateurId();

    if (!userId) {
        alert("Veuillez vous connecter.");
        return;
    }

    const bouton = document.querySelector(
        "#formulaire-section .main-button"
    );

    if (bouton) bouton.disabled = true;

    try {
        const { error } = await client
            .from("operations")
            .insert({
                user_id: userId,
                type,
                categorie,
                montant,
                compte,
                date,
                note
            });

        if (error) throw error;

        document.getElementById("montant").value = "";
        document.getElementById("note").value = "";

        await chargerDonnees();

        retourAccueil();

        alert("Opération enregistrée avec succès !");

    } catch (error) {
        console.error(error);
        alert("Erreur d'enregistrement : " + error.message);
    } finally {
        if (bouton) bouton.disabled = false;
    }
}

/* HISTORIQUE */

function afficherOperations() {
    cacherToutesLesPages();

    document.getElementById("operations-section")
        .classList.remove("hidden");

    const historique = document.getElementById("historique");
    historique.innerHTML = "";

    if (!operations.length) {
        historique.textContent = "Aucune opération enregistrée.";
        return;
    }

    operations.forEach(operation => {
        const ligne = document.createElement("div");
        ligne.className = "history-item";

        const informations = document.createElement("div");
        const titre = document.createElement("strong");
        titre.textContent = operation.categorie;

        const detail = document.createElement("p");
        detail.textContent =
            operation.date + " • " +
            (COMPTES[operation.compte] || operation.compte) +
            (operation.note ? " • " + operation.note : "");

        informations.append(titre, detail);

        const montant = document.createElement("strong");
        montant.className = "history-amount";

        montant.textContent =
            (operation.type === "revenu" ? "+ " : "- ") +
            formatAr(operation.montant);

        montant.style.color =
            operation.type === "revenu" ? "#00E69A" : "#FF7182";

        ligne.append(informations, montant);
        historique.appendChild(ligne);
    });

    afficherDernieresOperations();
}

function afficherDernieresOperations() {
    const element = document.getElementById("dernieres-operations");
    if (!element) return;

    element.innerHTML = "";

    if (!operations.length) {
        element.textContent = "Aucune opération pour le moment.";
        return;
    }

    operations.slice(0, 5).forEach(operation => {
        const ligne = document.createElement("div");
        ligne.className = "history-item";

        const titre = document.createElement("strong");
        titre.textContent = operation.categorie;

        const montant = document.createElement("strong");
        montant.textContent =
            (operation.type === "revenu" ? "+ " : "- ") +
            formatAr(operation.montant);

        montant.style.color =
            operation.type === "revenu" ? "#00E69A" : "#FF7182";

        ligne.append(titre, montant);
        element.appendChild(ligne);
    });
}

/* COMPTES */

function afficherComptes() {
    cacherToutesLesPages();

    document.getElementById("comptes-section")
        .classList.remove("hidden");

    const liste = document.getElementById("liste-comptes");
    liste.innerHTML = "";

    Object.entries(COMPTES).forEach(([cle, nom]) => {
        const carte = document.createElement("div");
        carte.className = "account-card";

        const titre = document.createElement("p");
        titre.textContent = nom;

        const solde = document.createElement("h3");
        solde.textContent = formatAr(soldeCompte(cle));

        carte.append(titre, solde);
        liste.appendChild(carte);
    });
}

/* BUDGET - AFFICHAGE */

function afficherBudget(depenses) {
    const reste = document.getElementById("reste-budget");
    const info = document.getElementById("budget-info");
    const progression = document.getElementById("progression");

    if (!reste || !info || !progression) return;

    if (!budgetMensuel) {
        reste.textContent = "Non défini";
        info.textContent = "Définissez votre budget mensuel.";
        progression.style.width = "0%";
        return;
    }

    reste.textContent = formatAr(budgetMensuel - depenses);

    info.textContent =
        formatAr(depenses) + " dépensés sur " +
        formatAr(budgetMensuel);

    progression.style.width =
        Math.min((depenses / budgetMensuel) * 100, 100) + "%";
}

/* RÉCAPITULATIF */

function afficherRecap() {
    const moisElement = document.getElementById("mois-recap");
    if (!moisElement) return;

    if (!moisElement.value) {
        moisElement.value = moisActuel();
    }

    const mois = moisElement.value;

    const depenses = operations.filter(op =>
        op.type === "depense" &&
        op.date?.startsWith(mois)
    );

    const groupes = {};

    depenses.forEach(op => {
        groupes[op.categorie] =
            (groupes[op.categorie] || 0) + Number(op.montant);
    });

    const total = depenses.reduce(
        (s, op) => s + Number(op.montant), 0
    );

    document.getElementById("total-recap").textContent =
        formatAr(total);

    document.getElementById("total-tableau").textContent =
        formatAr(total);

    const tableau = document.getElementById("tableau-recap");
    tableau.innerHTML = "";

    const barres = document.getElementById("barres-recap");
    barres.innerHTML = "";

    Object.entries(groupes)
        .sort((a, b) => b[1] - a[1])
        .forEach(([categorie, montant]) => {
            const part = total ? montant / total * 100 : 0;

            const ligne = document.createElement("tr");

            [categorie, formatAr(montant), part.toFixed(1) + " %"]
                .forEach(valeur => {
                    const cellule = document.createElement("td");
                    cellule.textContent = valeur;
                    ligne.appendChild(cellule);
                });

            tableau.appendChild(ligne);

            const bloc = document.createElement("div");
            bloc.className = "recap-bar-item";

            const label = document.createElement("div");
            label.className = "recap-bar-label";

            const nom = document.createElement("span");
            nom.textContent = categorie;

            const valeur = document.createElement("span");
            valeur.textContent = formatAr(montant);

            label.append(nom, valeur);

            const track = document.createElement("div");
            track.className = "recap-track";

            const barre = document.createElement("div");
            barre.style.width = part + "%";

            track.appendChild(barre);
            bloc.append(label, track);
            barres.appendChild(bloc);
        });

    if (!depenses.length) {
        tableau.innerHTML =
            '<tr><td colspan="3">Aucune dépense enregistrée.</td></tr>';

        barres.textContent = "Aucune donnée disponible.";
    }
}

/* NAVIGATION */

function cacherToutesLesPages() {
    document.querySelectorAll("main > section").forEach(section => {
        section.classList.add("hidden");
    });
}

function changerPage(page, bouton) {
    cacherToutesLesPages();

    const section = document.getElementById(
        page === "operations" ? "operations-section" :
        page === "comptes" ? "comptes-section" :
        page === "recap" ? "recap-section" : "accueil"
    );

    section?.classList.remove("hidden");

    if (page === "operations") afficherOperations();
    if (page === "comptes") afficherComptes();
    if (page === "recap") afficherRecap();

    document.querySelectorAll(".nav-item").forEach(element => {
        element.classList.remove("active");
    });

    bouton?.classList.add("active");
}

function retourAccueil() {
    changerPage("accueil", document.querySelector(".nav-item"));
}

/* DÉMARRAGE */

document.addEventListener("DOMContentLoaded", () => {
    document.getElementById("date-operation").value =
        dateAujourdHui();

    document.getElementById("mois-recap").value =
        moisActuel();

    changerCategories();
});
