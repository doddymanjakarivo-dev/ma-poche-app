/* ==========================================
   MA POCHE - MOTEUR PRINCIPAL
   Version 2.4 - Notifications dynamiques
========================================== */

const CATEGORIES = {
    revenu: ["Salaire", "Commerce", "Activités secondaires", "Autres revenus"],
    depense: ["Nourriture et provisions", "Loyer", "Eau et électricité", "Transport", "Santé", "Éducation", "Vêtements", "Autres dépenses"],
    ajustement: ["Correction", "Erreur de saisie", "Autre ajustement"]
};

const COMPTES = { 
    liquide: "Argent liquide", 
    banque: "Banque", 
    mobile: "Mobile Money", 
    epargne: "Épargne"
};

let operations = [];
let budgetMensuel = {};

// ==========================================
// NOTIFICATION DYNAMIQUE (TOAST)
// ==========================================
function afficherNotification(message, estErreur = false) {
    const toast = document.createElement("div");
    toast.className = "toast" + (estErreur ? " error" : "");
    
    const icone = estErreur ? "❌" : "✅";
    toast.innerHTML = `<span>${icone}</span> <span>${message}</span>`;
    
    document.body.appendChild(toast);
    
    // Animation d'apparition
    setTimeout(() => toast.classList.add("show"), 10);
    
    // Disparition après 3 secondes
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 400);
    }, 3000);
}

// ==========================================
// CHARGEMENT DES DONNÉES DEPUIS SUPABASE
// ==========================================
async function chargerDonnees() {
    if (!window.supabaseClient) return;
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) return;

    try {
        const { data: ops, error: errOps } = await window.supabaseClient
            .from('operations')
            .select('*')
            .order('date', { ascending: false });
        
        if (errOps) throw errOps;
        operations = ops || [];

        const { data: budgets, error: errBudgets } = await window.supabaseClient
            .from('budgets')
            .select('*');
        
        if (errBudgets) throw errBudgets;
        
        budgetMensuel = {};
        (budgets || []).forEach(b => {
            budgetMensuel[b.mois] = Number(b.montant);
        });

    } catch (erreur) {
        console.error("Erreur de chargement Supabase :", erreur);
        operations = [];
        budgetMensuel = {};
    }
}

// ==========================================
// SAUVEGARDE VERS SUPABASE
// ==========================================
async function sauvegarderOperation(operation) {
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) throw new Error("Utilisateur non connecté");

    const { error } = await window.supabaseClient
        .from('operations')
        .insert({
            user_id: user.id,
            type: operation.type,
            categorie: operation.categorie,
            montant: operation.montant,
            signe: operation.signe || 1,
            compte: operation.compte,
            date: operation.date,
            note: operation.note
        });

    if (error) throw error;
}

async function sauvegarderBudget(mois, montant) {
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) throw new Error("Utilisateur non connecté");

    const { error } = await window.supabaseClient
        .from('budgets')
        .upsert(
            { user_id: user.id, mois: mois, montant: montant },
            { onConflict: 'user_id, mois' }
        );

    if (error) throw error;
}

// ==========================================
// UTILITAIRES
// ==========================================
function formatAr(montant) {
    return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(montant) + " Ar";
}

function dateAujourdHui() {
    const maintenant = new Date();
    const decalage = maintenant.getTimezoneOffset() * 60000;
    return new Date(maintenant - decalage).toISOString().slice(0, 10);
}

function moisActuel() { return dateAujourdHui().slice(0, 7); }

function montantEffectif(operation) {
    if (operation.type === "depense") return -Math.abs(operation.montant);
    if (operation.type === "revenu" || operation.type === "ajustement") {
        return operation.signe === -1 ? -Math.abs(operation.montant) : Math.abs(operation.montant);
    }
    return 0;
}

function soldeCompte(compte) {
    return operations.reduce((total, operation) => {
        if (operation.compte !== compte) return total;
        return total + montantEffectif(operation);
    }, 0);
}

function calculerSoldes() {
    let revenus = 0;
    let depenses = 0;

    operations.forEach(operation => {
        if (!operation.date.startsWith(moisActuel())) return;
        const m = montantEffectif(operation);
        if (m >= 0) revenus += m;
        else depenses += Math.abs(m);
    });

    const argentDisponible = soldeCompte("liquide") + soldeCompte("banque") + soldeCompte("mobile");
    const epargne = soldeCompte("epargne");

    document.getElementById("solde").textContent = formatAr(argentDisponible);
    document.getElementById("revenus").textContent = formatAr(revenus);
    document.getElementById("depenses").textContent = formatAr(depenses);
    document.getElementById("epargne").textContent = formatAr(epargne);
}

// ==========================================
// GESTION DU FORMULAIRE
// ==========================================
function changerCategories() {
    const type = document.getElementById("type").value;
    const categorie = document.getElementById("categorie");
    const sensDiv = document.getElementById("sens-operation");

    categorie.innerHTML = "";

    CATEGORIES[type].forEach(nom => {
        const option = document.createElement("option");
        option.value = nom;
        option.textContent = nom;
        categorie.appendChild(option);
    });

    if (sensDiv) {
        if (type === "ajustement" || type === "revenu") {
            sensDiv.classList.remove("hidden");
        } else {
            sensDiv.classList.add("hidden");
        }
    }
}

function ouvrirFormulaire(type = "revenu") {
    cacherToutesLesPages();
    document.getElementById("formulaire-section").classList.remove("hidden");
    document.getElementById("type").value = type;
    document.getElementById("titre-formulaire").textContent =
        type === "revenu" ? "Nouveau revenu" :
        type === "depense" ? "Nouvelle dépense" : "Nouvel ajustement";
    document.getElementById("date-operation").value = dateAujourdHui();
    changerCategories();
}

async function enregistrerOperation() {
    const type = document.getElementById("type").value;
    const categorie = document.getElementById("categorie").value;
    const montant = Number(document.getElementById("montant").value);
    const compte = document.getElementById("compte").value;
    const date = document.getElementById("date-operation").value;
    const note = document.getElementById("note").value.trim();

    if (!Number.isFinite(montant) || montant <= 0) {
        afficherNotification("Veuillez saisir un montant valide.", true);
        return;
    }

    if (!date || date > dateAujourdHui()) {
        afficherNotification("Veuillez saisir une date valide.", true);
        return;
    }

    let signe = 1;
    if (type === "ajustement" || type === "revenu") {
        const sensChecked = document.querySelector('input[name="sens"]:checked');
        if (sensChecked && sensChecked.value === "negatif") signe = -1;
    }

    const operation = {
        type,
        categorie,
        montant: Math.abs(montant),
        signe,
        compte,
        date,
        note
    };

    try {
        await sauvegarderOperation(operation);
        await chargerDonnees();
        calculerSoldes();
        afficherOperations();
        afficherResumeRevenus();
        
        afficherNotification("Opération enregistrée avec succès !");
        retourAccueil();
    } catch (error) {
        afficherNotification("Erreur : " + error.message, true);
    }

    document.getElementById("montant").value = "";
    document.getElementById("note").value = "";
}

// ==========================================
// AFFICHAGE
// ==========================================
function afficherOperations() {
    cacherToutesLesPages();
    document.getElementById("operations-section").classList.remove("hidden");
    remplirFiltreCategories("ops");
    genererLignesTableau(filtrerOperations("ops"), "historique-tableau", "total-operations");
}

function afficherComptes() {
    cacherToutesLesPages();
    document.getElementById("comptes-section").classList.remove("hidden");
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

function cacherToutesLesPages() {
    document.querySelectorAll("main > section").forEach(section => section.classList.add("hidden"));
}

function changerPage(page, bouton) {
    cacherToutesLesPages();
    if (page === "operations") {
        document.getElementById("operations-section").classList.remove("hidden");
        afficherOperations();
    } else if (page === "comptes") {
        afficherComptes();
    } else if (page === "recap") {
        document.getElementById("recap-section").classList.remove("hidden");
        afficherRecap();
    } else {
        document.getElementById("accueil").classList.remove("hidden");
        afficherOperationsAccueil();
    }
    document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
    if (bouton) bouton.classList.add("active");
}

function retourAccueil() {
    cacherToutesLesPages();
    document.getElementById("accueil").classList.remove("hidden");
    document.querySelectorAll(".nav-item").forEach(el => el.classList.remove("active"));
    document.querySelector(".nav-item")?.classList.add("active");
}

document.addEventListener("DOMContentLoaded", async () => {
    await chargerDonnees();
    document.getElementById("date-operation").value = dateAujourdHui();
    changerCategories();
    calculerSoldes();
    afficherOperations();
});

// ==========================================
// FILTRES ET TABLEAUX
// ==========================================
function onFiltrePeriodeChange(prefixe) {
    const valeur = document.getElementById("filtre-periode-" + prefixe).value;
    const dates = document.getElementById("filtre-dates-" + prefixe);
    if (valeur === "personnalise") dates.classList.remove("hidden");
    else dates.classList.add("hidden");
    if (prefixe === "accueil") afficherOperationsAccueil();
    else afficherOperations();
}

function remplirFiltreCategories(prefixe) {
    const select = document.getElementById("filtre-categorie-" + prefixe);
    if (!select) return;
    const valeurActuelle = select.value;
    select.innerHTML = '<option value="tout">Toutes</option>';
    const toutesCategories = new Set();
    Object.values(CATEGORIES).forEach(liste => liste.forEach(cat => toutesCategories.add(cat)));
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
    let dateDebut = null, dateFin = null;
    const aujourdHui = dateAujourdHui(), moisCourant = moisActuel();

    if (periode === "mois") { dateDebut = moisCourant + "-01"; dateFin = aujourdHui; }
    else if (periode === "mois-dernier") {
        const d = new Date(); d.setMonth(d.getMonth() - 1);
        const moisPrecedent = d.toISOString().slice(0, 7);
        const dernierJour = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
        dateDebut = moisPrecedent + "-01";
        dateFin = moisPrecedent + "-" + String(dernierJour).padStart(2, "0");
    }
    else if (periode === "semaine") { const d = new Date(); d.setDate(d.getDate() - 7); dateDebut = d.toISOString().slice(0, 10); dateFin = aujourdHui; }
    else if (periode === "aujourdhui") { dateDebut = aujourdHui; dateFin = aujourdHui; }
    else if (periode === "personnalise") {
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
        const m = montantEffectif(op);

        const tdDate = document.createElement("td"); tdDate.textContent = op.date;
        const tdType = document.createElement("td");
        tdType.textContent = op.type === "revenu" ? "Revenu" : op.type === "depense" ? "Dépense" : "Ajustement";
        tdType.style.color = m >= 0 ? "#00E69A" : "#FF6376";

        const tdCat = document.createElement("td"); tdCat.textContent = op.categorie;
        const tdCompte = document.createElement("td"); tdCompte.textContent = COMPTES[op.compte] || op.compte;

        const tdMontant = document.createElement("td");
        tdMontant.textContent = (m >= 0 ? "+ " : "- ") + formatAr(Math.abs(m));
        tdMontant.style.color = m >= 0 ? "#00E69A" : "#FF6376";
        tdMontant.style.whiteSpace = "nowrap";

        const tdNote = document.createElement("td"); tdNote.textContent = op.note || "—";

        tr.append(tdDate, tdType, tdCat, tdCompte, tdMontant, tdNote);
        tbody.appendChild(tr);
        total += m;
    });

    if (totalElement) {
        totalElement.textContent = formatAr(total);
        totalElement.style.color = total >= 0 ? "#00E69A" : "#FF6376";
    }
}

function afficherOperationsAccueil() {
    afficherResumeRevenus();
    remplirFiltreCategories("accueil");
    genererLignesTableau(filtrerOperations("accueil"), "operations-accueil", "total-operations-accueil");
}

// ==========================================
// RÉCAPITULATIF DES REVENUS
// ==========================================
function afficherResumeRevenus() {
    const container = document.getElementById("resume-revenus-content");
    if (!container) return;

    const moisCourant = moisActuel();
    
    const revenusMois = operations.filter(op => {
        if (op.type !== "revenu" || !op.date.startsWith(moisCourant)) return false;
        if (op.signe === -1) return false; 
        return true;
    });

    if (revenusMois.length === 0) {
        container.innerHTML = '<p class="muted">Aucun revenu enregistré ce mois-ci.</p>';
        return;
    }

    let totalGlobal = 0;
    const parCategorie = {};
    const parCompte = {};

    revenusMois.forEach(op => {
        const m = Math.abs(op.montant);
        totalGlobal += m;
        
        if (!parCategorie[op.categorie]) parCategorie[op.categorie] = 0;
        parCategorie[op.categorie] += m;

        if (!parCompte[op.compte]) parCompte[op.compte] = 0;
        parCompte[op.compte] += m;
    });

    let html = `<h2 style="margin-bottom: 1rem; color: #76FFD0;">Total : ${formatAr(totalGlobal)}</h2>`;
    
    html += `<h4 style="margin-top: 1rem; color: #ccc; font-size: 0.9rem;">Par catégorie</h4>`;
    html += `<table style="width: 100%; font-size: 0.9rem; margin-bottom: 1rem;">`;
    for (const [cat, montant] of Object.entries(parCategorie).sort((a,b) => b[1]-a[1])) {
        html += `<tr><td>${cat}</td><td style="text-align:right; color:#00E69A">${formatAr(montant)}</td></tr>`;
    }
    html += `</table>`;

    html += `<h4 style="margin-top: 1rem; color: #ccc; font-size: 0.9rem;">Par compte</h4>`;
    html += `<table style="width: 100%; font-size: 0.9rem;">`;
    for (const [compte, montant] of Object.entries(parCompte).sort((a,b) => b[1]-a[1])) {
        const nomCompte = COMPTES[compte] || compte;
        html += `<tr><td>${nomCompte}</td><td style="text-align:right; color:#00E69A">${formatAr(montant)}</td></tr>`;
    }
    html += `</table>`;

    container.innerHTML = html;
}

// ==========================================
// RÉCAPITULATIF GÉNÉRAL (Onglet Récap)
// ==========================================
function afficherRecap() {
    const moisInput = document.getElementById("mois-recap");
    let mois = moisInput && moisInput.value ? moisInput.value : moisActuel();
    if (moisInput && !moisInput.value) moisInput.value = mois;

    const depensesMois = operations.filter(op => {
        if (!op.date.startsWith(mois)) return false;
        const m = montantEffectif(op);
        return m < 0;
    });

    const total = depensesMois.reduce((sum, op) => sum + Math.abs(montantEffectif(op)), 0);

    const totalElement = document.getElementById("total-recap");
    if (totalElement) totalElement.textContent = formatAr(total);

    const parCategorie = {};
    depensesMois.forEach(op => {
        if (!parCategorie[op.categorie]) parCategorie[op.categorie] = 0;
        parCategorie[op.categorie] += Math.abs(montantEffectif(op));
    });

    const categoriesTriees = Object.entries(parCategorie).sort((a, b) => b[1] - a[1]);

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
                tr.innerHTML = `<td>${categorie}</td><td style="white-space:nowrap">${formatAr(montant)}</td><td>${part} %</td>`;
                tbody.appendChild(tr);
            });
            if (totalTableau) totalTableau.textContent = formatAr(total);
        }
    }

    const barres = document.getElementById("barres-recap");
    if (barres) {
        barres.innerHTML = "";
        if (categoriesTriees.length === 0) barres.innerHTML = '<p class="muted">Aucune dépense à afficher.</p>';
        else {
            categoriesTriees.forEach(([categorie, montant]) => {
                const part = total > 0 ? (montant / total * 100) : 0;
                const barre = document.createElement("div");
                barre.className = "recap-bar-item";
                barre.innerHTML = `
                    <div class="recap-bar-label"><span>${categorie}</span><span>${formatAr(montant)}</span></div>
                    <div class="recap-track"><div class="progress-fill" style="width:${part}%"></div></div>
                `;
                barres.appendChild(barre);
            });
        }
    }

    const detailTbody = document.getElementById("detail-depenses-recap");
    const totalDetail = document.getElementById("total-detail-recap");
    if (detailTbody) {
        const depensesTriees = [...depensesMois].sort((a, b) => b.date.localeCompare(a.date));
        detailTbody.innerHTML = "";
        if (depensesTriees.length === 0) {
            detailTbody.innerHTML = '<tr><td colspan="5">Aucune dépense.</td></tr>';
            if (totalDetail) totalDetail.textContent = "0 Ar";
        } else {
            depensesTriees.forEach(op => {
                const m = Math.abs(montantEffectif(op));
                const tr = document.createElement("tr");
                tr.innerHTML = `
                    <td style="white-space:nowrap">${op.date}</td>
                    <td>${op.categorie}</td>
                    <td>${COMPTES[op.compte] || op.compte}</td>
                    <td style="color:#FF6376;white-space:nowrap">- ${formatAr(m)}</td>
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