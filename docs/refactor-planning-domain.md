Ik wil de planningscapaciteit van mijn originele "digital-product-studio" OMP-topology verbeteren, zodat bestaande agents—wanneer de omvang of het risico daarom vraagt—kunnen samenwerken aan een professioneel software-architectuurplan.

Belangrijke grenzen:
- Werk uitsluitend aan de originele topology die ik aanwijz.
- Voeg geen agents toe en wijzig geen bestanden voordat je eerst onderzoek hebt gedaan en mij een voorstel hebt voorgelegd.
- Behoud bestaande agentrollen, verantwoordelijkheden, toolrechten en goedkeuringsgrenzen, tenzij ik expliciet anders goedkeur.
- Voer geen build, tests, installatie of commit uit voordat ik het plan en de scope heb goedgekeurd.

## Fase 1 — Onderzoek de huidige situatie

Inspecteer de daadwerkelijke repository en topology `topologies/digital-product-studio`. Stel vast:
1. Welke agents bestaan er, wat zijn hun verantwoordelijkheden en welke agents kunnen subagents starten?
2. Welke prompts, charters, configuratiebestanden en gedeelde regels bepalen hun gedrag?
3. Welke rol heeft de hoofdagent bij cross-domain planning, integratie en goedkeuring?
4. Welke versiebeheer-, issue-tracking-, requirements- en architectuurdocumentatieconventies bestaan al?
5. Welke beperkingen gelden voor het overschrijven van agents of runtimegedrag?

Baseer bevindingen op bestanden en configuratie in de repository. Verzin geen paden of conventies. Scheid feiten, aannames en onbekenden.

## Fase 2 — Bepaal wanneer architectuurplanning nodig is

Stel een proportionele aanpak voor op basis van omvang, onzekerheid en risico. Gebruik geen vaste documentceremonie voor iedere taak.

Beoordeel onder andere:
- aantal betrokken domeinen en systeemcomponenten;
- nieuwe of gewijzigde interfaces en afhankelijkheden;
- gevolgen voor beveiliging, prestaties, betrouwbaarheid, kosten of onderhoudbaarheid;
- onzekerheid en omkeerbaarheid van beslissingen;
- migratie-, operationele of compliance-impact.

Beschrijf minimaal:
- kleine, bekende wijzigingen: minimale planning en toetsbare acceptatiecriteria;
- middelgrote wijzigingen: requirements, technische delta, relevante architectuurbeslissingen en werkpakketten;
- grote of risicovolle wijzigingen: stakeholders en concerns, kwaliteitsdoelen, architectuurviews, risicoanalyse, traceerbaarheid en formele review.

Leg uit wanneer het plan kan worden opgeschaald of juist afgeschaald.

## Fase 3 — Stel samenwerking van bestaande agents voor

Behoud de bestaande agents. Onderzoek of hun prompts of charters een conditionele architectuurplanningsmodus nodig hebben. Verdeel verantwoordelijkheden duidelijk, bijvoorbeeld:
- Product Strategy: probleem, gebruikersbehoefte, requirements, opties en productkeuzes;
- Engineering: technische architectuur, alternatieven, interfaces, trade-offs, risico’s en implementatieplan wanneer architectuurplanning nodig is;
- QA: toetsbare acceptatiecriteria, requirements-naar-verificatie-traceerbaarheid en onafhankelijke review;
- hoofdagent: cross-domain taakverdeling, samenhang, gebruikersbesluiten en integratie;
- bestaande Scout/task-workers: alleen binnen hun huidige bevoegdheden en met afgebakende opdrachten.

Leg vast wie wat oplevert en voorkom dat twee agents dezelfde planning schrijven. Laat de hoofdagent cross-domain coördineren als de bestaande regels dat vereisen.

## Fase 4 — Onderzoek passende hulpmiddelen

Inventariseer eerst de tools en conventies die de repository al gebruikt:
- Git: branches/worktrees, versiebeheer van requirements en architectuurbesluiten;
- issue tracker: bestaande tracker en hoe issues naar requirements en verificatie verwijzen;
- requirements management: bepaal of versiebeheerbare requirements met IDs en traceability volstaan, of dat een aparte tool aantoonbaar nodig is.

Introduceer geen nieuw systeem zonder onderbouwde reden. Beschrijf de kosten, voordelen en beperkingen van de bestaande opties.

## Fase 5 — Lever een voorstel op, geen implementatie

Lever:
1. Huidige-agentinventaris en verantwoordelijkheden.
2. Bevindingen over prompts, charters, configuratie en bestaande tools.
3. Een schaalbare architectuurplanningsmethode met concrete triggers.
4. Een voorstel per bestaande agent: ongewijzigd, prompt aanpassen of charter aanpassen—met reden.
5. De benodigde artifacts per planningsniveau en hun eigenaarschap.
6. Requirements-naar-issues-naar-verificatie-traceability.
7. Risico’s, alternatieven, open besluiten en een implementatieplan.
8. Exacte repositorypaden van voorgestelde wijzigingen en acceptatiecriteria.

Maak duidelijk wat een voorstel is en wat al besloten is. Wacht op mijn goedkeuring voordat je bestanden wijzigt of implementatie start.
