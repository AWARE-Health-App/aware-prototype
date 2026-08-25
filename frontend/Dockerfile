# =============================================================================
# AWARE Health — Frontend Dockerfile
# Base: Node 20 LTS (required by TailwindCSS v4)
# =============================================================================

FROM nginx:alpine

RUN rm -rf /usr/share/nginx/html/*

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]