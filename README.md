# codice-fiscale-js

Script JavaScript per **verificare e calcolare il codice fiscale** italiano. Un solo file, nessuna dipendenza, funziona nel browser e in Node.js.

**Demo:** https://codice-fiscale-calcolo.github.io/codice-fiscale-js/

## Cosa fa

- **Verifica**: controlla formato, carattere di controllo, mese e giorno, e legge sesso, data e codice del luogo di nascita.
- **Omocodia**: riconosce i codici con lettere al posto delle cifre e genera le 7 varianti nell'ordine usato dall'Agenzia delle Entrate.
- **Calcolo**: costruisce il codice da cognome, nome, sesso, data e codice catastale (codice Belfiore) del luogo di nascita.

Lo script non contiene l'elenco dei comuni. Per calcolare il codice partendo dal nome del comune o dello stato estero c'è il calcolatore completo su [codice-fiscale-calcolo.com](https://codice-fiscale-calcolo.com/).

## Uso

```html
<script src="codice-fiscale.js"></script>
<script>
  CodiceFiscale.verifica("RSSMRA80A01H501U");
  // { valido: true, omocodia: false, sesso: "M", anno: "80", mese: 1, giorno: 1, codiceCatastale: "H501" }

  CodiceFiscale.calcola({
    cognome: "Rossi", nome: "Mario", sesso: "M",
    data: "1980-01-01", codiceCatastale: "H501"
  });
  // "RSSMRA80A01H501U"
</script>
```

In Node.js:

```js
const CodiceFiscale = require("./codice-fiscale.js");
CodiceFiscale.varianti("RSSMRA80A01H501U"); // 7 varianti per omocodia
```

## Funzioni

| Funzione | Restituisce |
|---|---|
| `calcola({cognome, nome, sesso, data, codiceCatastale})` | Il codice fiscale (16 caratteri). `data` nel formato `AAAA-MM-GG`, `sesso` `"M"` o `"F"`. |
| `verifica(codice)` | `{ valido, motivo }` oppure i dati letti dal codice. |
| `varianti(codice)` | Le 7 varianti per omocodia. |
| `carattereControllo(primi15)` | Il 16º carattere. |
| `codiceCognome(cognome)`, `codiceNome(nome)` | Le tre lettere di cognome e nome. |

## Test

```
node test/test.js
```

I risultati sono confrontati con la libreria Python [python-codicefiscale](https://github.com/fabiocaccamo/python-codicefiscale): 2.000 casi inclusi nel repository (cognomi con accenti, apostrofi e nomi stranieri, nati in Italia e all'estero) più 100 gruppi di varianti per omocodia. In fase di sviluppo lo script è stato provato su 30.000 casi, con 0 differenze.

## Nota

Il codice calcolato serve come controllo. Il codice fiscale ufficiale è solo quello rilasciato dall'Agenzia delle Entrate. La verifica dice se un codice è scritto correttamente, non se è stato davvero assegnato a una persona.

## English

A dependency-free JavaScript library to validate and calculate the Italian tax code (codice fiscale): check character, omocodia variants and decoding of sex, birth date and place code. Live demo: https://codice-fiscale-calcolo.github.io/codice-fiscale-js/

## Licenza

MIT
