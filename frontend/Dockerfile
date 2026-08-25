# =============================================================================
# AWARE Health — Frontend Dockerfile
# Base: Node 20 LTS (required by TailwindCSS v4)
# =============================================================================

FROM node:20-slim AS build

WORKDIR /app

COPY package*.json ./
RUN npm ci --silent

COPY . .

ENV NODE_OPTIONS="--max-old-space-size=2048"

RUN npm run build

FROM nginx:alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]