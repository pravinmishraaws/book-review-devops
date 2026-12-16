FROM node:24-slim
# Install the latest security fixes, and remove npm: the app does not need it at run time
RUN apt-get update && apt-get upgrade -y && rm -rf /var/lib/apt/lists/* \
    && rm -rf /usr/local/lib/node_modules /usr/local/bin/npm /usr/local/bin/npx
ENV NODE_ENV=production
WORKDIR /app
COPY package.json ./
COPY src ./src
COPY public ./public
USER 1000
EXPOSE 8080
CMD ["node", "src/server.js"]
