# backend/data_generator.py
import numpy as np
import pandas as pd
import hashlib

class DataGenerator:
    def __init__(self, nom_chef):
        self.nom_chef = nom_chef
        self.graine = self._generer_graine()
        self.df = None
        
    def _generer_graine(self):
        """Génère une graine déterministe à partir du nom"""
        # Nettoyage du nom
        nom_propre = ''.join(c.lower() for c in self.nom_chef if c.isalpha())
        # Hash SHA-256
        hash_object = hashlib.sha256(nom_propre.encode())
        hex_digest = hash_object.hexdigest()
        # Conversion en entier 32 bits
        graine = int(hex_digest[:8], 16) % 2**32
        return graine
    
    def generer_donnees(self, nb_eleves=100):
        """Génère le jeu de données complet"""
        np.random.seed(self.graine)
        
        # 1. Notes de mathématiques (loi normale)
        notes = np.random.normal(12, 3.5, nb_eleves)
        notes = np.clip(notes, 0, 20)
        notes = np.round(notes, 1)
        
        # 2. Heures de travail (loi normale)
        heures = np.random.normal(15, 7, nb_eleves)
        heures = np.clip(heures, 0, 40)
        heures = np.round(heures, 0).astype(int)
        
        # 3. Orientation (basée sur note + travail + bruit)
        orientation = []
        for note, heure in zip(notes, heures):
            # Probabilité d'orientation scientifique
            proba_sci = 0.3 + 0.4 * (note/20) + 0.3 * (heure/40)
            proba_sci = np.clip(proba_sci, 0.15, 0.95)
            if np.random.random() < proba_sci:
                orientation.append("Scientifique")
            else:
                orientation.append("Littéraire")
        
        # Création du DataFrame
        self.df = pd.DataFrame({
            'ID': [f"E{str(i+1).zfill(3)}" for i in range(nb_eleves)],
            'Note_Maths': notes,
            'Heures_Travail': heures,
            'Orientation': orientation
        })
        
        return self.df
    
    def get_extrait(self, n=10):
        """Retourne les n premières lignes"""
        return self.df.head(n).to_dict('records')
    
    def get_dataframe(self):
        return self.df