import { useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Form } from "react-bootstrap";
import { Link, useParams } from "react-router-dom";
import Heading from "../../components/UI/Heading";
import PorukeService from "../../services/poruke/PorukeService";

function formatirajDatum(datum) {
  if (!datum) return "";
  return new Date(datum).toLocaleString("hr-HR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

function formatirajCijenu(centi) {
  if (centi == null) return "";
  return new Intl.NumberFormat("hr-HR", {
    style: "currency",
    currency: "EUR",
  }).format(centi / 100);
}

export default function Razgovor() {
  const { id } = useParams();
  const [razgovor, setRazgovor] = useState(null);
  const [sadrzaj, setSadrzaj] = useState("");
  const [greska, setGreska] = useState(null);
  const [ucitavanje, setUcitavanje] = useState(true);
  const [salje, setSalje] = useState(false);
  const krajRef = useRef(null);

  useEffect(() => {
    let otkazano = false;

    async function ucitaj() {
      const odgovor = await PorukeService.getRazgovor(id);

      if (otkazano) return;

      if (!odgovor?.success) {
        setGreska(odgovor?.message || "Razgovor nije dostupan.");
        setUcitavanje(false);
        return;
      }

      setRazgovor(odgovor.data);
      setGreska(null);
      setUcitavanje(false);

      if (odgovor.data.poruke.some((p) => !p.moja && !p.procitanoAt)) {
        PorukeService.procitaj(id).catch(() => {});
      }
    }

    ucitaj();
    const interval = setInterval(ucitaj, 5000);

    return () => {
      otkazano = true;
      clearInterval(interval);
    };
  }, [id]);

  useEffect(() => {
    krajRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [razgovor?.poruke?.length]);

  async function posalji(e) {
    e.preventDefault();
    const tekst = sadrzaj.trim();
    if (!tekst || salje) return;

    setSalje(true);
    try {
      const odgovor = await PorukeService.posalji(id, tekst);

      if (!odgovor?.success) {
        setGreska(odgovor?.message || "Poruka nije poslana.");
        return;
      }

      setRazgovor((prev) => ({
        ...prev,
        poruke: [...(prev?.poruke ?? []), odgovor.data],
      }));
      setSadrzaj("");
      setGreska(null);
    } catch (error) {
      console.error("Greška pri slanju poruke:", error);
      setGreska("Poruka nije poslana.");
    } finally {
      setSalje(false);
    }
  }

  if (ucitavanje) {
    return (
      <>
        <Heading as="h2" color="azure">
          Razgovor
        </Heading>
        <p className="text-white">Učitavanje…</p>
      </>
    );
  }

  if (greska && !razgovor) {
    return (
      <>
        <Heading as="h2" color="azure">
          Razgovor
        </Heading>
        <Alert variant="danger">{greska}</Alert>
        <Link to="/razgovori">
          <Button variant="secondary" size="sm">
            Natrag na poruke
          </Button>
        </Link>
      </>
    );
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-start gap-2 mb-3 flex-wrap">
        <div>
          <Heading as="h2" color="azure" className="mb-2">
            {razgovor.predmet?.naziv}
          </Heading>
          <div className="text-white">
            Vi ste{" "}
            <Badge bg={razgovor.uloga === "prodavac" ? "warning" : "info"} text="dark">
              {razgovor.uloga === "prodavac" ? "prodavač" : "kupac"}
            </Badge>
            {razgovor.predmet?.trenutnaCijena != null && (
              <> · {formatirajCijenu(razgovor.predmet.trenutnaCijena)}</>
            )}
          </div>
          <div className="small text-white-50">
            Dogovorite se o preuzimanju. Imena i emailovi se ne prikazuju.
          </div>
        </div>
        <Link to="/razgovori">
          <Button variant="secondary" size="sm">
            Natrag na poruke
          </Button>
        </Link>
      </div>

      {greska && <Alert variant="danger">{greska}</Alert>}

      <div
        className="bg-white rounded p-3 mb-3"
        style={{ maxHeight: "55vh", overflowY: "auto" }}>
        {razgovor.poruke.length === 0 && (
          <p className="text-muted mb-0">
            Još nema poruka. Pošaljite prvu poruku i dogovorite preuzimanje.
          </p>
        )}

        {razgovor.poruke.map((poruka) => (
          <div
            key={poruka.id}
            className={`d-flex mb-2 ${poruka.moja ? "justify-content-end" : "justify-content-start"}`}>
            <div
              className={`p-2 rounded ${poruka.moja ? "bg-primary text-white" : "bg-light text-dark"}`}
              style={{ maxWidth: "80%", whiteSpace: "pre-wrap" }}>
              <div>{poruka.sadrzaj}</div>
              <div className="small opacity-75 mt-1">
                {formatirajDatum(poruka.createdAt)}
              </div>
            </div>
          </div>
        ))}
        <div ref={krajRef} />
      </div>

      <Form onSubmit={posalji}>
        <div className="d-flex gap-2 align-items-start">
          <Form.Control
            as="textarea"
            rows={2}
            maxLength={2000}
            aria-label="Poruka"
            placeholder="Napišite poruku…"
            value={sadrzaj}
            onChange={(e) => setSadrzaj(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                posalji(e);
              }
            }}
          />
          <Button type="submit" variant="primary" disabled={salje || !sadrzaj.trim()}>
            {salje ? "Šaljem…" : "Pošalji"}
          </Button>
        </div>
      </Form>
    </>
  );
}
