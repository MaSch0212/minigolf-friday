FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine@sha256:21c3f9798416cba4c0576a947c286231cb71ea2884896cb968253f5c9668f930

ARG BUILDTIME=Unknown

# Install the ICU package
RUN apk update
RUN apk add --no-cache icu-libs
RUN apk add --no-cache icu-data-full
# The base image switches ICU off, but the notification texts need the German and English cultures.
ENV DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false

WORKDIR /app
EXPOSE 80

ENV BUILDTIME=$BUILDTIME
ENV ASPNETCORE_URLS=http://+:80
ENV ADMIN__LOGINTOKEN=admin
ENV AUTHENTICATION__JWT__SECRET=
ENV IDS__SEED=
ENV DATABASE__SQLITECONNECTIONSTRING="Data Source=data/MinigolfFriday.db"
ENV WEBPUSH__SUBJECT=
ENV WEBPUSH__PUBLICKEY=
ENV WEBPUSH__PRIVATEKEY=

COPY src/server/host/bin/Release/publish .
COPY src/client/dist/minigolf-friday/browser ./wwwroot/

HEALTHCHECK CMD wget --no-verbose --tries=1 --spider http://localhost/healthz || exit 1

ENTRYPOINT ["dotnet", "MinigolfFriday.Host.dll"]
