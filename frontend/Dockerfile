# Utiliser l'image Node officielle
FROM node:20-alpine

# Définir le répertoire de travail
WORKDIR /app

# Copier les fichiers de dépendances
COPY package*.json ./

# Installer les dépendances
RUN npm install

# Copier le reste du code frontend
COPY . .

# Exposer le port par défaut de Next.js
EXPOSE 3000

# Commande pour démarrer Next.js en mode développement
CMD ["npm", "run", "dev"]
