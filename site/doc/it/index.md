# AnyDB

AnyDB.run è un database distribuito multi-motore progettato per infrastrutture moderne, che centralizza i workload relazionali, key-value e di object storage.

## Caratteristiche principali

- Architettura un thread per core: evita la contesa di lock tra i core, sfruttando in modo stabile le prestazioni di NVMe moderni e processori multi-core
- Base unificata multi-motore: condivisione del log sottostante, del pool di oggetti con erasure coding e della cache a livelli, deployment configurabile secondo le esigenze
- Protocolli compatibili con l'ecosistema: costruiti attorno a protocolli standard, per un'integrazione fluida con applicazioni e toolchain esistenti

## Stato attuale

Il sito ufficiale è attualmente nella fase di definizione della struttura base; la documentazione del prodotto verrà pubblicata una volta completata l'organizzazione del contenuto.
