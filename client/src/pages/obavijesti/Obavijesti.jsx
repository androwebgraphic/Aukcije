import { useEffect, useState } from "react";
import { Alert, Badge, Button, Card, ListGroup } from "react-bootstrap";
import { useNavigate } from "react-router-dom";
import Heading from "../../components/UI/Heading";
import ObavijestiService from "../../services/obavijesti/ObavijestiService";
import useLoading from "../../hooks/useLoading";

const OPISI = {
  AUKCIJA_ZAVRSENA_PRODAVAC: "Aukcija je završena",
  AUKCIJA_POBJEDA: "Čestitamo, osvojili ste aukciju",
  AUKCIJA_IZGUBLJENA: "Aukcija je završena — niste pobijedili",
  AUKCIJA_BLOKIRANA: "Aukcija je blokirana",
  PONUDA_BLOKIRANA: "Ponuda je uklonjena",
};

function formatirajCijenu(centi) {
  if (centi == null) return "";
  return new Intl.NumberFormat("hr-HR", {
    style: "currency",
    currency: "EUR",
  }).format(centi / 100);
}

function formatirajDatum(datum) {
  if (!datum) return "";
  return new Date(datum).toLocaleString("hr-HR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}

export default function Obavijesti() {
  const navigate = useNavigate();
  const { showLoading, hideLoading } = useLoading();
  const [obavijesti, setObavijesti] = useState([]);
  const [greska, setGreska] = useState(null);
  const [ucitavanje, setUcitavanje] = useState(true);

  useEffect(() => {
    let otkazano = false;

    async function ucitaj() {
      showLoading();
      try {
        const odgovor = await ObavijestiService.get();
        if (otkazano) return;
        setObavijesti(odgovor?.data ?? []);
        setGreska(odgovor?.success === false ? odgovor.message : null);
      } catch (error) {
        console.error("Greška pri učitavanju obavijesti:", error);
        if (!otkazano) setGreska("Obavijesti trenutno nije moguće učitati.");
      } finally {
        hideLoading();
        if (!otkazano) setUcitavanje(false);
      }
    }

    ucitaj();
    return () => {
      otkazano = true;
    };
  }, []);

  async function oznaciIReagiraj(obavijest, odlazak) {
    try {
      await ObavijestiService.procitaj(obavijest.id);
    } catch (error) {
      console.error("Greška pri označavanju obavijesti:", error);
    }
    if (odlazak) navigate(odlazak);
  }

  return (
    <>
      <Heading as="h2" color="azure" className="mb-4">
        Obavijesti
      </Heading>

      {greska && <Alert variant="danger">{greska}</Alert>}

      {!ucitavanje && obavijesti.length === 0 && !greska && (
        <Alert variant="info">Nemate novih obavijesti.</Alert>
      )}

      <ListGroup className="mb-4">
        {obavijesti.map((obavijest) => {
          const predmet = obavijest.predmet;
          const jeZavrsena = obavijest.tip !== "AUKCIJA_IZGUBLJENA";
          const link = obavijest.razgovorId
            ? `/razgovori/${obavijest.razgovorId}`
            : null;

          return (
            <ListGroup.Item
              key={obavijest.id}
              className={`bg-white border-0 mb-2 rounded shadow-sm ${obavijest.procitanoAt ? "" : "border-start border-4 border-primary"}`}>
              <div className="d-flex justify-content-between align-items-start gap-2">
                <div>
                  <div className="fw-semibold" style={{ color: "#1a3580" }}>
                    {OPISI[obavijest.tip] ?? "Obavijest"}
                  </div>
                  {predmet && (
                    <div className="small text-muted">
                      Predmet: <strong>{predmet.naziv}</strong>
                      {jeZavrsena && predmet.trenutnaCijena != null && (
                        <> · {formatirajCijenu(predmet.trenutnaCijena)}</>
                      )}
                    </div>
                  )}
                  {obavijest.razlog && (
                    <div className="small text-danger">
                      Razlog: {obavijest.razlog}
                    </div>
                  )}
                  <div className="small text-muted">
                    {formatirajDatum(obavijest.createdAt)}
                  </div>
                </div>
                <div className="text-end">
                  {!obavijest.procitanoAt && (
                    <Badge bg="danger" className="me-2">
                      Novo
                    </Badge>
                  )}
                </div>
              </div>

              <div className="mt-2">
                {link ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => oznaciIReagiraj(obavijest, link)}>
                    Otvori razgovor
                  </Button>
                ) : (
                  <Button
                    variant="outline-primary"
                    size="sm"
                    onClick={() =>
                      oznaciIReagiraj(obavijest, "/predmeti")
                    }>
                    Pogledaj predmet
                  </Button>
                )}
              </div>
            </ListGroup.Item>
          );
        })}
      </ListGroup>
    </>
  );
}
