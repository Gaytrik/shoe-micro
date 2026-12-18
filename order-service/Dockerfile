FROM node:22-alpine
WORKDIR /app
RUN npm install express amqplib
COPY . .
CMD ["node", "index.js"]