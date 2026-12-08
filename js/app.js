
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

    remplirFiltreCategories("ops");
    const liste = filtrerOperations("ops");
    genererLignesTableau(liste, "historique-tableau", "total-operations");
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
    } else if (page === "recap") {
        document.getElementById("recap-section")
            .classList.remove("hidden");

        afficherRecap();
    } else {
        document.getElementById("accueil")
            .classList.remove("hidden");

        afficherOperationsAccueil();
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




/* ==========================================
   FILTRES ET TABLEAUX D'OPÉRATIONS
========================================== */

function onFiltrePeriodeChange(prefixe) {
    const valeur = document.getElementById("filtre-periode-" + prefixe).value;
    const dates = document.getElementById("filtre-dates-" + prefixe);

    if (valeur === "personnalise") {
        dates.classList.remove("hidden");
    } else {
        dates.classList.add("hidden");
    }

    if (prefixe === "accueil") {
        afficherOperationsAccueil();
    } else {
        afficherOperations();
    }
}

function remplirFiltreCategories(prefixe) {
    const select = document.getElementById("filtre-categorie-" + prefixe);
    if (!select) return;

    const valeurActuelle = select.value;
    select.innerHTML = '<option value="tout">Toutes</option>';

    const toutesCategories = new Set();
    Object.values(CATEGORIES).forEach(liste => {
        liste.forEach(cat => toutesCategories.add(cat));
    });

    Array.from(toutesCategories).sort().forEach(cat => {
        const option = document.createElement("option");
        option.value = cat;
        option.textContent = cat;
        select.appendChild(option);
    });

    if (valeurActuelle) select.value = valeurActuelle;
}

function filtrerOperations(prefixe) {
    const periode = document.getElementById("filtre-periode-" + prefixe).value;
    const type = document.getElementById("filtre-type-" + prefixe).value;
    const compte = document.getElementById("filtre-compte-" + prefixe).value;
    const categorie = document.getElementById("filtre-categorie-" + prefixe).value;

    let dateDebut = null;
    let dateFin = null;

    const aujourdHui = dateAujourdHui();
    const moisCourant = moisActuel();

    if (periode === "mois") {
        dateDebut = moisCourant + "-01";
        dateFin = aujourdHui;
    } else if (periode === "mois-dernier") {
        const d = new Date();
        d.setMonth(d.getMonth() - 1);
        const moisPrecedent = d.toISOString().slice(0, 7);
        const dernierJour = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        dateDebut = moisPrecedent + "-01";
        dateFin = moisPrecedent + "-" + String(dernierJour).padStart(2, "0");
    } else if (periode === "semaine") {
        const d = new Date();
        d.setDate(d.getDate() - 7);
        dateDebut = d.toISOString().slice(0, 10);
        dateFin = aujourdHui;
    } else if (periode === "aujourdhui") {
        dateDebut = aujourdHui;
        dateFin = aujourdHui;
    } else if (periode === "personnalise") {
        dateDebut = document.getElementById("filtre-debut-" + prefixe).value || null;
        dateFin = document.getElementById("filtre-fin-" + prefixe).value || null;
    }

    return operations.filter(op => {
        if (dateDebut && op.date < dateDebut) return false;
        if (dateFin && op.date > dateFin) return false;
        if (type !== "tout" && op.type !== type) return false;
        if (compte !== "tout" && op.compte !== compte) return false;
        if (categorie !== "tout" && op.categorie !== categorie) return false;
        return true;
    });
}

function genererLignesTableau(liste, tbodyId, totalId) {
    const tbody = document.getElementById(tbodyId);
    const totalElement = document.getElementById(totalId);

    if (!tbody) return;
    tbody.innerHTML = "";

    if (liste.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6">Aucune opération.</td></tr>';
        if (totalElement) totalElement.textContent = "0 Ar";
        return;
    }

    const triees = [...liste].sort((a, b) => b.date.localeCompare(a.date));
    let total = 0;

    triees.forEach(op => {
        const tr = document.createElement("tr");

        const tdDate = document.createElement("td");
        tdDate.textContent = op.date;

        const tdType = document.createElement("td");
        tdType.textContent = op.type === "revenu" ? "Revenu" : "Dépense";
        tdType.style.color = op.type === "revenu" ? "#00E69A" : "#FF6376";

        const tdCat = document.createElement("td");
        tdCat.textContent = op.categorie;

        const tdCompte = document.createElement("td");
        tdCompte.textContent = COMPTES[op.compte] || op.compte;

        const tdMontant = document.createElement("td");
        tdMontant.textContent = (op.type === "revenu" ? "+ " : "- ") + formatAr(op.montant);
        tdMontant.style.color = op.type === "revenu" ? "#00E69A" : "#FF6376";
        tdMontant.style.whiteSpace = "nowrap";

        const tdNote = document.createElement("td");
        tdNote.textContent = op.note || "—";

        tr.append(tdDate, tdType, tdCat, tdCompte, tdMontant, tdNote);
        tbody.appendChild(tr);

        if (op.type === "revenu") {
            total += op.montant;
        } else {
            total -= op.montant;
        }
    });

    if (totalElement) {
        totalElement.textContent = formatAr(total);
        totalElement.style.color = total >= 0 ? "#00E69A" : "#FF6376";
    }
}

function afficherOperationsAccueil() {
    remplirFiltreCategories("accueil");
    const liste = filtrerOperations("accueil");
    genererLignesTableau(liste, "operations-accueil", "total-operations-accueil");
}



/* ==========================================
   RÉCAPITULATIF
========================================== */

function afficherRecap() {
    const moisInput = document.getElementById("mois-recap");
    let mois = moisInput && moisInput.value ? moisInput.value : moisActuel();

    // Si le champ est vide, on le pré-remplit avec le mois courant
    if (moisInput && !moisInput.value) {
        moisInput.value = mois;
    }

    // Filtrer les dépenses du mois sélectionné
    const depensesMois = operations.filter(op =>
        op.type === "depense" && op.date.startsWith(mois)
    );

    // Calcul du total
    const total = depensesMois.reduce((sum, op) => sum + op.montant, 0);

    // Affichage du total
    const totalElement = document.getElementById("total-recap");
    if (totalElement) totalElement.textContent = formatAr(total);

    // Regrouper par catégorie
    const parCategorie = {};
    depensesMois.forEach(op => {
        if (!parCategorie[op.categorie]) parCategorie[op.categorie] = 0;
        parCategorie[op.categorie] += op.montant;
    });

    // Trier par montant décroissant
    const categoriesTriees = Object.entries(parCategorie)
        .sort((a, b) => b[1] - a[1]);

    // Remplir le tableau par catégorie
    const tbody = document.getElementById("tableau-recap");
    const totalTableau = document.getElementById("total-tableau");

    if (tbody) {
        tbody.innerHTML = "";

        if (categoriesTriees.length === 0) {
            tbody.innerHTML = '<tr><td colspan="3">Aucune dépense.</td></tr>';
            if (totalTableau) totalTableau.textContent = "0 Ar";
        } else {
            categoriesTriees.forEach(([categorie, montant]) => {
                const part = total > 0 ? (montant / total * 100).toFixed(1) : 0;
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td>${categorie}</td>
                    <td style="white-space:nowrap">${formatAr(montant)}</td>
                    <td>${part} %</td>
                `;
                tbody.appendChild(tr);
            });
            if (totalTableau) totalTableau.textContent = formatAr(total);
        }
    }

    // Remplir les barres de répartition
    const barres = document.getElementById("barres-recap");
    if (barres) {
        barres.innerHTML = "";

        if (categoriesTriees.length === 0) {
            barres.innerHTML = '<p class="muted">Aucune dépense à afficher.</p>';
        } else {
            categoriesTriees.forEach(([categorie, montant]) => {
                const part = total > 0 ? (montant / total * 100) : 0;
                const barre = document.createElement("div");
                barre.className = "recap-bar-item";
                barre.innerHTML = 
                    <div class="recap-bar-label">
                        <span>${categorie}</span>
                        <span>${formatAr(montant)}</span>
                    </div>
                    <div class="recap-track">
                        <div class="progress-fill" style="width:${part}%"></div>
                    </div>
                `;
                barres.appendChild(barre);
            });
        }
    }

    // Remplir le détail des dépenses du mois
    const detailTbody = document.getElementById("detail-depenses-recap");
    const totalDetail = document.getElementById("total-detail-recap");

    if (detailTbody) {
        const depensesTriees = [...depensesMois].sort((a, b) =>
            b.date.localeCompare(a.date)
        );

        detailTbody.innerHTML = "";

        if (depensesTriees.length === 0) {
            detailTbody.innerHTML = '<tr><td colspan="5">Aucune dépense.</td></tr>';
            if (totalDetail) totalDetail.textContent = "0 Ar";
        } else {
            depensesTriees.forEach(op => {
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td style="white-space:nowrap">${op.date}</td>
                    <td>${op.categorie}</td>
                    <td>${COMPTES[op.compte] || op.compte}</td>
                    <td style="color:#FF6376;white-space:nowrap">- ${formatAr(op.montant)}</td>
                    <td>${op.note || "—"}</td>
                `;
                detailTbody.appendChild(tr);
            });
            if (totalDetail) {
                totalDetail.textContent = formatAr(total);
                totalDetail.style.color = "#FF6376";
            }
        }
    }
}