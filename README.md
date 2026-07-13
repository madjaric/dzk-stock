# DresZaKes — praćenje prodaje dresova

React + TypeScript + Vite. Svi podaci u LocalStorage, bez backend-a.

## Pokretanje
```bash
npm install
npm run dev      # Vite 5 — radi na Node 21+
npm run build    # produkcijski build
```

## Model podataka
Aplikacija radi po **ORDER** sistemu — jedan order može sadržati više dresova.

### Order
- Broj ordera (automatski sekvencijalni)
- Kupac, telefon, adresa
- Stavke: dres × količina × cena
- Poštarina, popust
- Plaćanje, izvor, status, napomena

### Automatske kalkulacije po orderu
- Ukupno artikala
- Vrednost dresova
- Poštarina − popust = ukupno za naplatu
- Profit = prihod − nabavna

## Tabovi
| Tab | Opis |
|---|---|
| Dashboard | Kartice + finansijski pregled + grafikoni + kalendar |
| Orderi | Tabela ordera sa expand-om stavki, CRUD, Excel export/import |
| Na stanju | Inventar po veličinama (S/M/L/XL/XXL/Kids), auto-skidanje pri prodaji |
| Kalendar | Hot/cold prikaz dnevnog prometa |
| Analitika | 6 Recharts grafikona |
| Kalkulator | Neto profit, margin %, ROI |

## Migracija
Ako postoje stari podaci iz prethodne verzije (dz_sales_v1), automatski se konvertuju u Order model pri prvom pokretanju (kurs 117 RSD/EUR).

## Valuta
Isključivo **RSD** — format: `4.200 RSD`
