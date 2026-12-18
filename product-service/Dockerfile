FROM node:22-alpine
WORKDIR /app
RUN npm install express mongoose@8
COPY . .
CMD ["node", "index.js"]