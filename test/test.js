// Test: confronta i risultati con la libreria Python "python-codicefiscale".
// Esegui con: node test/test.js
var CF = require("../codice-fiscale.js");
var path = require("path");
var file = process.argv[2] || path.join(__dirname, "casi.json");
var casi = require(path.resolve(file));
var omo = require("./omocodia.json");
var errori = 0, n = 0;
function falso(msg) { errori++; if (errori < 10) console.log("ERRORE:", msg); }
var MESI = "ABCDEHLMPRST";

casi.forEach(function (c) {
  n++;
  var cf = CF.calcola({ cognome: c.cognome, nome: c.nome, sesso: c.sesso, data: c.data, codiceCatastale: c.codiceCatastale || c.codiceLuogo });
  if (cf !== c.atteso) return falso("calcola " + JSON.stringify(c) + " -> " + cf);
  var v = CF.verifica(cf);
  var p = c.data.split("-");
  if (!v.valido || v.sesso !== c.sesso || v.anno !== p[0].slice(2) || v.mese !== +p[1] || v.giorno !== +p[2] ||
      v.codiceCatastale !== (c.codiceCatastale || c.codiceLuogo) || v.omocodia) return falso("verifica " + cf + " " + JSON.stringify(v));
  // Un carattere di controllo diverso deve risultare non valido.
  var sbagliato = cf.slice(0, 15) + String.fromCharCode(65 + ((cf.charCodeAt(15) - 64) % 26));
  if (CF.verifica(sbagliato).valido) falso("controllo sbagliato accettato: " + sbagliato);
});

omo.forEach(function (o) {
  n++;
  var set = {}; o.omocodes.forEach(function (x) { set[x] = 1; });
  CF.varianti(o.cf).forEach(function (x) {
    if (!set[x]) falso("variante non prevista " + x + " per " + o.cf);
    var v = CF.verifica(x), b = CF.verifica(o.cf);
    if (!v.valido || !v.omocodia || v.codiceCatastale !== b.codiceCatastale || v.giorno !== b.giorno) falso("verifica omocodia " + x);
  });
});

// Casi da rifiutare.
// Giorni impossibili, con carattere di controllo corretto, per provare il controllo della data.
var giorniSbagliati = ["RSSMRA80A32H501", "RSSMRA80B30H501", "RSSMRA80D31H501", "RSSMRA80A00H501", "RSSMRA80A72H501"].map(function (x) { return x + CF.carattereControllo(x); });
["", "RSSMRA80A01H50", "RSSMRA80A01H501UU", "1SSMRA80A01H501U", "RSSMRA80Z01H501U"].concat(giorniSbagliati).forEach(function (x) {
  n++; if (CF.verifica(x).valido) falso("accettato " + x);
});
// Esempio noto: Mario Rossi, 1/1/1980, Roma.
n++; if (CF.calcola({ cognome: "Rossi", nome: "Mario", sesso: "M", data: "1980-01-01", codiceCatastale: "H501" }) !== "RSSMRA80A01H501U") falso("esempio Mario Rossi");

console.log(n + " controlli, " + errori + " errori");
process.exit(errori ? 1 : 0);
