const express = require('express');
const session = require('express-session')
const path = require('path');
const crypto = require('crypto');
const app = express();
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const salt = 10; // initialise la force du sel
const bodyPaser = require('body-parser');
const sessionSecret = process.env.SESSION_SECRET || 'miaou miaou miaou chien qui boie'
const db = new sqlite3.Database(path.join(__dirname, 'Voyage.db'))

app.use(bodyPaser.urlencoded({extended: true}));
app.use(bodyPaser.json());

app.use(session({
    name: "sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,
        secure: false,
        sameSite: 'lax',
        maxAge: 60*60*1000
    }
}));

db.exec(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS Users(
        idUser INTEGER PRIMARY KEY,
        nomUser TEXT NOT NULL,
        mailUser TEXT NOT NULL UNIQUE,
        passwordUser TEXT NOT NULL,
        preferences TEXT
    );

    CREATE TABLE IF NOT EXISTS Voyage(
        idVoyage INTEGER PRIMARY KEY,
        titre TEXT NOT NULL,
        dateDebut TEXT,
        dateFin TEXT
    );

    CREATE TABLE IF NOT EXISTS Participe(
        idUser INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE,
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        isOwner INTEGER NOT NULL DEFAULT 0 CHECK (isOwner IN (0,1)),
        PRIMARY KEY(idUser, idVoyage)
    );

    CREATE TABLE IF NOT EXISTS Hebergement(
        idHebergement INTEGER PRIMARY KEY,
        labelHebergement TEXT NOT NULL,
        lat REAL,
        lng REAL
    );

    CREATE TABLE IF NOT EXISTS Etape(
        idEtape INTEGER PRIMARY KEY,
        labelEtape TEXT NOT NULL,
        dateArrivee TEXT,
        dateDepart TEXT,
        ordre INTEGER NOT NULL,
        lat REAL,
        lng REAL,
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        idHebergement INTEGER REFERENCES Hebergement(idHebergement) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS Transports(
        idTransport INTEGER PRIMARY KEY,
        labelTransport TEXT NOT NULL,
        idEtape INTEGER NOT NULL UNIQUE REFERENCES Etape(idEtape) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Activites(
        idActivite INTEGER PRIMARY KEY,
        labelActivite TEXT NOT NULL,
        idEtape INTEGER NOT NULL REFERENCES Etape(idEtape) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Todos(
        idTodo INTEGER PRIMARY KEY,
        text TEXT NOT NULL,
        done INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0,1)),
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        idUser INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Messages(
        idMessage INTEGER PRIMARY KEY,
        contenu TEXT NOT NULL,
        dateEnvoi TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        idUser INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE,
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS Budget(
        idBudget INTEGER PRIMARY KEY,
        categorie TEXT NOT NULL,
        libelle TEXT NOT NULL,
        montant INTEGER NOT NULL DEFAULT 0,
        estCommun INTEGER NOT NULL DEFAULT 0 CHECK (estCommun IN (0,1)),
        idUser INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE,
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        idEtape INTEGER REFERENCES Etape(idEtape) ON DELETE SET NULL,
        idHebergement INTEGER REFERENCES Hebergement(idHebergement) ON DELETE SET NULL,
        idTransport INTEGER REFERENCES Transports(idTransport) ON DELETE SET NULL,
        idActivite INTEGER REFERENCES Activites(idActivite) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS Invitations(
        idInvitation INTEGER PRIMARY KEY,
        idVoyage INTEGER NOT NULL REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        idInviter INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE,
        mailInvite TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
        dateInvitation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(idVoyage, mailInvite)
    );

    CREATE TABLE IF NOT EXISTS VoyageShareLinks(
        idShareLink INTEGER PRIMARY KEY,
        token TEXT NOT NULL UNIQUE,
        idVoyage INTEGER NOT NULL UNIQUE REFERENCES Voyage(idVoyage) ON DELETE CASCADE,
        createdBy INTEGER NOT NULL REFERENCES Users(idUser) ON DELETE CASCADE,
        createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
`, (err) => {
    if (err) console.error('Database initialization failed:', err.message);
});

function isLogged(req, res, next){
    if (!req.session.user){
        return res.status(401).send('Vous devez être connecté')
    }
    next()
};

function queryOne(sql, params = []){
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) return reject(err);
            resolve(row);
        });
    });
}

function queryAll(sql, params = []){
    return new Promise((resolve, reject) => {
        db.all(sql, params, (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });
}

function execute(sql, params = []){
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) return reject(err);
            resolve({ lastID: this.lastID, changes: this.changes });
        });
    });
}

function requireTripMember(req, res, next){
    if (!req.session.user || !req.session.user.id){
        return res.status(401).json({ error: 'Vous devez être connecté' });
    }

    db.get(
        `SELECT Voyage.idVoyage, Participe.idUser, Participe.isOwner
         FROM Voyage
         LEFT JOIN Participe
           ON Participe.idVoyage = Voyage.idVoyage AND Participe.idUser = ?
         WHERE Voyage.idVoyage = ?`,
        [req.session.user.id, req.params.id],
        (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Voyage introuvable' });
            if (!row.idUser) return res.status(403).json({ error: 'Accès réservé aux membres du voyage' });
            req.tripAccess = { idVoyage: row.idVoyage, isOwner: row.isOwner === 1 };
            next();
        }
    );
}

function requireStepMember(req, res, next){
    if (!req.session.user || !req.session.user.id){
        return res.status(401).json({ error: 'Vous devez être connecté' });
    }

    db.get(
        `SELECT Etape.idEtape, Etape.idVoyage, Participe.idUser
         FROM Etape
         LEFT JOIN Participe
           ON Participe.idVoyage = Etape.idVoyage AND Participe.idUser = ?
         WHERE Etape.idEtape = ?`,
        [req.session.user.id, req.params.id],
        (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Étape introuvable' });
            if (!row.idUser) return res.status(403).json({ error: 'Accès réservé aux membres du voyage' });
            req.stepAccess = row;
            next();
        }
    );
}

function requireTodoMember(req, res, next){
    if (!req.session.user || !req.session.user.id){
        return res.status(401).json({ error: 'Vous devez être connecté' });
    }

    db.get(
        `SELECT Todos.idTodo
         FROM Todos
         INNER JOIN Participe
           ON Participe.idVoyage = Todos.idVoyage
         WHERE Todos.idTodo = ? AND Todos.idVoyage = ? AND Participe.idUser = ?`,
        [req.params.todoId, req.params.id, req.session.user.id],
        (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Tâche introuvable' });
            req.todoAccess = row;
            next();
        }
    );
}

function canModifyVoyage(req, res, next){
    if (!req.session.user || !req.session.user.id){
        return res.status(401).json({ error: 'Vous devez être connecté' });
    }

    db.get(
        `SELECT Voyage.idVoyage, Participe.idUser, Participe.isOwner
         FROM Voyage
         LEFT JOIN Participe
           ON Participe.idVoyage = Voyage.idVoyage AND Participe.idUser = ?
         WHERE Voyage.idVoyage = ?`,
        [req.session.user.id, req.params.id],
        (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Voyage introuvable' });
            if (!row.idUser || row.isOwner !== 1) {
                return res.status(403).json({ error: 'Seul le propriétaire peut modifier ce voyage' });
            }
            req.tripAccess = { idVoyage: row.idVoyage, isOwner: true };
            next();
        }
    );
}

//      Users
async function getAllUsers(){
    return new Promise((resolve, reject) => {
        db.all('SELECT * FROM users', (err, rows) => {
            if (err){return reject(err);}
            resolve(rows);
        });
    })
};
async function getUserByMail(mail){
    return new Promise((resolve, reject) => {
        db.get('SELECT * FROM users WHERE mailUser = ? LIMIT 1', [mail], (err, row) => {
            if (err){return reject(err);}
            resolve(row);
        });
    })
};
async function addUser(nom, password, mail, preferences){
    return new Promise((resolve, reject) => {
        db.run(
            'INSERT INTO users (nomUser, passwordUser, mailUser, preferences) VALUES (?, ?, ?, ?)',
            [nom, password, mail, preferences],
            function (err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    })
};

//      Voyages
async function getAllTripFromUser(userId){
    return new Promise((resolve, reject) => {
        db.all(
            `SELECT Voyage.*,
                    Participant.nomUser AS participantNom,
                    LastEtape.idEtape AS lastEtapeId,
                    LastEtape.labelEtape AS lastEtapeLabel,
                    LastEtape.dateArrivee AS lastEtapeDateArrivee,
                    LastEtape.dateDepart AS lastEtapeDateDepart,
                    LastEtape.ordre AS lastEtapeOrdre,
                    LastEtape.lat AS lastEtapeLat,
                    LastEtape.lng AS lastEtapeLng,
                    LastEtape.idHebergement AS lastEtapeIdHebergement
             FROM Voyage
             LEFT JOIN Etape AS LastEtape
               ON LastEtape.idEtape = (
                   SELECT destination.idEtape
                   FROM Etape AS destination
                   WHERE destination.idVoyage = Voyage.idVoyage
                   ORDER BY destination.ordre DESC, destination.idEtape DESC
                   LIMIT 1
               )
             INNER JOIN Participe AS CurrentMember
               ON CurrentMember.idVoyage = Voyage.idVoyage
             INNER JOIN Participe AS TripMember
               ON TripMember.idVoyage = Voyage.idVoyage
             INNER JOIN Users AS Participant
               ON Participant.idUser = TripMember.idUser
             WHERE CurrentMember.idUser = ?
             ORDER BY Voyage.idVoyage, TripMember.idUser`,
            [userId],
            (err, rows) => {
                if (err){return reject(err);}
                const trips = new Map();
                for (const row of rows) {
                    let trip = trips.get(row.idVoyage);
                    if (!trip) {
                        trip = {
                            idVoyage: row.idVoyage,
                            titre: row.titre,
                            dateDebut: row.dateDebut,
                            dateFin: row.dateFin,
                            participants: [],
                            lastEtape: row.lastEtapeId === null ? null : {
                                idEtape: row.lastEtapeId,
                                labelEtape: row.lastEtapeLabel,
                                dateArrivee: row.lastEtapeDateArrivee,
                                dateDepart: row.lastEtapeDateDepart,
                                ordre: row.lastEtapeOrdre,
                                lat: row.lastEtapeLat,
                                lng: row.lastEtapeLng,
                                idHebergement: row.lastEtapeIdHebergement,
                            },
                        };
                        trips.set(row.idVoyage, trip);
                    }
                    trip.participants.push(row.participantNom);
                }
                resolve(Array.from(trips.values()));
            }
        );
    })
}

async function getTripById(tripId){
    return new Promise((resolve, reject) => {
        db.all(`
            SELECT Voyage.*,
                   TripMember.idUser AS participantId,
                   Participant.nomUser AS participantNom,
                   Etape.idEtape AS etapeId,
                   Etape.labelEtape AS etapeLabel,
                   Etape.dateArrivee AS etapeDateArrivee,
                   Etape.dateDepart AS etapeDateDepart,
                   Etape.ordre AS etapeOrdre,
                   Etape.lat AS etapeLat,
                   Etape.lng AS etapeLng,
                   Etape.idHebergement AS etapeIdHebergement,
                   Transports.idTransport AS transportId,
                   Transports.labelTransport AS transportLabel,
                   Activites.idActivite AS activiteId,
                   Activites.labelActivite AS activiteLabel
            FROM Voyage
            LEFT JOIN Participe AS TripMember
                ON TripMember.idVoyage = Voyage.idVoyage
            LEFT JOIN Users AS Participant
                ON Participant.idUser = TripMember.idUser
            LEFT JOIN Etape
                ON Etape.idVoyage = Voyage.idVoyage
            LEFT JOIN Activites
                ON Activites.idEtape = Etape.idEtape
            LEFT JOIN Transports
                ON Transports.idEtape = Etape.idEtape
            WHERE Voyage.idVoyage = ?
            ORDER BY Etape.ordre, Etape.idEtape, Activites.idActivite, TripMember.idUser
        `, [tripId], (err, rows) => {
            if (err) return reject(err);
            if (rows.length === 0) return resolve(null);

            const voyage = {
                idVoyage: rows[0].idVoyage,
                titre: rows[0].titre,
                dateDebut: rows[0].dateDebut,
                dateFin: rows[0].dateFin,
                participants: [],
                etapes: [],
            };
            const participantIds = new Set();
            const etapesById = new Map();

            for (const row of rows) {
                if (row.participantId !== null && !participantIds.has(row.participantId)) {
                    participantIds.add(row.participantId);
                    voyage.participants.push(row.participantNom);
                }
                if (row.etapeId !== null) {
                    let etape = etapesById.get(row.etapeId);
                    if (!etape) {
                        etape = {
                            idEtape: row.etapeId,
                            labelEtape: row.etapeLabel,
                            dateArrivee: row.etapeDateArrivee,
                            dateDepart: row.etapeDateDepart,
                            ordre: row.etapeOrdre,
                            lat: row.etapeLat,
                            lng: row.etapeLng,
                            idHebergement: row.etapeIdHebergement,
                            transport: row.transportId === null ? null : {
                                idTransport: row.transportId,
                                labelTransport: row.transportLabel,
                            },
                            activites: [],
                        };
                        etapesById.set(row.etapeId, etape);
                        voyage.etapes.push(etape);
                    }
                    if (row.activiteId !== null && !etape.activites.some(activite => activite.idActivite === row.activiteId)) {
                        etape.activites.push({
                            idActivite: row.activiteId,
                            labelActivite: row.activiteLabel,
                        });
                    }
                }
            }
            resolve(voyage);
        });
    })
}

function modifyTrip(tripId, data) {
    const allowed = ['titre', 'dateDebut', 'dateFin'];
    const fields = allowed.filter(f => data[f] !== undefined);
    

    if (fields.length === 0) {
        return Promise.reject(new Error('Aucun champ à modifier'));
    }

    const set = fields.map(f => `${f} = ?`).join(', ');
    const values = fields.map(f => data[f]);

    return new Promise((resolve, reject) => {
        db.run(
            `UPDATE Voyage SET ${set} WHERE idVoyage = ?`,
            [...values, tripId],
            function (err) {
                if (err) return reject(err);
                resolve(this.changes);
            }
        );
    });
}

async function deleteTrip(tripId){
    return new Promise((resolve, reject) => {
        db.run(
            `DELETE FROM Voyage WHERE idVoyage = ?`,
            [tripId], (err) => {
                if (err){return reject(err);}
                resolve();
            }
        );
    });
}

async function addTrip(titre, dateDebut, dateFin, userId) {
    const result = await execute(
        'INSERT INTO Voyage(titre, dateDebut, dateFin) VALUES(?, ?, ?)',
        [titre, dateDebut, dateFin]
    );
    await execute(
        'INSERT INTO Participe(idUser, idVoyage, isOwner) VALUES(?, ?, 1)',
        [userId, result.lastID]
    );
    return result.lastID;
}

function addTripEtape(tripId, labelEtape, dateArrivee, dateDepart, lat, lng, idHebergement){
    return new Promise((resolve, reject) => {
        db.run(
            `INSERT INTO Etape
                (idVoyage, labelEtape, dateArrivee, dateDepart, ordre, lat, lng, idHebergement)
             SELECT ?, ?, ?, ?, COALESCE(MAX(ordre), 0) + 1, ?, ?, ?
             FROM Etape
             WHERE idVoyage = ?`,
            [tripId, labelEtape, dateArrivee, dateDepart, lat, lng, idHebergement, tripId],
            function (err) {
                if (err) return reject(err);
                resolve(this.lastID);
            }
        );
    });
}

function modifyTripEtape(stepId, data){
    const allowed = ['labelEtape', 'dateArrivee', 'dateDepart', 'ordre', 'lat', 'lng', 'idHebergement'];
    const fields = allowed.filter(field => data[field] !== undefined);
    if (fields.length === 0) {
        return Promise.reject(new Error('Aucun champ à modifier'));
    }

    const values = fields.map(field => data[field]);
    const set = fields.map(field => `${field} = ?`).join(', ');
    return execute(`UPDATE Etape SET ${set} WHERE idEtape = ?`, [...values, stepId]);
}

function deleteTripEtape(stepId){
    return execute('DELETE FROM Etape WHERE idEtape = ?', [stepId]);
}

async function copyTrip(sourceTripId, userId, title){
    const sourceTrip = await queryOne('SELECT * FROM Voyage WHERE idVoyage = ?', [sourceTripId]);
    if (!sourceTrip) return null;

    const tripResult = await execute(
        'INSERT INTO Voyage(titre, dateDebut, dateFin) VALUES(?, ?, ?)',
        [title || `${sourceTrip.titre} (copie)`, sourceTrip.dateDebut, sourceTrip.dateFin]
    );
    const copiedTripId = tripResult.lastID;

    try {
        await execute(
            'INSERT INTO Participe(idUser, idVoyage, isOwner) VALUES(?, ?, 1)',
            [userId, copiedTripId]
        );

        const steps = await queryAll(
            'SELECT * FROM Etape WHERE idVoyage = ? ORDER BY ordre, idEtape',
            [sourceTripId]
        );
        for (const step of steps) {
            const stepResult = await execute(
                `INSERT INTO Etape
                    (labelEtape, dateArrivee, dateDepart, ordre, lat, lng, idVoyage, idHebergement)
                 VALUES(?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    step.labelEtape, step.dateArrivee, step.dateDepart, step.ordre,
                    step.lat, step.lng, copiedTripId, step.idHebergement
                ]
            );
            const transports = await queryAll(
                'SELECT labelTransport FROM Transports WHERE idEtape = ?',
                [step.idEtape]
            );
            for (const transport of transports) {
                await execute(
                    'INSERT INTO Transports(labelTransport, idEtape) VALUES(?, ?)',
                    [transport.labelTransport, stepResult.lastID]
                );
            }

            const activities = await queryAll(
                'SELECT labelActivite FROM Activites WHERE idEtape = ?',
                [step.idEtape]
            );
            for (const activity of activities) {
                await execute(
                    'INSERT INTO Activites(labelActivite, idEtape) VALUES(?, ?)',
                    [activity.labelActivite, stepResult.lastID]
                );
            }
        }
        return copiedTripId;
    } catch (err) {
        await execute('DELETE FROM Voyage WHERE idVoyage = ?', [copiedTripId]);
        throw err;
    }
}

//Routres
//      Auth
app.post('/auth/login', async (req, res) => {
    const mail = req.body.mail;
    const password = req.body.password;
    try{
        const user = await getUserByMail(mail);
        if (user && await bcrypt.compare(password, user.passwordUser)){
            req.session.user = {id: user.idUser, mail: mail, nom: user.nomUser};
            return res.status(200).json({
                message: 'Connexion réussie',
                user: req.session.user
            });
        } else {
            return res.status(401).send('Identifiants invalides');
        }
    }catch(err){
        res.status(500).send('Erreur serveur : ' + err.message);
    }
});

app.post('/auth/signup', async (req, res) => {
    const nom = req.body.nom;
    const mail = req.body.mail;
    const password = req.body.password;
    const preferences = req.body.preferences;
    try {
        const users = await getAllUsers();
        if (users.some(user => mail === user.mailUser)) {
            return res.status(409).json({ error: 'Mail déjà pris' });
        }

        const passwordHashed = await bcrypt.hash(password, salt);
        await addUser(nom, passwordHashed, mail, preferences);
        const user = await getUserByMail(mail);
        if (!user) throw new Error('Inscription échouée');
        req.session.user = {id: user.idUser, mail: user.mailUser, nom: user.nomUser};
        res.status(201).json({ message: 'Inscription réussie', user: req.session.user });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/auth/me', (req, res) => {
    res.json({ user: req.session.user || null });
});

//      Voyages
app.get('/voyages', isLogged, async (req, res) => {
    try {
        const voyages = await getAllTripFromUser(req.session.user.id);
        res.json(voyages);
    } catch (err) {
        res.status(500).send('Erreur serveur : ' + err.message);
    }
})

app.get('/voyages/:id', requireTripMember, async (req, res) => {
    try {
        const voyage = await getTripById(req.tripAccess.idVoyage);
        res.json({ ...voyage, canInvite: req.tripAccess.isOwner });
    } catch (err) {
        res.status(500).send('Erreur serveur : ' + err.message);
    }
})

app.get('/voyages/:id/members', requireTripMember, async (req, res) => {
    try {
        const members = await queryAll(
            `SELECT Users.idUser, Users.nomUser, Participe.isOwner
             FROM Participe
             INNER JOIN Users ON Users.idUser = Participe.idUser
             WHERE Participe.idVoyage = ?
             ORDER BY Participe.isOwner DESC, Users.nomUser`,
            [req.tripAccess.idVoyage]
        );
        res.json(members);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.patch('/voyages/:id', canModifyVoyage, async (req, res) => {
    const tripId = req.params.id;
    
    try {
        const changes = await modifyTrip(tripId, req.body);
        if (changes === 0) return res.status(404).json({ error: 'Voyage introuvable' });
        res.sendStatus(204);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
})

app.delete('/voyages/:id', canModifyVoyage, async (req, res) => {
    const tripId = req.params.id;
    try {
        await deleteTrip(tripId);
        if (!tripId) return res.status(404).json({ error: 'Voyage introuvable' });
        res.sendStatus(204);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
})

app.post('/voyages', isLogged, async (req, res) => {
    const { titre, dateDebut, dateFin } = req.body;
    try {
        const tripId = await addTrip(
            titre,
            dateDebut === undefined ? null : dateDebut,
            dateFin === undefined ? null : dateFin,
            req.session.user.id
        );
        res.status(201).json({ idVoyage: tripId, message: `Voyage ${titre} bien ajouté` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
})

app.post('/voyages/:id/etapes', requireTripMember, async (req, res) => {
    const tripId = req.params.id;
    const { labelEtape, dateArrivee, dateDepart, lat, lng, idHebergement } = req.body;
    try {
        await addTripEtape(tripId, labelEtape, dateArrivee, dateDepart, lat, lng, idHebergement)
        res.json({message: `Etape ${labelEtape} bien ajouté`})
    } catch (err) {
        throw (err)
    }
})

app.post('/voyages/:id/steps', requireTripMember, async (req, res) => {
    const { labelEtape, labelTransport, dateArrivee, dateDepart, lat, lng, idHebergement } = req.body;
    if (typeof labelEtape !== 'string' || !labelEtape.trim()) {
        return res.status(400).json({ error: 'labelEtape est obligatoire' });
    }
    if (labelTransport !== undefined && labelTransport !== null && typeof labelTransport !== 'string') {
        return res.status(400).json({ error: 'labelTransport doit être une chaîne' });
    }

    try {
        const stepId = await addTripEtape(
            req.tripAccess.idVoyage,
            labelEtape.trim(),
            dateArrivee === undefined ? null : dateArrivee,
            dateDepart === undefined ? null : dateDepart,
            lat === undefined ? null : lat,
            lng === undefined ? null : lng,
            idHebergement === undefined ? null : idHebergement
        );
        if (typeof labelTransport === 'string' && labelTransport.trim()) {
            await execute(
                'INSERT INTO Transports(labelTransport, idEtape) VALUES(?, ?)',
                [labelTransport.trim(), stepId]
            );
        }
        const step = await queryOne('SELECT * FROM Etape WHERE idEtape = ?', [stepId]);
        const transport = await queryOne(
            'SELECT idTransport, labelTransport FROM Transports WHERE idEtape = ?',
            [stepId]
        );
        res.status(201).json({ ...step, transport: transport || null, activites: [] });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.patch('/steps/:id', requireStepMember, async (req, res) => {
    try {
        const result = await modifyTripEtape(req.stepAccess.idEtape, req.body);
        if (result.changes === 0) return res.status(404).json({ error: 'Étape introuvable' });
        res.sendStatus(204);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.delete('/steps/:id', requireStepMember, async (req, res) => {
    try {
        await deleteTripEtape(req.stepAccess.idEtape);
        res.sendStatus(204);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/voyages/:id/expenses', requireTripMember, async (req, res) => {
    try {
        const expenses = await queryAll(
            `SELECT * FROM Budget
             WHERE idVoyage = ? AND (idUser = ? OR estCommun = 1)
             ORDER BY idBudget`,
            [req.tripAccess.idVoyage, req.session.user.id]
        );
        res.json(expenses);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/voyages/:id/expenses', requireTripMember, async (req, res) => {
    const { categorie, libelle, montant, estCommun } = req.body;
    const amount = Number(montant);
    const shared = estCommun === true || estCommun === 1 || estCommun === '1' ? 1 : 0;
    if (typeof categorie !== 'string' || !categorie.trim() ||
        typeof libelle !== 'string' || !libelle.trim() ||
        !Number.isSafeInteger(amount) || amount < 0 ||
        (estCommun !== undefined && ![true, false, 0, 1, '0', '1'].includes(estCommun))) {
        return res.status(400).json({ error: 'categorie, libelle et montant en centimes sont obligatoires' });
    }

    try {
        const result = await execute(
            `INSERT INTO Budget(categorie, libelle, montant, estCommun, idUser, idVoyage)
             VALUES(?, ?, ?, ?, ?, ?)`,
            [
                categorie.trim(), libelle.trim(), amount, shared,
                req.session.user.id, req.tripAccess.idVoyage
            ]
        );
        const expense = await queryOne('SELECT * FROM Budget WHERE idBudget = ?', [result.lastID]);
        res.status(201).json(expense);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/voyages/:id/messages', requireTripMember, async (req, res) => {
    try {
        const messages = await queryAll(
            `SELECT Messages.idMessage, Messages.contenu, Messages.dateEnvoi,
                    Messages.idUser, Users.nomUser
             FROM Messages
             INNER JOIN Users ON Users.idUser = Messages.idUser
             WHERE Messages.idVoyage = ?
             ORDER BY Messages.dateEnvoi, Messages.idMessage`,
            [req.tripAccess.idVoyage]
        );
        res.json(messages);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/voyages/:id/messages', requireTripMember, async (req, res) => {
    const contenu = typeof req.body.contenu === 'string' ? req.body.contenu.trim() : '';
    if (!contenu) return res.status(400).json({ error: 'contenu est obligatoire' });

    try {
        const result = await execute(
            'INSERT INTO Messages(contenu, idUser, idVoyage) VALUES(?, ?, ?)',
            [contenu, req.session.user.id, req.tripAccess.idVoyage]
        );
        const message = await queryOne(
            `SELECT Messages.idMessage, Messages.contenu, Messages.dateEnvoi,
                    Messages.idUser, Users.nomUser
             FROM Messages
             INNER JOIN Users ON Users.idUser = Messages.idUser
             WHERE Messages.idMessage = ?`,
            [result.lastID]
        );
        res.status(201).json(message);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/voyages/:id/todos', requireTripMember, async (req, res) => {
    try {
        const todos = await queryAll(
            `SELECT Todos.idTodo, Todos.text, Todos.done, Todos.idUser, Users.nomUser
             FROM Todos
             INNER JOIN Users ON Users.idUser = Todos.idUser
             WHERE Todos.idVoyage = ?
             ORDER BY Todos.done, Todos.idTodo`,
            [req.tripAccess.idVoyage]
        );
        res.json(todos);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/voyages/:id/todos', requireTripMember, async (req, res) => {
    const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
    if (!text) return res.status(400).json({ error: 'text est obligatoire' });

    try {
        const result = await execute(
            'INSERT INTO Todos(text, idVoyage, idUser) VALUES(?, ?, ?)',
            [text, req.tripAccess.idVoyage, req.session.user.id]
        );
        const todo = await queryOne(
            `SELECT Todos.idTodo, Todos.text, Todos.done, Todos.idUser, Users.nomUser
             FROM Todos
             INNER JOIN Users ON Users.idUser = Todos.idUser
             WHERE Todos.idTodo = ?`,
            [result.lastID]
        );
        res.status(201).json(todo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.patch('/voyages/:id/todos/:todoId', requireTripMember, requireTodoMember, async (req, res) => {
    if (![true, false, 0, 1].includes(req.body.done)) {
        return res.status(400).json({ error: 'done doit être un booléen' });
    }

    try {
        const done = req.body.done === true || req.body.done === 1 ? 1 : 0;
        await execute('UPDATE Todos SET done = ? WHERE idTodo = ?', [done, req.todoAccess.idTodo]);
        const todo = await queryOne(
            `SELECT Todos.idTodo, Todos.text, Todos.done, Todos.idUser, Users.nomUser
             FROM Todos
             INNER JOIN Users ON Users.idUser = Todos.idUser
             WHERE Todos.idTodo = ?`,
            [req.todoAccess.idTodo]
        );
        res.json(todo);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/voyages/:id/invitations', requireTripMember, async (req, res) => {
    if (!req.tripAccess.isOwner) {
        return res.status(403).json({ error: 'Seul le propriétaire peut inviter des membres' });
    }
    const mailInvite = typeof req.body.mail === 'string' ? req.body.mail.trim().toLowerCase() : '';
    if (!mailInvite || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mailInvite)) {
        return res.status(400).json({ error: 'Adresse e-mail invalide' });
    }

    try {
        const result = await execute(
            'INSERT INTO Invitations(idVoyage, idInviter, mailInvite) VALUES(?, ?, ?)',
            [req.tripAccess.idVoyage, req.session.user.id, mailInvite]
        );
        const invitation = await queryOne(
            'SELECT * FROM Invitations WHERE idInvitation = ?',
            [result.lastID]
        );
        res.status(201).json(invitation);
    } catch (err) {
        const status = err.code === 'SQLITE_CONSTRAINT' ? 409 : 500;
        res.status(status).json({ error: err.message });
    }
});

app.post('/voyages/:id/share-link', requireTripMember, async (req, res) => {
    if (!req.tripAccess.isOwner) {
        return res.status(403).json({ error: 'Seul le propriétaire peut créer un lien d’invitation' });
    }

    try {
        let shareLink = await queryOne(
            'SELECT token FROM VoyageShareLinks WHERE idVoyage = ?',
            [req.tripAccess.idVoyage]
        );
        if (!shareLink) {
            const token = crypto.randomBytes(32).toString('hex');
            await execute(
                'INSERT OR IGNORE INTO VoyageShareLinks(token, idVoyage, createdBy) VALUES(?, ?, ?)',
                [token, req.tripAccess.idVoyage, req.session.user.id]
            );
            shareLink = await queryOne(
                'SELECT token FROM VoyageShareLinks WHERE idVoyage = ?',
                [req.tripAccess.idVoyage]
            );
        }
        if (!shareLink) throw new Error('Impossible de créer le lien d’invitation');
        res.json({ token: shareLink.token });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/share-links/:token/accept', isLogged, async (req, res) => {
    try {
        const shareLink = await queryOne(
            'SELECT idVoyage FROM VoyageShareLinks WHERE token = ?',
            [req.params.token]
        );
        if (!shareLink) return res.status(404).json({ error: 'Lien d’invitation introuvable' });

        await execute(
            'INSERT OR IGNORE INTO Participe(idUser, idVoyage, isOwner) VALUES(?, ?, 0)',
            [req.session.user.id, shareLink.idVoyage]
        );
        res.json({ idVoyage: shareLink.idVoyage });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/voyages/:id/copy', requireTripMember, async (req, res) => {
    const title = req.body.titre;
    if (title !== undefined && (typeof title !== 'string' || !title.trim())) {
        return res.status(400).json({ error: 'titre doit être une chaîne non vide' });
    }

    try {
        const copiedTripId = await copyTrip(
            req.tripAccess.idVoyage,
            req.session.user.id,
            title && title.trim()
        );
        if (!copiedTripId) return res.status(404).json({ error: 'Voyage introuvable' });
        res.status(201).json({ idVoyage: copiedTripId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Additional routes for debugging and completing invitation flows
app.get('/voyages/:id/steps', requireTripMember, async (req, res) => {
    try {
        const steps = await queryAll(
            'SELECT * FROM Etape WHERE idVoyage = ? ORDER BY ordre, idEtape',
            [req.tripAccess.idVoyage]
        );
        res.json(steps);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/invitations/:id/accept', isLogged, async (req, res) => {
    try {
        const invitation = await queryOne(
            'SELECT * FROM Invitations WHERE idInvitation = ?',
            [req.params.id]
        );
        if (!invitation) return res.status(404).json({ error: 'Invitation introuvable' });
        if (invitation.mailInvite !== req.session.user.mail.toLowerCase()) {
            return res.status(403).json({ error: 'Cette invitation ne vous est pas destinée' });
        }
        if (invitation.status !== 'pending') {
            return res.status(409).json({ error: 'Cette invitation a déjà été traitée' });
        }

        await execute(
            'INSERT OR IGNORE INTO Participe(idUser, idVoyage, isOwner) VALUES(?, ?, 0)',
            [req.session.user.id, invitation.idVoyage]
        );
        await execute(
            "UPDATE Invitations SET status = 'accepted' WHERE idInvitation = ?",
            [invitation.idInvitation]
        );
        res.sendStatus(204);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`http://localhost:${PORT}`);
})