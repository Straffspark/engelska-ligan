# Engelska ligan

Frågesport om de två högsta divisionerna i engelsk fotboll, från 1888 till i dag.

**Appen:** https://straffspark.github.io/engelska-ligan/

- **221 frågor i 17 teman**, med tre alternativ till varje: 1, X och 2.
- **Fördjupning:** varje fråga har tre följdfrågor (663 till). Därefter föreslår ”Gräv vidare” tre närliggande frågor.
- **Blandad kupong:** 13 frågor ur olika teman. Frågor du inte har sett kommer först.
- **Dina missar** samlas så att du kan öva på dem.
- **Resultaten** sparas bara i din webbläsare.
- **Utan nät:** öppna appen en gång med uppkoppling, så fungerar den sedan utan. Den kan också läggas på hemskärmen.

## Ändra en fråga

Alla frågor ligger i `fragor.json`. Så här ser en ut:

```json
{
  "id": "pionjar-1",
  "niva": 1,
  "fraga": "Hur många klubbar startade Football League 1888?",
  "svar": ["12", "8", "16"],
  "ordna": true,
  "fakta": "Sex kom från Lancashire och sex från Midlands.",
  "fordjupning": [ { "fraga": "…", "svar": ["…", "…", "…"], "fakta": "…" } ],
  "mer": ["pionjar-5", "klubbar-12", "klubbar-7"]
}
```

- **`svar`:** det första är alltid det rätta. Appen blandar ordningen.
- **`ordna`:** visar svaren i storleksordning i stället, för tal och årtal.
- **`niva`:** 1 är lättast och 3 svårast. Den styr ordningen i den blandade kupongen.
- **`mer`:** närliggande frågor. De tre första som inte redan är besvarade visas.

## Fakta och källor

Uppgifterna gäller till och med säsongen 2025/26 om inget annat står i frågan.

- 428 av de 884 svaren är uträknade ur matchresultat i ligan 1888–2026, FA-cupen och Ligacupen 1871–2025 och Europa 1955–2026, från [engsoccerdata](https://github.com/jalapic/engsoccerdata), [openfootball](https://github.com/openfootball/england) och [football-data](https://github.com/schochastics/football-data).
- 225 är kontrollerade mot Wikipedia, Premier Leagues webbplats och svenska och engelska medier.
- 231 är allmänt kända fakta som inte har slagits upp ett och ett.

## Typsnitt

League Gothic och Familjen Grotesk, båda under SIL Open Font License (se `fonts/`).
