// js/api.js
class ApiClient {
    constructor(baseUrl = 'http://localhost:8000') {
        this.baseUrl = baseUrl;
    }

    async generateData(nomChef) {
        const response = await fetch(`${this.baseUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ nom_chef: nomChef })
        });
        return await response.json();
    }

    async getUnivariateStats() {
        const response = await fetch(`${this.baseUrl}/api/statistics/univariate`);
        return await response.json();
    }

    async getBivariateStats() {
        const response = await fetch(`${this.baseUrl}/api/statistics/bivariate`);
        return await response.json();
    }

    async getClustering(k = null) {
        const response = await fetch(`${this.baseUrl}/api/cluster`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ k: k })
        });
        return await response.json();
    }

    async trainClassifier() {
        const response = await fetch(`${this.baseUrl}/api/classify/train`, {
            method: 'POST'
        });
        return await response.json();
    }

    async predictOrientation(note, heures) {
        const response = await fetch(`${this.baseUrl}/api/classify/predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: note, heures: heures })
        });
        return await response.json();
    }

    async trainAndPredict(note, heures) {
        const response = await fetch(`${this.baseUrl}/api/classify/train-and-predict`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: note, heures: heures })
        });
        return await response.json();
    }
}

// Instance globale
const api = new ApiClient();