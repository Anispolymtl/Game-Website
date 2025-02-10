FROM registry.gitlab.com/nikolayradoev/docker-images/chrome-mongo-node:20251

# Installer les dépendances pour sharp
RUN apt-get update && apt-get install -y \
    libvips-dev \
    && rm -rf /var/lib/apt/lists/*

# Copier le code source
WORKDIR /app
COPY . /app

# Installer les dépendances Node.js
RUN npm install

# Commande par défaut pour lancer le serveur
CMD ["npm", "run", "start"]
