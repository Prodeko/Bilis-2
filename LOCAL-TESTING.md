# Paikallinen käynnistys ja testaus

Tämä ohje käynnistää Bilis-2:n macOS:llä Docker Desktopin avulla.

## 1. Anna työkaluille pääsy projektiin

Jos komentorivi näyttää virheen `Operation not permitted`, avaa macOS:n **Järjestelmäasetukset → Tietosuoja ja suojaus → Tiedostot ja kansiot** ja salli Documents-kansion käyttö Codexille. Jos Docker Desktop pyytää jakamaan projektikansion, salli pääsy tähän checkoutiin.

## 2. Käynnistä Docker Desktop

Avaa Docker Desktop ja odota, että Docker-moottori on käynnissä. Tarkista tarvittaessa terminaalista:

```bash
docker info --format '{{.ServerVersion}}'
```

Komento tulostaa Dockerin version, kun taustapalvelu vastaa.

## 3. Valmistele kehitysasetukset

Siirry repositorion juureen eli kansioon, jossa `docker-compose.dev.yml` sijaitsee. Luo paikallinen ympäristötiedosto mallista:

```bash
cp .env.template .env
```

Jos `.env` on jo olemassa, säilytä se äläkä kopioi mallia sen päälle. Kehitysympäristön PostgreSQL-asetuksen pitää käyttää palvelinnimenä `db`.

## 4. Käynnistä kontit

Repositorion juuressa aja:

```bash
docker compose -f docker-compose.dev.yml up -d
```

Ensimmäisellä käynnistyskerralla Docker voi ladata pohjakuvia, joten käynnistyminen voi kestää hetken. Komento käynnistää tietokannan ja kehityskontin, mutta ei vielä itse sovellusta. Tilaa voi seurata komennoilla:

```bash
docker compose -f docker-compose.dev.yml ps
docker compose -f docker-compose.dev.yml logs -f db
```

Lopeta lokien seuranta painamalla `Ctrl+C`; se ei pysäytä palvelimia.

## 5. Asenna riippuvuudet

Asenna riippuvuudet ensimmäisellä käynnistyskerralla ja aina, kun `yarn.lock` muuttuu:

```bash
docker compose -f docker-compose.dev.yml exec next yarn install --frozen-lockfile
```

Paketit tallentuvat Docker-volyymiin, joten ne säilyvät kontin pysäytyksen yli.

## 6. Aja tietokantamigraatiot

Kun `next`-palvelu on käynnissä, aja uudet taulut ja sarakkeet tietokantaan:

```bash
docker compose -f docker-compose.dev.yml exec next yarn dev:migrate:up
```

Tämä päivittää paikallisen kehitystietokannan.

## 7. Käynnistä sovellus

Käynnistä kehityspalvelin aina, kun kontit on käynnistetty uudelleen:

```bash
docker compose -f docker-compose.dev.yml exec next yarn dev
```

Jätä terminaali auki: sovelluksen lokit näkyvät siinä. Sovelluksen selainosoitteet ovat:

- 8-ball: [http://localhost:3000](http://localhost:3000)
- 9-ball: [http://localhost:3000/9-ball](http://localhost:3000/9-ball)
- Turnausbräketti: [http://localhost:3000/tournaments](http://localhost:3000/tournaments)

## 8. Pysäytä kehitysympäristö

Kun olet valmis, pysäytä palvelut:

```bash
docker compose -f docker-compose.dev.yml down
```

Tämä pysäyttää kontit ja säilyttää PostgreSQL:n nimetyn tietokantavolyymin seuraavaa käyttökertaa varten.
