/* =====================================================================
   INTERN (intern/index.html)
   Zeigt docs/PLAN-GESAMT.md und docs/ENTSCHEIDUNGEN.md lesbar an.
   Kein Framework, kein Markdown-Paket: kleiner eigener Leser für die
   Bausteine, die in den beiden Dateien vorkommen (Überschriften, Listen,
   Tabellen, Codeblöcke, Zitate, fett, Code, Links).
   ===================================================================== */
(function () {
  "use strict";

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  /* Fett, Code und Links – nach dem Escapen, damit kein HTML durchkommt. */
  function inline(s) {
    return s
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  }

  function tabelle(block) {
    var zeilen = block.map(function (z) {
      return z.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map(function (c) { return c.trim(); });
    });
    var kopf = zeilen[0] || [];
    var rest = zeilen.slice(1);
    var trenner = rest.length && rest[0].every(function (c) { return /^:?-{3,}:?$/.test(c); });
    if (trenner) rest = rest.slice(1);
    var th = "<tr>" + kopf.map(function (c) { return "<th>" + inline(esc(c)) + "</th>"; }).join("") + "</tr>";
    var tb = rest.map(function (r) {
      return "<tr>" + r.map(function (c) { return "<td>" + inline(esc(c)) + "</td>"; }).join("") + "</tr>";
    }).join("");
    return '<div class="md-tabelle"><table><thead>' + th + "</thead><tbody>" + tb + "</tbody></table></div>";
  }

  function markdown(text) {
    var zeilen = String(text).replace(/\r\n?/g, "\n").split("\n");
    var aus = [];
    var liste = null;
    var i = 0;

    function listeZu() {
      if (liste) { aus.push("</" + liste + ">"); liste = null; }
    }
    function istAbsatzEnde(z) {
      return !z.trim() ||
        /^\s*\|/.test(z) ||
        /^#{1,4}\s/.test(z) ||
        /^```/.test(z) ||
        /^\s*[-*+]\s/.test(z) ||
        /^\s*\d+[.)]\s/.test(z) ||
        /^>\s?/.test(z) ||
        /^(-{3,}|\*{3,})$/.test(z.trim());
    }

    while (i < zeilen.length) {
      var z = zeilen[i];

      /* Codeblock (auch Mermaid – wird als Text gezeigt) */
      if (/^```/.test(z)) {
        listeZu();
        var sprache = z.replace(/^```/, "").trim().toLowerCase();
        var inhalt = [];
        i++;
        while (i < zeilen.length && !/^```/.test(zeilen[i])) { inhalt.push(zeilen[i]); i++; }
        i++;
        aus.push('<pre class="md-pre"><code>' + esc(inhalt.join("\n")) + "</code></pre>");
        if (sprache === "mermaid") aus.push('<p class="md-hinweis">Schaubild als Text – auf GitHub wird es als Grafik angezeigt.</p>');
        continue;
      }

      if (!z.trim()) { listeZu(); i++; continue; }

      /* Überschrift */
      var h = /^(#{1,4})\s+(.*)$/.exec(z);
      if (h) {
        listeZu();
        var n = h[1].length;
        aus.push("<h" + n + ">" + inline(esc(h[2])) + "</h" + n + ">");
        i++;
        continue;
      }

      /* Trennlinie */
      if (/^(-{3,}|\*{3,})$/.test(z.trim())) { listeZu(); aus.push("<hr>"); i++; continue; }

      /* Tabelle */
      if (/^\s*\|/.test(z)) {
        listeZu();
        var block = [];
        while (i < zeilen.length && /^\s*\|/.test(zeilen[i])) { block.push(zeilen[i]); i++; }
        aus.push(tabelle(block));
        continue;
      }

      /* Zitat */
      if (/^>\s?/.test(z)) {
        listeZu();
        var zitat = [];
        while (i < zeilen.length && /^>\s?/.test(zeilen[i])) { zitat.push(zeilen[i].replace(/^>\s?/, "")); i++; }
        aus.push("<blockquote>" + inline(esc(zitat.join(" "))) + "</blockquote>");
        continue;
      }

      /* Listen */
      var ul = /^\s*[-*+]\s+(.*)$/.exec(z);
      var ol = /^\s*\d+[.)]\s+(.*)$/.exec(z);
      if (ul || ol) {
        var typ = ul ? "ul" : "ol";
        if (liste !== typ) { listeZu(); aus.push("<" + typ + ">"); liste = typ; }
        aus.push("<li>" + inline(esc((ul || ol)[1])) + "</li>");
        i++;
        continue;
      }

      /* Absatz */
      listeZu();
      var p = [z];
      i++;
      while (i < zeilen.length && !istAbsatzEnde(zeilen[i])) { p.push(zeilen[i]); i++; }
      aus.push("<p>" + inline(esc(p.join(" "))) + "</p>");
    }

    listeZu();
    return aus.join("\n");
  }

  function laden(pfad, zielId) {
    var ziel = document.getElementById(zielId);
    if (!ziel) return;
    fetch(pfad, { cache: "no-store" })
      .then(function (r) {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.text();
      })
      .then(function (text) {
        ziel.innerHTML = markdown(text);
      })
      .catch(function (e) {
        ziel.innerHTML = '<p class="md-fehler"><b>Die Datei konnte nicht geladen werden.</b> ' +
          esc(pfad) + " (" + esc(e.message || e) + "). " +
          '<a href="' + pfad + '" target="_blank" rel="noopener">Datei direkt öffnen</a>. ' +
          "Das passiert zum Beispiel, wenn die Seite als Datei auf dem Gerät geöffnet wird – hier funktioniert nur die veröffentlichte Adresse.</p>";
      });
  }

  laden("../docs/PLAN-GESAMT.md", "md-plan");
  laden("../docs/ENTSCHEIDUNGEN.md", "md-entscheidungen");

  var druck = document.getElementById("intern-druck");
  if (druck) druck.addEventListener("click", function () { window.print(); });
})();
