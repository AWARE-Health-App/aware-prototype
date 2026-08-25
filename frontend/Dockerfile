# =============================================================================
# AWARE Health — Frontend Dockerfile
# Base: Node 20 LTS (required by TailwindCSS v4)
# =============================================================================

FROM nginx:alpine

# Remove default static files
RUN rm -rf /usr/share/nginx/html/*

COPY nginx.conf /etc/nginx/conf.d/default.conf

COPY dist /usr/share/nginx/html

RUN chown -R nginx:nginx /usr/share/nginx/html && \
    chmod -R 755 /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]