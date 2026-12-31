# AnyDB

AnyDB.run er en distribueret database med flere motorer designet til moderne infrastruktur, som samlet håndterer arbejdsbelastninger inden for relationelle databaser, key-value-lagring og objektlagring.

## Kernegenskaber

- Arkitektur med én tråd pr. kerne: Undgår låsekonkurrence mellem kerner og udnytter stabilt ydeevnen i moderne NVMe-enheder og flerkerneprocessorer
- Fælles grundlag med flere motorer: Deler underliggende logfiler, erasure-coded objektpools og et flerlags cachelagring, så implementeringen kan tilpasses efter behov
- Kompatibilitet med økosystemprotokoller: Bygget omkring standardprotokoller for problemfri integration med eksisterende applikationer og værktøjskæder

## Nuværende status

Webstedet befinder sig i øjeblikket i den indledende fase med opbygning af grundstrukturen, og produktdokumentationen offentliggøres, når den er færdigredigeret.
