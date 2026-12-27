/*!
 * codice-fiscale.js
 * Calcolo e verifica del codice fiscale italiano (DM 23/12/1976), senza dipendenze.
 * Funziona nel browser e in Node.js.
 * Licenza MIT. https://github.com/codice-fiscale-calcolo/codice-fiscale-js
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CodiceFiscale = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MESI = "ABCDEHLMPRST";
  var OMOCODIA = "LMNPQRSTUV";
  // Posizioni (da 0) che contengono cifre e possono essere sostituite per omocodia.
  var POS_NUMERICHE = [6, 7, 9, 10, 12, 13, 14];
  // L'Agenzia delle Entrate sostituisce le cifre partendo da destra, una alla volta.
  var ORDINE_OMOCODIA = [14, 13, 12, 10, 9, 7, 6];
  var DISPARI = {
    0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21,
    A: 1, B: 0, C: 5, D: 7, E: 9, F: 13, G: 15, H: 17, I: 19, J: 21, K: 2, L: 4, M: 18,
    N: 20, O: 11, P: 3, Q: 6, R: 8, S: 12, T: 14, U: 16, V: 10, W: 22, X: 25, Y: 24, Z: 23
  };
  var FORMATO = /^[A-Z]{6}[0-9LMNPQRSTUV]{2}[ABCDEHLMPRST][0-9LMNPQRSTUV]{2}[A-Z][0-9LMNPQRSTUV]{3}[A-Z]$/;

  /** Lettere maiuscole senza accenti, spazi, apostrofi o trattini. */
  function pulisci(testo) {
    return String(testo || "").toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/Æ/g, "AE").replace(/Œ/g, "OE").replace(/ß/g, "SS").replace(/Ø/g, "O")
      .replace(/[^A-Z]/g, "");
  }
  function consonanti(s) { return s.replace(/[AEIOU]/g, ""); }
  function vocali(s) { return s.replace(/[^AEIOU]/g, ""); }

  /** Tre lettere del cognome: consonanti, poi vocali, poi X. */
  function codiceCognome(cognome) {
    var c = pulisci(cognome);
    return (consonanti(c) + vocali(c) + "XXX").slice(0, 3);
  }

  /** Tre lettere del nome: con 4 o più consonanti si usano la 1ª, la 3ª e la 4ª. */
  function codiceNome(nome) {
    var n = pulisci(nome), c = consonanti(n);
    if (c.length >= 4) return c[0] + c[2] + c[3];
    return (c + vocali(n) + "XXX").slice(0, 3);
  }

  /** Carattere di controllo (16º carattere) calcolato dai primi 15. */
  function carattereControllo(primi15) {
    var s = String(primi15).toUpperCase(), totale = 0;
    if (s.length !== 15) throw new Error("Servono esattamente 15 caratteri");
    for (var i = 0; i < 15; i++) {
      var ch = s[i];
      if (i % 2 === 0) totale += DISPARI[ch];
      else totale += /[0-9]/.test(ch) ? +ch : ch.charCodeAt(0) - 65;
    }
    return String.fromCharCode(65 + (totale % 26));
  }

  /**
   * Calcola il codice fiscale.
   * @param {Object} p
   * @param {string} p.cognome
   * @param {string} p.nome
   * @param {"M"|"F"} p.sesso
   * @param {string} p.data  data di nascita "AAAA-MM-GG"
   * @param {string} p.codiceCatastale  codice Belfiore del comune o dello stato estero, es. "H501"
   * @returns {string} codice fiscale di 16 caratteri
   */
  function calcola(p) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(p && p.data || "");
    if (!m) throw new Error("Data non valida: usa il formato AAAA-MM-GG");
    var anno = +m[1], mese = +m[2], giorno = +m[3];
    var d = new Date(Date.UTC(anno, mese - 1, giorno));
    if (d.getUTCFullYear() !== anno || d.getUTCMonth() !== mese - 1 || d.getUTCDate() !== giorno) {
      throw new Error("Data inesistente");
    }
    if (p.sesso !== "M" && p.sesso !== "F") throw new Error("Sesso: usa \"M\" o \"F\"");
    var luogo = String(p.codiceCatastale || "").toUpperCase().trim();
    if (!/^[A-Z][0-9]{3}$/.test(luogo)) throw new Error("Codice catastale non valido (es. H501)");
    var g = p.sesso === "F" ? giorno + 40 : giorno;
    var primi15 = codiceCognome(p.cognome) + codiceNome(p.nome) + String(anno).slice(-2) +
      MESI[mese - 1] + (g < 10 ? "0" : "") + g + luogo;
    return primi15 + carattereControllo(primi15);
  }

  /** Sostituisce le lettere di omocodia con le cifre originali. */
  function normalizzaOmocodia(cf) {
    var a = String(cf).toUpperCase().split("");
    POS_NUMERICHE.forEach(function (i) {
      var k = OMOCODIA.indexOf(a[i]);
      if (k >= 0) a[i] = String(k);
    });
    return a.join("");
  }

  /**
   * Verifica un codice fiscale e ne legge i dati.
   * Controlla formato, carattere di controllo, mese e giorno. Non può sapere se il codice
   * è stato davvero rilasciato: solo l'Agenzia delle Entrate lo può confermare.
   * @returns {{valido: boolean, motivo?: string, omocodia?: boolean, sesso?: string,
   *   anno?: string, mese?: number, giorno?: number, codiceCatastale?: string}}
   */
  function verifica(cf) {
    var s = String(cf || "").toUpperCase().replace(/\s/g, "");
    if (s.length !== 16) return { valido: false, motivo: "Il codice deve avere 16 caratteri" };
    if (!FORMATO.test(s)) return { valido: false, motivo: "Formato non valido" };
    if (carattereControllo(s.slice(0, 15)) !== s[15]) {
      return { valido: false, motivo: "Carattere di controllo errato (atteso " + carattereControllo(s.slice(0, 15)) + ")" };
    }
    var n = normalizzaOmocodia(s), g = +n.slice(9, 11);
    if (!((g >= 1 && g <= 31) || (g >= 41 && g <= 71))) return { valido: false, motivo: "Giorno di nascita non valido" };
    var giorno = g > 40 ? g - 40 : g, mese = MESI.indexOf(n[8]) + 1;
    var giorniMese = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mese - 1];
    if (giorno > giorniMese) return { valido: false, motivo: "Giorno di nascita non valido per il mese" };
    return {
      valido: true,
      omocodia: n !== s,
      sesso: g > 40 ? "F" : "M",
      anno: n.slice(6, 8),
      mese: mese,
      giorno: giorno,
      codiceCatastale: n.slice(11, 15)
    };
  }

  /** Le 7 varianti per omocodia, nell'ordine in cui le assegna l'Agenzia delle Entrate. */
  function varianti(cf) {
    var base = normalizzaOmocodia(cf).slice(0, 15).split(""), out = [];
    for (var k = 0; k < ORDINE_OMOCODIA.length; k++) {
      var i = ORDINE_OMOCODIA[k];
      base[i] = OMOCODIA[+base[i]];
      var primi15 = base.join("");
      out.push(primi15 + carattereControllo(primi15));
    }
    return out;
  }

  return {
    calcola: calcola,
    verifica: verifica,
    varianti: varianti,
    carattereControllo: carattereControllo,
    codiceCognome: codiceCognome,
    codiceNome: codiceNome,
    normalizzaOmocodia: normalizzaOmocodia
  };
});
