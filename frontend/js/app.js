// js/app.js
document.addEventListener('DOMContentLoaded', function() {
    // ===== GESTION DES ONGLETS =====
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabPanes = document.querySelectorAll('.tab-pane');
    
    tabButtons.forEach(button => {
        button.addEventListener('click', function() {
            // Retirer la classe active de tous les boutons
            tabButtons.forEach(btn => btn.classList.remove('active'));
            // Ajouter la classe active au bouton cliqué
            this.classList.add('active');
            
            // Cacher tous les panneaux
            tabPanes.forEach(pane => pane.classList.remove('active'));
            // Afficher le panneau correspondant
            document.getElementById(this.dataset.tab).classList.add('active');
        });
    });
    
    // ===== GÉNÉRATION DES DONNÉES =====
    document.getElementById('btn-generate').addEventListener('click', async function() {
        const nomChef = document.getElementById('nom-chef').value.trim();
        if (!nomChef) {
            alert('Veuillez entrer un nom de chef de groupe');
            return;
        }
        
        this.disabled = true;
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Génération...';
        
        try {
            const result = await api.generateData(nomChef);
            
            if (result.success) {
                // Mise à jour des infos
                document.getElementById('nb-eleves').textContent = result.nb_eleves;
                document.getElementById('seed-value').textContent = result.graine;
                document.getElementById('status-msg').textContent = '✅ Données générées';
                document.getElementById('status-msg').style.color = '#22c55e';
                document.getElementById('status-indicator').innerHTML = 
                    '<i class="fas fa-circle" style="color: #22c55e;"></i> Connecté';
                
                // Mettre à jour les statistiques
                await loadUnivariateStats();
                await loadBivariateStats();
                
                // Activer les autres fonctionnalités
                document.getElementById('btn-train').disabled = false;
                document.getElementById('btn-cluster').disabled = false;
                document.getElementById('btn-classify').disabled = false;
                
                showNotification('success', `Données générées pour ${nomChef} (${result.nb_eleves} élèves)`);
            }
        } catch (error) {
            console.error('Erreur:', error);
            showNotification('error', 'Erreur lors de la génération des données');
        }
        
        this.disabled = false;
        this.innerHTML = '<i class="fas fa-database"></i> Générer les données';
    });
    
    // ===== CHARGEMENT DES STATISTIQUES UNIVARIÉES =====
    async function loadUnivariateStats() {
        try {
            const stats = await api.getUnivariateStats();
            
            // Mise à jour des KPI
            document.getElementById('kpi-moyenne').textContent = stats.moyenne.toFixed(2);
            document.getElementById('kpi-mediane').textContent = stats.mediane.toFixed(2);
            document.getElementById('kpi-min').textContent = stats.min.toFixed(1);
            document.getElementById('kpi-max').textContent = stats.max.toFixed(1);
            document.getElementById('kpi-ecart-type').textContent = stats.ecart_type.toFixed(2);
            document.getElementById('kpi-aberrantes').textContent = stats.nb_aberrantes;
            
            // Graphiques
            createHistogram(stats.histogramme);
            createBoxplot(stats);
            
            // Conclusion automatique
            generateConclusion(stats);
            
        } catch (error) {
            console.error('Erreur chargement stats univariées:', error);
        }
    }
    
    // ===== CHARGEMENT DES STATISTIQUES BIVARIÉES =====
    async function loadBivariateStats() {
        try {
            const stats = await api.getBivariateStats();
            
            // Mise à jour des informations
            document.getElementById('eq-pente').textContent = stats.pente.toFixed(3);
            document.getElementById('eq-origine').textContent = stats.ordonnee_origine.toFixed(2);
            document.getElementById('correlation-r').textContent = stats.r.toFixed(3);
            document.getElementById('correlation-r2').textContent = stats.r2.toFixed(3);
            document.getElementById('correlation-p').textContent = stats.p_value.toExponential(3);
            
            // Graphique
            createScatterPlot(stats);
            
            // Simulateur
            const simHeures = document.getElementById('sim-heures');
            const btnPredict = document.getElementById('btn-predict');
            
            function updateSimulation() {
                const heures = parseFloat(simHeures.value) || 0;
                const notePredite = stats.ordonnee_origine + stats.pente * heures;
                document.getElementById('sim-result').textContent = notePredite.toFixed(2);
                
                // Afficher un avertissement si corrélation faible
                const warning = document.getElementById('sim-warning');
                if (Math.abs(stats.r) < 0.5) {
                    warning.style.display = 'flex';
                    warning.innerHTML = `
                        <i class="fas fa-triangle-exclamation"></i>
                        <span>⚠️ Corrélation faible (R = ${stats.r.toFixed(2)}) - Prédiction peu fiable</span>
                    `;
                } else {
                    warning.style.display = 'flex';
                    warning.innerHTML = `
                        <i class="fas fa-info-circle"></i>
                        <span>ℹ️ Corrélation modérée - Prédiction approximative</span>
                    `;
                }
            }
            
            simHeures.addEventListener('input', updateSimulation);
            btnPredict.addEventListener('click', updateSimulation);
            updateSimulation();
            
        } catch (error) {
            console.error('Erreur chargement stats bivariées:', error);
        }
    }
    
    // ===== GÉNÉRATION DE LA CONCLUSION =====
    function generateConclusion(stats) {
        const container = document.getElementById('conclusion-text');
        const moyenne = stats.moyenne;
        const ecartType = stats.ecart_type;
        const aberrants = stats.nb_aberrantes;
        
        let niveau = 'moyen';
        if (moyenne >= 14) niveau = 'bon';
        else if (moyenne >= 10) niveau = 'moyen';
        else niveau = 'faible';
        
        let variabilite = 'modérée';
        if (ecartType > 4) variabilite = 'forte';
        else if (ecartType > 2.5) variabilite = 'modérée';
        else variabilite = 'faible';
        
        container.innerHTML = `
            <p><strong>📊 Synthèse des résultats :</strong></p>
            <ul>
                <li>La <strong>moyenne de la classe</strong> est de <strong>${moyenne.toFixed(2)}/20</strong>, 
                    ce qui représente un niveau ${niveau}.</li>
                <li>La <strong>dispersion des notes</strong> est ${variabilite} 
                    (écart-type = ${ecartType.toFixed(2)}), indiquant ${variabilite === 'forte' ? 'une grande hétérogénéité' : 'des profils relativement homogènes'}.</li>
                ${aberrants > 0 ? `<li><strong>⚠️ ${aberrants} élèves</strong> présentent des résultats exceptionnellement ${stats.aberrantes[0] < 10 ? 'faibles' : 'élevés'} et méritent une attention particulière.</li>` : ''}
                <li>La <strong>médiane</strong> de ${stats.mediane.toFixed(2)}/20 confirme que la moitié des élèves ont ${stats.mediane >= 10 ? 'atteint ou dépassé' : 'en dessous de'} la moyenne.</li>
            </ul>
            <p style="margin-top: 10px;"><strong>💡 Recommandations pour le conseil pédagogique :</strong></p>
            <ul>
                <li>${moyenne < 12 ? '🔄 Mettre en place des séances de remédiation pour renforcer les bases.' : '📈 Maintenir le niveau et proposer des défis pour les meilleurs.'}</li>
                ${aberrants > 0 ? `<li>🔍 Analyser individuellement les ${aberrants} élèves aux résultats extrêmes.</li>` : ''}
                <li>📊 Utiliser les profils identifiés (clustering) pour adapter l'accompagnement.</li>
            </ul>
        `;
    }
    
    // ===== CLUSTERING =====
    document.getElementById('btn-cluster').addEventListener('click', async function() {
        this.disabled = true;
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Clustering en cours...';
        
        try {
            const result = await api.getClustering();
            
            if (result && result.points) {
                createClusterPlot(result);
                displayClusterProfiles(result.profiles);
                showNotification('success', 'Clustering terminé avec succès');
            }
        } catch (error) {
            console.error('Erreur clustering:', error);
            showNotification('error', 'Erreur lors du clustering');
        }
        
        this.disabled = false;
        this.innerHTML = '<i class="fas fa-play"></i> Lancer le clustering';
    });
    
    function displayClusterProfiles(profiles) {
        const container = document.getElementById('cluster-profiles');
        const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
        
        let html = '';
        Object.keys(profiles).forEach((key, idx) => {
            const p = profiles[key];
            const color = colors[idx % colors.length];
            html += `
                <div class="cluster-profile-item" style="border-left-color: ${color};">
                    <div class="profile-name">${p.profil}</div>
                    <div class="profile-desc">${p.description}</div>
                    <div class="profile-stats">
                        📊 ${p.taille} élèves (${p.pourcentage.toFixed(1)}%) - 
                        Note: ${p.note_moyenne.toFixed(2)}/20 - 
                        Heures: ${p.heure_moyenne.toFixed(1)}h
                    </div>
                    <div style="font-size: 0.8rem; color: #64748b; margin-top: 4px;">
                        💡 ${p.recommandation}
                    </div>
                </div>
            `;
        });
        
        container.innerHTML = html;
    }
    
    // ===== CLASSIFICATION SUPERVISÉE =====
    document.getElementById('btn-train').addEventListener('click', async function() {
        this.disabled = true;
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Entraînement...';
        
        try {
            const result = await api.trainClassifier();
            
            if (result && result.metrics) {
                displayMetrics(result.metrics);
                displayConfusionMatrix(result.metrics.confusion_matrix);
                showNotification('success', `Modèle entraîné - Accuracy: ${(result.metrics.accuracy * 100).toFixed(1)}%`);
            }
        } catch (error) {
            console.error('Erreur entraînement:', error);
            showNotification('error', 'Erreur lors de l\'entraînement');
        }
        
        this.disabled = false;
        this.innerHTML = '<i class="fas fa-graduation-cap"></i> Entraîner le modèle';
    });
    
    function displayMetrics(metrics) {
        document.getElementById('metric-accuracy').textContent = (metrics.accuracy * 100).toFixed(1) + '%';
        document.getElementById('metric-precision').textContent = (metrics.precision['Scientifique'] * 100).toFixed(1) + '%';
        document.getElementById('metric-recall').textContent = (metrics.recall['Scientifique'] * 100).toFixed(1) + '%';
        document.getElementById('metric-f1').textContent = (metrics.f1_score['Scientifique'] * 100).toFixed(1) + '%';
    }
    
    function displayConfusionMatrix(cmData) {
        const container = document.getElementById('confusion-matrix');
        const matrix = cmData.matrix;
        const labels = cmData.labels;
        
        let html = `
            <table>
                <tr>
                    <th></th>
                    <th>Prédit ${labels[0]}</th>
                    <th>Prédit ${labels[1]}</th>
                </tr>
                <tr>
                    <td class="matrix-label">Réel ${labels[0]}</td>
                    <td>${matrix[0][0]}</td>
                    <td>${matrix[0][1]}</td>
                </tr>
                <tr>
                    <td class="matrix-label">Réel ${labels[1]}</td>
                    <td>${matrix[1][0]}</td>
                    <td>${matrix[1][1]}</td>
                </tr>
            </table>
            <div style="margin-top: 8px; font-size: 0.85rem; color: #64748b;">
                ✅ ${matrix[0][0] + matrix[1][1]} bonnes prédictions | ❌ ${matrix[0][1] + matrix[1][0]} erreurs
            </div>
        `;
        
        container.innerHTML = html;
    }
    
    // ===== PRÉDICTION D'ORIENTATION =====
    document.getElementById('btn-classify').addEventListener('click', async function() {
        const note = parseFloat(document.getElementById('pred-note').value);
        const heures = parseInt(document.getElementById('pred-heures').value);
        
        if (isNaN(note) || isNaN(heures) || note < 0 || note > 20 || heures < 0 || heures > 40) {
            showNotification('warning', 'Veuillez entrer des valeurs valides');
            return;
        }
        
        this.disabled = true;
        this.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Prédiction...';
        
        try {
            const result = await api.predictOrientation(note, heures);
            
            const verdictElement = document.getElementById('verdict-text');
            const confElement = document.getElementById('pred-confidence');
            
            if (result.orientation === 'Scientifique') {
                verdictElement.textContent = '🔵 Scientifique';
                verdictElement.className = 'verdict-value scientifique';
            } else {
                verdictElement.textContent = '🔴 Littéraire';
                verdictElement.className = 'verdict-value litteraire';
            }
            
            confElement.textContent = (result.confiance * 100).toFixed(1) + '%';
            
            showNotification('info', `Orientation prédite : ${result.orientation}`);
        } catch (error) {
            console.error('Erreur prédiction:', error);
            showNotification('error', 'Erreur lors de la prédiction. Entraînez d\'abord le modèle.');
        }
        
        this.disabled = false;
        this.innerHTML = '<i class="fas fa-wand-magic-sparkles"></i> Prédire l\'orientation';
    });
    
    // ===== NOTIFICATIONS =====
    function showNotification(type, message) {
        const existing = document.querySelector('.notification');
        if (existing) existing.remove();
        
        const colors = {
            success: '#22c55e',
            error: '#ef4444',
            warning: '#f59e0b',
            info: '#3b82f6'
        };
        
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.style.cssText = `
            position: fixed;
            bottom: 20px;
            right: 20px;
            padding: 15px 25px;
            background: white;
            border-left: 4px solid ${colors[type] || '#64748b'};
            border-radius: 8px;
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
            font-weight: 500;
            z-index: 1000;
            max-width: 400px;
            animation: slideIn 0.3s ease-out;
        `;
        
        notification.innerHTML = `
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}" 
               style="color: ${colors[type]}; margin-right: 10px;"></i>
            ${message}
        `;
        
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100px)';
            notification.style.transition = 'all 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }, 5000);
    }
    
    // Animation CSS pour les notifications
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100px); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    // ===== INITIALISATION =====
    console.log('📊 Dashboard Établissement Scolaire Secondaire');
    console.log('ℹ️ Entrez un nom et cliquez sur "Générer les données"');
});