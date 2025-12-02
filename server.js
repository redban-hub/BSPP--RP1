// server.js 

const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http); 

app.use(express.static('public'));

// -----------------------------------------------------
// --- STRUCTURE DES DONNÉES ---

// 1. Liste des véhicules (inchangée, mais maintenant vehicules_par_categorie est la source unique)
let vehicules_par_categorie = {
    "VSAV/AR": [
        { id: 'Sprinter VSAV', status: 'DISPONIBLE', color: 'green' },
        { id: 'VSAV', status: 'DISPONIBLE', color: 'green' },
        { id: 'CMO BSPP', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master 3 2017 TIB', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master 3 2017', status: 'DISPONIBLE', color: 'green' },
        { id: 'Iveco AR 2010', status: 'DISPONIBLE', color: 'green' },
        { id: 'Iveco AR 2008', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master MBAUS', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master 2017', status: 'DISPONIBLE', color: 'green' },
    ],
    "INCENDIE": [
        { id: 'Renault Midlum - FPTL', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault CCF', status: 'DISPONIBLE', color: 'green' },
        { id: 'Man CCGC', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Midlum - EPAN', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Midlum - FPT', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault PS5 5G', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault PSE 5G (2)', status: 'DISPONIBLE', color: 'green' },
    ],
    "VL/VLI": [
        { id: 'Defender WL', status: 'DISPONIBLE', color: 'green' },
        { id: 'Ranger', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Megane', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Trafic VLI TIB', status: 'DISPONIBLE', color: 'green' },
        { id: 'Citroen Berlingo - VLCC-', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Kangoo - SPVL', status: 'DISPONIBLE', color: 'green' },
        { id: 'Skoda Enyaq', status: 'DISPONIBLE', color: 'green' },
        { id: 'Peugeot 5008 2022', status: 'DISPONIBLE', color: 'green' },
        { id: 'Peugeot 308 (SPVL)', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renbault Zoe ZE', status: 'DISPONIBLE', color: 'green' },
    ],
    "VTP/VSR": [
        { id: 'Renault Master - VTU', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master - VTU 2', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master - VRID', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Midlum - VSR', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master - VPS', status: 'DISPONIBLE', color: 'green' },
    ],
    "MIR / VL / GRIMP / SIS": [
        { id: 'Yamaha XTZ', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault GRIMP', status: 'DISPONIBLE', color: 'green' },
        { id: 'BUGGY', status: 'DISPONIBLE', color: 'green' },
        { id: 'Renault Master - SIS', status: 'DISPONIBLE', color: 'green' },
        { id: 'Vehicule VLAVP', status: 'DISPONIBLE', color: 'green' },
    ],
    "AUTRE": [
        { id: 'Ferno F3', status: 'DISPONIBLE', color: 'green' },
        { id: 'VPC', status: 'DISPONIBLE', color: 'green' },
        { id: 'REMORQUE', status: 'DISPONIBLE', color: 'green' },
        { id: 'Master Plongeur', status: 'DISPONIBLE', color: 'green' },
    ]
};

// Liste plate pour faciliter la recherche des véhicules
let vehicules = Object.values(vehicules_par_categorie).flatMap(list => list);

// 2. Structure pour le personnel (initialement vide)
let personnel = []; 

// 3. Variable pour gérer l'alerte
let alerte_intervention = null; 

// -----------------------------------------------------
// --- FONCTIONS DE LOGIQUE SERVEUR (SOCKET.IO) ---

io.on('connection', (socket) => {
    console.log('Un utilisateur est connecté');
    
    // 1. Envoie l'état initial des données
    socket.emit('update-list', vehicules_par_categorie); 
    socket.emit('update-personnel', personnel); // Envoie la liste du personnel
    socket.emit('update-alerte', alerte_intervention); 

    // 2. Gère le changement de statut d'un véhicule
    socket.on('change-status', (data) => {
        const vehicleToUpdate = vehicules.find(v => v.id === data.id);
        if (vehicleToUpdate) {
            vehicleToUpdate.status = data.status;
            vehicleToUpdate.color = data.color;
        }
        io.emit('update-list', vehicules_par_categorie);
    });

    // 3. Gère l'ajout/mise à jour du personnel
    socket.on('add-personnel', (data) => {
        const existingIndex = personnel.findIndex(p => p.nom === data.nom);
        
        if (existingIndex !== -1) {
             // Mise à jour si déjà présent
            personnel[existingIndex].status = data.status;
            personnel[existingIndex].color = data.color;
        } else {
            // Ajout si nouveau
            personnel.push(data);
        }
        io.emit('update-personnel', personnel);
    });

    // 4. Gère la suppression du personnel
    socket.on('delete-personnel', (nom) => {
        personnel = personnel.filter(p => p.nom !== nom);
        io.emit('update-personnel', personnel);
    });

    // 5. Gère le déclenchement de l'alerte
    socket.on('declencher-alerte', (data) => {
        // data contient maintenant : { type, adresse, observations, engins_select, agents_select }
        alerte_intervention = data; 

        // Mise à jour immédiate du statut des engins sélectionnés à 'DEPART CS'
        data.engins_select.forEach(id => {
            const vehicleToUpdate = vehicules.find(v => v.id === id);
            if (vehicleToUpdate) {
                vehicleToUpdate.status = 'DEPART CS';
                vehicleToUpdate.color = 'red';
            }
        });
        
        // Mise à jour immédiate du statut des agents sélectionnés à 'ABSENT'
        data.agents_select.forEach(nom => {
            const agentToUpdate = personnel.find(p => p.nom === nom);
            if (agentToUpdate) {
                agentToUpdate.status = 'ABSENT';
                agentToUpdate.color = 'red';
            }
        });
        
        io.emit('update-list', vehicules_par_categorie);
        io.emit('update-personnel', personnel);
        io.emit('update-alerte', alerte_intervention); // Envoie l'alerte (avec engins/agents) à tous
    });
    
    // 6. Gère l'acquittement ou la suppression de l'alerte
    socket.on('supprimer-alerte', () => {
        alerte_intervention = null;
        io.emit('update-alerte', alerte_intervention);
    });
});

// -----------------------------------------------------
// --- LANCEMENT DU SERVEUR ---

http.listen(3000, () => {
    console.log('Serveur lancé sur http://localhost:3000');
});