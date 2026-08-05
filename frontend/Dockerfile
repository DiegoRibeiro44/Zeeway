# Node 20: o Next.js 16 (instalado neste projeto) exige Node >= 20.9.
# (A imagem node:18 sugerida não é compatível com esta versão do Next.)
FROM node:20-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["npm", "run", "dev"]
