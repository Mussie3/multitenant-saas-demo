FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install
COPY . .
EXPOSE 5173
# Dev server is fine for a demo; --host exposes it outside the container.
CMD ["npm", "run", "dev", "--", "--host"]
