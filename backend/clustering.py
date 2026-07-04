# backend/clustering.py
import numpy as np
import pandas as pd
from sklearn.preprocessing import StandardScaler
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score

class ClusterAnalyzer:
    def __init__(self, df):
        self.df = df
        self.X = df[['Note_Maths', 'Heures_Travail']].values
        
    def find_optimal_k(self, max_k=10):
        """Trouve le nombre optimal de clusters avec méthode du coude"""
        inerties = []
        silhouette_scores = []
        
        for k in range(2, max_k + 1):
            kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
            X_scaled = StandardScaler().fit_transform(self.X)
            kmeans.fit(X_scaled)
            inerties.append(kmeans.inertia_)
            silhouette_scores.append(silhouette_score(X_scaled, kmeans.labels_))
        
        # Trouve le coude (méthode simplifiée)
        deltas = np.diff(inerties)
        deltas2 = np.diff(deltas)
        optimal_k = np.argmin(deltas2) + 3  # +2 pour ajustement
        
        return {
            'optimal_k': int(optimal_k),
            'inerties': inerties,
            'silhouette_scores': silhouette_scores,
            'k_values': list(range(2, max_k + 1))
        }
    
    def perform_clustering(self, k=3):
        """Effectue le clustering K-Means"""
        scaler = StandardScaler()
        X_scaled = scaler.fit_transform(self.X)
        
        kmeans = KMeans(n_clusters=k, random_state=42, n_init=10)
        labels = kmeans.fit_predict(X_scaled)
        
        # Ajout des clusters au DataFrame
        self.df['Cluster'] = labels
        
        # Statistiques par cluster
        cluster_stats = self.df.groupby('Cluster').agg({
            'Note_Maths': ['mean', 'min', 'max', 'std'],
            'Heures_Travail': ['mean', 'min', 'max']
        }).round(2)
        
        # Profils des clusters
        profiles = self._generate_profiles()
        
        return {
            'labels': labels.tolist(),
            'centers': kmeans.cluster_centers_.tolist(),
            'cluster_stats': cluster_stats.to_dict(),
            'profiles': profiles,
            'points': [{'x': float(x[0]), 'y': float(x[1]), 'cluster': int(label)}
                       for x, label in zip(X_scaled, labels)]
        }
    
    def _generate_profiles(self):
        """Génère des profils descriptifs pour chaque cluster"""
        profiles = {}
        for cluster in self.df['Cluster'].unique():
            cluster_data = self.df[self.df['Cluster'] == cluster]
            note_moy = cluster_data['Note_Maths'].mean()
            heure_moy = cluster_data['Heures_Travail'].mean()
            taille = len(cluster_data)
            
            # Définition du profil
            if note_moy >= 14 and heure_moy >= 18:
                profil = "🎓 Excellence - Élèves très performants et travailleurs"
                description = "Excellent niveau académique, très bonne assiduité"
                recommandation = "Proposer des options d'approfondissement, stages, concours"
            elif note_moy >= 12 and heure_moy >= 15:
                profil = "📚 Performants - Élèves sérieux aux bons résultats"
                description = "Bon niveau, travail régulier"
                recommandation = "Maintenir la dynamique, renforcer les points forts"
            elif note_moy >= 10 and heure_moy <= 12:
                profil = "⚖️ Moyens - Élèves avec potentiel à développer"
                description = "Niveau correct mais marge de progression"
                recommandation = "Travail sur les méthodes, soutien ciblé"
            elif note_moy < 10 and heure_moy < 12:
                profil = "⚠️ En difficulté - Élèves à accompagner prioritairement"
                description = "Résultats faibles, besoin de soutien renforcé"
                recommandation = "Mise en place d'un PPRE, accompagnement personnalisé"
            elif note_moy >= 14 and heure_moy < 18:
                profil = "🌟 Talentueux - Élèves avec facilité"
                description = "Résultats excellents avec moins d'effort"
                recommandation = "Stimuler l'engagement, proposer des défis"
            else:
                profil = "📖 Studieux - Élèves très travailleurs"
                description = "Effort important, résultats corrects"
                recommandation = "Valoriser l'investissement, optimiser les méthodes"
            
            profiles[int(cluster)] = {
                'profil': profil,
                'description': description,
                'recommandation': recommandation,
                'taille': taille,
                'note_moyenne': float(note_moy),
                'heure_moyenne': float(heure_moy),
                'pourcentage': float(taille / len(self.df) * 100)
            }
        
        return profiles