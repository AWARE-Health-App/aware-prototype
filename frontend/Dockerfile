# =============================================================================
# AWARE Health — Frontend Dockerfile
# Base: Node 20 LTS (required by TailwindCSS v4)
# =============================================================================

FROM node:20-slim

WORKDIR /app

# Copy package files first for layer caching
COPY package*.json ./
RUN npm ci --silent

# Copy remaining source
COPY . .

EXPOSE 5173

# Vite dev server: bind to 0.0.0.0 so Docker can expose the port
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
