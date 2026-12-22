# Onderzoek: Git/GitHub-werkwijze voor `digital-product-studio`

**Status (17 december 2026):** Dit document legt onderzoek en **niet-goedgekeurde aanbevelingen** vast, **geen goedgekeurde profielregels**. De oorspronkelijke analyse was read-only; daarna is op expliciet verzoek de open Beads-taak `dps-ud5` aangemaakt. Een poging tot branchwissel is expliciet uitgevoerd maar geblokkeerd door het shared-workspace-beleid. Er zijn geen profielbestanden gewijzigd en geen builds of tests uitgevoerd. Beads-taak `dps-ud5` vermeldt expliciet dat de aanbevelingen nog niet zijn goedgekeurd; wijzig profielbestanden pas nadat de gebruiker heeft gekozen welke regels worden ingevoerd.

## 1. Onderzochte versies en werkomgeving

- **Profielpakket:** `digital-product-studio` **3.3.2** (`config.yml`, op branch `chore/profile-3.3.2`).
- **OMP-runtime:** **19.7.1** (sessie-observatie). Bronverwijzingen naar OMP hieronder zijn vastgezet op tag `v19.7.1`.
- **Issue-tracker:** `br 0.7.6` en `bv 0.30.0` (sessie-observatie) in een bestaande `.beads/`-werkruimte. De keuze voor `br` rust op de expliciete rootinstructies (`AGENTS.md`, `beads_rust`/`br`) en die bestaande werkruimte, niet op `.beads/config.yaml` of bestandsnamen alleen.
- **Werkwijze en activiteitenscope:** de oorspronkelijke analyse was read-only (inspectie van lokale profielbestanden, `.beads/`-configuratie en officiële OMP/Git/GitHub/Beads-bronnen). Daarna is op expliciet verzoek de open Beads-taak `dps-ud5` aangemaakt (lokale tracker-write, geverifieerd met `br create` en `br show`). Een branchwissel is expliciet geprobeerd maar geblokkeerd door het shared-workspace-beleid. Er zijn geen profielbestanden gewijzigd en geen builds of tests uitgevoerd.

### Huidige Git-status van de werkruimte

- Actieve branch: `chore/profile-3.3.2`.
- Er bestaat een lokale branch `main`; die trackt het pad `AGENTS.md` niet.
- **Branchwissel is NIET voltooid:** een poging tot branchwissel is expliciet uitgevoerd maar geblokkeerd door het shared-workspace-beleid (meerdere agents/werkstromen in dezelfde checkout). Beschrijf dit nooit als voltooid.
- Er is **1 untracked bestand:** root-`AGENTS.md`. De gebruiker heeft dit bestand in de werkruimte meegedragen; het blijft onaangeroerd.

## 2. Relevante profielpaden en huidige regels

> **Belangrijk onderscheid — twee `AGENTS.md`-bestanden:**
> - **Project-root `AGENTS.md`** (untracked): een apart, untracked instructiebestand in de root van de repository — **geen geïnstalleerd profielbeleid**. Het bevat instructieblokken voor Beads (`br`/`bv`) en generieke trackerworkflow (o.a. "commit and push at session end") en een eigen `Git Policy`-paragraaf die stelt dat trackercommando's géén toestemming geven om code te committen/pushen en dat een repo-regel als "commit only when asked" prevaleert boven generiek advies. Dit is **projectcontext**, geen profielbeleid.
> - **Profiel `agent/AGENTS.md`** (tracked): maakt deel uit van het installeerbare profielpakket (alleen `agent/` wordt geïnstalleerd; zie `config.yml` en `docs/vision-decisions.md` §Verified facts). Dit is de leidende profielpolicy voor de main-session.

| Pad | Relevante sectie | Huidige regel |
|---|---|---|
| `agent/AGENTS.md` | §Human review and approval (r. 103–117) | Gebruiker keurt low-risk acties vooraf expliciet goed; vage termen als "normal workflow" autoriseren géén remote-writes. Elke remote-zichtbare VCS/issue-write vereist expliciete, taak-specifieke autorisatie die actie én doel noemt. Mergen, sluiten, releasen, deployen en berichten aan echte gebruikers vereisen **apart** akkoord ná review, met exact doel en reviewresultaat. Bij twijfel pauzeren. |
| `agent/RULES.md` | §Approval and human review (r. 59–74) | Gedeelde kernregels voor alle agents (bedoeld ook voor subagents, maar runtime-zichtbaarheid van `RULES.md` in task-subagents is **onbevestigd**; zie `docs/vision.md` §5/§8 en `docs/vision-decisions.md` D3). |
| `agent/skills/engineering-charter/SKILL.md` | §Authority and boundaries (r. 24–31) | Engineering bezit de *mechanics* van VCS/tracker-hygiëne (één feature per branch, kleine afgebakende commits, gekoppelde reviewbare PR's), **niet** de *consequential state* (mergen, PR's sluiten, releases, deploys). Remote-zichtbare acties (push naar gedeelde remote, PR openen/bijwerken, issuecomments/status) alleen onder taak-specifieke voorafgaande toestemming per actie. |
| `README.md` | §Approval boundaries (r. 110–136) | Zelfde splitsing: Engineering doet VCS-mechanics; gebruiker beslist over consequential state. |
| `agent/config.yml` | `task.isolation` (r. 15–19) | `enabled: true`, `merge: patch`. Commentaar: isolatie geldt alleen voor Git-worktrees en **alleen** als een opdracht expliciet geïsoleerd werk vraagt — geen standaard. |
| `agent/agents/qa.md` | r. 21 | QA committeert niet en wijzigt geen productiecode; review/correctiecyclus is begrensd tot één ronde. |
| `docs/vision.md` | §2.1.3, §2.2 (D1/D2), §4, §8 | Vastgelegde gebruikersbeslissingen van 2026-12-07: één feature per branch, VCS-mechanics bij Engineering, consequential state bij gebruiker, remote-writes alleen per taak vooraf benoemd. Worktree-isolatie is opt-in. |
| `docs/vision-decisions.md` | D1, D2 | Tiered human review en taak-specifieke voorafgaande toestemming voor exact benoemde remote acties. |

## 3. Conflicten en hiaten in de huidige regels

1. **Preflight en vuile bestanden:** nergens is verplicht gesteld dat een agent vóór wijzigingen `git status` / `git diff` inspecteert en bestaande wijzigingen van de gebruiker of andere agents onaangeroerd laat. Zonder preflight riskeert `/wt` of `omp commit` andermans werk mee te nemen.
2. **Branch hergebruiken vs. nieuwe branch:** "one feature per branch" staat in de charters, maar er is geen regel voor het hergebruiken van een bestaande featurebranch bij een vervolgfix, het afwijzen van een al bestaande branchnaam (`/wt` weigert een bestaande naam), of het opruimen van achtergebleven lokale branches.
3. **Worktree-scope:** `agent/config.yml` zegt dat isolatie opt-in is, maar er ontbreekt een keuzehulp: wanneer is een worktree zinvol (parallel werk, PR-checkout) en wanneer juist niet (shared workspace met lopende sessies, meenemen van uncommitted changes, `worktree.cleanSource`-risico).
4. **Lokale commit vs. push/PR/merge:** het onderscheid tussen *mechanics* en *consequential state* bestaat wel, maar wanneer een lokale commit wél wordt verwacht (bijv. vóór QA-review of als terugkeerpunt) versus pas na QA-pass, en wanneer een PR geopend mag worden, is niet gedefinieerd. Generieke Beads-tekst in root-`AGENTS.md` ("commit and push at session end") botst met het profiel als die tekst wordt misgelezen.
5. **Reviewfixes en cleanup:** er is geen profielregel voor wat er gebeurt met `/review`-bevindingen (wie beslist welke bevindingen geldig zijn), een begrensde fixronde, en het verwijderen van worktrees/branches na merge of afstel.
6. **Tracker-eigenaarschap en sluitcriteria:** onduidelijk wie een Beads-issue claimt en wanneer een issue gesloten mag worden (pas na QA-pass én acceptatie/merge door de gebruiker, of al na implementatie?).

## 4. OMP 19.7.1 Git-voorzieningen en veiligheidskanttekeningen

De officiële docs-pagina's op `omp.sh/docs/...` zijn **niet release-genummerd**; de inhoud kan dus bij een nieuwe OMP-versie veranderen. De verwijzingen hieronder zijn daarom vastgezet op GitHub-tag `v19.7.1` (en waar relevant de implementatiebron op diezelfde tag).

| Voorziening | Wat het doet | Veiligheidskanttekeningen | Gepinde OMP-bron (`v19.7.1`) |
|---|---|---|---|
| **`/commit [instructies]`** | Committeert **alleen** regels die deze sessie en haar subagents hebben geschreven (via edit-journal). Splits ongerelateerd werk en laat staged/user-edits van anderen staan. Doet **niet** pushen. | Weigert tijdens merge/rebase/cherry-pick/revert of bij onopgeloste conflicten. Vereist `commit.enabled` (standaard aan) en de `eval`-tool. Gebruikt intern de eval `commit`-namespace en verbiedt zelf `git add/commit/stash/reset/checkout/restore`. | [`builtin-commit.ts`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/packages/coding-agent/src/slash-commands/builtin-commit.ts), [`commit-request.md`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/packages/coding-agent/src/prompts/commit-request.md), [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx) |
| **`/git [rev]`** | Opent een interactieve fullscreen Git-view voor diffs, hunk/lijn-staging en commitbericht. | Discard-toetsen (`x`/`Delete`) vernietigen wijzigingen in de werkruimte. | [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx), [`slash.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/slash.mdx) |
| **`/wt [branch]`** (alias `/worktree`) | Verplaatst de lopende sessie naar een nieuwe worktree (ovnfs indien beschikbaar, anders linked worktree) op een nieuwe branch (standaard `wt/<yyyymmdd-hhmmss>`) en neemt uncommitted changes mee. | Weigert bestaande branchnamen. Originele checkout behoudt wijzigingen tenzij `worktree.cleanSource: true` (**reset --hard + clean** op de oorspronkelijke checkout!). `worktree.clone` (standaard `true`) kopieert genegeerde bestanden zoals `.env` mee. | [`session-worktree.ts`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/packages/coding-agent/src/session/session-worktree.ts), [`command-controller.ts`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/packages/coding-agent/src/modes/controllers/command-controller.ts), [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx) |
| **`/review [doel] [focus]`** | Strikte, read-only bugreview van PR, base-branch, uncommitted changes of commit via `reviewer`-subagents. Rapporteert P0–P3 met confidence en verdict. | Past **nooit** zelf fixes toe. Filtert lockfiles/generated/`dist/` weg; alleen-untracked-wijzigingen geven "No diff content found". Beperkt tot bewijsbare bugs in de diff, geen algemeen designadvies. | [`review.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/review.mdx) |
| **`/annotate code-review`** | Interactieve diff-view waarin de gebruiker zelf notities per regel/bestand toevoegt en daarna een `/review` start of de notities in de prompt plakt. | Werkt niet-interactief (headless) als prompt, maar vereist de interactieve UI voor het annotatiescherm. | [`review.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/review.mdx), [`slash.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/slash.mdx) |
| **`/green`** | Itereert tot CI groen is voor de huidige branch: volgt workflow-runs, leest faillogboeken, maakt minimale fix, committeert en **pusht** opnieuw. | **Pusht automatisch naar de remote** als onderdeel van de lus (afhankelijk van approval-mode). Verplaatst bovendien een bestaande **tag** op de huidige commit mee en pusht branch + tag samen. Botst met het profielbeleid tenzij push (en tagverplaatsing) expliciet per taak is voorafgeautoriseerd. | [`review.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/review.mdx), [`github.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/github.mdx) |
| **`omp commit`** (shell) | Genereert Conventional Commits op de **staged** wijzigingen, splitst per onderwerp en werkt de dichtstbijzijnde `CHANGELOG.md` bij. | **Cruciaal:** als de index leeg is, staget het **alles** (`git add -A`) — **ook bij `--dry-run`**. `--push` pusht na succesvolle commits (of pusht bestaande commits als er niets te committen is). Split-plan vraagt `y/N` in een TTY, maar gaat in non-interactieve shells automatisch door. Bij een halve split blijven eerdere commits staan; een non-zero exit sluit een fallback-commit niet uit. | [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx), [`cli.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/cli.mdx) |
| **`omp git [rev] [-C dir]`** (shell) | Dezelfde interactieve Git-view als `/git` vanuit de shell. | Vereist een TTY. | [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx), [`cli.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/cli.mdx) |
| **`omp worktree` / `omp wt`** (shell) | `list` (beheerde worktrees), `add <pad> [commit]` (zelfde args als `git worktree add`, `-b` voor nieuwe branch), `clear` (ruimt verweesde worktrees op). | `clear --all` verwijdert ook **actief gebruikte** worktrees. Altijd eerst `clear --dry-run` (`-n`) gebruiken. | [`commit.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx), [`cli.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/cli.mdx) |

**Valstrik `/branch`:** `/branch` (alias `/rewind`) heeft **niets met Git-branches te maken**. Het spoelt de **gespreksgeschiedenis** terug naar een eerder bericht in een nieuwe sessie, terwijl de huidige sessie ongewijzigd blijft (zie [`slash.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/slash.mdx)). Gebruik nooit `/branch` om een featurebranch te wisselen; wisselen in de hoofdcheckout kan bovendien botsen met het shared-workspace-beleid.

## 5. Prompttemplates en ontbrekende custom Git-prompts

OMP kent twee ontdekte Markdown-conventies voor eigen slashcommando's (zie [`prompt-templates.mdx`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/prompt-templates.mdx) en [`slash-command-internals.md`](https://github.com/can1357/oh-my-pi/blob/v19.7.1/docs/slash-command-internals.md)):

- **Prompts (`prompts/*.md`):** project `<cwd>/.omp/prompts/` (recursief) en gebruikers/profiel `~/.omp/profiles/<naam>/agent/prompts/` (of `~/.omp/agent/prompts/`). Bij gelijke naam wint de **gebruikersversie**. Laden bij sessiestart; ondersteunt `$1`, `$@`/`$ARGUMENTS`, `$@[2:]` en Jinja-tags (`{% if %}`, `{{ }}`; oude Handlebars-tags geven een fout).
- **Commands (`commands/*.md`):** project `<cwd>/.omp/commands/` (niet recursief) en actief profiel `agent/commands/`. Bij gelijke naam wint het **projectbestand**. Ondersteunt `argument-hint` en `side: true`; projectcommands worden live ververst via `/reload keep`. Ook `.claude/commands/`, `.opencode/commands/` en `.agent(s)/commands/` worden gedetecteerd.
- **Precedentie:** ingebouwde commando's > extensiecommando's > `commands/` > `prompts/`. Gewone bestandscommando's kunnen commando's als `/review`, `/green` en `/annotate` overschrijven (bijv. om `/green` te vervangen door een versie die vóór elke push om toestemming vraagt); gereserveerde built-ins zoals `/commit` niet.

**Bevinding in dit profiel/repo:** binnen de gecontroleerde paden van deze checkout — `.omp/prompts/`, `agent/prompts/` en `agent/commands/` (en `.omp/commands/`) — zijn **geen** project- of profiel-eigen Git-prompt- of commandbestanden gevonden; deze mappen bestaan hier niet. Over andere mappen (zoals `.claude/`, `.opencode/`, `.agents/` of `agent/extensions/`) en over eventuele globale of actieve profielprompts buiten deze repository is geen uitspraak gedaan. Het Git-gedrag in deze repository steunt daarom op de algemene regels in `agent/AGENTS.md`, `agent/RULES.md` en de charters.

## 6. Trackerbewijs: Beads (`br 0.7.6`) en Beads Viewer (`bv 0.30.0`)

- **Configuratie en keuze van `br`:** `.beads/config.yaml` bevat alleen uitgecommentarieerde voorbeelden (`# issue_prefix: dps`, `# default_priority: 2`, `# default_type: task`) en kiest zelf **geen** tracker-CLI. De keuze voor `br` (en niet het Go-alternatief `bd`) rust op de expliciete instructies in de root-`AGENTS.md` (`beads_rust`/`br`-blokken) in combinatie met de bestaande `.beads/`-werkruimte — niet op bestandsnamen zoals `issues.jsonl`. `.beads/metadata.json` wijst naar `beads.db` en export `issues.jsonl`; de meeste lokale Beads-data in `.beads/` staat in `.gitignore`, met uitzondering van de getrackte export `.beads/issues.jsonl` (`!.beads/issues.jsonl`).
- **Openstaande taak:** op expliciet verzoek is op 2026-12-17 de openstaande Beads-taak **`dps-ud5`** ("Voeg eenduidige Git/GitHub-lifecyclerichtlijn toe aan profiel") aangemaakt; de aanmaak en open status zijn geverifieerd via `br create` en `br show`. Die taak bevestigt dat dit onderzoek als input dient en dat de aanbevelingen **nog niet goedgekeurd** zijn. (Het bestand `.beads/issues.jsonl` is niet afzonderlijk geïnspecteerd.)
- **Verantwoordelijkheden van `br` vs. `bv`:**
  - **`br` (Beads Rust CLI, 0.7.6)** voert **mutaties** uit op de tracker: issues aanmaken, claimen (`update --claim`), status/prioriteit wijzigen, sluiten en synchroniseren. Mutaties zijn tracker-writes; remote-zichtbare trackerstatussen of -comments vallen onder de taak-specifieke toestemming van het profiel.
  - **`bv` (Beads Viewer, 0.30.0)** is met `--robot-*` (zoals `--robot-triage` of `--robot-plan`) een **read-only triage- en planningshulpmiddel**: het geeft aanbevelingen over prioriteiten, blokkades en uitvoeringsvolgorde. Het voert geen statuswijzigingen uit. De kale `bv`-TUI is interactief en blokkeert niet-interactieve shells; gebruik in automatisering alleen de `--robot-*`-vlaggen voor advies en laat `br` de feitelijke status bijwerken. Dit onderscheid en het `--robot-*`-gebruik staan ook gedocumenteerd in het `bv`-instructieblok van de root-`AGENTS.md`.

Officiële documentatie (gepind op de gebruikte tags, niet op de bewegende default branch): [`beads_rust` v0.7.6](https://github.com/Dicklesworthstone/beads_rust/tree/v0.7.6) en [`beads_viewer` v0.30.0](https://github.com/Dicklesworthstone/beads_viewer/tree/v0.30.0).

## 7. Aanbevolen Git/GitHub-lifecycle en permissies

Onderstaande lifecycle is een **voorstel** ter afstemming met de gebruiker (geen vastgesteld profielbeleid):

1. **Preflight (read-only):** controleer `git status`, `git diff --stat` en `git branch --show-current`. Noteer bestaande staged/unstaged/untracked bestanden en laat die volledig buiten de scope van de taak.
2. **Branch- en worktreekeuze:** een verzoek om implementatie impliceert **niet** automatisch een nieuwe branch of worktree. Hergebruik een bestaande taak-specifieke featurebranch waar dat past (bijv. voor een vervolgfix op dezelfde feature). Maak een nieuwe branch wanneer de huidige branch de defaultbranch is of bij een andere taak hoort en een aparte, reviewbare branch nodig is — in een gedeelde checkout vraag je vóór een branchwissel expliciet akkoord. Kies een worktree (via `omp worktree add -b <naam>` of `/wt <naam>`) alleen bij expliciet gevraagde isolatie, parallel/concurrent werk of een concreet botsingsrisico met lopende werkstromen. Zet `worktree.cleanSource` nooit aan in een gedeelde werkruimte.
3. **Implementatie en QA-gate:** Engineering levert een impact map en QA-handoff; QA voert de gerichte verificatie uit op een benoemde revisie. Geen "done" zonder uitgevoerd bewijs.
4. **Lokale commit (mechanics):** commit pas nadat QA groen is (of expliciet als tussencheckpoint is gevraagd), met `/commit` voor sessiewijzigingen of een handmatig gestageerde `omp commit --dry-run` → `omp commit` (nooit ongestaged `--dry-run` in een vuile repo).
5. **Review en begrensde fixronde:** draai `/review` (eventueel met `/annotate code-review`); Engineering verwerkt alleen door de lead/Main bevestigde bevindingen in één afgebakende fixronde en laat QA opnieuw verifiëren.
6. **Remote-stap (apart akkoord):** push en PR-aanmaak/-update gebeuren alleen als die exact benoemde acties in de taak zijn voorafgeautoriseerd (bijv. "push branch X en open draft-PR naar main"). Gebruik `/green` niet zonder expliciete push-toestemming (en waak voor tagverplaatsing).
7. **Consequential state en cleanup:** mergen, PR's/issues sluiten en releases vereisen altijd een apart, expliciet akkoord van de gebruiker na review. Sluit het Beads-issue via `br` pas wanneer de vooraf afgesproken sluitcriteria (bijv. QA-pass + merge) zijn behaald. Ruim daarna met toestemming de worktree op (`omp worktree clear --dry-run`) en verwijder de lokale branch.

### Voorgestelde scheiding lokaal vs. remote

| Actie | Voorgestelde permissie |
|---|---|
| `git status`, `git diff`, `git log`, `git branch`, `br show/list`, `bv --robot-*` | Vrij (read-only) |
| Branch aanmaken, `git add`/`git commit` van eigen werk, `br create`/`update --claim` lokaal | Alleen binnen de goedgekeurde taakscope; vóór commit preflight en QA-status respecteren |
| Push naar remote, PR openen/bijwerken, issuecomment of remote-statuswijziging | **Expliciete, taak-specifieke voorafgaande toestemming per benoemde actie en doel** (D2) |
| Merge, PR/issue sluiten, release, tagverplaatsing, deploy, `omp worktree clear --all` | **Apart expliciet akkoord per geval** (consequential state, D1) |

## 8. Open onzekerheden en niet-bevestigde aannames

- **Geen goedkeuring:** de hierboven aanbevolen lifecycle en permissies zijn **niet** automatisch goedgekeurd; er is bewust geen profielbestand aangepast.
- **Branchwissel geblokkeerd:** de expliciet geprobeerde branchwissel in de gedeelde werkruimte is geblokkeerd gebleven door het shared-workspace-beleid; of en hoe de gebruiker een aparte branch/worktree wil inrichten, is onbeslist.
- **Root-`AGENTS.md`:** de untracked `AGENTS.md` in de root is door de gebruiker meegedragen in de werkruimte en onaangeroerd gelaten. Het is een apart repository-instructiebestand, geen geïnstalleerd profielbeleid.
- **Beads-sluitcriteria:** of een issue pas na merge of al na QA-acceptatie gesloten wordt, is nog niet door de gebruiker vastgelegd.
- **OMP-configuratie:** de werkelijke waarden van `github.enabled`, `commit.enabled`, `worktree.*` en de actieve approval-mode in de gebruikersinstallatie zijn niet read-only uitgelezen in deze sessie; controleer die vóór gebruik van `/green`, `omp commit` of `omp worktree`.
- **Tracker-versies:** `br 0.7.6`, `bv 0.30.0` en OMP `19.7.1` zijn observaties uit de sessie; nieuwere OMP-releases kunnen commandogedrag wijzigen (docs-site is niet release-vastgezet).

## Referenties

**Lokale bronnen:**
- `config.yml` (versie 3.3.2)
- `agent/AGENTS.md` (§Human review and approval)
- `agent/RULES.md` (§Approval and human review)
- `agent/skills/engineering-charter/SKILL.md` (§Authority and boundaries)
- `agent/config.yml` (`task.isolation`)
- `agent/agents/qa.md` (r. 21)
- `README.md` (§Approval boundaries)
- `docs/vision.md` (§2.1.3, §2.2, §4, §8)
- `docs/vision-decisions.md` (D1, D2, Verified facts)
- `.beads/config.yaml`, `.beads/metadata.json` en Beads-taak `dps-ud5` (aangemaakt en geverifieerd via `br create` / `br show`; `.beads/issues.jsonl` niet geïnspecteerd)
- `AGENTS.md` (untracked instructiebestand in de repository-root; ongewijzigd — geen geïnstalleerd profielbeleid)

**Officiële externe bronnen:**
- OMP `v19.7.1`: [Commits & git](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/commit.mdx), [Code review](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/review.mdx), [Slash commands](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/slash.mdx), [CLI reference](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/cli.mdx), [GitHub & GitLab](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/github.mdx), [Prompt templates](https://github.com/can1357/oh-my-pi/blob/v19.7.1/site/src/routes/docs/pages/prompt-templates.mdx), [Slash command internals](https://github.com/can1357/oh-my-pi/blob/v19.7.1/docs/slash-command-internals.md)
- Git `2.56.1`: [`git-status`](https://git-scm.com/docs/git-status/2.56.1), [`git-branch`](https://git-scm.com/docs/git-branch/2.56.1), [`git-worktree`](https://git-scm.com/docs/git-worktree/2.56.1), [`git-commit`](https://git-scm.com/docs/git-commit/2.56.1) (git-scm.com kan doorverwijzen naar de laatste volledige handleiding met de vermelding "no changes" voor 2.56.1)
- GitHub: [Creating a pull request](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request), [About protected branches](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches)
- Beads (gepind op tag): [`beads_rust` v0.7.6 (`br`)](https://github.com/Dicklesworthstone/beads_rust/tree/v0.7.6), [`beads_viewer` v0.30.0 (`bv`)](https://github.com/Dicklesworthstone/beads_viewer/tree/v0.30.0)
