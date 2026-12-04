FROM node:26.14.0-alpine AS build_stage

WORKDIR /app

COPY ./package.json /app/
COPY ./package-lock.json /app/
COPY ./.npmrc /app/
RUN npm ci

COPY ./ /app/
RUN npm run build

FROM node:26.14.0-alpine AS final_stage

WORKDIR /app
COPY --from=build_stage /app/package.json /app/
COPY --from=build_stage /app/package-lock.json /app/
COPY --from=build_stage /app/.npmrc /app/
COPY --from=build_stage /app/dist/ /app/
COPY --from=build_stage /app/public/ /app/public/
COPY --from=build_stage /app/views/ /app/views/
# copy local file provider test files
COPY --from=build_stage /app/src/data/file-providers/files/ /app/data/file-providers/files/
RUN npm ci --omit dev

EXPOSE 8000
ENV NODE_ENV="production"
ENV PORT="8000"
USER node

CMD ["node", "server.js"]
