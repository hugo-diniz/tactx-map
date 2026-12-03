FROM nginx:1.27-alpine
RUN mkdir -p /var/cache/nginx/tiles && chown nginx:nginx /var/cache/nginx/tiles
COPY site/ /usr/share/nginx/html/
COPY content/default.json /usr/share/nginx/html/content.default.json
COPY web/ /usr/share/nginx/html/map/
COPY headers-site.inc /etc/nginx/headers-site.inc
COPY nginx.conf /etc/nginx/conf.d/default.conf
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s CMD wget -qO- http://127.0.0.1/healthz >/dev/null || exit 1
