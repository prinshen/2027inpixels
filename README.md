# 2027 in Pixels

En lokal dansk PWA til året 2027. Ingen afhængigheder, eksterne scripts, backend, login eller build-trin.

## GitHub Pages

Placér appens filer i repositoryets rod (ikke kun index.html). Vælg Pages under Settings i GitHub, vælg publicering fra en branch, og vælg branchens rod. GitHubs officielle vejledning:
https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site

Åbn den publicerede HTTPS-adresse på din iPhone og tilføj webappen til hjemmeskærmen via Safari. Åbn appen online første gang, før du bruger den offline.

## Data

Registreringer, trackere og noter gemmes i lokal browserlagring på netop den enhed. De synkroniserer ikke. Eksportér regelmæssigt backup fra Trackere, især før rydning af browserdata, flytning til nyt domæne eller enhed. Import erstatter eksisterende data efter bekræftelse. Upload ikke dine backupfiler til et offentligt repository.

Datoer uden for 2027 vises som nærmeste dato inden for året. Før 2027 åbner appen derfor 1. januar. Du kan vælge alle årets datoer og teste registrering (og efterfølgende fjerne den).

En manglende registrering er ikke nul. Tryk 0 eller tryk på antallet for at indtaste en præcis værdi. Et kryds ved en registreret værdi sletter kun denne dags værdi. Trackerens type kan ikke skiftes, hvis den har historik, og kategorier med historik kan ikke fjernes. De kan omdøbes.

Den primære tracker er altid øverst under Pixels; de øvrige følger den valgte rækkefølge. Deaktivering skjuler trackeren fra registreringsskærmen, men ikke fra pixeloversigten.

## Vedligeholdelse og test

- Kør modeltests med Node.js: node model.test.js
- JavaScript-syntaks: node --check app.js, node --check model.js og node --check sw.js
- Ved en ny version skal cache-navnet i sw.js ændres, så offlinefilerne opdateres.
- PWA'en kræver HTTPS eller localhost; åbning af index.html direkte er kun beregnet til visuel afprøvning, da offline-cache ikke aktiveres under file://.
- Modeltests er bestået. Den automatiserede headless-browser kunne ikke gennemføre testen i dette miljø. Kontrollér derfor på iPhone: registrering, genåbning, flytilstand efter første onlineindlæsning, backup og import, og at hjemmeskærmens ikon fungerer.
