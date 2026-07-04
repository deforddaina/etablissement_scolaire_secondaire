# backend/app.py
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import json

from data_generator import DataGenerator
from statistics import StatisticsAnalyzer
from clustering import ClusterAnalyzer
from classification import ClassificationModel

# Initialisation de l'application
app = FastAPI(title="Etablissement Scolaire API")

# Configuration CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # En production, spécifier le domaine
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Modèles de données
class GenerateRequest(BaseModel):
    nom_chef: str

class ClusterRequest(BaseModel):
    k: Optional[int] = None

class PredictRequest(BaseModel):
    note: float
    heures: int

# Variables globales
data_generator = None

# Routes API
@app.get("/")
async def root():
    return {"message": "API Etablissement Scolaire Secondaire"}

@app.post("/api/generate")
async def generate_data(request: GenerateRequest):
    """Génère les données à partir du nom du chef"""
    global data_generator
    
    try:
        # Création du générateur
        data_generator = DataGenerator(request.nom_chef)
        
        # Génération des données (100 élèves)
        df = data_generator.generer_donnees(nb_eleves=100)
        
        # Extrait des données
        extrait = data_generator.get_extrait(10)
        
        return {
            "success": True,
            "message": f"Données générées avec succès pour {request.nom_chef}",
            "graine": data_generator.graine,
            "nb_eleves": len(df),
            "extrait": extrait,
            "statistiques_rapides": {
                "moyenne_notes": float(df['Note_Maths'].mean()),
                "moyenne_heures": float(df['Heures_Travail'].mean()),
                "nb_scientifiques": int(len(df[df['Orientation'] == 'Scientifique'])),
                "nb_litteraires": int(len(df[df['Orientation'] == 'Littéraire']))
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/statistics/univariate")
async def get_univariate_stats():
    """Retourne les statistiques univariées"""
    global data_generator
    
    if data_generator is None or data_generator.df is None:
        raise HTTPException(status_code=400, detail="Aucune donnée générée")
    
    try:
        analyzer = StatisticsAnalyzer(data_generator.df)
        stats = analyzer.univariate_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/statistics/bivariate")
async def get_bivariate_stats():
    """Retourne les statistiques bivariées"""
    global data_generator
    
    if data_generator is None or data_generator.df is None:
        raise HTTPException(status_code=400, detail="Aucune donnée générée")
    
    try:
        analyzer = StatisticsAnalyzer(data_generator.df)
        stats = analyzer.bivariate_stats()
        return stats
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/cluster")
async def perform_clustering(request: ClusterRequest):
    """Effectue le clustering K-Means"""
    global data_generator
    
    if data_generator is None or data_generator.df is None:
        raise HTTPException(status_code=400, detail="Aucune donnée générée")
    
    try:
        analyzer = ClusterAnalyzer(data_generator.df)
        
        # Si k est spécifié, l'utiliser, sinon trouver le k optimal
        k = request.k if request.k is not None else 4
        
        if request.k is None:
            # Recherche du k optimal
            k_opt = analyzer.find_optimal_k()
            k = k_opt['optimal_k']
        
        results = analyzer.perform_clustering(k=k)
        results['k_utilise'] = k
        
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/classify/train")
async def train_classification():
    """Entraîne le modèle de classification"""
    global data_generator
    
    if data_generator is None or data_generator.df is None:
        raise HTTPException(status_code=400, detail="Aucune donnée générée")
    
    try:
        model = ClassificationModel(data_generator.df)
        results = model.train()
        
        # Sauvegarde du modèle pour les prédictions
        app.state.model = model
        
        return results
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/classify/predict")
async def predict_orientation(request: PredictRequest):
    """Prédit l'orientation pour un nouvel élève"""
    try:
        model = app.state.model
        
        if model is None:
            raise HTTPException(status_code=400, detail="Le modèle n'a pas été entraîné")
        
        result = model.predict(request.note, request.heures)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/classify/train-and-predict")
async def train_and_predict(request: PredictRequest):
    """Entraîne le modèle et prédit en une seule étape"""
    global data_generator
    
    if data_generator is None or data_generator.df is None:
        raise HTTPException(status_code=400, detail="Aucune donnée générée")
    
    try:
        # Entraînement
        model = ClassificationModel(data_generator.df)
        train_results = model.train()
        
        # Prédiction
        pred_result = model.predict(request.note, request.heures)
        
        # Combine les résultats
        return {
            **train_results,
            'prediction': pred_result
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)