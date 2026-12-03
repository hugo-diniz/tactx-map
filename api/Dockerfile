FROM node:22-alpine
ENV NODE_ENV=production NODE_NO_WARNINGS=1 DB_FILE=/data/tactx.db PORT=3000
# poppler (pdftotext, pdftoppm, pdfinfo) + tesseract (OCR français et anglais) pour la bibliothèque de PDF
RUN apk add --no-cache poppler-utils tesseract-ocr tesseract-ocr-data-fra tesseract-ocr-data-eng
WORKDIR /app
COPY api/*.js ./
COPY content/default.json ./content.default.json
COPY content/mooc.json ./mooc.json
COPY content/mooc.en.json ./mooc.en.json
RUN mkdir -p /data/pdfs && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server.js"]
