import json
import tempfile
import unittest
from pathlib import Path

from einsortieren import Bibliothek
from quellordner import lege_an, nimm_zurueck, WURZEL, EIGENE


class QuellordnerTest(unittest.TestCase):
    def test_anlegen_und_zurueck(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp = Path(tmp)
            bib = Bibliothek(tmp / "Test.library")
            rubrik = bib.ordner("Urban", "Strasse")
            quellen = {"a": "Sammlung X/Band 1/Teil 2/a.aif", "b": "Sammlung X/Band 1/b.aif", "c": "Eigenes/c.wav"}
            eintraege = []
            for name, q in quellen.items():
                f = tmp / f"{name}.wav"
                f.write_bytes(b"x")
                tags = ["Quelle Joaquin"] if name == "c" else []
                kennung, _ = bib.lege_ab(f, name, "wav", rubrik, tags, "", 1.0)
                eintraege.append({"id": kennung, "quelle": q})
            bib.sichere()
            meta_vorher = (bib.pfad / "metadata.json").read_text()

            anzahl, fehlt = lege_an(bib, eintraege, tmp / "sicherung")
            self.assertEqual((anzahl, fehlt), (3, []))
            wurzel = next(k for k in bib.meta["folders"] if k["name"] == WURZEL)
            self.assertEqual(sorted(k["name"] for k in wurzel["children"]), [EIGENE, "Sammlung X"])
            band = wurzel["children"][0]["children"][0]
            self.assertEqual(band["name"], "Band 1")
            self.assertEqual(band["children"][0]["name"], "Teil 2")
            m = json.loads((bib.pfad / "images" / f"{eintraege[0]['id']}.info" / "metadata.json").read_text())
            self.assertEqual(m["folders"], [rubrik, band["children"][0]["id"]])

            nimm_zurueck(bib, tmp / "sicherung", melde=lambda *_: None)
            m = json.loads((bib.pfad / "images" / f"{eintraege[0]['id']}.info" / "metadata.json").read_text())
            self.assertEqual(m["folders"], [rubrik])
            self.assertEqual(json.loads(meta_vorher)["folders"], Bibliothek(bib.pfad).meta["folders"])


if __name__ == "__main__":
    unittest.main()
