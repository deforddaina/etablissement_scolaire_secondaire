# backend/classification.py
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
from sklearn.preprocessing import LabelEncoder
from sklearn.metrics import (accuracy_score, confusion_matrix, 
                           precision_score, recall_score, f1_score)
import json

class ClassificationModel:
    def __init__(self, df):
        self.df = df
        self.model = None
        self.label_encoder = LabelEncoder()
        self.X_train = None
        self.X_test = None
        self.y_train = None
        self.y_test = None
        self.y_pred = None
        
    def train(self, test_size=0.3, random_state=42):
        """Entraîne le modèle de classification"""
        # Préparation des données
        X = self.df[['Note_Maths', 'Heures_Travail']].values
        y = self.label_encoder.fit_transform(self.df['Orientation'])
        
        # Division
        self.X_train, self.X_test, self.y_train, self.y_test = train_test_split(
            X, y, test_size=test_size, random_state=random_state, stratify=y
        )
        
        # Entraînement - Arbre de décision
        self.model = DecisionTreeClassifier(
            max_depth=4, 
            min_samples_split=10,
            min_samples_leaf=5,
            random_state=random_state
        )
        self.model.fit(self.X_train, self.y_train)
        
        # Prédictions
        self.y_pred = self.model.predict(self.X_test)
        
        # Métriques
        metrics = self._calculate_metrics()
        
        # Importance des features
        feature_importance = {
            'Note_Maths': float(self.model.feature_importances_[0]),
            'Heures_Travail': float(self.model.feature_importances_[1])
        }
        
        return {
            'metrics': metrics,
            'feature_importance': feature_importance,
            'n_train': int(len(self.X_train)),
            'n_test': int(len(self.X_test))
        }
    
    def _calculate_metrics(self):
        """Calcule toutes les métriques de performance"""
        cm = confusion_matrix(self.y_test, self.y_pred)
        
        # Gestion des cas où une classe peut être absente
        labels = self.label_encoder.classes_
        
        return {
            'accuracy': float(accuracy_score(self.y_test, self.y_pred)),
            'confusion_matrix': {
                'matrix': cm.tolist(),
                'labels': labels.tolist()
            },
            'precision': {
                labels[0]: float(precision_score(self.y_test, self.y_pred, average=None)[0]) if len(np.unique(self.y_test)) > 1 else 0,
                labels[1]: float(precision_score(self.y_test, self.y_pred, average=None)[1]) if len(np.unique(self.y_test)) > 1 else 0
            },
            'recall': {
                labels[0]: float(recall_score(self.y_test, self.y_pred, average=None)[0]) if len(np.unique(self.y_test)) > 1 else 0,
                labels[1]: float(recall_score(self.y_test, self.y_pred, average=None)[1]) if len(np.unique(self.y_test)) > 1 else 0
            },
            'f1_score': {
                labels[0]: float(f1_score(self.y_test, self.y_pred, average=None)[0]) if len(np.unique(self.y_test)) > 1 else 0,
                labels[1]: float(f1_score(self.y_test, self.y_pred, average=None)[1]) if len(np.unique(self.y_test)) > 1 else 0
            }
        }
    
    def predict(self, note, heures):
        """Prédit l'orientation pour un nouvel élève"""
        if self.model is None:
            raise ValueError("Le modèle n'a pas été entraîné")
        
        X_new = np.array([[note, heures]])
        prediction = self.model.predict(X_new)
        proba = self.model.predict_proba(X_new)
        
        orientation = self.label_encoder.inverse_transform(prediction)[0]
        proba_score = float(proba[0][prediction[0]])
        
        return {
            'orientation': orientation,
            'confiance': proba_score,
            'probabilites': {
                self.label_encoder.classes_[0]: float(proba[0][0]),
                self.label_encoder.classes_[1]: float(proba[0][1])
            }
        }