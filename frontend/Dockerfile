FROM node:18-alpine

WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el resto del código
COPY . .

# Copiar .env si existe
COPY .env* ./

# Exponer puerto
EXPOSE 3000

# Comando para modo desarrollo
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
