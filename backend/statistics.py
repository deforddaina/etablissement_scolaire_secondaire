# backend/statistics.py
import numpy as np
import pandas as pd
from scipy import stats
from sklearn.linear_model import LinearRegression

class StatisticsAnalyzer:
    def __init__(self, df):
        self.df = df
        self.notes = df['Note_Maths']
        self.heures = df['Heures_Travail']
        
    def univariate_stats(self):
        """Statistiques univariées pour les notes"""
        Q1 = self.notes.quantile(0.25)
        Q3 = self.notes.quantile(0.75)
        IQR = Q3 - Q1
        
        # Détection des valeurs aberrantes
        borne_inf = Q1 - 1.5 * IQR
        borne_sup = Q3 + 1.5 * IQR
        aberrantes = self.notes[(self.notes < borne_inf) | (self.notes > borne_sup)]
        
        # Préparation des données pour l'histogramme
        hist_values, bin_edges = np.histogram(self.notes, bins=15, range=(0, 20))
        
        return {
            'moyenne': float(self.notes.mean()),
            'mediane': float(self.notes.median()),
            'min': float(self.notes.min()),
            'max': float(self.notes.max()),
            'ecart_type': float(self.notes.std()),
            'variance': float(self.notes.var()),
            'Q1': float(Q1),
            'Q3': float(Q3),
            'IQR': float(IQR),
            'nb_aberrantes': int(len(aberrantes)),
            'aberrantes': aberrantes.tolist(),
            'histogramme': {
                'values': hist_values.tolist(),
                'bins': bin_edges.tolist()
            },
            'boxplot_stats': {
                'min': float(self.notes.min()),
                'q1': float(Q1),
                'median': float(self.notes.median()),
                'q3': float(Q3),
                'max': float(self.notes.max())
            }
        }
    
    def bivariate_stats(self):
        """Analyse bivariée note vs heures"""
        X = self.heures.values.reshape(-1, 1)
        y = self.notes.values
        
        # Régression linéaire
        reg = LinearRegression()
        reg.fit(X, y)
        
        # Prédictions
        y_pred = reg.predict(X)
        
        # Coefficient de corrélation
        r, p_value = stats.pearsonr(self.heures, self.notes)
        
        # Préparation des points pour le graphique
        points = [{'x': float(h), 'y': float(n)} 
                  for h, n in zip(self.heures, self.notes)]
        
        # Points de la droite de régression
        x_line = np.array([self.heures.min(), self.heures.max()])
        y_line = reg.predict(x_line.reshape(-1, 1))
        
        return {
            'pente': float(reg.coef_[0]),
            'ordonnee_origine': float(reg.intercept_),
            'r': float(r),
            'r2': float(r**2),
            'p_value': float(p_value),
            'points': points,
            'ligne_regression': {
                'x': x_line.tolist(),
                'y': y_line.tolist()
            },
            'equation': f"Note = {reg.coef_[0]:.3f} × Heures + {reg.intercept_:.2f}"
        }