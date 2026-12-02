FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY ["Shifty.Api/Shifty.Api.csproj", "Shifty.Api/"]
RUN dotnet restore "Shifty.Api/Shifty.Api.csproj"
COPY . .
WORKDIR /src/Shifty.Api
RUN dotnet publish "Shifty.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "Shifty.Api.dll"]
