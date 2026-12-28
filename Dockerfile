FROM node:24-alpine
RUN apk add --no-cache ffmpeg espeak-ng font-dejavu
WORKDIR /app
COPY server.mjs .
COPY render.mjs productions.mjs .
COPY public public
ENV HOST=0.0.0.0
EXPOSE 8787
CMD ["node","server.mjs"]
