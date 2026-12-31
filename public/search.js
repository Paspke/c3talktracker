// Download the same index for everyone, independent of queries and checked talks.
if (
  window.catalogData &&
  window.termsData?.version === window.catalogData.version
) {
  talks.forEach((t, i) => {
    t.terms = window.termsData.words[i];
  });
  if ($("query").value) refresh();
} else {
  $("stamp").textContent +=
    " · " + tr("Beschreibungssuche nicht verfügbar. Bitte neu laden.");
}
delete window.termsData;
delete window.catalogData;
