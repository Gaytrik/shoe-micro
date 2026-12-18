FROM node:22-alpine
WORKDIR /app
RUN npm install express http-proxy-middleware@3 jsonwebtoken cors
COPY . .
CMD ["node", "index.js"]