// js/charts.js
let histogramChart = null;
let boxplotChart = null;
let scatterChart = null;
let clusterChart = null;

function createHistogram(data) {
    const ctx = document.getElementById('histogramChart').getContext('2d');
    
    if (histogramChart) {
        histogramChart.destroy();
    }
    
    const bins = data.bins;
    const values = data.values;
    const labels = bins.slice(0, -1).map((_, i) => 
        `${bins[i].toFixed(1)}-${bins[i+1].toFixed(1)}`
    );
    
    histogramChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Nombre d\'élèves',
                data: values,
                backgroundColor: 'rgba(79, 140, 247, 0.6)',
                borderColor: 'rgba(79, 140, 247, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                title: {
                    display: true,
                    text: 'Distribution des notes de mathématiques'
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    title: { display: true, text: 'Effectif' }
                },
                x: {
                    title: { display: true, text: 'Notes sur 20' }
                }
            }
        }
    });
}

function createBoxplot(data) {
    const ctx = document.getElementById('boxplotChart').getContext('2d');
    
    if (boxplotChart) {
        boxplotChart.destroy();
    }
    
    // Chart.js n'a pas de boxplot natif, on utilise un scatter + barres
    const stats = data.boxplot_stats;
    
    // Création d'un boxplot avec des barres et des points
    boxplotChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Notes'],
            datasets: [
                {
                    label: 'Q1 - Q3',
                    data: [stats.q3 - stats.q1],
                    backgroundColor: 'rgba(79, 140, 247, 0.3)',
                    borderColor: 'rgba(79, 140, 247, 1)',
                    borderWidth: 2,
                    minBarLength: 4
                },
                {
                    label: 'Médiane',
                    data: [0],
                    backgroundColor: 'rgba(255, 0, 0, 0.8)',
                    borderColor: 'rgba(255, 0, 0, 1)',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true },
                title: {
                    display: true,
                    text: 'Boîte à moustaches des notes'
                }
            },
            scales: {
                y: {
                    min: 0,
                    max: 20,
                    title: { display: true, text: 'Notes sur 20' }
                }
            }
        },
        plugins: [{
            afterDraw: function(chart) {
                const ctx = chart.ctx;
                const meta = chart.getDatasetMeta(0);
                const x = meta.data[0].x;
                const yMin = chart.scales.y.getPixelForValue(stats.min);
                const yQ1 = chart.scales.y.getPixelForValue(stats.q1);
                const yMedian = chart.scales.y.getPixelForValue(stats.median);
                const yQ3 = chart.scales.y.getPixelForValue(stats.q3);
                const yMax = chart.scales.y.getPixelForValue(stats.max);
                
                // Tracer les moustaches (lignes verticales)
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(0,0,0,0.7)';
                ctx.lineWidth = 2;
                
                // Ligne de min à Q1
                ctx.moveTo(x, yMin);
                ctx.lineTo(x, yQ1);
                ctx.stroke();
                
                // Ligne de Q3 à max
                ctx.moveTo(x, yQ3);
                ctx.lineTo(x, yMax);
                ctx.stroke();
                
                // Marqueurs min et max
                ctx.fillStyle = 'rgba(0,0,0,0.7)';
                ctx.fillRect(x - 5, yMin - 3, 10, 6);
                ctx.fillRect(x - 5, yMax - 3, 10, 6);
                
                // Médiane (ligne horizontale)
                ctx.beginPath();
                ctx.strokeStyle = 'rgba(255,0,0,0.8)';
                ctx.lineWidth = 3;
                ctx.moveTo(x - 10, yMedian);
                ctx.lineTo(x + 10, yMedian);
                ctx.stroke();
                
                // Ajouter les valeurs
                ctx.font = '12px Inter';
                ctx.fillStyle = '#1e293b';
                ctx.textAlign = 'center';
                ctx.fillText(`Min: ${stats.min.toFixed(1)}`, x, yMin - 10);
                ctx.fillText(`Q1: ${stats.q1.toFixed(1)}`, x, (yMin + yQ1) / 2 - 10);
                ctx.fillText(`Méd: ${stats.median.toFixed(1)}`, x, yMedian - 10);
                ctx.fillText(`Q3: ${stats.q3.toFixed(1)}`, x, (yQ3 + yMax) / 2 - 10);
                ctx.fillText(`Max: ${stats.max.toFixed(1)}`, x, yMax + 20);
            }
        }]
    });
}

function createScatterPlot(data) {
    const ctx = document.getElementById('scatterChart').getContext('2d');
    
    if (scatterChart) {
        scatterChart.destroy();
    }
    
    const points = data.points;
    const regression = data.ligne_regression;
    
    scatterChart = new Chart(ctx, {
        type: 'scatter',
        data: {
            datasets: [
                {
                    label: 'Élèves',
                    data: points,
                    backgroundColor: 'rgba(79, 140, 247, 0.6)',
                    borderColor: 'rgba(79, 140, 247, 1)',
                    borderWidth: 1,
                    pointRadius: 5,
                    pointHoverRadius: 8
                },
                {
                    label: 'Régression linéaire',
                    data: regression.x.map((x, i) => ({ x: x, y: regression.y[i] })),
                    type: 'line',
                    borderColor: 'rgba(239, 68, 68, 1)',
                    borderWidth: 2,
                    pointRadius: 0,
                    fill: false,
                    tension: 0
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true },
                title: {
                    display: true,
                    text: 'Relation entre heures de travail et note'
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Heures de travail par semaine' },
                    min: 0,
                    max: 45
                },
                y: {
                    title: { display: true, text: 'Note de mathématiques' },
                    min: 0,
                    max: 20
                }
            }
        }
    });
}

function createClusterPlot(data) {
    const ctx = document.getElementById('clusterChart').getContext('2d');
    
    if (clusterChart) {
        clusterChart.destroy();
    }
    
    const points = data.points || [];
    const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6'];
    const datasets = [];
    
    // Groupement par cluster
    const clusters = {};
    points.forEach(p => {
        if (!clusters[p.cluster]) clusters[p.cluster] = [];
        clusters[p.cluster].push({ x: p.x, y: p.y });
    });
    
    Object.keys(clusters).forEach((cluster, idx) => {
        const color = colors[idx % colors.length];
        datasets.push({
            label: `Cluster ${parseInt(cluster) + 1}`,
            data: clusters[cluster],
            backgroundColor: color + '60',
            borderColor: color,
            borderWidth: 1,
            pointRadius: 5,
            pointHoverRadius: 8
        });
    });
    
    // Ajouter les centres des clusters
    if (data.centers) {
        datasets.push({
            label: 'Centres',
            data: data.centers.map(c => ({ x: c[0], y: c[1] })),
            backgroundColor: 'rgba(0,0,0,0.8)',
            borderColor: 'rgba(0,0,0,1)',
            pointRadius: 8,
            pointStyle: 'cross'
        });
    }
    
    clusterChart = new Chart(ctx, {
        type: 'scatter',
        data: { datasets: datasets },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: true },
                title: {
                    display: true,
                    text: 'Groupes d\'élèves (K-Means)'
                }
            },
            scales: {
                x: {
                    title: { display: true, text: 'Note standardisée' }
                },
                y: {
                    title: { display: true, text: 'Heures standardisées' }
                }
            }
        }
    });
}