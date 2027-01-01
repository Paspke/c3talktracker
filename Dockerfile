# Statische Website mit nginx, ohne Root-Rechte.
#   docker build -t c3talktracker .
#   docker run -d --name c3talktracker -p 8080:8080 c3talktracker
# Danach: http://localhost:8080
FROM docker.io/nginxinc/nginx-unprivileged:stable-alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY public/ /usr/share/nginx/html/
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO /dev/null http://127.0.0.1:8080/ || exit 1
