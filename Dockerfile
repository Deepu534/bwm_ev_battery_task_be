FROM node:18

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma

RUN npm ci

RUN npx prisma generate

COPY . .

EXPOSE 3000

CMD ["npm", "start"]

