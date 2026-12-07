
/* ==========================================
   MA POCHE - MOTEUR PRINCIPAL
   Version 1.0
========================================== */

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
let budgetMensuel = {};

// Charger les données enregistrées
function chargerDonnees() {
    try {
        operations = JSON.parse(
            localStorage.getItem("maPocheOperations")
        ) || [];

        budgetMensuel = JSON.parse(
            localStorage.getItem("maPocheBudgets")
        ) || {};
    } catch (erreur) {
        console.error("Erreur de chargement :", erreur);
        operations = [];
        budgetMensuel = {};
    }
}

// Sauvegarder les données
function sauvegarderDonnees() {
    localStorage.setItem(
        "maPocheOperations",
        JSON.stringify(operations)
    );

    localStorage.setItem(
        "maPocheBudgets",
        JSON.stringify(budgetMensuel)
    );
}

// Formatage des Ariary
function formatAr(montant) {
    return new Intl.NumberFormat("fr-FR", {
        maximumFractionDigits: 0
    }).format(montant) + " Ar";
}

// Date locale
function dateAujourdHui() {
    const maintenant = new Date();
    const decalage = maintenant.getTimezoneOffset() * 60000;

    return new Date(maintenant - decalage)
        .toISOString()
        .slice(0, 10);
}

// Mois actuel
function moisActuel() {
    return dateAujourdHui().slice(0, 7);
}

// Calculer le solde d'un compte
function soldeCompte(compte) {
    return operations.reduce((total, operation) => {
        if (operation.compte !== compte) return total;

        return total + (
            operation.type === "revenu"
                ? operation.montant
                : -operation.montant
        );
    }, 0);
}

// Calculer les soldes généraux
function calculerSoldes() {
    let revenus = 0;
    let depenses = 0;

    operations.forEach(operation => {
        if (!operation.date.startsWith(moisActuel())) return;

        if (operation.type === "revenu") {
            revenus += operation.montant;
        } else {
            depenses += operation.montant;
        }
    });

    const argentDisponible =
        soldeCompte("liquide") +
        soldeCompte("banque") +
        soldeCompte("mobile");

    const epargne = soldeCompte("epargne");

    document.getElementById("solde").textContent =
        formatAr(argentDisponible);

    document.getElementById("revenus").textContent =
        formatAr(revenus);

    document.getElementById("depenses").textContent =
        formatAr(depenses);

    document.getElementById("epargne").textContent =
        formatAr(epargne);

    afficherBudget(depenses);
}

// Afficher les catégories
function changerCategories() {
    const type = document.getElementById("type").value;
    const categorie = document.getElementById("categorie");

    categorie.innerHTML = "";

    CATEGORIES[type].forEach(nom => {
        const option = document.createElement("option");
        option.value = nom;
        option.textContent = nom;
        categorie.appendChild(option);
    });
}

// Ouvrir le formulaire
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

// Enregistrer une opération
function enregistrerOperation() {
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

    const operation = {
        id: Date.now() + Math.random(),
        type,
        categorie,
        montant,
        compte,
        date,
        note
    };

    operations.push(operation);

    sauvegarderDonnees();

    document.getElementById("montant").value = "";
    document.getElementById("note").value = "";

    calculerSoldes();
    afficherOperations();

    alert("Opération enregistrée avec succès !");

    retourAccueil();
}

// Afficher l'historique
function afficherOperations() {
    cacherToutesLesPages();

    const section = document.getElementById("operations-section");
    section.classList.remove("hidden");

    const historique = document.getElementById("historique");

    historique.innerHTML = "";

    if (operations.length === 0) {
        historique.textContent = "Aucune opération enregistrée.";
        return;
    }

    const liste = [...operations].sort((a, b) =>
        b.date.localeCompare(a.date)
    );

    liste.forEach(operation => {
        const ligne = document.createElement("div");
        ligne.className = "history-item";

        const informations = document.createElement("div");

        const titre = document.createElement("strong");
        titre.textContent = operation.categorie;

        const detail = document.createElement("p");
        detail.textContent =
            operation.date + " • " +
            COMPTES[operation.compte] +
            (operation.note ? " • " + operation.note : "");

        informations.append(titre, detail);

        const montant = document.createElement("strong");

        montant.textContent =
            (operation.type === "revenu" ? "+ " : "- ") +
            formatAr(operation.montant);

        montant.style.color =
            operation.type === "revenu" ? "#00E69A" : "#FF6376";

        ligne.append(informations, montant);
        historique.appendChild(ligne);
    });
}

// Afficher la trésorerie
function afficherComptes() {
    cacherToutesLesPages();

    document.getElementById("comptes-section")
        .classList.remove("hidden");

    const liste = document.getElementById("liste-comptes");
    liste.innerHTML = "";

    Object.entries(COMPTES).forEach(([cle, nom]) => {
        const carte = document.createElement("div");
        carte.className = "card";

        const titre = document.createElement("h3");
        titre.textContent = nom;

        const solde = document.createElement("h2");
        solde.textContent = formatAr(soldeCompte(cle));

        carte.append(titre, solde);
        liste.appendChild(carte);
    });
}

// Enregistrer le budget mensuel
function enregistrerBudget() {
    const montant = Number(
        document.getElementById("budget-saisie").value
    );

    if (!Number.isFinite(montant) || montant <= 0) {
        alert("Veuillez saisir un budget valide.");
        return;
    }

    budgetMensuel[moisActuel()] = montant;

    sauvegarderDonnees();

    document.getElementById("budget-saisie").value = "";

    afficherBudget(
        depensesDuMois()
    );

    alert("Votre budget a été enregistré !");
}

// Calculer les dépenses du mois
function depensesDuMois() {
    return operations.reduce((total, operation) => {
        if (
            operation.type === "depense" &&
            operation.date.startsWith(moisActuel())
        ) {
            return total + operation.montant;
        }

        return total;
    }, 0);
}

// Afficher le budget
function afficherBudget(depenses) {
    const budget = budgetMensuel[moisActuel()];

    const reste = document.getElementById("reste-budget");
    const info = document.getElementById("budget-info");
    const progression = document.getElementById("progression");

    if (!budget) {
        reste.textContent = "Non défini";
        info.textContent = "Définissez votre budget mensuel.";
        progression.style.width = "0%";
        return;
    }

    const disponible = budget - depenses;
    const pourcentage = Math.min(
        (depenses / budget) * 100,
        100
    );

    reste.textContent = formatAr(disponible);

    info.textContent =
        formatAr(depenses) + " dépensés sur " +
        formatAr(budget);

    progression.style.width = pourcentage + "%";
}

// Navigation
function cacherToutesLesPages() {
    document.querySelectorAll("main > section").forEach(section => {
        section.classList.add("hidden");
    });
}

function changerPage(page, bouton) {
    cacherToutesLesPages();

    if (page === "operations") {
        document.getElementById("operations-section")
            .classList.remove("hidden");

        afficherOperations();
    } else if (page === "comptes") {
        afficherComptes();
    } else {
        document.getElementById("accueil")
            .classList.remove("hidden");
    }

    document.querySelectorAll(".nav-item").forEach(element => {
        element.classList.remove("active");
    });

    if (bouton) bouton.classList.add("active");
}

function retourAccueil() {
    cacherToutesLesPages();

    document.getElementById("accueil")
        .classList.remove("hidden");

    document.querySelectorAll(".nav-item").forEach(element => {
        element.classList.remove("active");
    });

    document.querySelector(".nav-item")
        ?.classList.add("active");
}

// Démarrage de l'application
document.addEventListener("DOMContentLoaded", () => {
    chargerDonnees();

    document.getElementById("date-operation").value =
        dateAujourdHui();

    changerCategories();

    calculerSoldes();
    afficherOperations();
});
